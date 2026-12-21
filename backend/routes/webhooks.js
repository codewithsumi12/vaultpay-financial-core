const express = require('express');
const Stripe = require('stripe');
const { Invoice } = require('../models/Invoice');
const { generateInvoicePdf } = require('../utils/pdf');
const { sendReceiptEmail } = require('../utils/email');

const router = express.Router();

// This route receives the raw request body from app.js. Stripe signature
// verification only works on the exact bytes Stripe sent, so the body
// must not be parsed as JSON before constructEvent runs.
router.post('/stripe', async function (req, res) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error('Stripe webhook received but STRIPE_WEBHOOK_SECRET is not set');
    return res
      .status(503)
      .json({ message: 'Stripe webhook is not configured on the server yet' });
  }

  let event;
  try {
    const stripe = new Stripe(
      process.env.STRIPE_SECRET_KEY || 'sk_test_signature_check_only'
    );
    event = stripe.webhooks.constructEvent(
      req.body,
      req.headers['stripe-signature'],
      webhookSecret
    );
  } catch (error) {
    console.error('Stripe webhook signature verification failed:', error.message);
    return res.status(400).json({ message: 'Invalid Stripe webhook signature' });
  }

  console.log('Stripe webhook received:', event.type);
  console.log('Stripe webhook signature verified');

  if (event.type !== 'checkout.session.completed') {
    return res.json({ received: true });
  }

  try {
    const session = event.data.object;
    const invoiceId = session.metadata && session.metadata.invoiceId;

    if (!invoiceId) {
      console.log('Checkout session completed without an invoice id in metadata');
      return res.json({ received: true });
    }

    const invoice = await Invoice.findById(invoiceId).populate(
      'client',
      'name email company role'
    );

    if (!invoice) {
      console.log('Checkout session completed for an unknown invoice:', invoiceId);
      return res.json({ received: true });
    }

    // Stripe can deliver the same webhook more than once. A paid invoice
    // is left untouched so the client never receives duplicate receipts.
    if (invoice.status === 'Paid') {
      console.log(
        'Duplicate webhook ignored, invoice already paid:',
        invoice.invoiceNumber
      );
      return res.json({ received: true, duplicate: true });
    }

    invoice.status = 'Paid';
    invoice.paidAt = new Date();
    invoice.stripeSessionId = session.id || invoice.stripeSessionId;
    await invoice.save();
    console.log('Invoice marked paid:', invoice.invoiceNumber);

    try {
      const pdfBuffer = await generateInvoicePdf(invoice);
      console.log(
        'PDF receipt generated for',
        invoice.invoiceNumber,
        '(' + pdfBuffer.length + ' bytes)'
      );

      const emailResult = await sendReceiptEmail(invoice, pdfBuffer);
      invoice.receiptEmailedAt = new Date();
      await invoice.save();
      console.log(
        'Receipt email sent to',
        invoice.client.email,
        'message id:',
        emailResult.messageId
      );
      if (emailResult.previewUrl) {
        console.log('Receipt email preview URL:', emailResult.previewUrl);
      }
    } catch (emailError) {
      // The payment is already confirmed. Email trouble is logged for
      // follow-up but must never make Stripe retry a handled payment.
      console.error(
        'Receipt PDF/email step failed for',
        invoice.invoiceNumber + ':',
        emailError.message
      );
    }

    return res.json({ received: true });
  } catch (error) {
    console.error('Stripe webhook handling failed:', error.message);
    return res.status(500).json({ message: 'Webhook handling failed' });
  }
});

module.exports = router;
