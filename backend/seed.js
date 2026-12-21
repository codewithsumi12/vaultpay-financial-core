const bcrypt = require('bcryptjs');
const { User } = require('./models/User');
const { Invoice, calculateTotals } = require('./models/Invoice');

function daysFromNow(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}

function makeInvoice(number, clientId, items, status, dueInDays, notes, paidDaysAgo) {
  const totals = calculateTotals(items);
  return {
    invoiceNumber: 'INV-' + number,
    client: clientId,
    items,
    subtotal: totals.subtotal,
    tax: totals.tax,
    total: totals.total,
    status,
    dueDate: daysFromNow(dueInDays),
    notes,
    paidAt: status === 'Paid' ? daysFromNow(-paidDaysAgo) : null,
    createdAt: daysFromNow(dueInDays - 30),
    updatedAt: daysFromNow(dueInDays - 30),
  };
}

// Demo accounts and business records are created only on an empty database,
// so restarting the server never duplicates or overwrites real records.
async function seedDatabase() {
  const userCount = await User.countDocuments();
  if (userCount > 0) {
    return;
  }

  const adminPassword = await bcrypt.hash('admin123', 10);
  const clientPassword = await bcrypt.hash('client123', 10);

  const admin = await User.create({
    name: 'Evelyn Croft',
    email: 'admin@nexuscorporate.com',
    password: adminPassword,
    role: 'admin',
    company: 'Nexus Corporate Services',
  });

  const sarah = await User.create({
    name: 'Sarah Mitchell',
    email: 'client@acme.com',
    password: clientPassword,
    role: 'client',
    company: 'Acme Corporation',
  });

  const david = await User.create({
    name: 'David Chen',
    email: 'client@globex.com',
    password: clientPassword,
    role: 'client',
    company: 'Globex Inc',
  });

  await Invoice.create([
    makeInvoice(
      1001,
      sarah._id,
      [
        { description: 'Cloud migration consulting', quantity: 24, rate: 185 },
        { description: 'Migration readiness assessment', quantity: 1, rate: 2400 },
      ],
      'Pending',
      14,
      'Phase one cloud migration engagement for Acme Corporation.'
    ),
    makeInvoice(
      1002,
      sarah._id,
      [
        { description: 'Quarterly financial audit', quantity: 1, rate: 8500 },
        { description: 'Audit findings workshop', quantity: 2, rate: 950 },
      ],
      'Paid',
      -18,
      'Quarterly financial audit and management review.',
      9
    ),
    makeInvoice(
      1003,
      sarah._id,
      [
        { description: 'IT infrastructure assessment', quantity: 16, rate: 165 },
        { description: 'Network security review', quantity: 1, rate: 3200 },
      ],
      'Overdue',
      -6,
      'Infrastructure assessment covering head office systems.'
    ),
    makeInvoice(
      1004,
      david._id,
      [
        { description: 'Cybersecurity risk review', quantity: 20, rate: 210 },
        { description: 'Executive risk briefing', quantity: 1, rate: 1500 },
      ],
      'Pending',
      21,
      'Annual cybersecurity review for Globex Inc.'
    ),
    makeInvoice(
      1005,
      david._id,
      [
        { description: 'Data analytics implementation', quantity: 32, rate: 175 },
        { description: 'Reporting dashboard configuration', quantity: 1, rate: 4100 },
      ],
      'Paid',
      -12,
      'Analytics implementation and reporting setup.',
      4
    ),
    makeInvoice(
      1006,
      david._id,
      [
        { description: 'Business process optimization', quantity: 18, rate: 155 },
        { description: 'Operations workflow documentation', quantity: 1, rate: 1900 },
      ],
      'Overdue',
      -3,
      'Process optimization engagement for operations team.'
    ),
  ]);

  console.log('Seeded VaultPay admin, clients and sample invoices');
  console.log('Seeded admin account:', admin.email);
}

module.exports = seedDatabase;
