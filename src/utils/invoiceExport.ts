import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import { ShopSettings } from '../portal/types';

export interface BillingInvoiceRecord {
  id: string;
  date: string;
  period: string;
  amountBDT: number;
  status: string;
  paymentMethod: string;
}

type RgbColor = [number, number, number];

interface SmartPdfTextOptions {
  align?: 'left' | 'center' | 'right';
  maxWidth?: number;
  fontSize?: number;
  fontStyle?: 'normal' | 'bold';
  color?: RgbColor;
}

const PDF_UNICODE_REGEX = /[^\u0020-\u007E\u2013\u2014\u2018\u2019\u201C\u201D\u00B7]/;
const CANVAS_PX_PER_MM = 16;
const PDF_UNICODE_FONT_FAMILY =
  "'Noto Sans Bengali', 'Hind Siliguri', 'DM Sans', 'Plus Jakarta Sans', 'Nirmala UI', 'Vrinda', 'SolaimanLipi', system-ui, -apple-system, sans-serif";

function splitGraphemes(text: string): string[] {
  const IntlWithSeg = Intl as unknown as {
    Segmenter?: new (
      locales?: string,
      options?: { granularity: 'grapheme' }
    ) => { segment: (input: string) => Iterable<{ segment: string }> };
  };
  if (typeof Intl !== 'undefined' && typeof IntlWithSeg.Segmenter === 'function') {
    const segmenter = new IntlWithSeg.Segmenter(undefined, { granularity: 'grapheme' });
    return Array.from(segmenter.segment(text), (s) => s.segment);
  }
  return Array.from(text);
}

async function ensureUnicodePdfFontsLoaded(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document) || !document.fonts) {
    return;
  }
  try {
    await Promise.race([
      Promise.all([
        document.fonts.load('400 16px "Noto Sans Bengali"'),
        document.fonts.load('700 16px "Noto Sans Bengali"'),
        document.fonts.ready,
      ]),
      new Promise<void>((resolve) => setTimeout(resolve, 750)),
    ]);
  } catch {
    // Fallback silently to system Bengali/Latin fonts
  }
}

function fitAsciiToWidth(doc: jsPDF, text: string, maxWidthMm?: number): string {
  if (!maxWidthMm || doc.getTextWidth(text) <= maxWidthMm) return text;
  const chars = Array.from(text);
  while (chars.length > 0 && doc.getTextWidth(`${chars.join('')}...`) > maxWidthMm) {
    chars.pop();
  }
  return chars.length ? `${chars.join('')}...` : '';
}

function fitCanvasTextToWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidthPx?: number
): string {
  if (!maxWidthPx || ctx.measureText(text).width <= maxWidthPx) return text;
  const graphemes = splitGraphemes(text);
  while (graphemes.length > 0 && ctx.measureText(`${graphemes.join('')}...`).width > maxWidthPx) {
    graphemes.pop();
  }
  return graphemes.length ? `${graphemes.join('')}...` : '';
}

function drawCanvasUnicodeText(
  doc: jsPDF,
  rawText: string,
  x: number,
  y: number,
  options: Required<Pick<SmartPdfTextOptions, 'align' | 'fontSize' | 'fontStyle' | 'color'>> & {
    maxWidth?: number;
  }
): boolean {
  if (typeof document === 'undefined') return false;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  const { align, fontSize, fontStyle, color, maxWidth } = options;
  const fontSizeMm = fontSize * (25.4 / 72);
  const fontSizePx = fontSizeMm * CANVAS_PX_PER_MM;
  const fontWeight = fontStyle === 'bold' ? '700' : '400';
  const fontSpec = `${fontWeight} ${fontSizePx.toFixed(2)}px ${PDF_UNICODE_FONT_FAMILY}`;

  ctx.font = fontSpec;
  const maxWidthPx = maxWidth ? maxWidth * CANVAS_PX_PER_MM : undefined;
  const textToDraw = fitCanvasTextToWidth(ctx, rawText, maxWidthPx);
  if (!textToDraw) return true;

  const metrics = ctx.measureText(textToDraw);
  const padLeftPx = Math.ceil(fontSizePx * 0.12);
  const padRightPx = Math.ceil(fontSizePx * 0.25);
  const padTopPx = Math.ceil(fontSizePx * 0.55);
  const padBottomPx = Math.ceil(fontSizePx * 0.45);
  const baselineYPx = padTopPx + fontSizePx * 0.9;

  canvas.width = Math.max(2, Math.ceil(metrics.width + padLeftPx + padRightPx));
  canvas.height = Math.max(2, Math.ceil(baselineYPx + padBottomPx));

  // Re-assign font after resizing canvas
  ctx.font = fontSpec;
  ctx.fillStyle = `rgb(${color[0]}, ${color[1]}, ${color[2]})`;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillText(textToDraw, padLeftPx, baselineYPx);

  const imgWidthMm = canvas.width / CANVAS_PX_PER_MM;
  const imgHeightMm = canvas.height / CANVAS_PX_PER_MM;
  const textWidthMm = metrics.width / CANVAS_PX_PER_MM;
  const leftOffsetMm = padLeftPx / CANVAS_PX_PER_MM;
  const baselineOffsetMm = baselineYPx / CANVAS_PX_PER_MM;

  let imgX = x - leftOffsetMm;
  if (align === 'right') {
    imgX = x - textWidthMm - leftOffsetMm;
  } else if (align === 'center') {
    imgX = x - textWidthMm / 2 - leftOffsetMm;
  }
  const imgY = y - baselineOffsetMm;

  doc.addImage(canvas.toDataURL('image/png'), 'PNG', imgX, imgY, imgWidthMm, imgHeightMm);
  return true;
}

