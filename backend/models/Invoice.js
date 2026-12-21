const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema(
  {
    description: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1 },
    rate: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: { type: String, required: true, unique: true },
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    items: { type: [itemSchema], required: true },
    subtotal: { type: Number, required: true },
    tax: { type: Number, required: true },
    total: { type: Number, required: true },
    status: {
      type: String,
      enum: ['Pending', 'Paid', 'Overdue'],
      default: 'Pending',
    },
    dueDate: { type: Date, required: true },
    notes: { type: String, trim: true, default: '' },
    stripeSessionId: { type: String, default: '' },
    paidAt: { type: Date, default: null },
    receiptEmailedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function calculateTotals(items) {
  let subtotal = 0;
  for (const item of items) {
    subtotal += Number(item.quantity) * Number(item.rate);
  }
  subtotal = roundMoney(subtotal);
  const tax = roundMoney(subtotal * 0.1);
  const total = roundMoney(subtotal + tax);
  return { subtotal, tax, total };
}

function formatInvoice(invoice) {
  const client = invoice.client;
  const hasClientDetails = client && typeof client === 'object' && client.name;

  return {
    id: invoice._id.toString(),
    invoiceNumber: invoice.invoiceNumber,
    clientId: hasClientDetails
      ? client._id.toString()
      : client.toString(),
    client: hasClientDetails
      ? {
          id: client._id.toString(),
          name: client.name,
          email: client.email,
          company: client.company || '',
        }
      : null,
    items: invoice.items.map(function (item) {
      return {
        description: item.description,
        quantity: item.quantity,
        rate: item.rate,
        amount: roundMoney(item.quantity * item.rate),
      };
    }),
    subtotal: invoice.subtotal,
    tax: invoice.tax,
    total: invoice.total,
    status: invoice.status,
    dueDate: invoice.dueDate,
    notes: invoice.notes || '',
    paidAt: invoice.paidAt,
    receiptEmailedAt: invoice.receiptEmailedAt,
    createdAt: invoice.createdAt,
    updatedAt: invoice.updatedAt,
  };
}

const Invoice = mongoose.model('Invoice', invoiceSchema);

module.exports = { Invoice, calculateTotals, formatInvoice, roundMoney };
