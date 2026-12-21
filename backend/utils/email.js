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

  const subject =
    'Payment receipt ' +
    invoice.invoiceNumber +
    ' - Nexus Corporate Services';
  const textBody =
    'Hello ' +
    (client.name || 'there') +
    ',\n\nThank you for your payment of ' +
    money(invoice.total) +
    ' for invoice ' +
    invoice.invoiceNumber +
    '.\n\nYour PDF receipt is attached to this email.\n\nNexus Corporate Services\nVaultPay Financial Core';
  const htmlBody =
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
    '</div>';

  // Brevo sends over HTTPS, so it still works on hosts that block
  // outbound SMTP ports (Railway trial included). Nodemailer below
  // stays as the SMTP path when Brevo is not configured.
  if (process.env.BREVO_API_KEY && process.env.EMAIL_FROM) {
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': process.env.BREVO_API_KEY,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender: {
          name: 'Nexus Corporate Services',
          email: process.env.EMAIL_FROM,
        },
        to: [{ email: client.email, name: client.name || '' }],
        subject,
        textContent: textBody,
        htmlContent: htmlBody,
        attachment: [
          {
            name: 'receipt-' + invoice.invoiceNumber + '.pdf',
            content: pdfBuffer.toString('base64'),
          },
        ],
      }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        'Brevo email failed (' +
          response.status +
          '): ' +
          (data.message || 'unknown error')
      );
    }

    console.log('Receipt email sent via Brevo:', data.messageId);
    return { messageId: data.messageId, previewUrl: '' };
  }

  const mail = await getTransporter();
  const info = await mail.transporter.sendMail({
    from: mail.from,
    to: client.email,
    subject,
    text: textBody,
    html: htmlBody,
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