function drawPdfText(
  doc: jsPDF,
  text: string,
  x: number,
  y: number,
  opts: SmartPdfTextOptions = {}
): void {
  const safeText = String(text ?? '');
  const align = opts.align ?? 'left';
  const fontSize = opts.fontSize ?? doc.getFontSize();
  const fontStyle = opts.fontStyle ?? 'normal';
  const color: RgbColor = opts.color ?? [15, 23, 42];

  if (PDF_UNICODE_REGEX.test(safeText)) {
    const rendered = drawCanvasUnicodeText(doc, safeText, x, y, {
      align,
      fontSize,
      fontStyle,
      color,
      maxWidth: opts.maxWidth,
    });
    if (rendered) return;
  }

  doc.setFont('helvetica', fontStyle);
  doc.setFontSize(fontSize);
  doc.setTextColor(color[0], color[1], color[2]);
  const fitted = fitAsciiToWidth(doc, safeText, opts.maxWidth);
  doc.text(fitted, x, y, { align });
}

export async function downloadInvoicePdf(
  invoice: BillingInvoiceRecord,
  shop: ShopSettings
): Promise<void> {
  await ensureUnicodePdfFontsLoaded();
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header Banner
  doc.setFillColor(79, 70, 229);
  doc.rect(0, 0, pageWidth, 38, 'F');

  drawPdfText(doc, shop.shopName || 'AS LUXURY COLLECTION', 16, 17, {
    fontSize: 18,
    fontStyle: 'bold',
    color: [255, 255, 255],
    maxWidth: 115,
  });
  drawPdfText(doc, shop.domain || 'asluxurycollection.com', 16, 24, {
    fontSize: 9.5,
    fontStyle: 'normal',
    color: [255, 255, 255],
    maxWidth: 115,
  });
  drawPdfText(
    doc,
    `${shop.supportEmail || 'support@asluxurycollection.com'}  |  ${shop.supportPhone || ''}`,
    16,
    30,
    {
      fontSize: 9.5,
      fontStyle: 'normal',
      color: [255, 255, 255],
      maxWidth: 115,
    }
  );

  drawPdfText(doc, 'INVOICE', pageWidth - 16, 17, {
    align: 'right',
    fontSize: 16,
    fontStyle: 'bold',
    color: [255, 255, 255],
  });
  drawPdfText(doc, `#${invoice.id}`, pageWidth - 16, 24, {
    align: 'right',
    fontSize: 10,
    fontStyle: 'normal',
    color: [255, 255, 255],
  });
  drawPdfText(doc, `STATUS: ${invoice.status.toUpperCase()}`, pageWidth - 16, 30, {
    align: 'right',
    fontSize: 10,
    fontStyle: 'normal',
    color: [255, 255, 255],
  });

  // Billed To & Invoice Details
  drawPdfText(doc, 'BILLED TO', 16, 52, {
    fontSize: 10,
    fontStyle: 'bold',
    color: [15, 23, 42],
  });
  drawPdfText(doc, 'INVOICE DETAILS', 120, 52, {
    fontSize: 10,
    fontStyle: 'bold',
    color: [15, 23, 42],
  });

  drawPdfText(doc, shop.shopName, 16, 59, {
    fontSize: 9.5,
    fontStyle: 'normal',
    color: [71, 85, 105],
    maxWidth: 94,
  });

  const addrText = shop.address || 'Dhaka, Bangladesh';
  if (PDF_UNICODE_REGEX.test(addrText)) {
    drawPdfText(doc, addrText, 16, 65, {
      fontSize: 9.5,
      fontStyle: 'normal',
      color: [71, 85, 105],
      maxWidth: 94,
    });
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.setFontSize(9.5);
    doc.text(addrText, 16, 65, { maxWidth: 92 });
  }
  drawPdfText(doc, shop.supportPhone || '', 16, 76, {
    fontSize: 9.5,
    fontStyle: 'normal',
    color: [71, 85, 105],
    maxWidth: 94,
  });

  drawPdfText(doc, `Invoice Number: ${invoice.id}`, 120, 59, {
    fontSize: 9.5,
    fontStyle: 'normal',
    color: [71, 85, 105],
  });
  drawPdfText(doc, `Billing Date: ${invoice.date}`, 120, 65, {
    fontSize: 9.5,
    fontStyle: 'normal',
    color: [71, 85, 105],
  });
  drawPdfText(doc, `Billing Period: ${invoice.period}`, 120, 71, {
    fontSize: 9.5,
    fontStyle: 'normal',
    color: [71, 85, 105],
  });
  drawPdfText(doc, `Payment Method: ${invoice.paymentMethod}`, 120, 77, {
    fontSize: 9.5,
    fontStyle: 'normal',
    color: [71, 85, 105],
  });

  // Table Header
  doc.setFillColor(241, 245, 249);
  doc.rect(16, 90, pageWidth - 32, 10, 'F');
  drawPdfText(doc, 'Description', 20, 96.5, {
    fontSize: 9.5,
    fontStyle: 'bold',
    color: [30, 41, 59],
  });
  drawPdfText(doc, 'Period', 105, 96.5, {
    fontSize: 9.5,
    fontStyle: 'bold',
    color: [30, 41, 59],
  });
  drawPdfText(doc, 'Qty', 142, 96.5, {
    fontSize: 9.5,
    fontStyle: 'bold',
    color: [30, 41, 59],
  });
  drawPdfText(doc, 'Amount (BDT)', pageWidth - 20, 96.5, {
    align: 'right',
    fontSize: 9.5,
    fontStyle: 'bold',
    color: [30, 41, 59],
  });

  // Line Item Row
  drawPdfText(doc, `${shop.planName} — Monthly Subscription`, 20, 109, {
    fontSize: 9.5,
    fontStyle: 'normal',
    color: [15, 23, 42],
    maxWidth: 82,
  });
  drawPdfText(doc, invoice.period, 105, 109, {
    fontSize: 9.5,
    fontStyle: 'normal',
    color: [15, 23, 42],
  });
  drawPdfText(doc, '1', 142, 109, {
    fontSize: 9.5,
    fontStyle: 'normal',
    color: [15, 23, 42],
  });
  drawPdfText(doc, `BDT ${invoice.amountBDT.toLocaleString()}`, pageWidth - 20, 109, {
    align: 'right',
    fontSize: 9.5,
    fontStyle: 'normal',
    color: [15, 23, 42],
  });

  doc.setDrawColor(226, 232, 240);
  doc.line(16, 115, pageWidth - 16, 115);

  // Totals Summary
  const summaryX = 125;
  drawPdfText(doc, 'Subtotal', summaryX, 126, {
    fontSize: 9.5,
    color: [71, 85, 105],
  });
  drawPdfText(doc, `BDT ${invoice.amountBDT.toLocaleString()}`, pageWidth - 20, 126, {
    align: 'right',
    fontSize: 9.5,
    color: [71, 85, 105],
  });

  drawPdfText(doc, 'VAT / Tax (0%)', summaryX, 133, {
    fontSize: 9.5,
    color: [71, 85, 105],
  });
  drawPdfText(doc, 'BDT 0', pageWidth - 20, 133, {
    align: 'right',
    fontSize: 9.5,
    color: [71, 85, 105],
  });

  doc.setFillColor(238, 242, 255);
  doc.rect(summaryX - 4, 138, pageWidth - 16 - (summaryX - 4), 11, 'F');
  drawPdfText(doc, 'Total Paid', summaryX, 145.5, {
    fontSize: 11,
    fontStyle: 'bold',
    color: [67, 56, 202],
  });
  drawPdfText(doc, `BDT ${invoice.amountBDT.toLocaleString()}`, pageWidth - 20, 145.5, {
    align: 'right',
    fontSize: 11,
    fontStyle: 'bold',
    color: [67, 56, 202],
  });

  // Footer
  drawPdfText(
    doc,
    `Thank you for choosing ${shop.shopName} Merchant Portal. This is a computer-generated invoice.`,
    pageWidth / 2,
    275,
    {
      align: 'center',
      fontSize: 8.5,
      color: [148, 163, 184],
      maxWidth: pageWidth - 32,
    }
  );

  doc.save(`${invoice.id}.pdf`);
}

