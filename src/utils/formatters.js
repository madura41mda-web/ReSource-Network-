export function formatINR(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatNumber(num) {
  return new Intl.NumberFormat('en-IN').format(Number(num) || 0);
}

export function estimateResourceImpact(category, quantityNumber) {
  const qty = Math.max(1, Number(quantityNumber) || 1);
  switch (category) {
    case 'Surplus Food':
      return {
        primaryLabel: `${Math.round(qty)} meals served`,
        co2Kg: +(qty * 1.4).toFixed(1),
        wasteKg: +(qty * 0.45).toFixed(1),
        waterLiters: Math.round(qty * 42),
      };
    case 'Fabric & Textile':
      return {
        primaryLabel: `${Math.round(qty)} kg textile saved`,
        co2Kg: +(qty * 3.6).toFixed(1),
        wasteKg: +qty.toFixed(1),
        waterLiters: Math.round(qty * 210),
      };
    case 'Rejected Garments':
      return {
        primaryLabel: `${Math.round(qty)} garments redistributed`,
        co2Kg: +(qty * 2.8).toFixed(1),
        wasteKg: +(qty * 0.6).toFixed(1),
        waterLiters: Math.round(qty * 180),
      };
    default:
      return {
        primaryLabel: `${Math.round(qty)} units reused`,
        co2Kg: +(qty * 1.9).toFixed(1),
        wasteKg: +(qty * 0.75).toFixed(1),
        waterLiters: Math.round(qty * 65),
      };
  }
}

export function downloadTextReceipt(filename, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function buildReceiptText(tx) {
  return [
    '====================================================',
    '        RESOURCE — DEMO TRANSACTION RECEIPT         ',
    '  (Frontend Sample Receipt • Illustrative Data Only)',
    '====================================================',
    `Receipt ID       : ${tx.id}`,
    `Date             : ${tx.date}`,
    `Resource         : ${tx.resourceTitle}`,
    `Donor Business   : ${tx.businessName}`,
    `Collector        : ${tx.collectorName}`,
    `Recipient NGO    : ${tx.ngoName}`,
    '----------------------------------------------------',
    `Business Fee     : INR ${tx.collectionFee}`,
    `Commission Rate  : ${tx.commissionRate}%`,
    `Collector Payout : INR ${tx.collectorPayout}`,
    `Platform Fee     : INR ${tx.platformCommission}`,
    `NGO Resource Cost: INR 0 (Donated Free to Community)`,
    '----------------------------------------------------',
    `Status           : ${tx.status}`,
    '====================================================',
  ].join('\n');
}
