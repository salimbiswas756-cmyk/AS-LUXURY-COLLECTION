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
  deliveredCount: number;
  failedCount: number;
  successRate: number;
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

  let deliveredCount = 0;
  let failedCount = 0;
  priorOrders.forEach((o) => {
    if (o.status === 'received' || o.courierStatus === 'delivered') {
      deliveredCount += 1;
    } else if (
      o.status === 'return' ||
      o.status === 'cancelled' ||
      o.courierStatus === 'cancelled'
    ) {
      failedCount += 1;
    }
  });

  let successRate = 100;
  if (
    typeof options?.explicitRateOverride === 'number' &&
    !Number.isNaN(options.explicitRateOverride)
  ) {
    successRate = Math.max(0, Math.min(100, Math.round(options.explicitRateOverride)));
  } else if (priorOrders.length > 0) {
    const completed = deliveredCount + failedCount;
    if (completed > 0) {
      const outcomeRate = Math.round((deliveredCount / completed) * 100);
      // If there are failed orders and no deliveries yet, anchor safely using historical baseline if lower
      const latestStored = priorOrders[0].customerSuccessRate;
      successRate =
        deliveredCount === 0 && latestStored > 0 && latestStored <= holdCutoff
          ? latestStored
          : outcomeRate;
    } else {
      successRate = priorOrders[0].customerSuccessRate ?? 92;
    }
  }

  const gradeInfo = classifyCustomerGrade(successRate, holdCutoff);
  const shouldAutoHold = autoHoldEnabled && gradeInfo.grade === 'C';
  const shouldSignal =
    gradeInfo.grade === 'C' || (signalGradeB && gradeInfo.grade === 'B');

  const reasonBn =
    gradeInfo.grade === 'C'
      ? `Auto-Hold (Grade C · Risk/Fraud): ডেলিভারি রেশিও ${successRate}% (≤ ${holdCutoff}%)`
      : gradeInfo.grade === 'B'
      ? `Signal (Grade B): ডেলিভারি রেশিও ${successRate}% — কল করে কনফার্ম করুন`
      : `Verified (Grade A): ভালো কাস্টমার (${successRate}%)`;

  return {
    phoneNormalized: normalized,
    priorOrdersCount: priorOrders.length,
    deliveredCount,
    failedCount,
    successRate,
    gradeInfo,
    isNewCustomer: priorOrders.length === 0,
    shouldAutoHold,
    shouldSignal,
    reasonBn,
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
