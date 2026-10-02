import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { saveReceiptLog, sendViaGmailWeb, sendViaOutlookWeb } from './receiptUtils';

export function createPdfInvoice({
  restaurantName = 'Aura Dining & Lounge',
  tableNo = '1',
  items = [],
  subtotal = 0,
  tipPercent = 0,
  tipAmount = 0,
  grandTotal = 0,
  splitCount = 1,
  perPersonAmount = null,
  currency = '₹',
  orderId = Date.now().toString().slice(-6),
  date = new Date().toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }),
  paymentMode = 'UPI / Online'
}) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  // Colors
  const primaryColor = [224, 168, 77]; // Luxury Gold #e0a84d
  const darkBg = [15, 23, 42];        // #0f172a
  const textDark = [30, 41, 59];      // #1e293b
  const textMuted = [100, 116, 139];   // #64748b

  // Header Banner Background
  doc.setFillColor(...darkBg);
  doc.rect(0, 0, 210, 42, 'F');

  // Restaurant Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(...primaryColor);
  doc.text(restaurantName.toUpperCase(), 105, 18, { align: 'center' });

  // Subtitle
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(220, 220, 220);
  doc.text('PREMIUM GOURMET CUISINE & COCKTAIL LOUNGE', 105, 26, { align: 'center' });

  doc.setFontSize(9);
  doc.setTextColor(180, 180, 180);
  doc.text('OFFICIAL DINING BILL & TAX INVOICE', 105, 33, { align: 'center' });

  // Gold accent separator bar
  doc.setFillColor(...primaryColor);
  doc.rect(0, 42, 210, 2, 'F');

  // Metadata Grid
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...textDark);

  let startY = 54;
  
  // Left side metadata
  doc.setFont('helvetica', 'bold');
  doc.text('Invoice Number:', 15, startY);
  doc.setFont('helvetica', 'normal');
  doc.text(`#INV-${orderId}`, 52, startY);

  doc.setFont('helvetica', 'bold');
  doc.text('Table Number:', 15, startY + 7);
  doc.setFont('helvetica', 'normal');
  doc.text(`Table ${tableNo}`, 52, startY + 7);

  doc.setFont('helvetica', 'bold');
  doc.text('Date & Time:', 15, startY + 14);
  doc.setFont('helvetica', 'normal');
  doc.text(`${date}`, 52, startY + 14);

  // Right side metadata
  doc.setFont('helvetica', 'bold');
  doc.text('Payment Status:', 125, startY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(16, 185, 129); // Green
  doc.text('PAID / COMPLETED', 165, startY);

  doc.setTextColor(...textDark);
  doc.setFont('helvetica', 'bold');
  doc.text('Payment Mode:', 125, startY + 7);
  doc.setFont('helvetica', 'normal');
  doc.text(`${paymentMode}`, 165, startY + 7);

  doc.setFont('helvetica', 'bold');
  doc.text('Guests / Split:', 125, startY + 14);
  doc.setFont('helvetica', 'normal');
  doc.text(`${splitCount} ${splitCount > 1 ? 'Guests' : 'Guest'}`, 165, startY + 14);

  // Table of Items
  const tableRows = items.map((item, idx) => [
    (idx + 1).toString(),
    item.name,
    `INR ${Number(item.price).toFixed(2)}`,
    item.quantity.toString(),
    `INR ${(item.price * item.quantity).toFixed(2)}`
  ]);

  autoTable(doc, {
    startY: startY + 22,
    head: [['#', 'Item Description', 'Unit Price', 'Qty', 'Total Amount']],
    body: tableRows,
    theme: 'grid',
    headStyles: {
      fillColor: darkBg,
      textColor: primaryColor,
      fontStyle: 'bold',
      halign: 'left'
    },
    columnStyles: {
      0: { cellWidth: 12, halign: 'center' },
      1: { cellWidth: 'auto', halign: 'left' },
      2: { cellWidth: 35, halign: 'right' },
      3: { cellWidth: 20, halign: 'center' },
      4: { cellWidth: 35, halign: 'right' }
    },
    styles: {
      fontSize: 9.5,
      cellPadding: 3.5,
      textColor: textDark
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    }
  });

  const finalY = (doc).lastAutoTable.finalY || (startY + 50);

  // Summary box
  const summaryBoxX = 115;
  const summaryBoxWidth = 80;
  let curY = finalY + 8;

  doc.setFillColor(248, 250, 252);
  doc.roundedRect(summaryBoxX, curY, summaryBoxWidth, splitCount > 1 ? 44 : 34, 3, 3, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(summaryBoxX, curY, summaryBoxWidth, splitCount > 1 ? 44 : 34, 3, 3, 'D');

  curY += 7;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...textDark);
  doc.text('Subtotal:', summaryBoxX + 5, curY);
  doc.text(`INR ${Number(subtotal).toFixed(2)}`, summaryBoxX + summaryBoxWidth - 5, curY, { align: 'right' });

  if (tipAmount > 0) {
    curY += 6;
    doc.text(`Tip (${tipPercent}%):`, summaryBoxX + 5, curY);
    doc.text(`INR ${Number(tipAmount).toFixed(2)}`, summaryBoxX + summaryBoxWidth - 5, curY, { align: 'right' });
  }

  curY += 8;
  doc.setDrawColor(...primaryColor);
  doc.line(summaryBoxX + 4, curY - 2, summaryBoxX + summaryBoxWidth - 4, curY - 2);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...primaryColor);
  doc.text('Grand Total:', summaryBoxX + 5, curY + 2);
  doc.text(`INR ${Number(grandTotal).toFixed(2)}`, summaryBoxX + summaryBoxWidth - 5, curY + 2, { align: 'right' });

  if (splitCount > 1 && perPersonAmount) {
    curY += 8;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...textDark);
    doc.text(`Per Person (${splitCount}x):`, summaryBoxX + 5, curY + 2);
    doc.text(`INR ${Number(perPersonAmount).toFixed(2)}`, summaryBoxX + summaryBoxWidth - 5, curY + 2, { align: 'right' });
  }

  // Footer notes
  const footerY = 270;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.5);
  doc.setTextColor(...textMuted);
  doc.text('Thank you for choosing Aura Dining & Lounge. We hope to see you again soon!', 105, footerY, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(`Computer generated digital tax invoice • Generated on ${new Date().toLocaleString()}`, 105, footerY + 5, { align: 'center' });

  return doc;
}

