// Utility for formatting and sending digital receipts via WhatsApp, SMS, Email, or Print

export function generateReceiptText({
  restaurantName = 'Aura Dining & Lounge',
  tableNo,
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
  paymentUrl = ''
}) {
  const divider = '────────────────────────────────';
  const doubleDivider = '════════════════════════════════';

  let text = `🌟 *${restaurantName.toUpperCase()}*\n`;
  text += `${doubleDivider}\n`;
  text += `📍 *Table:* Table ${tableNo}  |  🆔 *Bill #:* ${orderId}\n`;
  text += `📅 *Date:* ${date}\n`;
  text += `${divider}\n`;
  text += `*ITEMS ORDERED:*\n`;

  items.forEach((item, idx) => {
    const itemTotal = (item.price * item.quantity).toFixed(2);
    const vegBadge = item.isVeg ? '🌱' : '🥩';
    text += `${idx + 1}. ${vegBadge} ${item.name}\n`;
    text += `   ${item.quantity} x ${currency}${item.price.toFixed(2)} = *${currency}${itemTotal}*\n`;
  });

  text += `${divider}\n`;
  text += `Subtotal: ${currency}${subtotal.toFixed(2)}\n`;
  if (tipAmount > 0) {
    text += `Service Tip (${tipPercent}%): ${currency}${tipAmount.toFixed(2)}\n`;
  }
  text += `${doubleDivider}\n`;
  text += `💰 *TOTAL AMOUNT: ${currency}${grandTotal.toFixed(2)}*\n`;

  if (splitCount > 1 && perPersonAmount) {
    text += `👥 *Split (${splitCount} Guests):* ${currency}${perPersonAmount.toFixed(2)} / Person\n`;
  }

  text += `${divider}\n`;
  if (paymentUrl) {
    text += `💳 *UPI / Payment:* ${paymentUrl}\n`;
  }
  text += `✨ *Thank you for dining with us!* ✨\n`;
  text += `We look forward to welcoming you again.\n`;

  return text;
}

// WhatsApp and SMS sending temporarily commented out
export function sendViaWhatsApp(phone, receiptText) {
  /*
  // Clean phone number (strip whitespace, dashes, plus)
  let cleanPhone = phone.replace(/[^0-9]/g, '');
  
  // If 10-digit number without country code, assume India (+91) or default
  if (cleanPhone.length === 10) {
    cleanPhone = '91' + cleanPhone;
  }

  const encodedText = encodeURIComponent(receiptText);
  const waUrl = cleanPhone 
    ? `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodedText}`
    : `https://api.whatsapp.com/send?text=${encodedText}`;

  window.open(waUrl, '_blank', 'noopener,noreferrer');
  saveReceiptLog({ destination: phone || 'WhatsApp Share', type: 'WhatsApp', timestamp: new Date().toISOString() });
  */
}

export function sendViaSMS(phone, receiptText) {
  /*
  const cleanPhone = phone.replace(/[^0-9+]/g, '');
  const encodedText = encodeURIComponent(receiptText);
  const smsUrl = `sms:${cleanPhone}?body=${encodedText}`;
  window.location.href = smsUrl;
  saveReceiptLog({ destination: phone, type: 'SMS', timestamp: new Date().toISOString() });
  */
}

export function sendViaEmail(email, receiptText, tableNo, provider = 'gmail') {
  const subject = `🧾 Dining Receipt - Table ${tableNo || ''} (Aura Dining)`;
  const rawBody = receiptText.replace(/\*/g, '');

  if (provider === 'gmail') {
    sendViaGmailWeb(email, rawBody, subject);
    return;
  }

  if (provider === 'outlook') {
    sendViaOutlookWeb(email, rawBody, subject);
    return;
  }

  // Native mailto: link fallback using simulated anchor click
  const encodedSubject = encodeURIComponent(subject);
  const encodedBody = encodeURIComponent(rawBody);
  const mailtoUrl = `mailto:${email}?subject=${encodedSubject}&body=${encodedBody}`;
  
  const link = document.createElement('a');
  link.href = mailtoUrl;
  link.target = '_blank';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  saveReceiptLog({ destination: email, type: 'Email (Default Client)', timestamp: new Date().toISOString() });
}

export function sendViaGmailWeb(email, receiptText, subject = '🧾 Dining Receipt - Aura Dining') {
  const encodedSubject = encodeURIComponent(subject);
  const encodedBody = encodeURIComponent(receiptText.replace(/\*/g, ''));
  const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=${encodedSubject}&body=${encodedBody}`;
  
  window.open(gmailUrl, '_blank', 'noopener,noreferrer');
  saveReceiptLog({ destination: email, type: 'Email (Gmail Web)', timestamp: new Date().toISOString() });
}

export function sendViaOutlookWeb(email, receiptText, subject = '🧾 Dining Receipt - Aura Dining') {
  const encodedSubject = encodeURIComponent(subject);
  const encodedBody = encodeURIComponent(receiptText.replace(/\*/g, ''));
  const outlookUrl = `https://outlook.live.com/owa/?path=/mail/action/compose&to=${encodeURIComponent(email)}&subject=${encodedSubject}&body=${encodedBody}`;
  
  window.open(outlookUrl, '_blank', 'noopener,noreferrer');
  saveReceiptLog({ destination: email, type: 'Email (Outlook Web)', timestamp: new Date().toISOString() });
}

export function saveReceiptLog(logEntry) {
  try {
    const existing = JSON.parse(localStorage.getItem('restaurant_sent_receipts') || '[]');
    const updated = [
      { id: Date.now().toString(), ...logEntry },
      ...existing.slice(0, 49) // Keep last 50 receipts
    ];
    localStorage.setItem('restaurant_sent_receipts', JSON.stringify(updated));
    window.dispatchEvent(new Event('receipts_updated'));
  } catch (e) {}
}

export function printReceipt(receiptText, restaurantName = 'Aura Dining & Lounge') {
  const printWindow = window.open('', '_blank', 'width=420,height=600');
  if (!printWindow) return;

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Receipt - ${restaurantName}</title>
        <style>
          body {
            font-family: 'Courier New', Courier, monospace;
            padding: 20px;
            color: #000;
            background: #fff;
            line-height: 1.4;
            font-size: 13px;
          }
          pre {
            white-space: pre-wrap;
            word-wrap: break-word;
          }
          @media print {
            body { padding: 0; }
          }
        </style>
      </head>
      <body>
        <pre>${receiptText.replace(/\*/g, '')}</pre>
        <script>
          window.onload = function() {
            window.print();
            window.onafterprint = function() { window.close(); };
          };
        </script>
      </body>
    </html>
  `);
  printWindow.document.close();
}
