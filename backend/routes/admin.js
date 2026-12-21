const express = require('express');
const { User, formatUser } = require('../models/User');
const { Invoice, roundMoney } = require('../models/Invoice');
const { verifyToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(verifyToken, requireAdmin);

router.get('/clients', async function (req, res, next) {
  try {
    const clients = await User.find({ role: 'client' }).sort({ name: 1 });
    const invoices = await Invoice.find();

    const result = clients.map(function (client) {
      const ownInvoices = invoices.filter(function (invoice) {
        return invoice.client.toString() === client._id.toString();
      });
      const outstanding = ownInvoices
        .filter(function (invoice) {
          return invoice.status !== 'Paid';
        })
        .reduce(function (sum, invoice) {
          return sum + invoice.total;
        }, 0);

      return {
        ...formatUser(client),
        invoiceCount: ownInvoices.length,
        outstandingAmount: roundMoney(outstanding),
      };
    });

    return res.json(result);
  } catch (error) {
    return next(error);
  }
});

router.get('/stats', async function (req, res, next) {
  try {
    const invoices = await Invoice.find();
    const totalClients = await User.countDocuments({ role: 'client' });

    let totalRevenue = 0;
    let outstandingAmount = 0;
    let paidCount = 0;
    let pendingCount = 0;
    let overdueCount = 0;

    for (const invoice of invoices) {
      if (invoice.status === 'Paid') {
        totalRevenue += invoice.total;
        paidCount += 1;
      } else {
        outstandingAmount += invoice.total;
        if (invoice.status === 'Pending') pendingCount += 1;
        if (invoice.status === 'Overdue') overdueCount += 1;
      }
    }

    return res.json({
      totalRevenue: roundMoney(totalRevenue),
      outstandingAmount: roundMoney(outstandingAmount),
      totalInvoices: invoices.length,
      paidCount,
      pendingCount,
      overdueCount,
      totalClients,
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