export function downloadPdfInvoice(orderData) {
  try {
    const doc = createPdfInvoice(orderData);
    const fileName = `Aura_Dining_Receipt_Table_${orderData.tableNo || '1'}_INV_${orderData.orderId || '001'}.pdf`;
    doc.save(fileName);
    return fileName;
  } catch (err) {
    console.error('PDF generation error:', err);
    throw err;
  }
}

export async function sharePdfInvoice(orderData) {
  try {
    const doc = createPdfInvoice(orderData);
    const pdfBlob = doc.output('blob');
    const fileName = `Aura_Dining_Receipt_Table_${orderData.tableNo || '1'}_INV_${orderData.orderId || '001'}.pdf`;
    const file = new File([pdfBlob], fileName, { type: 'application/pdf' });

    saveReceiptLog({
      destination: 'Web Share / Native App',
      type: 'Direct PDF Share',
      timestamp: new Date().toISOString()
    });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        files: [file],
        title: `Aura Dining Bill — Table ${orderData.tableNo || '1'}`,
        text: `Here is your official Dining Bill & Tax Invoice for Table ${orderData.tableNo || '1'} from ${orderData.restaurantName || 'Aura Dining & Lounge'}. Total: ${orderData.currency || '₹'}${Number(orderData.grandTotal || 0).toFixed(2)}`
      });
      return { method: 'native-file', fileName };
    } else if (navigator.share) {
      doc.save(fileName);
      await navigator.share({
        title: `Aura Dining Bill — Table ${orderData.tableNo || '1'}`,
        text: `Official Bill for Table ${orderData.tableNo || '1'} (Total: ${orderData.currency || '₹'}${Number(orderData.grandTotal || 0).toFixed(2)}) downloaded to your device!`
      });
      return { method: 'native-text-download', fileName };
    } else {
      doc.save(fileName);
      return { method: 'download', fileName };
    }
  } catch (err) {
    if (err.name === 'AbortError') {
      return { method: 'cancelled' };
    }
    console.error('PDF sharing error:', err);
    throw err;
  }
}

export function sendPdfToEmail(email, orderData, provider = 'gmail') {
  // 1. Generate & download the official PDF file to device
  const fileName = downloadPdfInvoice(orderData);

  // 2. Prepare high-format email summary
  const subject = `🧾 Official Dining Receipt [PDF] - Table ${orderData.tableNo || '1'} (Aura Dining)`;
  const body = `Dear Customer,

Thank you for dining with Aura Dining & Lounge!

We have generated and downloaded your official Tax Invoice / Dining Bill (${fileName}).

RECEIPT SUMMARY:
------------------------------------------
Invoice #: #INV-${orderData.orderId || '001'}
Table: Table ${orderData.tableNo || '1'}
Date: ${orderData.date || new Date().toLocaleString()}
Grand Total: INR ${Number(orderData.grandTotal || 0).toFixed(2)}
------------------------------------------

Please find your official PDF bill attached from your downloads folder.

Warm regards,
Aura Dining & Lounge Team
`;

  // 3. Open appropriate composer
  if (provider === 'gmail') {
    sendViaGmailWeb(email, body, subject);
  } else if (provider === 'outlook') {
    sendViaOutlookWeb(email, body, subject);
  } else {
    const encodedSubject = encodeURIComponent(subject);
    const encodedBody = encodeURIComponent(body);
    const mailtoUrl = `mailto:${email}?subject=${encodedSubject}&body=${encodedBody}`;
    const link = document.createElement('a');
    link.href = mailtoUrl;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  saveReceiptLog({
    destination: email,
    type: `PDF Bill to Email (${provider})`,
    timestamp: new Date().toISOString()
  });

  return fileName;
}

