import { PortalOrder } from '../portal/types';

export type CustomerGrade = 'A' | 'B' | 'C';

export interface CustomerGradeInfo {
  grade: CustomerGrade;
  riskLevel: 'low' | 'medium' | 'high';
  titleEn: string;
  titleBn: string;
  shortLabel: string;
  rangeLabel: string;
  actionHintBn: string;
  badgeClass: string;
  dotClass: string;
  barClass: string;
  cardClass: string;
}

export interface CustomerTrustEvaluation {
  phoneNormalized: string;
  priorOrdersCount: number;
  confirmedCount: number;
  deliveredCount: number;
  failedCount: number;
  successRate: number;
  courierRatioFraction: string;
  gradeInfo: CustomerGradeInfo;
  isNewCustomer: boolean;
  shouldAutoHold: boolean;
  shouldSignal: boolean;
  reasonBn: string;
}

export function normalizePhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('88') && digits.length >= 13) {
    return digits.slice(2);
  }
  return digits;
}

/**
 * Classifies a customer delivery success percentage into Grade A / B / C:
 * - Grade A (80% - 100%): Good customer, low risk
 * - Grade B (51% - 79%): Moderate customer, call/verify signal
 * - Grade C (0% - 50%, covers 30-50% & below): Risk / Fraud customer, auto-hold
 */
export function classifyCustomerGrade(
  successRate: number,
  autoHoldThresholdPct = 50
): CustomerGradeInfo {
  const clamped = Math.max(0, Math.min(100, Math.round(successRate)));
  const holdCutoff = Math.max(20, Math.min(75, Math.round(autoHoldThresholdPct)));

  if (clamped >= 80) {
    return {
      grade: 'A',
      riskLevel: 'low',
      titleEn: 'Grade A · Good Customer',
      titleBn: 'A গ্রেড · ভালো কাস্টমার',
      shortLabel: 'Grade A',
      rangeLabel: '80–100%',
      actionHintBn: 'নির্ভরযোগ্য কাস্টমার — দ্রুত কনফার্ম ও কুরিয়ার ডেলিভারি করা যাবে।',
      badgeClass:
        'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70',
      dotClass: 'bg-emerald-500',
      barClass: 'bg-emerald-500',
      cardClass:
        'bg-emerald-50/80 border-emerald-200 text-emerald-900 dark:bg-emerald-950/30 dark:border-emerald-800/60 dark:text-emerald-200',
    };
  }

  if (clamped > holdCutoff) {
    return {
      grade: 'B',
      riskLevel: 'medium',
      titleEn: 'Grade B · Moderate (Verify)',
      titleBn: 'B গ্রেড · মাঝারি (সিগন্যাল)',
      shortLabel: 'Grade B',
      rangeLabel: `${holdCutoff + 1}–79%`,
      actionHintBn: 'কল করে ঠিকানা ও অর্ডার যাচাই করে কনফার্ম করুন।',
      badgeClass:
        'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
      dotClass: 'bg-amber-500',
      barClass: 'bg-amber-500',
      cardClass:
        'bg-amber-50/80 border-amber-200 text-amber-900 dark:bg-amber-950/30 dark:border-amber-800/60 dark:text-amber-200',
    };
  }

  return {
    grade: 'C',
    riskLevel: 'high',
    titleEn: 'Grade C · Risk / Fraud',
    titleBn: 'C গ্রেড · রিস্ক / ফ্রড',
    shortLabel: 'Grade C · Risk',
    rangeLabel: `0–${holdCutoff}%`,
    actionHintBn:
      'অটো-হোল্ড সতর্কতা! কাস্টমারকে কল করে যাচাই ও কনফার্ম করার আগে কুরিয়ারে পাঠানো যাবে না।',
    badgeClass:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70',
    dotClass: 'bg-rose-500',
    barClass: 'bg-rose-500',
    cardClass:
      'bg-rose-50/90 border-rose-300 text-rose-900 dark:bg-rose-950/40 dark:border-rose-800/70 dark:text-rose-200',
  };
}

