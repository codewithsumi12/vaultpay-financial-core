const nodemailer = require('nodemailer');
const { money } = require('./pdf');

let cachedTransporter = null;
let cachedFrom = '';

async function getTransporter() {
  if (cachedTransporter) {
    return { transporter: cachedTransporter, from: cachedFrom };
  }

  const hasSmtp =
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS;

  if (hasSmtp) {
    const port = Number(process.env.SMTP_PORT || 587);
    cachedTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
    cachedFrom =
      'Nexus Corporate Services <' + process.env.SMTP_USER + '>';
  } else {
    // Ethereal gives the demo a real SMTP send and a browser preview URL
    // without needing mailbox credentials in the project.
    const testAccount = await nodemailer.createTestAccount();
    cachedTransporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
    cachedFrom = 'Nexus Corporate Services <' + testAccount.user + '>';
  }

  return { transporter: cachedTransporter, from: cachedFrom };
}

async function sendReceiptEmail(invoice, pdfBuffer) {
  const client = invoice.client || {};
  if (!client.email) {
    throw new Error('Client email is missing');
  }

  const mail = await getTransporter();
  const info = await mail.transporter.sendMail({
    from: mail.from,
    to: client.email,
    subject:
      'Payment receipt ' +
      invoice.invoiceNumber +
      ' - Nexus Corporate Services',
    text:
      'Hello ' +
      (client.name || 'there') +
      ',\n\nThank you for your payment of ' +
      money(invoice.total) +
      ' for invoice ' +
      invoice.invoiceNumber +
      '.\n\nYour PDF receipt is attached to this email.\n\nNexus Corporate Services\nVaultPay Financial Core',
    html:
      '<div style="font-family:Arial,sans-serif;color:#1e293b;line-height:1.6">' +
      '<h2 style="color:#0f2748">Payment received</h2>' +
      '<p>Hello ' +
      (client.name || 'there') +
      ',</p>' +
      '<p>Thank you for your payment of <strong>' +
      money(invoice.total) +
      '</strong> for invoice <strong>' +
      invoice.invoiceNumber +
      '</strong>.</p>' +
      '<p>Your PDF receipt is attached to this email.</p>' +
      '<p>Nexus Corporate Services<br>VaultPay Financial Core</p>' +
      '</div>',
    attachments: [
      {
        filename: 'receipt-' + invoice.invoiceNumber + '.pdf',
        content: pdfBuffer,
        contentType: 'application/pdf',
      },
    ],
  });

  const previewUrl = nodemailer.getTestMessageUrl(info);
  if (previewUrl) {
    console.log('Receipt email preview:', previewUrl);
  }

  return { messageId: info.messageId, previewUrl: previewUrl || '' };
}

module.exports = { sendReceiptEmail };
