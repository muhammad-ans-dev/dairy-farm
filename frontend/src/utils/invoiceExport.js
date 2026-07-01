import { formatCurrency, formatDate, formatDateTime } from './helpers';

const escapePdfText = (value) =>
  String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, '-');

const splitLine = (line, maxLength = 84) => {
  if (line.length <= maxLength) return [line];

  const words = line.split(' ');
  const lines = [];
  let current = '';

  words.forEach((word) => {
    const next = current ? `${current} ${word}` : word;
    if (next.length > maxLength) {
      if (current) lines.push(current);
      current = word;
    } else {
      current = next;
    }
  });

  if (current) lines.push(current);
  return lines;
};

const buildPdf = (lines) => {
  const contentLines = lines
    .flatMap((line) => splitLine(line))
    .slice(0, 56)
    .map((line) => `(${escapePdfText(line)}) Tj T*`)
    .join('\n');

  const stream = `BT\n/F1 11 Tf\n14 TL\n50 792 Td\n${contentLines}\nET`;
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj',
    `5 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object) => {
    offsets.push(pdf.length);
    pdf += `${object}\n`;
  });

  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  offsets.slice(1).forEach((offset) => {
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return pdf;
};

const getPaymentLabel = (method) => ({
  cod: 'Cash on Delivery',
  online: 'Online Payment',
  bank_transfer: 'Bank Transfer',
}[method] || method || 'Cash on Delivery');

const getInvoiceLines = (order) => {
  const delivery = order.delivery || {};
  const orderNo = order._id?.slice(-8) || 'order';
  const lines = [
    'ABDULLAH DAIRY FARM',
    'Order Invoice / Receipt',
    '',
    `Invoice No: INV-${orderNo.toUpperCase()}`,
    `Order ID: ${order._id || '-'}`,
    `Date: ${formatDateTime(order.date || order.createdAt || new Date())}`,
    `Customer: ${order.customer || order.customerId?.name || '-'}`,
    `Email: ${order.email || order.customerId?.email || delivery.email || '-'}`,
    `Phone: ${order.phone || delivery.phone || '-'}`,
    `Payment Method: ${getPaymentLabel(order.paymentMethod)}`,
    `Payment Status: ${(order.paymentStatus || 'pending').toUpperCase()}`,
    `Order Status: ${(order.status || 'pending').toUpperCase()}`,
    '',
    'Delivery',
    `Address: ${order.deliveryAddress || delivery.address || '-'}`,
    ...(order.deliveryAddressLine2 || delivery.addressLine2 ? [`Address Line 2: ${order.deliveryAddressLine2 || delivery.addressLine2}`] : []),
    `Rider: ${delivery.riderName || delivery.deliveredBy || 'Not assigned'}`,
    `Rider Phone: ${delivery.riderPhone || 'Not set'}`,
    `Vehicle: ${delivery.vehicleNumber || 'Not set'}`,
    `ETA: ${delivery.estimatedDelivery ? formatDate(delivery.estimatedDelivery) : 'Not set'}`,
    '',
    'Items',
  ];

  (order.items || []).forEach((item, index) => {
    const qty = item.qty || item.quantity || 1;
    const price = item.price || 0;
    lines.push(`${index + 1}. ${item.product || item.name || 'Product'} | Qty: ${qty} | Rate: ${formatCurrency(price)} | Amount: ${formatCurrency(price * qty)}`);
  });

  lines.push('');
  lines.push(`Total: ${formatCurrency(order.total || 0)}`);
  lines.push('');
  lines.push('Thank you for ordering from Abdullah Dairy Farm.');
  return lines;
};

export const downloadOrderInvoice = (order) => {
  const orderNo = order._id?.slice(-8) || 'order';
  const pdf = buildPdf(getInvoiceLines(order));
  const blob = new Blob([pdf], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `abdullah-dairy-invoice-${orderNo}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};