export function evaluateCustomerTrustFromOrders(
  orders: PortalOrder[],
  phone: string,
  options?: {
    explicitRateOverride?: number;
    explicitCountsOverride?: { total: number; delivered: number; failed?: number };
    autoHoldBelowPct?: number;
    autoHoldEnabled?: boolean;
    signalGradeB?: boolean;
  }
): CustomerTrustEvaluation {
  const holdCutoff = options?.autoHoldBelowPct ?? 50;
  const autoHoldEnabled = options?.autoHoldEnabled ?? true;
  const signalGradeB = options?.signalGradeB ?? true;
  const normalized = normalizePhoneDigits(phone);

  const priorOrders = normalized
    ? orders.filter((o) => normalizePhoneDigits(o.customerPhone) === normalized)
    : [];

  let localDelivered = 0;
  let localConfirmed = 0;
  let localFailed = 0;
  priorOrders.forEach((o) => {
    if (o.status === 'received' || o.courierStatus === 'delivered') {
      localDelivered += 1;
      localConfirmed += 1;
    } else if (o.status === 'confirmed' || o.status === 'sent') {
      localConfirmed += 1;
    } else if (
      o.status === 'return' ||
      o.status === 'cancelled' ||
      o.courierStatus === 'cancelled'
    ) {
      localFailed += 1;
    }
  });

  const historicalCount = priorOrders[0]?.customerPriorOrders || 0;
  const hasExplicitCounts = Boolean(options?.explicitCountsOverride);
  const hasExplicitRate =
    typeof options?.explicitRateOverride === 'number' &&
    !Number.isNaN(options.explicitRateOverride);

  let priorOrdersCount = Math.max(priorOrders.length, historicalCount);
  let deliveredCount = localDelivered;
  let confirmedCount = localConfirmed;
  let failedCount = localFailed;
  let successRate = 100;

  if (options?.explicitCountsOverride) {
    priorOrdersCount = Math.max(0, options.explicitCountsOverride.total);
    deliveredCount = Math.max(0, Math.min(priorOrdersCount, options.explicitCountsOverride.delivered));
    failedCount =
      typeof options.explicitCountsOverride.failed === 'number'
        ? options.explicitCountsOverride.failed
        : Math.max(0, priorOrdersCount - deliveredCount);
    confirmedCount = deliveredCount;
    successRate =
      priorOrdersCount > 0 ? Math.round((deliveredCount / priorOrdersCount) * 100) : 100;
  } else if (hasExplicitRate) {
    successRate = Math.max(0, Math.min(100, Math.round(options!.explicitRateOverride!)));
    if (priorOrdersCount === 0) {
      priorOrdersCount = 10;
    }
    deliveredCount = Math.round((priorOrdersCount * successRate) / 100);
    failedCount = Math.max(0, priorOrdersCount - deliveredCount);
    confirmedCount = deliveredCount;
  } else if (priorOrders.length > 0) {
    const completed = localDelivered + localFailed;
    if (completed > 0 && priorOrders.length >= historicalCount) {
      successRate = Math.round((localDelivered / completed) * 100);
    } else if (completed > 0) {
      const outcomeRate = Math.round((localDelivered / completed) * 100);
      const latestStored = priorOrders[0].customerSuccessRate;
      successRate =
        localDelivered === 0 && latestStored > 0 && latestStored <= holdCutoff
          ? latestStored
          : latestStored || outcomeRate;
    } else {
      successRate = priorOrders[0].customerSuccessRate ?? 100;
    }

    // Reconcile historical seed prior count with local orders so ratio e.g. 10/8 stays accurate
    if (historicalCount > priorOrders.length) {
      priorOrdersCount = historicalCount;
      deliveredCount = Math.min(
        priorOrdersCount,
        Math.max(localDelivered, Math.round((priorOrdersCount * successRate) / 100))
      );
      failedCount = Math.max(localFailed, priorOrdersCount - deliveredCount);
      confirmedCount = Math.max(localConfirmed, deliveredCount);
    }
  }

  const isNewCustomer = !hasExplicitCounts && !hasExplicitRate && priorOrders.length === 0;
  const courierRatioFraction = isNewCustomer
    ? 'New'
    : `${priorOrdersCount}/${deliveredCount}`;

  const gradeInfo = classifyCustomerGrade(successRate, holdCutoff);
  const shouldAutoHold = autoHoldEnabled && !isNewCustomer && gradeInfo.grade === 'C';
  const shouldSignal =
    !isNewCustomer && (gradeInfo.grade === 'C' || (signalGradeB && gradeInfo.grade === 'B'));

  const reasonBn = isNewCustomer
    ? 'New Customer · নতুন কাস্টমার (পূর্বে কোনো অর্ডার নেই)'
    : gradeInfo.grade === 'C'
    ? `Auto-Hold (${courierRatioFraction} · ${successRate}%): ডেলিভারি কম / রিটার্ন ঝুঁকি`
    : gradeInfo.grade === 'B'
    ? `Signal (${courierRatioFraction} · ${successRate}%): কল করে কনফার্ম করুন`
    : `Verified (${courierRatioFraction} · ${successRate}%): ভালো কাস্টমার`;

  return {
    phoneNormalized: normalized,
    priorOrdersCount,
    confirmedCount,
    deliveredCount,
    failedCount,
    successRate,
    courierRatioFraction,
    gradeInfo,
    isNewCustomer,
    shouldAutoHold,
    shouldSignal,
    reasonBn,
  };
}

