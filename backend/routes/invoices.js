const express = require('express');
const mongoose = require('mongoose');
const Stripe = require('stripe');
const { User } = require('../models/User');
const {
  Invoice,
  calculateTotals,
  formatInvoice,
} = require('../models/Invoice');
const { verifyToken, requireAdmin, requireClient } = require('../middleware/auth');
const { generateInvoicePdf } = require('../utils/pdf');

const router = express.Router();

router.use(verifyToken);

function cleanItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return null;
  }

  const cleaned = [];
  for (const item of items) {
    const description = String(item.description || '').trim();
    const quantity = Number(item.quantity);
    const rate = Number(item.rate);

    if (
      !description ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      !Number.isFinite(rate) ||
      rate < 0
    ) {
      return null;
    }
    cleaned.push({ description, quantity, rate });
  }
  return cleaned;
}

async function nextInvoiceNumber() {
  const latest = await Invoice.findOne().sort({ invoiceNumber: -1 });
  if (!latest) {
    return 'INV-1001';
  }
  const latestNumber = Number(latest.invoiceNumber.replace('INV-', ''));
  return 'INV-' + (latestNumber + 1);
}

// Returns the invoice only when the signed-in user is allowed to see it.
// This is the IDOR check: a client changing the id in the URL still gets
// a 403 for another client's invoice.
async function findAccessibleInvoice(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    res.status(404).json({ message: 'Invoice not found' });
    return null;
  }

  const invoice = await Invoice.findById(req.params.id).populate(
    'client',
    'name email company role'
  );

  if (!invoice) {
    res.status(404).json({ message: 'Invoice not found' });
    return null;
  }

  if (
    req.user.role === 'client' &&
    invoice.client._id.toString() !== req.user.id
  ) {
    res.status(403).json({
      message: 'Forbidden: you do not have access to this invoice',
    });
    return null;
  }

  return invoice;
}

router.get('/', async function (req, res, next) {
  try {
    const query = {};

    // Clients can only ever query their own invoices, whatever they send.
    if (req.user.role === 'client') {
      query.client = req.user.id;
    }

    if (req.query.status) {
      if (!['Pending', 'Paid', 'Overdue'].includes(req.query.status)) {
        return res.status(400).json({ message: 'Invalid invoice status' });
      }
      query.status = req.query.status;
    }

    const invoices = await Invoice.find(query)
      .populate('client', 'name email company role')
      .sort({ createdAt: -1 });

    return res.json(invoices.map(formatInvoice));
  } catch (error) {
    return next(error);
  }
});

router.post('/', requireAdmin, async function (req, res, next) {
  try {
    const clientId = String(req.body.clientId || '');
    const items = cleanItems(req.body.items);
    const dueDate = new Date(req.body.dueDate);
    const notes = String(req.body.notes || '').trim();

    if (!mongoose.Types.ObjectId.isValid(clientId)) {
      return res.status(400).json({ message: 'Please choose a valid client' });
    }
    if (!items) {
      return res.status(400).json({
        message: 'Add at least one item with description, quantity and rate',
      });
    }
    if (Number.isNaN(dueDate.getTime())) {
      return res.status(400).json({ message: 'Please choose a valid due date' });
    }

    const client = await User.findById(clientId);
    if (!client || client.role !== 'client') {
      return res.status(400).json({ message: 'Please choose a valid client' });
    }

    // Totals are always calculated on the server, never trusted from
    // the browser.
    const totals = calculateTotals(items);
    const invoice = await Invoice.create({
      invoiceNumber: await nextInvoiceNumber(),
      client: client._id,
      items,
      subtotal: totals.subtotal,
      tax: totals.tax,
      total: totals.total,
      status: 'Pending',
      dueDate,
      notes,
    });

    const populated = await Invoice.findById(invoice._id).populate(
      'client',
      'name email company role'
    );
    return res.status(201).json(formatInvoice(populated));
  } catch (error) {
    return next(error);
  }
});

router.get('/:id', async function (req, res, next) {
  try {
    const invoice = await findAccessibleInvoice(req, res);
    if (!invoice) return null;
    return res.json(formatInvoice(invoice));
  } catch (error) {
    return next(error);
  }
});

router.post('/:id/checkout', requireClient, async function (req, res, next) {
  try {
    const invoice = await findAccessibleInvoice(req, res);
    if (!invoice) return null;

    if (invoice.status === 'Paid') {
      return res.status(400).json({ message: 'Invoice already paid' });
    }

    if (!process.env.STRIPE_SECRET_KEY) {
      return res.status(503).json({
        message: 'Stripe is not configured on the server yet',
      });
    }

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const frontendUrl = (
      process.env.FRONTEND_URL || 'http://localhost:5173'
    ).replace(/\/$/, '');

    const lineItems = invoice.items.map(function (item) {
      return {
        price_data: {
          currency: 'usd',
          product_data: { name: item.description },
          unit_amount: Math.round(item.rate * 100),
        },
        quantity: item.quantity,
      };
    });

    if (invoice.tax > 0) {
      lineItems.push({
        price_data: {
          currency: 'usd',
          product_data: { name: 'Tax (10%)' },
          unit_amount: Math.round(invoice.tax * 100),
        },
        quantity: 1,
      });
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      customer_email: invoice.client.email,
      client_reference_id: invoice._id.toString(),
      line_items: lineItems,
      metadata: {
        invoiceId: invoice._id.toString(),
        invoiceNumber: invoice.invoiceNumber,
      },
      success_url:
        frontendUrl + '/payment/success?invoice=' + invoice._id.toString(),
      cancel_url:
        frontendUrl + '/payment/cancelled?invoice=' + invoice._id.toString(),
    });

    invoice.stripeSessionId = session.id;
    await invoice.save();

    return res.json({ url: session.url });
  } catch (error) {
    return next(error);
  }
});

router.get('/:id/receipt', async function (req, res, next) {
  try {
    const invoice = await findAccessibleInvoice(req, res);
    if (!invoice) return null;

    const pdfBuffer = await generateInvoicePdf(invoice);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="receipt-' + invoice.invoiceNumber + '.pdf"'
    );
    return res.send(pdfBuffer);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
