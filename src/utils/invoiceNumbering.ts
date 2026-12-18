import { BillingInvoiceRecord, PortalOrder } from '../portal/types';

export function getInvoiceYear(date: Date = new Date()): number {
  return date.getFullYear();
}

export function formatAsInvoiceNumber(
  seq: number,
  year: number = getInvoiceYear()
): string {
  const padded = String(Math.max(1, seq)).padStart(3, '0');
  return `AS-${padded}-${year}`;
}

export function getNextAsInvoiceNumber(
  existingNumbers: Array<string | undefined | null>,
  year: number = getInvoiceYear()
): string {
  const pattern = new RegExp(`^AS-(\\d+)-${year}$`, 'i');
  let maxSeq = 0;

  for (const raw of existingNumbers) {
    if (!raw) continue;
    const trimmed = raw.trim().replace(/^#/, '');
    const match = trimmed.match(pattern);
    if (match) {
      const parsed = parseInt(match[1], 10);
      if (Number.isFinite(parsed) && parsed > maxSeq) {
        maxSeq = parsed;
      }
    }
  }

  return formatAsInvoiceNumber(maxSeq + 1, year);
}

const CONFIRMED_BILLABLE_STATUSES = new Set([
  'confirmed',
  'waiting',
  'sent',
  'received',
]);

export function isOrderConfirmedForBilling(order: PortalOrder): boolean {
  return (
    CONFIRMED_BILLABLE_STATUSES.has(order.status) ||
    order.courierStatus === 'delivered'
  );
}

export function buildOrderBillingInvoice(order: PortalOrder): BillingInvoiceRecord {
  const dt = new Date(order.confirmedAt || order.createdAt || Date.now());
  const dateLabel = dt.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
  const itemsSummary = order.items
    .map(
      (it) =>
        `${it.productName}${it.variant ? ` (${it.variant})` : ''} ×${it.quantity}`
    )
    .join(', ');

  const mappedStatus =
    order.status === 'received' || order.courierStatus === 'delivered'
      ? 'Paid'
      : order.status === 'cancelled'
      ? 'Cancelled'
      : order.status === 'return'
      ? 'Returned'
      : 'Confirmed';

  return {
    id: order.orderNumber,
    date: dateLabel,
    period: itemsSummary || 'Order Invoice',
    amountBDT: order.codAmountBDT,
    status: mappedStatus,
    paymentMethod: `COD · ${order.source}`,
    invoiceType: 'order',
    orderId: order.id,
    orderNumber: order.orderNumber,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    customerAddress: order.address,
    itemsSummary,
    deliveryChargeBDT: order.deliveryChargeBDT,
    discountBDT: order.discountBDT,
    source: order.source,
  };
}

export function syncOrderIntoBillingInvoices(
  existingInvoices: BillingInvoiceRecord[],
  updatedOrder: PortalOrder
): BillingInvoiceRecord[] {
  const matchIdx = existingInvoices.findIndex(
    (inv) =>
      (inv.orderId && inv.orderId === updatedOrder.id) ||
      inv.id === updatedOrder.orderNumber ||
      (inv.orderNumber && inv.orderNumber === updatedOrder.orderNumber)
  );

  const shouldHaveInvoice =
    isOrderConfirmedForBilling(updatedOrder) || matchIdx >= 0;

  if (!shouldHaveInvoice) {
    return existingInvoices;
  }

  const nextRecord = buildOrderBillingInvoice(updatedOrder);
  if (matchIdx >= 0) {
    return existingInvoices.map((inv, idx) =>
      idx === matchIdx ? { ...inv, ...nextRecord } : inv
    );
  }
  return [nextRecord, ...existingInvoices];
}

export function syncManyOrdersIntoBillingInvoices(
  existingInvoices: BillingInvoiceRecord[],
  orders: PortalOrder[]
): BillingInvoiceRecord[] {
  let next = [...existingInvoices];
  for (const order of orders) {
    next = syncOrderIntoBillingInvoices(next, order);
  }
  return next;
}

export function removeOrdersFromBillingInvoices(
  existingInvoices: BillingInvoiceRecord[],
  ordersToRemove: PortalOrder[]
): BillingInvoiceRecord[] {
  if (ordersToRemove.length === 0) return existingInvoices;
  const orderIds = new Set(ordersToRemove.map((o) => o.id));
  const orderNos = new Set(ordersToRemove.map((o) => o.orderNumber));
  return existingInvoices.filter(
    (inv) =>
      !(inv.orderId && orderIds.has(inv.orderId)) &&
      !(inv.invoiceType === 'order' && orderNos.has(inv.id))
  );
}
