const PDFDocument = require('pdfkit');

function money(value) {
  return '$' + Number(value || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDate(value) {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

// PDFKit writes a stream, so the chunks are collected into one Buffer.
// The same buffer can then be emailed as an attachment or sent as a
// download without writing a temporary file to disk.
function generateInvoicePdf(invoice) {
  return new Promise(function (resolve, reject) {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const chunks = [];

    doc.on('data', function (chunk) {
      chunks.push(chunk);
    });
    doc.on('end', function () {
      resolve(Buffer.concat(chunks));
    });
    doc.on('error', reject);

    const client = invoice.client || {};
    const isPaid = invoice.status === 'Paid';
    const documentTitle = isPaid ? 'PAYMENT RECEIPT' : 'INVOICE';

    // Header band
    doc.rect(0, 0, 595.28, 104).fill('#0f2748');
    doc
      .fillColor('#ffffff')
      .font('Helvetica-Bold')
      .fontSize(22)
      .text('Nexus Corporate Services', 50, 30);
    doc
      .font('Helvetica')
      .fontSize(11)
      .fillColor('#cbd5e1')
      .text('VaultPay Financial Core  |  New York, NY', 50, 60);
    doc
      .font('Helvetica-Bold')
      .fontSize(15)
      .fillColor('#ffffff')
      .text(documentTitle, 360, 38, { width: 185, align: 'right' });
    doc
      .font('Helvetica')
      .fontSize(11)
      .fillColor('#cbd5e1')
      .text(invoice.invoiceNumber, 360, 62, { width: 185, align: 'right' });

    // Billed-to and invoice details
    let y = 132;
    doc.fillColor('#64748b').font('Helvetica-Bold').fontSize(9).text('BILLED TO', 50, y);
    doc
      .fillColor('#0f172a')
      .font('Helvetica-Bold')
      .fontSize(13)
      .text(client.company || client.name || 'Client', 50, y + 18);
    doc
      .font('Helvetica')
      .fontSize(10.5)
      .fillColor('#334155')
      .text(client.name || '', 50, y + 40)
      .text(client.email || '', 50, y + 57);

    const details = [
      ['Invoice number', invoice.invoiceNumber],
      ['Issue date', formatDate(invoice.createdAt)],
      ['Due date', formatDate(invoice.dueDate)],
      ['Status', invoice.status],
    ];
    if (isPaid) {
      details.push(['Paid on', formatDate(invoice.paidAt)]);
    }

    let detailY = y;
    for (const row of details) {
      doc
        .font('Helvetica')
        .fontSize(10)
        .fillColor('#64748b')
        .text(row[0], 350, detailY, { width: 90 });
      doc
        .font('Helvetica-Bold')
        .fillColor('#0f172a')
        .text(row[1], 445, detailY, { width: 100, align: 'right' });
      detailY += 19;
    }

    // Items table
    y = 238;
    doc.rect(50, y, 495, 30).fill('#0f2748');
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(10);
    doc.text('Description', 62, y + 10, { width: 235 });
    doc.text('Qty', 305, y + 10, { width: 45, align: 'right' });
    doc.text('Rate', 360, y + 10, { width: 80, align: 'right' });
    doc.text('Amount', 450, y + 10, { width: 83, align: 'right' });
    y += 30;

    invoice.items.forEach(function (item, index) {
      if (y > 690) {
        doc.addPage();
        y = 50;
      }
      const rowHeight = 34;
      if (index % 2 === 0) {
        doc.rect(50, y, 495, rowHeight).fill('#f1f5f9');
      }
      doc.fillColor('#1e293b').font('Helvetica').fontSize(10.5);
      doc.text(item.description, 62, y + 11, { width: 235 });
      doc.text(String(item.quantity), 305, y + 11, {
        width: 45,
        align: 'right',
      });
      doc.text(money(item.rate), 360, y + 11, {
        width: 80,
        align: 'right',
      });
      doc
        .font('Helvetica-Bold')
        .text(money(item.quantity * item.rate), 450, y + 11, {
          width: 83,
          align: 'right',
        });
      y += rowHeight;
    });

    // Totals
    y += 18;
    const totals = [
      ['Subtotal', money(invoice.subtotal)],
      ['Tax (10%)', money(invoice.tax)],
      ['Total', money(invoice.total)],
    ];
    for (let i = 0; i < totals.length; i++) {
      const isTotal = i === totals.length - 1;
      if (isTotal) {
        doc.moveTo(350, y - 6).lineTo(545, y - 6).strokeColor('#cbd5e1').stroke();
      }
      doc
        .font(isTotal ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(isTotal ? 13 : 10.5)
        .fillColor(isTotal ? '#0f2748' : '#475569')
        .text(totals[i][0], 350, y, { width: 95 });
      doc.text(totals[i][1], 445, y, { width: 100, align: 'right' });
      y += isTotal ? 30 : 21;
    }

    // Status stamp and notes
    const stampColor = isPaid ? '#15803d' : invoice.status === 'Overdue' ? '#b91c1c' : '#b45309';
    doc
      .roundedRect(50, y - 4, 118, 38, 6)
      .lineWidth(2)
      .strokeColor(stampColor)
      .stroke();
    doc
      .font('Helvetica-Bold')
      .fontSize(16)
      .fillColor(stampColor)
      .text(invoice.status.toUpperCase(), 50, y + 7, {
        width: 118,
        align: 'center',
      });

    if (invoice.notes) {
      y += 58;
      doc.fillColor('#64748b').font('Helvetica-Bold').fontSize(9).text('NOTES', 50, y);
      doc
        .font('Helvetica')
        .fontSize(10.5)
        .fillColor('#334155')
        .text(invoice.notes, 50, y + 16, { width: 495 });
    }

    doc
      .font('Helvetica')
      .fontSize(9.5)
      .fillColor('#64748b')
      .text(
        isPaid
          ? 'Thank you for your payment. This receipt confirms payment for the invoice above.'
          : 'Please pay this invoice by the due date through the VaultPay client portal.',
        50,
        775,
        { width: 495, align: 'center' }
      )
      .text('Nexus Corporate Services  |  VaultPay Financial Core', 50, 792, {
        width: 495,
        align: 'center',
      });

    doc.end();
  });
}

module.exports = { generateInvoicePdf, money, formatDate };