export async function downloadAllInvoicesPdf(
  invoices: BillingInvoiceRecord[],
  shop: ShopSettings
): Promise<void> {
  await ensureUnicodePdfFontsLoaded();
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(79, 70, 229);
  doc.rect(0, 0, pageWidth, 34, 'F');
  drawPdfText(doc, `${shop.shopName} — Billing Statement`, 16, 16, {
    fontSize: 16,
    fontStyle: 'bold',
    color: [255, 255, 255],
    maxWidth: pageWidth - 32,
  });
  drawPdfText(doc, `Plan: ${shop.planName}  |  Status: ${shop.subscriptionStatus}`, 16, 24, {
    fontSize: 9.5,
    color: [255, 255, 255],
  });

  doc.setFillColor(241, 245, 249);
  doc.rect(16, 44, pageWidth - 32, 10, 'F');
  const headerOpts: SmartPdfTextOptions = { fontSize: 9.5, fontStyle: 'bold', color: [30, 41, 59] };
  drawPdfText(doc, 'Invoice ID', 20, 50.5, headerOpts);
  drawPdfText(doc, 'Billing Date', 64, 50.5, headerOpts);
  drawPdfText(doc, 'Period', 102, 50.5, headerOpts);
  drawPdfText(doc, 'Status', 142, 50.5, headerOpts);
  drawPdfText(doc, 'Amount (BDT)', pageWidth - 20, 50.5, { ...headerOpts, align: 'right' });

  let y = 62;
  invoices.forEach((inv) => {
    const rowOpts: SmartPdfTextOptions = { fontSize: 9.5, fontStyle: 'normal', color: [15, 23, 42] };
    drawPdfText(doc, inv.id, 20, y, rowOpts);
    drawPdfText(doc, inv.date, 64, y, rowOpts);
    drawPdfText(doc, inv.period, 102, y, rowOpts);
    drawPdfText(doc, inv.status, 142, y, rowOpts);
    drawPdfText(doc, `BDT ${inv.amountBDT.toLocaleString()}`, pageWidth - 20, y, {
      ...rowOpts,
      align: 'right',
    });
    doc.setDrawColor(226, 232, 240);
    doc.line(16, y + 4, pageWidth - 16, y + 4);
    y += 11;
  });

  const grandTotal = invoices.reduce((s, i) => s + i.amountBDT, 0);
  doc.setFillColor(238, 242, 255);
  doc.rect(16, y + 2, pageWidth - 32, 11, 'F');
  drawPdfText(doc, `Grand Total (${invoices.length} invoices)`, 20, y + 9, {
    fontSize: 10.5,
    fontStyle: 'bold',
    color: [67, 56, 202],
  });
  drawPdfText(doc, `BDT ${grandTotal.toLocaleString()}`, pageWidth - 20, y + 9, {
    align: 'right',
    fontSize: 10.5,
    fontStyle: 'bold',
    color: [67, 56, 202],
  });

  doc.save('billing-invoices-statement.pdf');
}