export interface OrderCourierRatioSummary {
  isNew: boolean;
  total: number;
  delivered: number;
  returnedOrCancelled: number;
  fractionLabel: string;
}

export function formatOrderCourierRatio(
  orders: PortalOrder[],
  order: PortalOrder
): OrderCourierRatioSummary {
  const norm = normalizePhoneDigits(order.customerPhone);
  const samePhone = norm
    ? orders.filter((o) => normalizePhoneDigits(o.customerPhone) === norm)
    : [order];

  let localDelivered = 0;
  let localFailed = 0;
  samePhone.forEach((o) => {
    if (o.status === 'received' || o.courierStatus === 'delivered') {
      localDelivered += 1;
    } else if (
      o.status === 'return' ||
      o.status === 'cancelled' ||
      o.courierStatus === 'cancelled'
    ) {
      localFailed += 1;
    }
  });

  const total = Math.max(samePhone.length, order.customerPriorOrders || 0);
  const isNew =
    samePhone.length <= 1 &&
    (order.customerPriorOrders === 0 ||
      (order.customerPriorOrders === 1 && localDelivered === 0 && localFailed === 0));

  if (isNew) {
    return {
      isNew: true,
      total: samePhone.length,
      delivered: localDelivered,
      returnedOrCancelled: localFailed,
      fractionLabel: 'New',
    };
  }

  let delivered = localDelivered;
  let returnedOrCancelled = localFailed;
  if (total > samePhone.length) {
    delivered = Math.min(
      total,
      Math.max(localDelivered, Math.round((total * order.customerSuccessRate) / 100))
    );
    returnedOrCancelled = Math.max(localFailed, total - delivered);
  }

  return {
    isNew: false,
    total,
    delivered,
    returnedOrCancelled,
    fractionLabel: `${total}/${delivered}`,
  };
}

export function isOrderDeliveryBlocked(
  order: PortalOrder,
  requireConfirmBeforeDelivery = true
): boolean {
  if (order.status === 'hold') return true;
  if (order.riskLevel === 'high' && !order.riskVerified) return true;
  if (
    requireConfirmBeforeDelivery &&
    order.riskLevel === 'medium' &&
    !order.riskVerified &&
    order.status !== 'confirmed' &&
    order.status !== 'sent' &&
    order.status !== 'received'
  ) {
    return true;
  }
  return false;
}