export function downloadInvoicesExcel(
  invoices: BillingInvoiceRecord[],
  shop: ShopSettings,
  filename: string
): void {
  const rows = invoices.map((inv) => ({
    'Invoice ID': inv.id,
    'Billing Date': inv.date,
    'Billing Period': inv.period,
    Shop: shop.shopName,
    Plan: shop.planName,
    'Payment Method': inv.paymentMethod,
    Status: inv.status,
    'Amount (BDT)': inv.amountBDT,
  }));

  const grandTotal = invoices.reduce((s, i) => s + i.amountBDT, 0);
  rows.push({
    'Invoice ID': 'Grand Total',
    'Billing Date': '',
    'Billing Period': `${invoices.length} invoice(s)`,
    Shop: '',
    Plan: '',
    'Payment Method': '',
    Status: '',
    'Amount (BDT)': grandTotal,
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 16 },
    { wch: 15 },
    { wch: 18 },
    { wch: 24 },
    { wch: 22 },
    { wch: 18 },
    { wch: 10 },
    { wch: 15 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Invoices');
  XLSX.writeFile(workbook, filename);
}

export interface CustomerExportRow {
  name: string;
  phone: string;
  division: string;
  ordersCount: number;
  successRate: number;
  totalSpent: number;
}

export async function downloadCustomersPdf(
  customers: CustomerExportRow[],
  shopName: string
): Promise<void> {
  await ensureUnicodePdfFontsLoaded();
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(79, 70, 229);
  doc.rect(0, 0, pageWidth, 30, 'F');
  drawPdfText(doc, `${shopName || 'AS LUXURY COLLECTION'} — Customers Report`, 14, 15, {
    fontSize: 15,
    fontStyle: 'bold',
    color: [255, 255, 255],
    maxWidth: pageWidth - 28,
  });
  drawPdfText(doc, `Total Customers: ${customers.length}`, 14, 22, {
    fontSize: 9,
    color: [255, 255, 255],
  });

  const drawHeader = (startY: number) => {
    doc.setFillColor(241, 245, 249);
    doc.rect(14, startY, pageWidth - 28, 9, 'F');
    const hdrOpts: SmartPdfTextOptions = { fontSize: 8.5, fontStyle: 'bold', color: [30, 41, 59] };
    drawPdfText(doc, 'Customer', 17, startY + 6, hdrOpts);
    drawPdfText(doc, 'Phone', 60, startY + 6, hdrOpts);
    drawPdfText(doc, 'Ratio %', 94, startY + 6, hdrOpts);
    drawPdfText(doc, 'Region', 117, startY + 6, hdrOpts);
    drawPdfText(doc, 'Orders', 143, startY + 6, hdrOpts);
    drawPdfText(doc, 'Trust', 161, startY + 6, hdrOpts);
    drawPdfText(doc, 'Lifetime COD', pageWidth - 17, startY + 6, { ...hdrOpts, align: 'right' });
  };

  let y = 38;
  drawHeader(y);
  y += 14;

  customers.forEach((c) => {
    if (y > 270) {
      doc.addPage();
      y = 18;
      drawHeader(y);
      y += 14;
    }
    const failRate = Math.max(0, 100 - c.successRate);
    const cellOpts: SmartPdfTextOptions = { fontSize: 8.5, fontStyle: 'normal', color: [15, 23, 42] };
    drawPdfText(doc, c.name || '-', 17, y, { ...cellOpts, maxWidth: 40 });
    drawPdfText(doc, c.phone, 60, y, cellOpts);
    drawPdfText(doc, `${c.successRate}% / ${failRate}%`, 94, y, cellOpts);
    drawPdfText(doc, c.division, 117, y, { ...cellOpts, maxWidth: 24 });
    drawPdfText(doc, String(c.ordersCount), 146, y, cellOpts);
    drawPdfText(doc, `${c.successRate}%`, 161, y, cellOpts);
    drawPdfText(doc, `BDT ${c.totalSpent.toLocaleString()}`, pageWidth - 17, y, {
      ...cellOpts,
      align: 'right',
    });
    doc.setDrawColor(226, 232, 240);
    doc.line(14, y + 3, pageWidth - 14, y + 3);
    y += 9;
  });

  const totalOrders = customers.reduce((s, c) => s + c.ordersCount, 0);
  const totalCod = customers.reduce((s, c) => s + c.totalSpent, 0);
  const avgTrust = customers.length
    ? Math.round(customers.reduce((s, c) => s + c.successRate, 0) / customers.length)
    : 0;

  if (y > 270) {
    doc.addPage();
    y = 20;
  }

  doc.setFillColor(238, 242, 255);
  doc.rect(14, y + 1, pageWidth - 28, 10, 'F');
  const totalOpts: SmartPdfTextOptions = { fontSize: 9, fontStyle: 'bold', color: [67, 56, 202] };
  drawPdfText(doc, `Grand Total (${customers.length} customers)`, 17, y + 7.5, totalOpts);
  drawPdfText(doc, `${avgTrust}%`, 94, y + 7.5, totalOpts);
  drawPdfText(doc, String(totalOrders), 146, y + 7.5, totalOpts);
  drawPdfText(doc, `${avgTrust}%`, 161, y + 7.5, totalOpts);
  drawPdfText(doc, `BDT ${totalCod.toLocaleString()}`, pageWidth - 17, y + 7.5, {
    ...totalOpts,
    align: 'right',
  });

  doc.save('customers-directory.pdf');
}

export function downloadCustomersExcel(customers: CustomerExportRow[]): void {
  const rows: Record<string, string | number>[] = customers.map((c) => {
    const failRate = Math.max(0, 100 - c.successRate);
    return {
      Customer: c.name,
      Phone: c.phone,
      'Ratio (%)': `${c.successRate}% / ${failRate}%`,
      Region: c.division,
      Orders: c.ordersCount,
      'Courier Trust (%)': c.successRate,
      'Lifetime COD (BDT)': c.totalSpent,
    };
  });

  const totalOrders = customers.reduce((s, c) => s + c.ordersCount, 0);
  const totalCod = customers.reduce((s, c) => s + c.totalSpent, 0);
  const avgTrust = customers.length
    ? Math.round(customers.reduce((s, c) => s + c.successRate, 0) / customers.length)
    : 0;

  rows.push({
    Customer: `Grand Total (${customers.length} customers)`,
    Phone: '',
    'Ratio (%)': `${avgTrust}% avg`,
    Region: '',
    Orders: totalOrders,
    'Courier Trust (%)': avgTrust,
    'Lifetime COD (BDT)': totalCod,
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 24 },
    { wch: 16 },
    { wch: 14 },
    { wch: 14 },
    { wch: 10 },
    { wch: 16 },
    { wch: 18 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Customers');
  XLSX.writeFile(workbook, 'customers-directory.xlsx');
}

export interface ProductReportExportRow {
  name: string;
  sku: string;
  size: string;
  units: number;
  ordersCount: number;
  totalCost: number;
  revenue: number;
  netProfit: number;
}

export async function downloadProductReportPdf(
  rows: ProductReportExportRow[],
  shopName: string
): Promise<void> {
  await ensureUnicodePdfFontsLoaded();
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(79, 70, 229);
  doc.rect(0, 0, pageWidth, 28, 'F');
  drawPdfText(doc, `${shopName || 'AS LUXURY COLLECTION'} — Product Performance Report`, 14, 14, {
    fontSize: 15,
    fontStyle: 'bold',
    color: [255, 255, 255],
    maxWidth: pageWidth - 28,
  });
  drawPdfText(doc, `Total Products: ${rows.length}`, 14, 21, {
    fontSize: 9,
    color: [255, 255, 255],
  });

  const drawHeader = (startY: number) => {
    doc.setFillColor(241, 245, 249);
    doc.rect(14, startY, pageWidth - 28, 9, 'F');
    const hdrOpts: SmartPdfTextOptions = { fontSize: 8.5, fontStyle: 'bold', color: [30, 41, 59] };
    drawPdfText(doc, 'Product Name', 17, startY + 6, hdrOpts);
    drawPdfText(doc, 'SKU', 88, startY + 6, hdrOpts);
    drawPdfText(doc, 'Size', 118, startY + 6, hdrOpts);
    drawPdfText(doc, 'Units Sold', 156, startY + 6, hdrOpts);
    drawPdfText(doc, 'Orders', 182, startY + 6, hdrOpts);
    drawPdfText(doc, 'Cost', 216, startY + 6, { ...hdrOpts, align: 'right' });
    drawPdfText(doc, 'Revenue', 248, startY + 6, { ...hdrOpts, align: 'right' });
    drawPdfText(doc, 'Net Profit', pageWidth - 17, startY + 6, { ...hdrOpts, align: 'right' });
  };

  let y = 36;
  drawHeader(y);
  y += 14;

  rows.forEach((r) => {
    if (y > 182) {
      doc.addPage();
      y = 16;
      drawHeader(y);
      y += 14;
    }
    const cellOpts: SmartPdfTextOptions = { fontSize: 8.5, fontStyle: 'normal', color: [15, 23, 42] };
    drawPdfText(doc, r.name || '-', 17, y, { ...cellOpts, maxWidth: 68 });
    drawPdfText(doc, r.sku || '-', 88, y, { ...cellOpts, maxWidth: 28 });
    drawPdfText(doc, r.size || '-', 118, y, { ...cellOpts, maxWidth: 35 });
    drawPdfText(doc, `${r.units} pcs`, 158, y, cellOpts);
    drawPdfText(doc, String(r.ordersCount), 186, y, cellOpts);
    drawPdfText(doc, `BDT ${r.totalCost.toLocaleString()}`, 216, y, { ...cellOpts, align: 'right' });
    drawPdfText(doc, `BDT ${r.revenue.toLocaleString()}`, 248, y, { ...cellOpts, align: 'right' });
    drawPdfText(doc, `BDT ${r.netProfit.toLocaleString()}`, pageWidth - 17, y, {
      ...cellOpts,
      align: 'right',
    });
    doc.setDrawColor(226, 232, 240);
    doc.line(14, y + 3, pageWidth - 14, y + 3);
    y += 9;
  });

  const totalUnits = rows.reduce((s, r) => s + r.units, 0);
  const totalOrders = rows.reduce((s, r) => s + r.ordersCount, 0);
  const totalCost = rows.reduce((s, r) => s + r.totalCost, 0);
  const totalRevenue = rows.reduce((s, r) => s + r.revenue, 0);
  const totalNetProfit = rows.reduce((s, r) => s + r.netProfit, 0);

  if (y > 182) {
    doc.addPage();
    y = 18;
  }

  doc.setFillColor(238, 242, 255);
  doc.rect(14, y + 1, pageWidth - 28, 10, 'F');
  const totalOpts: SmartPdfTextOptions = { fontSize: 9, fontStyle: 'bold', color: [67, 56, 202] };
  drawPdfText(doc, `Grand Total (${rows.length} products)`, 17, y + 7.5, totalOpts);
  drawPdfText(doc, `${totalUnits} pcs`, 158, y + 7.5, totalOpts);
  drawPdfText(doc, String(totalOrders), 186, y + 7.5, totalOpts);
  drawPdfText(doc, `BDT ${totalCost.toLocaleString()}`, 216, y + 7.5, {
    ...totalOpts,
    align: 'right',
  });
  drawPdfText(doc, `BDT ${totalRevenue.toLocaleString()}`, 248, y + 7.5, {
    ...totalOpts,
    align: 'right',
  });
  drawPdfText(doc, `BDT ${totalNetProfit.toLocaleString()}`, pageWidth - 17, y + 7.5, {
    ...totalOpts,
    align: 'right',
  });

  doc.save('product-performance-report.pdf');
}

export function downloadProductReportExcel(rows: ProductReportExportRow[]): void {
  const sheetRows: Record<string, string | number>[] = rows.map((r) => ({
    'Product Name': r.name,
    SKU: r.sku || '-',
    Size: r.size || '-',
    'Units Sold': r.units,
    Orders: r.ordersCount,
    'Cost (BDT)': r.totalCost,
    'Revenue (BDT)': r.revenue,
    'Net Profit (BDT)': r.netProfit,
  }));

  sheetRows.push({
    'Product Name': `Grand Total (${rows.length} products)`,
    SKU: '',
    Size: '',
    'Units Sold': rows.reduce((s, r) => s + r.units, 0),
    Orders: rows.reduce((s, r) => s + r.ordersCount, 0),
    'Cost (BDT)': rows.reduce((s, r) => s + r.totalCost, 0),
    'Revenue (BDT)': rows.reduce((s, r) => s + r.revenue, 0),
    'Net Profit (BDT)': rows.reduce((s, r) => s + r.netProfit, 0),
  });

  const worksheet = XLSX.utils.json_to_sheet(sheetRows);
  worksheet['!cols'] = [
    { wch: 30 },
    { wch: 15 },
    { wch: 20 },
    { wch: 12 },
    { wch: 10 },
    { wch: 15 },
    { wch: 16 },
    { wch: 16 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Product Report');
  XLSX.writeFile(workbook, 'product-performance-report.xlsx');
}
