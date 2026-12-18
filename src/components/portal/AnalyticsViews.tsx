import React, { useMemo, useState } from 'react';
import {
  Filter,
  Download,
  ArrowLeft,
  Search,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Printer,
  Edit3,
  Check,
  AlertTriangle,
  FileText,
  FileSpreadsheet,
  X,
  PackagePlus,
  Trash2,
  Eye,
  ArrowDownLeft,
  ArrowUpRight,
  MapPin,
} from 'lucide-react';
import { usePortalStore } from '../../portal/usePortalStore';
import { BANGLADESH_DIVISIONS } from '../../portal/seedData';
import {
  BANGLADESH_DISTRICTS,
  DIVISION_BN_LABELS,
  getDistrictInfo,
} from '../../portal/bdLocations';
import {
  BangladeshDivision,
  PortalOrder,
  PortalPageId,
  PortalProduct,
  StockMovementReason,
  StockMovementType,
} from '../../portal/types';
import {
  DatePreset,
  DateRangePicker,
  formatShortRange,
  getPresetRange,
  toYmd,
} from './DateRangePicker';
import { classifyCustomerGrade } from '../../utils/customerRisk';
import { BangladeshMapSvg } from './BangladeshMapSvg';
import { StockInOutModal } from './StockInOutModal';
import {
  StockLedgerDateFilter,
  StockLedgerDateFilterValue,
  matchesStockLedgerDateFilter,
} from './StockLedgerDateFilter';
import {
  downloadProductReportPdf,
  downloadProductReportExcel,
} from '../../utils/invoiceExport';

interface AnalyticsFilters {
  period: DatePreset;
  startDate: string;
  endDate: string;
  compare: 'Off' | 'Prev' | 'Last yr';
  moderatorId: string;
  source: string;
  courier: string;
}

function createDefaultFilters(
  preset: Exclude<DatePreset, 'Custom range'> = 'This month',
  compare: 'Off' | 'Prev' | 'Last yr' = 'Prev'
): AnalyticsFilters {
  const { startDate, endDate } = getPresetRange(preset);
  return {
    period: preset,
    startDate,
    endDate,
    compare,
    moderatorId: 'all',
    source: 'all',
    courier: 'all',
  };
}

function useFilteredOrders(filters: AnalyticsFilters): PortalOrder[] {
  const { state } = usePortalStore();
  return useMemo(() => {
    return state.orders.filter((o) => {
      if (filters.period !== 'Lifetime') {
        const orderYmd = toYmd(new Date(o.createdAt));
        if (filters.startDate && orderYmd < filters.startDate) return false;
        if (filters.endDate && orderYmd > filters.endDate) return false;
      }
      if (filters.moderatorId !== 'all' && o.moderatorId !== filters.moderatorId) return false;
      if (filters.source !== 'all' && o.source !== filters.source) return false;
      if (filters.courier !== 'all' && o.courier !== filters.courier) return false;
      return true;
    });
  }, [state.orders, filters]);
}

const AnalyticsHeaderBar: React.FC<{
  filters: AnalyticsFilters;
  setFilters: React.Dispatch<React.SetStateAction<AnalyticsFilters>>;
  onExportCsv: () => void;
}> = ({ filters, setFilters, onExportCsv }) => {
  const { state } = usePortalStore();
  const [showMore, setShowMore] = useState(false);

  return (
    <div className="mb-5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <DateRangePicker
            value={{
              period: filters.period,
              startDate: filters.startDate,
              endDate: filters.endDate,
            }}
            onChange={(range) =>
              setFilters((f) => ({
                ...f,
                period: range.period,
                startDate: range.startDate,
                endDate: range.endDate,
              }))
            }
          />

          <div className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
            <span className="text-slate-400 px-1.5">Compare</span>
            {(['Off', 'Prev', 'Last yr'] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setFilters((f) => ({ ...f, compare: c }))}
                className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                  filters.compare === c
                    ? 'bg-[#EA580C] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowMore((p) => !p)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
              showMore
                ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            <Filter className="w-3.5 h-3.5" /> More filters
          </button>
        </div>

        <button
          type="button"
          onClick={onExportCsv}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" /> Export
        </button>
      </div>

      {showMore && (
        <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-3 text-xs">
          <select
            value={filters.moderatorId}
            onChange={(e) => setFilters((f) => ({ ...f, moderatorId: e.target.value }))}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
          >
            <option value="all">All Moderators</option>
            {state.moderators.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
          <select
            value={filters.source}
            onChange={(e) => setFilters((f) => ({ ...f, source: e.target.value }))}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
          >
            <option value="all">All Sources</option>
            {['Messenger', 'Facebook', 'Instagram', 'TikTok', 'Phone call', 'Website', 'Landing Page'].map(
              (s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              )
            )}
          </select>
          <select
            value={filters.courier}
            onChange={(e) => setFilters((f) => ({ ...f, courier: e.target.value }))}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
          >
            <option value="all">All Couriers</option>
            {state.couriers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.id}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
};

// ==================== 1. ANALYTICS OVERVIEW ====================
export const OverviewAnalyticsView: React.FC = () => {
  const { showToast } = usePortalStore();
  const [filters, setFilters] = useState<AnalyticsFilters>(() =>
    createDefaultFilters('This month', 'Prev')
  );
  const orders = useFilteredOrders(filters);

  const stats = useMemo(() => {
    const total = orders.length;
    const confirmed = orders.filter((o) =>
      ['confirmed', 'sent', 'received', 'return'].includes(o.status)
    ).length;
    const sent = orders.filter((o) => ['sent', 'received', 'return'].includes(o.status)).length;
    const delivered = orders.filter((o) => o.status === 'received' || o.courierStatus === 'delivered').length;
    const cancelled = orders.filter((o) => o.status === 'cancelled').length;
    const returned = orders.filter((o) => o.status === 'return').length;
    const totalCod = orders.reduce((s, o) => s + o.codAmountBDT, 0);
    const collected = orders
      .filter((o) => o.status === 'received' || o.courierStatus === 'delivered')
      .reduce((s, o) => s + o.codAmountBDT, 0);
    const deliveryRate = sent > 0 ? Math.round((delivered / sent) * 100) : 0;
    const newCustomers = new Set(orders.map((o) => o.customerPhone)).size;

    const todayStr = toYmd(new Date());
    const endDt = filters.endDate ? new Date(`${filters.endDate}T00:00:00`) : new Date();
    const startDt = filters.startDate
      ? new Date(`${filters.startDate}T00:00:00`)
      : new Date(endDt.getTime() - 13 * 86400000);
    const spanDays = Math.max(
      1,
      Math.min(31, Math.round((endDt.getTime() - startDt.getTime()) / 86400000) + 1)
    );
    const chartStart = new Date(endDt.getTime() - (spanDays - 1) * 86400000);

    const daily: { label: string; placed: number; confirmed: number; isToday: boolean }[] = [];
    for (let i = 0; i < spanDays; i++) {
      const d = new Date(chartStart.getTime() + i * 86400000);
      const ymd = toYmd(d);
      const dayOrders = orders.filter((o) => toYmd(new Date(o.createdAt)) === ymd);
      daily.push({
        label: String(d.getDate()),
        placed: dayOrders.length,
        confirmed: dayOrders.filter((o) => o.status !== 'placed' && o.status !== 'cancelled').length,
        isToday: ymd === todayStr,
      });
    }

    return {
      total,
      confirmed,
      sent,
      delivered,
      cancelled,
      returned,
      totalCod,
      collected,
      deliveryRate,
      newCustomers,
      daily,
    };
  }, [orders, filters.startDate, filters.endDate]);

  const kpis = [
    { label: 'Total orders', value: stats.total, bg: 'from-[#F43F5E] to-[#E11D48]' },
    { label: 'Confirmed', value: stats.confirmed, bg: 'from-[#059669] to-[#047857]' },
    { label: 'Sent', value: stats.sent, bg: 'from-[#D97706] to-[#B45309]' },
    { label: 'Delivered', value: stats.delivered, bg: 'from-[#0891B2] to-[#0E7490]' },
    { label: 'Cancelled', value: stats.cancelled, bg: 'from-[#EF4444] to-[#DC2626]' },
    { label: 'Returned', value: stats.returned, bg: 'from-[#E11D48] to-[#BE123C]' },
    { label: 'Total COD', value: `৳${stats.totalCod.toLocaleString()}`, bg: 'from-[#2563EB] to-[#1D4ED8]' },
    {
      label: 'Collected from delivery',
      value: `৳${stats.collected.toLocaleString()}`,
      bg: 'from-[#0D9488] to-[#0F766E]',
    },
    { label: 'Delivery rate', value: `${stats.deliveryRate}%`, bg: 'from-[#EA580C] to-[#C2410C]' },
    { label: 'New customers', value: stats.newCustomers, bg: 'from-[#F97316] to-[#EA580C]' },
  ];

  const maxBar = Math.max(1, ...stats.daily.map((d) => d.placed));

  return (
    <div>
      <AnalyticsHeaderBar
        filters={filters}
        setFilters={setFilters}
        onExportCsv={() => showToast(`Exported overview summary (${stats.total} orders).`)}
      />

      <div className="mb-4">
        <h2 className="text-xl font-bold">Your business at a glance</h2>
        <p className="text-xs text-slate-500">
          {filters.period} ·{' '}
          {filters.period === 'Lifetime'
            ? 'All time'
            : formatShortRange(filters.startDate, filters.endDate)}{' '}
          {filters.compare !== 'Off' ? `· vs ${filters.compare}` : ''}
        </p>
      </div>

      {/* 10 Gradient KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 mb-5">
        {kpis.map((k) => (
          <div
            key={k.label}
            className={`rounded-2xl p-4 text-white bg-gradient-to-br ${k.bg} shadow-xs`}
          >
            <p className="text-xs font-semibold opacity-90">{k.label}</p>
            <p className="text-2xl font-extrabold mt-2 tabular-nums">{k.value}</p>
          </div>
        ))}
      </div>

      {/* Order Funnel + Orders by Day */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-3.5">
          <div>
            <h3 className="text-sm font-bold">Order funnel</h3>
            <p className="text-xs text-slate-500">
              Placed → Confirmed → Sent → Delivered — where you lose the most orders
            </p>
          </div>

          {[
            { label: 'Placed', count: stats.total, color: 'bg-blue-600' },
            { label: 'Confirmed', count: stats.confirmed, color: 'bg-emerald-600' },
            { label: 'Sent', count: stats.sent, color: 'bg-violet-600' },
            { label: 'Delivered', count: stats.delivered, color: 'bg-teal-600' },
          ].map((step) => {
            const pct = stats.total > 0 ? Math.round((step.count / stats.total) * 100) : 0;
            return (
              <div key={step.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>{step.label}</span>
                  <span className="tabular-nums">
                    {step.count} <span className="text-slate-400 ml-2">{pct}%</span>
                  </span>
                </div>
                <div className="h-7 rounded-xl bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full ${step.color} rounded-xl transition-all`}
                    style={{ width: `${Math.max(4, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold">Orders by day</h3>
            <p className="text-xs text-slate-500 mb-4">Placed vs confirmed per day · today highlighted</p>
          </div>

          <div className="h-52 flex items-end gap-1.5 pt-4 border-b border-slate-100 dark:border-slate-800 pb-2">
            {stats.daily.map((d, i) => (
              <div key={i} className="flex-1 flex flex-col items-center justify-end h-full gap-1">
                <div className="w-full flex items-end justify-center gap-0.5 h-full">
                  <div
                    title={`Placed: ${d.placed}`}
                    className={`w-2.5 rounded-t ${
                      d.isToday ? 'bg-amber-500' : 'bg-blue-600'
                    }`}
                    style={{ height: `${Math.max(6, (d.placed / maxBar) * 100)}%` }}
                  />
                  <div
                    title={`Confirmed: ${d.confirmed}`}
                    className="w-2.5 rounded-t bg-emerald-500"
                    style={{ height: `${Math.max(4, (d.confirmed / maxBar) * 100)}%` }}
                  />
                </div>
                <span
                  className={`text-[10px] tabular-nums ${
                    d.isToday ? 'font-bold text-amber-600' : 'text-slate-400'
                  }`}
                >
                  {d.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

type SalesMetricType = 'Orders' | 'Money (COD)' | 'Confirmed' | 'Delivered' | 'Cancelled' | 'All';

const SALES_METRIC_THEMES: Record<
  SalesMetricType,
  {
    pillActive: string;
    dot: string;
    bar: string;
    todayBar: string;
    avgLine: string;
    totalCard: string;
    totalText: string;
  }
> = {
  Orders: {
    pillActive: 'bg-blue-600 text-white shadow-xs',
    dot: 'bg-blue-600',
    bar: 'bg-blue-600',
    todayBar: 'bg-amber-500',
    avgLine: 'border-blue-400/80',
    totalCard: 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-200/80 dark:border-blue-900/50',
    totalText: 'text-blue-700 dark:text-blue-300',
  },
  'Money (COD)': {
    pillActive: 'bg-violet-600 text-white shadow-xs',
    dot: 'bg-violet-600',
    bar: 'bg-violet-600',
    todayBar: 'bg-amber-500',
    avgLine: 'border-violet-400/80',
    totalCard: 'bg-violet-50/70 dark:bg-violet-950/30 border-violet-200/80 dark:border-violet-900/50',
    totalText: 'text-violet-700 dark:text-violet-300',
  },
  Confirmed: {
    pillActive: 'bg-emerald-600 text-white shadow-xs',
    dot: 'bg-emerald-600',
    bar: 'bg-emerald-600',
    todayBar: 'bg-amber-500',
    avgLine: 'border-emerald-400/80',
    totalCard: 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200/80 dark:border-emerald-900/50',
    totalText: 'text-emerald-700 dark:text-emerald-300',
  },
  Delivered: {
    pillActive: 'bg-cyan-600 text-white shadow-xs',
    dot: 'bg-cyan-600',
    bar: 'bg-cyan-600',
    todayBar: 'bg-amber-500',
    avgLine: 'border-cyan-400/80',
    totalCard: 'bg-cyan-50/70 dark:bg-cyan-950/30 border-cyan-200/80 dark:border-cyan-900/50',
    totalText: 'text-cyan-700 dark:text-cyan-300',
  },
  Cancelled: {
    pillActive: 'bg-rose-600 text-white shadow-xs',
    dot: 'bg-rose-600',
    bar: 'bg-rose-600',
    todayBar: 'bg-amber-500',
    avgLine: 'border-rose-400/80',
    totalCard: 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200/80 dark:border-rose-900/50',
    totalText: 'text-rose-700 dark:text-rose-300',
  },
  All: {
    pillActive: 'bg-slate-900 dark:bg-[#EA580C] text-white shadow-xs',
    dot: 'bg-gradient-to-tr from-blue-600 via-emerald-500 to-rose-500',
    bar: 'bg-indigo-600',
    todayBar: 'bg-amber-500',
    avgLine: 'border-slate-400/80',
    totalCard: 'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-200/80 dark:border-indigo-900/50',
    totalText: 'text-indigo-700 dark:text-indigo-300',
  },
};

// ==================== 2. SALES TREND ====================
export const SalesTrendView: React.FC = () => {
  const { showToast } = usePortalStore();
  const [filters, setFilters] = useState<AnalyticsFilters>(() =>
    createDefaultFilters('This month', 'Prev')
  );
  const [subTab, setSubTab] = useState<'Daily (30 days)' | 'Monthly' | 'Month vs month' | 'Lifetime growth' | 'Heatmap'>('Daily (30 days)');
  const [metric, setMetric] = useState<SalesMetricType>('Orders');
  const orders = useFilteredOrders(filters);
  const activeTheme = SALES_METRIC_THEMES[metric];

  const days30 = useMemo(() => {
    const arr: {
      dateLabel: string;
      isWeekend: boolean;
      isToday: boolean;
      value: number;
      ordersCount: number;
      codAmount: number;
      confirmedCount: number;
      deliveredCount: number;
      cancelledCount: number;
    }[] = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const ymd = toYmd(d);
      const dayOfWeek = d.getDay(); // 5=Fri, 6=Sat
      const dayOrders = orders.filter((o) => toYmd(new Date(o.createdAt)) === ymd);
      const ordersCount = dayOrders.length;
      const codAmount = dayOrders.reduce((s, o) => s + o.codAmountBDT, 0);
      const confirmedCount = dayOrders.filter((o) =>
        ['confirmed', 'sent', 'received'].includes(o.status)
      ).length;
      const deliveredCount = dayOrders.filter(
        (o) => o.status === 'received' || o.courierStatus === 'delivered'
      ).length;
      const cancelledCount = dayOrders.filter((o) => o.status === 'cancelled').length;

      let val = ordersCount;
      if (metric === 'Money (COD)') val = codAmount;
      if (metric === 'Confirmed') val = confirmedCount;
      if (metric === 'Delivered') val = deliveredCount;
      if (metric === 'Cancelled') val = cancelledCount;
      if (metric === 'All')
        val = Math.max(ordersCount, confirmedCount, deliveredCount, cancelledCount);

      arr.push({
        dateLabel: String(d.getDate()),
        isWeekend: dayOfWeek === 5 || dayOfWeek === 6,
        isToday: i === 0,
        value: val,
        ordersCount,
        codAmount,
        confirmedCount,
        deliveredCount,
        cancelledCount,
      });
    }
    return arr;
  }, [orders, metric]);

  const total30 = days30.reduce((s, d) => s + d.value, 0);
  const avg30 = total30 / 30;
  const maxVal = Math.max(1, ...days30.map((d) => d.value));
  const bestDay = days30.reduce((a, b) => (b.value > a.value ? b : a), days30[0]);
  const avgBottomPct = Math.min(85, Math.max(4, (avg30 / maxVal) * 85));

  const allTotals = useMemo(
    () => ({
      orders: days30.reduce((s, d) => s + d.ordersCount, 0),
      cod: days30.reduce((s, d) => s + d.codAmount, 0),
      confirmed: days30.reduce((s, d) => s + d.confirmedCount, 0),
      delivered: days30.reduce((s, d) => s + d.deliveredCount, 0),
      cancelled: days30.reduce((s, d) => s + d.cancelledCount, 0),
    }),
    [days30]
  );

  return (
    <div>
      <AnalyticsHeaderBar
        filters={filters}
        setFilters={setFilters}
        onExportCsv={() => showToast('Exported 30-day sales trend CSV.')}
      />

      <div className="flex flex-wrap gap-1.5 mb-4">
        {(['Daily (30 days)', 'Monthly', 'Month vs month', 'Lifetime growth', 'Heatmap'] as const).map(
          (t) => (
            <button
              key={t}
              type="button"
              onClick={() => setSubTab(t)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                subTab === t
                  ? 'bg-[#EA580C] text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {t}
            </button>
          )
        )}
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${activeTheme.dot}`} />
              <span>Last 30 days · {metric}</span>
            </h3>
            <p className="text-xs text-slate-500">
              Each bar is one day · shaded = Fri/Sat · dashed = average · today highlighted
            </p>
          </div>
          <div className="flex flex-wrap gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            {(['Orders', 'Money (COD)', 'Confirmed', 'Delivered', 'Cancelled', 'All'] as const).map(
              (m) => {
                const t = SALES_METRIC_THEMES[m];
                const active = metric === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMetric(m)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? t.pillActive
                        : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700/60'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${active ? 'bg-white' : t.dot}`} />
                    <span>{m}</span>
                  </button>
                );
              }
            )}
          </div>
        </div>

        {metric === 'All' && (
          <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-blue-600" /> Orders
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600" /> Confirmed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-cyan-600" /> Delivered
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-rose-600" /> Cancelled
            </span>
          </div>
        )}

        {/* 30-Day Shaded Weekend Bar Chart */}
        <div className="relative h-56 flex items-end gap-1 pt-6 pb-2 border-b border-slate-200 dark:border-slate-800">
          {metric !== 'All' && avg30 > 0 && (
            <div
              className={`pointer-events-none absolute left-0 right-0 border-t border-dashed ${activeTheme.avgLine} z-10`}
              style={{ bottom: `calc(${avgBottomPct}% + 22px)` }}
            />
          )}
          {days30.map((d, idx) => (
            <div
              key={idx}
              className={`flex-1 h-full flex flex-col items-center justify-end relative ${
                d.isWeekend ? 'bg-slate-100/70 dark:bg-slate-800/40 rounded-md' : ''
              }`}
            >
              {d.value === bestDay.value && d.value > 0 && (
                <span className="absolute -top-1 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[9px] font-bold whitespace-nowrap">
                  Best
                </span>
              )}
              {metric === 'All' ? (
                <div
                  title={`Day ${d.dateLabel}: Orders ${d.ordersCount} · COD ৳${d.codAmount.toLocaleString()} · Confirmed ${d.confirmedCount} · Delivered ${d.deliveredCount} · Cancelled ${d.cancelledCount}`}
                  className="w-full h-full flex items-end justify-center gap-[1px]"
                >
                  <div
                    className="w-1.5 rounded-t bg-blue-600 transition-all"
                    style={{
                      height: `${Math.max(d.ordersCount > 0 ? 10 : 2, (d.ordersCount / maxVal) * 85)}%`,
                    }}
                  />
                  <div
                    className="w-1.5 rounded-t bg-emerald-600 transition-all"
                    style={{
                      height: `${Math.max(d.confirmedCount > 0 ? 10 : 2, (d.confirmedCount / maxVal) * 85)}%`,
                    }}
                  />
                  <div
                    className="w-1.5 rounded-t bg-cyan-600 transition-all"
                    style={{
                      height: `${Math.max(d.deliveredCount > 0 ? 10 : 2, (d.deliveredCount / maxVal) * 85)}%`,
                    }}
                  />
                  <div
                    className="w-1.5 rounded-t bg-rose-600 transition-all"
                    style={{
                      height: `${Math.max(d.cancelledCount > 0 ? 10 : 2, (d.cancelledCount / maxVal) * 85)}%`,
                    }}
                  />
                </div>
              ) : (
                <div
                  title={`${d.dateLabel}: ${metric === 'Money (COD)' ? `৳${d.value.toLocaleString()}` : d.value}`}
                  className={`w-full max-w-[14px] rounded-t transition-all ${
                    d.isToday ? activeTheme.todayBar : activeTheme.bar
                  }`}
                  style={{ height: `${Math.max(d.value > 0 ? 10 : 2, (d.value / maxVal) * 85)}%` }}
                />
              )}
              <span
                className={`text-[9px] mt-1 tabular-nums ${
                  d.isToday ? 'font-bold text-amber-600' : 'text-slate-400'
                }`}
              >
                {d.dateLabel}
              </span>
            </div>
          ))}
        </div>

        {metric === 'All' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-2">
            <div className="p-3.5 rounded-xl border bg-blue-50/70 dark:bg-blue-950/30 border-blue-200/80 dark:border-blue-900/50">
              <p className="text-xs font-semibold text-blue-700 dark:text-blue-300">Orders</p>
              <p className="text-xl font-extrabold mt-1 tabular-nums text-blue-700 dark:text-blue-300">
                {allTotals.orders}
              </p>
            </div>
            <div className="p-3.5 rounded-xl border bg-violet-50/70 dark:bg-violet-950/30 border-violet-200/80 dark:border-violet-900/50">
              <p className="text-xs font-semibold text-violet-700 dark:text-violet-300">
                Money (COD)
              </p>
              <p className="text-xl font-extrabold mt-1 tabular-nums text-violet-700 dark:text-violet-300">
                ৳{allTotals.cod.toLocaleString()}
              </p>
            </div>
            <div className="p-3.5 rounded-xl border bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200/80 dark:border-emerald-900/50">
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                Confirmed
              </p>
              <p className="text-xl font-extrabold mt-1 tabular-nums text-emerald-700 dark:text-emerald-300">
                {allTotals.confirmed}
              </p>
            </div>
            <div className="p-3.5 rounded-xl border bg-cyan-50/70 dark:bg-cyan-950/30 border-cyan-200/80 dark:border-cyan-900/50">
              <p className="text-xs font-semibold text-cyan-700 dark:text-cyan-300">Delivered</p>
              <p className="text-xl font-extrabold mt-1 tabular-nums text-cyan-700 dark:text-cyan-300">
                {allTotals.delivered}
              </p>
            </div>
            <div className="p-3.5 rounded-xl border bg-rose-50/70 dark:bg-rose-950/30 border-rose-200/80 dark:border-rose-900/50">
              <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">Cancelled</p>
              <p className="text-xl font-extrabold mt-1 tabular-nums text-rose-700 dark:text-rose-300">
                {allTotals.cancelled}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
            <div className={`p-3.5 rounded-xl border ${activeTheme.totalCard}`}>
              <p className={`text-xs font-semibold ${activeTheme.totalText}`}>
                30-day total ({metric})
              </p>
              <p className={`text-xl font-extrabold mt-1 tabular-nums ${activeTheme.totalText}`}>
                {metric === 'Money (COD)' ? `৳${total30.toLocaleString()}` : total30}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700">
              <p className="text-xs text-slate-500">Daily average</p>
              <p className="text-xl font-extrabold mt-1 tabular-nums">
                {metric === 'Money (COD)' ? `৳${Math.round(avg30).toLocaleString()}` : avg30.toFixed(1)}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/50">
              <p className="text-xs text-amber-700 dark:text-amber-300 font-semibold">Best day</p>
              <p className="text-xl font-extrabold text-amber-700 dark:text-amber-300 mt-1 tabular-nums">
                {metric === 'Money (COD)' ? `৳${bestDay.value.toLocaleString()}` : bestDay.value}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700">
              <p className="text-xs text-slate-500">Peak day date</p>
              <p className="text-xl font-extrabold mt-1 tabular-nums">Day {bestDay.dateLabel}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ==================== 3. AREA MAP ====================
export const AreaMapView: React.FC = () => {
  const { showToast } = usePortalStore();
  const [filters, setFilters] = useState<AnalyticsFilters>(() =>
    createDefaultFilters('This month', 'Off')
  );
  const [areaSearch, setAreaSearch] = useState('');
  const [metric, setMetric] = useState<'Orders' | 'Customers' | 'Total COD' | 'Delivered' | 'Cancelled'>('Orders');
  const [selectedDiv, setSelectedDiv] = useState<BangladeshDivision | null>(null);
  const [selectedDistrict, setSelectedDistrict] = useState<string | null>(null);
  const [selectedThana, setSelectedThana] = useState<string | null>(null);
  const [breakdownTab, setBreakdownTab] = useState<'division' | 'district' | 'thana'>('district');
  const [showDistrictPins, setShowDistrictPins] = useState(true);
  const [zoom, setZoom] = useState(1);

  const orders = useFilteredOrders(filters);

  const divisionMetrics = useMemo(() => {
    const map: Record<
      BangladeshDivision,
      { orders: number; customers: number; cod: number; delivered: number; cancelled: number; bestCourier: string }
    > = {} as never;

    BANGLADESH_DIVISIONS.forEach((d) => {
      const list = orders.filter((o) => o.division === d.division);
      const courierCounts: Record<string, number> = {};
      list.forEach((o) => {
        if (o.courier) courierCounts[o.courier] = (courierCounts[o.courier] || 0) + 1;
      });
      const bestCourier =
        Object.entries(courierCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Steadfast';

      map[d.division] = {
        orders: list.length,
        customers: new Set(list.map((o) => o.customerPhone)).size,
        cod: list.reduce((s, o) => s + o.codAmountBDT, 0),
        delivered: list.filter((o) => o.status === 'received').length,
        cancelled: list.filter((o) => o.status === 'cancelled').length,
        bestCourier,
      };
    });
    return map;
  }, [orders]);

  const districtMetrics = useMemo(() => {
    const map: Record<
      string,
      {
        orders: number;
        customers: number;
        cod: number;
        delivered: number;
        cancelled: number;
        bestCourier: string;
        thanaCount: number;
      }
    > = {};

    BANGLADESH_DISTRICTS.forEach((dist) => {
      const distNorm = dist.name.toLowerCase();
      const list = orders.filter((o) => {
        const ordDist = (o.district || '').trim().toLowerCase();
        const canonical = getDistrictInfo(ordDist)?.name.toLowerCase();
        return ordDist === distNorm || canonical === distNorm;
      });
      const courierCounts: Record<string, number> = {};
      list.forEach((o) => {
        if (o.courier) courierCounts[o.courier] = (courierCounts[o.courier] || 0) + 1;
      });
      const bestCourier =
        Object.entries(courierCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Steadfast';

      map[dist.name] = {
        orders: list.length,
        customers: new Set(list.map((o) => o.customerPhone)).size,
        cod: list.reduce((s, o) => s + o.codAmountBDT, 0),
        delivered: list.filter((o) => o.status === 'received').length,
        cancelled: list.filter((o) => o.status === 'cancelled').length,
        bestCourier,
        thanaCount: dist.thanas.length,
      };
    });
    return map;
  }, [orders]);

  const availableDistricts = useMemo(() => {
    return selectedDiv
      ? BANGLADESH_DISTRICTS.filter((d) => d.division === selectedDiv)
      : BANGLADESH_DISTRICTS;
  }, [selectedDiv]);

  const activeDistrictObj = useMemo(
    () => (selectedDistrict ? getDistrictInfo(selectedDistrict) || null : null),
    [selectedDistrict]
  );

  const availableThanas = useMemo(() => {
    if (activeDistrictObj) {
      return activeDistrictObj.thanas.map((th) => ({
        ...th,
        district: activeDistrictObj.name,
        districtBn: activeDistrictObj.bn,
        division: activeDistrictObj.division,
      }));
    }
    return availableDistricts.flatMap((d) =>
      d.thanas.map((th) => ({
        ...th,
        district: d.name,
        districtBn: d.bn,
        division: d.division,
      }))
    );
  }, [activeDistrictObj, availableDistricts]);

  const thanaRows = useMemo(() => {
    const q = areaSearch.trim().toLowerCase();
    const rows = availableThanas
      .filter((th) => {
        if (!q) return true;
        return (
          th.name.toLowerCase().includes(q) ||
          th.bn.toLowerCase().includes(q) ||
          th.district.toLowerCase().includes(q) ||
          th.districtBn.toLowerCase().includes(q)
        );
      })
      .map((th) => {
        const list = orders.filter((o) => {
          const ordThana = (o.thana || '').trim().toLowerCase();
          const ordDist = getDistrictInfo(o.district || '')?.name || o.district;
          const matchesThana =
            ordThana === th.name.toLowerCase() || ordThana === th.bn.toLowerCase();
          if (!matchesThana) return false;
          if (selectedDistrict) {
            return ordDist.toLowerCase() === th.district.toLowerCase();
          }
          return true;
        });
        return {
          ...th,
          orders: list.length,
          customers: new Set(list.map((o) => o.customerPhone)).size,
          cod: list.reduce((s, o) => s + o.codAmountBDT, 0),
          delivered: list.filter((o) => o.status === 'received').length,
        };
      });

    return rows.sort((a, b) => b.orders - a.orders || b.cod - a.cod);
  }, [availableThanas, areaSearch, orders, selectedDistrict]);

  const districtRows = useMemo(() => {
    const q = areaSearch.trim().toLowerCase();
    return availableDistricts
      .filter((d) => {
        if (!q) return true;
        return (
          d.name.toLowerCase().includes(q) ||
          d.bn.toLowerCase().includes(q) ||
          d.division.toLowerCase().includes(q) ||
          d.thanas.some(
            (th) => th.name.toLowerCase().includes(q) || th.bn.toLowerCase().includes(q)
          )
        );
      })
      .map((d) => ({
        ...d,
        ...(districtMetrics[d.name] || {
          orders: 0,
          customers: 0,
          cod: 0,
          delivered: 0,
          cancelled: 0,
          bestCourier: 'Steadfast',
          thanaCount: d.thanas.length,
        }),
      }))
      .sort((a, b) => b.orders - a.orders || b.cod - a.cod);
  }, [availableDistricts, areaSearch, districtMetrics]);

  const activeScopeOrders = useMemo(() => {
    return orders.filter((o) => {
      if (selectedDiv && o.division !== selectedDiv) return false;
      if (selectedDistrict) {
        const ordDist = getDistrictInfo(o.district || '')?.name || o.district || '';
        if (ordDist.toLowerCase() !== selectedDistrict.toLowerCase()) return false;
      }
      if (selectedThana) {
        const thInfo = availableThanas.find(
          (th) => th.name.toLowerCase() === selectedThana.toLowerCase()
        );
        const ordTh = (o.thana || '').trim().toLowerCase();
        if (
          ordTh !== selectedThana.toLowerCase() &&
          (!thInfo || ordTh !== thInfo.bn.toLowerCase())
        ) {
          return false;
        }
      }
      return true;
    });
  }, [orders, selectedDiv, selectedDistrict, selectedThana, availableThanas]);

  const activeCod = activeScopeOrders.reduce((s, o) => s + o.codAmountBDT, 0);
  const activeDelivered = activeScopeOrders.filter((o) => o.status === 'received').length;
  const activeDelRate = activeScopeOrders.length
    ? Math.round((activeDelivered / activeScopeOrders.length) * 100)
    : 0;

  const activeBestCourier = useMemo(() => {
    const counts: Record<string, number> = {};
    activeScopeOrders.forEach((o) => {
      if (o.courier) counts[o.courier] = (counts[o.courier] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Steadfast';
  }, [activeScopeOrders]);

  const handleSelectDivision = (div: BangladeshDivision | null) => {
    setSelectedDiv(div);
    setSelectedDistrict(null);
    setSelectedThana(null);
    setBreakdownTab(div ? 'district' : 'division');
  };

  const handleSelectDistrict = (distName: string | null, div?: BangladeshDivision) => {
    if (!distName) {
      setSelectedDistrict(null);
      setSelectedThana(null);
      return;
    }
    const info = getDistrictInfo(distName);
    setSelectedDiv(div || info?.division || selectedDiv);
    setSelectedDistrict(info?.name || distName);
    setSelectedThana(null);
    setBreakdownTab('thana');
  };

  const handleSelectThana = (thanaName: string | null, distName?: string, div?: BangladeshDivision) => {
    if (!thanaName) {
      setSelectedThana(null);
      return;
    }
    if (distName) {
      const info = getDistrictInfo(distName);
      setSelectedDiv(div || info?.division || selectedDiv);
      setSelectedDistrict(info?.name || distName);
    }
    setSelectedThana(thanaName);
    setBreakdownTab('thana');
  };

  const handleResetLocation = () => {
    setSelectedDiv(null);
    setSelectedDistrict(null);
    setSelectedThana(null);
    setAreaSearch('');
    setBreakdownTab('district');
  };

  const handleExportAreaCsv = () => {
    const headers = [
      'Division',
      'District (জেলা)',
      'District BN',
      'Thanas Count',
      'Thanas List',
      'Orders',
      'Customers',
      'Delivered',
      'Delivery Rate %',
      'Total COD (BDT)',
      'Best Courier',
    ];
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const csvRows = districtRows.map((d) => {
      const delRate = d.orders ? Math.round((d.delivered / d.orders) * 100) : 0;
      return [
        esc(d.division),
        esc(d.name),
        esc(d.bn),
        d.thanas.length,
        esc(d.thanas.map((th) => `${th.name} (${th.bn})`).join('; ')),
        d.orders,
        d.customers,
        d.delivered,
        `${delRate}%`,
        d.cod,
        esc(d.bestCourier),
      ].join(',');
    });
    const csv = '\uFEFF' + [headers.join(','), ...csvRows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bangladesh-district-thana-area-report.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Exported 64 Districts & Thana Area Map CSV.');
  };

  return (
    <div className="space-y-5">
      <AnalyticsHeaderBar
        filters={filters}
        setFilters={setFilters}
        onExportCsv={handleExportAreaCsv}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Interactive SVG Map */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
          {/* Search + Cascading Division / জেলা / থানা Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="relative sm:col-span-5">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={areaSearch}
                onChange={(e) => {
                  const val = e.target.value;
                  setAreaSearch(val);
                  const q = val.trim().toLowerCase();
                  if (q.length >= 2) {
                    const distMatch = BANGLADESH_DISTRICTS.find(
                      (d) =>
                        d.name.toLowerCase().includes(q) || d.bn.toLowerCase().includes(q)
                    );
                    if (distMatch) {
                      setSelectedDiv(distMatch.division);
                      setSelectedDistrict(distMatch.name);
                      setSelectedThana(null);
                      setBreakdownTab('thana');
                      return;
                    }
                    const thanaDistMatch = BANGLADESH_DISTRICTS.find((d) =>
                      d.thanas.some(
                        (th) =>
                          th.name.toLowerCase().includes(q) || th.bn.toLowerCase().includes(q)
                      )
                    );
                    if (thanaDistMatch) {
                      const thHit = thanaDistMatch.thanas.find(
                        (th) =>
                          th.name.toLowerCase().includes(q) || th.bn.toLowerCase().includes(q)
                      );
                      setSelectedDiv(thanaDistMatch.division);
                      setSelectedDistrict(thanaDistMatch.name);
                      setSelectedThana(thHit?.name || null);
                      setBreakdownTab('thana');
                    }
                  }
                }}
                placeholder="বিভাগ, জেলা বা থানা খুঁজুন (e.g. Jatrabari, Gazipur, Sylhet)"
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
              />
            </div>

            <select
              value={selectedDiv || ''}
              onChange={(e) =>
                handleSelectDivision(
                  (e.target.value || null) as BangladeshDivision | null
                )
              }
              aria-label="Filter by Division"
              className="sm:col-span-2 px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer"
            >
              <option value="">All বিভাগ (8)</option>
              {BANGLADESH_DIVISIONS.map((d) => (
                <option key={d.division} value={d.division}>
                  {d.division} ({DIVISION_BN_LABELS[d.division]})
                </option>
              ))}
            </select>

            <select
              value={selectedDistrict || ''}
              onChange={(e) => handleSelectDistrict(e.target.value || null)}
              aria-label="Filter by District"
              className="sm:col-span-3 px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer"
            >
              <option value="">All জেলা ({availableDistricts.length})</option>
              {availableDistricts.map((d) => (
                <option key={d.name} value={d.name}>
                  {d.name} ({d.bn}) — {districtMetrics[d.name]?.orders ?? 0}
                </option>
              ))}
            </select>

            <select
              value={selectedThana || ''}
              onChange={(e) => handleSelectThana(e.target.value || null)}
              aria-label="Filter by Thana"
              className="sm:col-span-2 px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer"
            >
              <option value="">All থানা ({availableThanas.length})</option>
              {availableThanas.map((th, idx) => (
                <option key={`${th.district}-${th.name}-${idx}`} value={th.name}>
                  {th.name} ({th.bn})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(['Orders', 'Customers', 'Total COD', 'Delivered', 'Cancelled'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMetric(m)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                    metric === m
                      ? 'bg-[#EA580C] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowDistrictPins((p) => !p)}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                showDistrictPins
                  ? 'bg-[#0B0B0C] text-orange-300 border-orange-500/40'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              <MapPin className="w-3 h-3" />
              জেলা Pins {showDistrictPins ? 'On' : 'Off'}
            </button>
          </div>

          <div className="relative bg-slate-50/60 dark:bg-slate-950/60 rounded-2xl border border-slate-100 dark:border-slate-800 p-4 flex items-center justify-center min-h-[410px] overflow-hidden">
            <div className="absolute right-3 top-3 flex flex-col gap-1.5 z-10">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.45, z + 0.15))}
                title="Zoom in"
                className="w-8 h-8 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shadow-xs cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.85, z - 0.15))}
                title="Zoom out"
                className="w-8 h-8 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shadow-xs cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  handleResetLocation();
                }}
                title="Reset map selection"
                className="w-8 h-8 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shadow-xs cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            <BangladeshMapSvg
              divisionMetrics={divisionMetrics}
              districtMetrics={districtMetrics}
              metric={metric}
              selectedDiv={selectedDiv}
              selectedDistrict={selectedDistrict}
              onSelectDiv={handleSelectDivision}
              onSelectDistrict={(dist, div) => handleSelectDistrict(dist, div)}
              showDistrictPins={showDistrictPins}
              zoom={zoom}
            />
          </div>
        </div>

        {/* Right Side Area Detail Card + Division / District / Thana Tabs */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-4 flex flex-col">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10px] uppercase tracking-wider font-bold text-[#EA580C]">
                Active Geographic Scope
              </p>
              <h3 className="text-sm font-bold mt-0.5 leading-snug">
                {selectedThana && selectedDistrict
                  ? `${selectedDistrict} › ${selectedThana} থানা`
                  : selectedDistrict && activeDistrictObj
                    ? `${activeDistrictObj.name} জেলা (${activeDistrictObj.bn})`
                    : selectedDiv
                      ? `${selectedDiv} বিভাগ (${DIVISION_BN_LABELS[selectedDiv]})`
                      : 'All Bangladesh (64 জেলা)'}
              </h3>
            </div>
            {(selectedDiv || selectedDistrict || selectedThana) && (
              <button
                type="button"
                onClick={handleResetLocation}
                className="text-xs font-semibold text-[#EA580C] hover:underline cursor-pointer shrink-0"
              >
                Reset
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800">
              <p className="text-xs text-slate-500">Orders</p>
              <p className="text-2xl font-extrabold mt-1 tabular-nums">{activeScopeOrders.length}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800">
              <p className="text-xs text-slate-500">Delivery rate</p>
              <p className="text-2xl font-extrabold mt-1 tabular-nums text-emerald-600">
                {activeDelRate}%
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800">
              <p className="text-xs text-slate-500">Total COD</p>
              <p className="text-xl font-extrabold mt-1 tabular-nums">
                ৳{(activeCod / 1000).toFixed(1)}K
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800">
              <p className="text-xs text-slate-500">Best courier</p>
              <p className="text-sm font-bold mt-2 text-[#EA580C]">
                {activeBestCourier}
              </p>
            </div>
          </div>

          {/* 3 Breakdown Tabs: বিভাগ / জেলা / থানা */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setBreakdownTab('division')}
              className={`py-1.5 rounded-lg cursor-pointer transition-colors ${
                breakdownTab === 'division'
                  ? 'bg-[#EA580C] text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              বিভাগ (8)
            </button>
            <button
              type="button"
              onClick={() => setBreakdownTab('district')}
              className={`py-1.5 rounded-lg cursor-pointer transition-colors ${
                breakdownTab === 'district'
                  ? 'bg-[#EA580C] text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              জেলা ({districtRows.length})
            </button>
            <button
              type="button"
              onClick={() => setBreakdownTab('thana')}
              className={`py-1.5 rounded-lg cursor-pointer transition-colors ${
                breakdownTab === 'thana'
                  ? 'bg-[#EA580C] text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              থানা ({thanaRows.length})
            </button>
          </div>

          <div className="pt-1 space-y-1.5 max-h-[300px] overflow-y-auto pr-1 flex-1">
            {breakdownTab === 'division' &&
              BANGLADESH_DIVISIONS.map((d) => {
                const info = divisionMetrics[d.division];
                const ratioPct = orders.length ? Math.round((info.orders / orders.length) * 100) : 0;
                const isSelected = selectedDiv === d.division;
                return (
                  <button
                    key={d.division}
                    type="button"
                    onClick={() => handleSelectDivision(isSelected ? null : d.division)}
                    className={`w-full flex items-center justify-between gap-2 text-xs py-1.5 px-2 rounded-lg cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-orange-50 dark:bg-orange-950/30 text-[#C2410C] dark:text-orange-300'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="w-[105px] shrink-0 text-left font-semibold truncate">
                      {d.division} ({DIVISION_BN_LABELS[d.division]})
                    </span>
                    <span className="w-8 text-right text-[11px] font-bold tabular-nums text-[#EA580C]">
                      {ratioPct}%
                    </span>
                    <span className="flex-1 tabular-nums text-[11px] text-slate-500 dark:text-slate-400 text-right whitespace-nowrap">
                      {info.orders} ord · ৳{info.cod.toLocaleString()}
                    </span>
                  </button>
                );
              })}

            {breakdownTab === 'district' &&
              districtRows.map((d) => {
                const isSelected =
                  selectedDistrict?.toLowerCase() === d.name.toLowerCase();
                return (
                  <button
                    key={`${d.division}-${d.name}`}
                    type="button"
                    onClick={() =>
                      handleSelectDistrict(isSelected ? null : d.name, d.division)
                    }
                    className={`w-full flex items-center justify-between gap-2 text-xs py-1.5 px-2 rounded-lg cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-orange-50 dark:bg-orange-950/30 text-[#C2410C] dark:text-orange-300'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="text-left min-w-0">
                      <span className="font-semibold block truncate">
                        {d.name} ({d.bn})
                      </span>
                      <span className="text-[10px] text-slate-400 block">
                        {d.division} · {d.thanas.length} থানা
                      </span>
                    </span>
                    <span className="tabular-nums text-[11px] text-slate-500 dark:text-slate-400 text-right whitespace-nowrap shrink-0">
                      <strong className="text-slate-800 dark:text-slate-200">{d.orders}</strong> ord · ৳
                      {d.cod.toLocaleString()}
                    </span>
                  </button>
                );
              })}

            {breakdownTab === 'thana' &&
              thanaRows.map((th, idx) => {
                const isSelected =
                  selectedThana?.toLowerCase() === th.name.toLowerCase() &&
                  (!selectedDistrict ||
                    selectedDistrict.toLowerCase() === th.district.toLowerCase());
                return (
                  <button
                    key={`${th.district}-${th.name}-${idx}`}
                    type="button"
                    onClick={() =>
                      handleSelectThana(
                        isSelected ? null : th.name,
                        th.district,
                        th.division
                      )
                    }
                    className={`w-full flex items-center justify-between gap-2 text-xs py-1.5 px-2 rounded-lg cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-orange-50 dark:bg-orange-950/30 text-[#C2410C] dark:text-orange-300'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="text-left min-w-0">
                      <span className="font-semibold block truncate">
                        {th.name} ({th.bn})
                      </span>
                      <span className="text-[10px] text-slate-400 block">
                        {th.district} জেলা · {th.division}
                      </span>
                    </span>
                    <span className="tabular-nums text-[11px] text-slate-500 dark:text-slate-400 text-right whitespace-nowrap shrink-0">
                      <strong className="text-slate-800 dark:text-slate-200">{th.orders}</strong> ord · ৳
                      {th.cod.toLocaleString()}
                    </span>
                  </button>
                );
              })}
          </div>
        </div>
      </div>

      {/* Interactive 64 Districts (জেলা) & Thanas (থানা) Coverage Explorer */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold">
              বাংলাদেশের সকল জেলা ও থানা Coverage Directory ({districtRows.length} জেলা ·{' '}
              {thanaRows.length} থানা)
            </h3>
            <p className="text-xs text-slate-500">
              যেকোনো জেলা বা থানার উপর ক্লিক করে ওই এলাকার অর্ডার, ডেলিভারি রেট ও কুরিয়ার ফিল্টার করুন
            </p>
          </div>
          {(selectedDiv || selectedDistrict || selectedThana || areaSearch) && (
            <button
              type="button"
              onClick={handleResetLocation}
              className="px-3 py-1.5 rounded-xl border border-orange-300 text-xs font-semibold text-[#C2410C] hover:bg-orange-50 cursor-pointer"
            >
              Show All 64 জেলা
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 max-h-[480px] overflow-y-auto pr-1">
          {districtRows.map((d) => {
            const isDistActive = selectedDistrict?.toLowerCase() === d.name.toLowerCase();
            const delPct = d.orders ? Math.round((d.delivered / d.orders) * 100) : 0;
            return (
              <div
                key={`card-${d.division}-${d.name}`}
                className={`rounded-xl border p-3.5 space-y-2.5 transition-colors ${
                  isDistActive
                    ? 'border-[#EA580C] bg-orange-50/40 dark:bg-orange-950/20'
                    : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleSelectDistrict(isDistActive ? null : d.name, d.division)}
                    className="text-left cursor-pointer group"
                  >
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white group-hover:text-[#EA580C]">
                      {d.name} ({d.bn})
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {d.division} ({DIVISION_BN_LABELS[d.division]}) · {d.thanas.length} থানা
                    </p>
                  </button>
                  <div className="text-right text-[11px] tabular-nums shrink-0">
                    <p className="font-bold text-[#EA580C]">{d.orders} Orders</p>
                    <p className="text-[10px] text-slate-500">
                      ৳{d.cod.toLocaleString()} · {delPct}% del
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1">
                  {d.thanas.map((th) => {
                    const isThanaActive =
                      isDistActive &&
                      selectedThana?.toLowerCase() === th.name.toLowerCase();
                    return (
                      <button
                        key={`${d.name}-${th.name}`}
                        type="button"
                        onClick={() =>
                          handleSelectThana(
                            isThanaActive ? null : th.name,
                            d.name,
                            d.division
                          )
                        }
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border cursor-pointer transition-colors ${
                          isThanaActive
                            ? 'bg-[#EA580C] text-white border-[#EA580C]'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#EA580C] hover:text-[#EA580C]'
                        }`}
                      >
                        {th.bn} ({th.name})
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ==================== 4. MODERATOR REPORT ====================
export const ModeratorReportView: React.FC = () => {
  const { state, showToast } = usePortalStore();
  const [filters, setFilters] = useState<AnalyticsFilters>(() =>
    createDefaultFilters('This month', 'Prev')
  );
  const [selectedModId, setSelectedModId] = useState<string | null>(null);
  const orders = useFilteredOrders(filters);

  const selectedMod = state.moderators.find((m) => m.id === selectedModId);

  return (
    <div>
      <AnalyticsHeaderBar
        filters={filters}
        setFilters={setFilters}
        onExportCsv={() => showToast('Exported Moderator Performance Statement.')}
      />

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 mb-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold">Moderator Leaderboard</h3>
            <p className="text-xs text-slate-500">Click any moderator to inspect hourly activity & printable statement</p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer no-print"
          >
            <Printer className="w-3.5 h-3.5" /> Print Statement
          </button>
        </div>

        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400">
              <th className="py-2.5">Moderator</th>
              <th className="py-2.5">Placed</th>
              <th className="py-2.5">Confirmed</th>
              <th className="py-2.5">Confirm %</th>
              <th className="py-2.5">COD Volume</th>
              <th className="py-2.5">Avg Reply</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {state.moderators.map((m) => {
              const modOrders = orders.filter((o) => o.moderatorId === m.id);
              const conf = modOrders.filter((o) => o.status !== 'placed' && o.status !== 'cancelled').length;
              const rate = modOrders.length ? Math.round((conf / modOrders.length) * 100) : 0;
              const cod = modOrders.reduce((s, o) => s + o.codAmountBDT, 0);
              return (
                <tr
                  key={m.id}
                  onClick={() => setSelectedModId(m.id)}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer"
                >
                  <td className="py-3 font-bold flex items-center gap-2.5">
                    <span
                      className="w-7 h-7 rounded-full text-white flex items-center justify-center text-xs"
                      style={{ backgroundColor: m.avatarColor }}
                    >
                      {m.initials}
                    </span>
                    <div>
                      <p>{m.name}</p>
                      <p className="text-[10px] text-slate-400 font-normal">{m.role}</p>
                    </div>
                  </td>
                  <td className="py-3 font-bold tabular-nums">{modOrders.length}</td>
                  <td className="py-3 font-bold tabular-nums text-emerald-600">{conf}</td>
                  <td className="py-3 tabular-nums">{rate}%</td>
                  <td className="py-3 font-bold tabular-nums">৳{cod.toLocaleString()}</td>
                  <td className="py-3 tabular-nums">{m.avgReplyMinutes} min</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Hourly Activity Heatmap */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5">
        <h3 className="text-sm font-bold mb-1">
          Hourly Activity Heatmap {selectedMod ? `— ${selectedMod.name}` : '— Team'}
        </h3>
        <p className="text-xs text-slate-500 mb-4">Order entries & customer chat replies across 24 hours</p>

        <div className="space-y-3">
          {(selectedMod ? [selectedMod] : state.moderators).map((m) => (
            <div key={m.id} className="space-y-1">
              <p className="text-xs font-semibold">{m.name}</p>
              <div className="grid grid-cols-12 sm:grid-cols-24 gap-1">
                {m.hourlyActivity.map((val, hr) => {
                  const bg =
                    val === 0
                      ? 'bg-slate-100 dark:bg-slate-800'
                      : val < 3
                      ? 'bg-indigo-200 dark:bg-indigo-900'
                      : val < 6
                      ? 'bg-indigo-500'
                      : 'bg-indigo-700';
                  return (
                    <div
                      key={hr}
                      title={`${hr}:00 — ${val} actions`}
                      className={`h-7 rounded ${bg} flex items-center justify-center text-[9px] font-mono ${
                        val >= 3 ? 'text-white' : 'text-slate-400'
                      }`}
                    >
                      {hr}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ==================== 5. PRODUCT REPORT ====================
type ProductSortKey = 'revenue' | 'netProfit' | 'units' | 'cost' | 'name';

export const ProductReportView: React.FC<{ onNavigate: (p: PortalPageId) => void }> = ({
  onNavigate,
}) => {
  const {
    state,
    updateProductProfitCost,
    updateProduct,
    deleteProduct,
    toggleRestockList,
    showToast,
  } = usePortalStore();
  const [filters, setFilters] = useState<AnalyticsFilters>(() =>
    createDefaultFilters('This month', 'Prev')
  );
  const [selectedProdId, setSelectedProdId] = useState<string | null>(null);
  const [editingCost, setEditingCost] = useState<string>('');
  const [showCostEdit, setShowCostEdit] = useState(false);

  // Unique table search, category, status, sort & quick edit modal state
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [perfFilter, setPerfFilter] = useState<'all' | 'with_sales' | 'zero_sales' | 'low_stock'>(
    'all'
  );
  const [sortBy, setSortBy] = useState<ProductSortKey>('revenue');
  const [editModalProd, setEditModalProd] = useState<PortalProduct | null>(null);
  const [editSizesText, setEditSizesText] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const orders = useFilteredOrders(filters);

  const categories = useMemo(
    () => Array.from(new Set(state.products.map((p) => p.category))),
    [state.products]
  );

  const productStats = useMemo(() => {
    return state.products.map((p) => {
      const prodOrders = orders.filter((o) => o.items.some((i) => i.productId === p.id));
      const matchedItems = prodOrders.flatMap((o) =>
        o.items.filter((i) => i.productId === p.id)
      );
      const units = matchedItems.reduce((s, ii) => s + ii.quantity, 0);
      const revenue = matchedItems.reduce((s, ii) => s + ii.unitPriceBDT * ii.quantity, 0);
      const totalCost = units * (p.costPriceBDT || 0);
      const netProfit = revenue - totalCost;
      const marginPct = revenue > 0 ? Math.round((netProfit / revenue) * 100) : 0;

      const soldSizesMap: Record<string, number> = {};
      matchedItems.forEach((it) => {
        const key = it.variant?.trim() || 'Standard';
        soldSizesMap[key] = (soldSizesMap[key] || 0) + it.quantity;
      });
      const soldSizesSummary = Object.entries(soldSizesMap)
        .map(([size, qty]) => `${size} (${qty})`)
        .join(', ');
      const sizeLabel = p.variants?.length ? p.variants.join(', ') : 'Standard';

      const delivered = prodOrders.filter((o) => o.status === 'received').length;
      const returned = prodOrders.filter((o) => o.status === 'return').length;

      return {
        product: p,
        sku: p.sku || '—',
        sizeLabel,
        soldSizesSummary,
        ordersCount: prodOrders.length,
        units,
        totalCost,
        revenue,
        netProfit,
        marginPct,
        delRate: prodOrders.length ? Math.round((delivered / prodOrders.length) * 100) : 0,
        retRate: prodOrders.length ? Math.round((returned / prodOrders.length) * 100) : 0,
        prodOrders,
      };
    });
  }, [state.products, orders]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return productStats
      .filter((r) => {
        if (categoryFilter !== 'all' && r.product.category !== categoryFilter) return false;
        if (perfFilter === 'with_sales' && r.units === 0) return false;
        if (perfFilter === 'zero_sales' && r.units > 0) return false;
        if (perfFilter === 'low_stock' && r.product.stock >= 15) return false;
        if (q) {
          const hit =
            r.product.name.toLowerCase().includes(q) ||
            r.sku.toLowerCase().includes(q) ||
            r.sizeLabel.toLowerCase().includes(q) ||
            r.product.category.toLowerCase().includes(q);
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.product.name.localeCompare(b.product.name);
        if (sortBy === 'netProfit') return b.netProfit - a.netProfit;
        if (sortBy === 'units') return b.units - a.units;
        if (sortBy === 'cost') return b.totalCost - a.totalCost;
        return b.revenue - a.revenue;
      });
  }, [productStats, searchQuery, categoryFilter, perfFilter, sortBy]);

  const summary = useMemo(() => {
    const totalUnits = filteredRows.reduce((s, r) => s + r.units, 0);
    const totalOrders = filteredRows.reduce((s, r) => s + r.ordersCount, 0);
    const totalCost = filteredRows.reduce((s, r) => s + r.totalCost, 0);
    const totalRevenue = filteredRows.reduce((s, r) => s + r.revenue, 0);
    const totalNetProfit = totalRevenue - totalCost;
    const netMarginPct =
      totalRevenue > 0 ? Math.round((totalNetProfit / totalRevenue) * 100) : 0;
    const activeSkus = filteredRows.filter((r) => r.units > 0).length;
    return {
      totalUnits,
      totalOrders,
      totalCost,
      totalRevenue,
      totalNetProfit,
      netMarginPct,
      activeSkus,
    };
  }, [filteredRows]);

  const exportPayload = useMemo(
    () =>
      filteredRows.map((r) => ({
        name: r.product.name,
        sku: r.sku,
        size: r.sizeLabel,
        units: r.units,
        ordersCount: r.ordersCount,
        totalCost: r.totalCost,
        revenue: r.revenue,
        netProfit: r.netProfit,
      })),
    [filteredRows]
  );

  const openQuickEdit = (p: PortalProduct) => {
    setEditModalProd({ ...p });
    setEditSizesText((p.variants || []).join(', '));
    setConfirmDeleteId(null);
  };

  const handleSaveQuickEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModalProd || !editModalProd.name.trim()) return;
    const parsedVariants = editSizesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    updateProduct({
      ...editModalProd,
      name: editModalProd.name.trim(),
      sku: editModalProd.sku.trim() || '—',
      variants: parsedVariants.length ? parsedVariants : ['Standard'],
      inStock: editModalProd.stock > 0,
    });
    setEditModalProd(null);
  };

  const drill = productStats.find((x) => x.product.id === selectedProdId);

  if (drill) {
    const p = drill.product;
    return (
      <div>
        <AnalyticsHeaderBar
          filters={filters}
          setFilters={setFilters}
          onExportCsv={() => {
            downloadProductReportExcel([
              {
                name: p.name,
                sku: drill.sku,
                size: drill.sizeLabel,
                units: drill.units,
                ordersCount: drill.ordersCount,
                totalCost: drill.totalCost,
                revenue: drill.revenue,
                netProfit: drill.netProfit,
              },
            ]);
            showToast(`Exported report for ${p.name}`);
          }}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSelectedProdId(null)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> All products
            </button>
            <div className="flex items-center gap-2.5">
              {p.image && (
                <img src={p.image} alt={p.name} className="w-10 h-10 rounded-xl object-cover" />
              )}
              <div>
                <h2 className="text-base font-bold">{p.name}</h2>
                <p className="text-[11px] text-slate-400">
                  {p.category} · SKU {drill.sku} · Sizes: {drill.sizeLabel} · ৳{p.priceBDT.toLocaleString()} · Stock {p.stock}
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openQuickEdit(p)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EA580C] hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" /> Edit SKU / Size / Cost
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-5">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500">Units sold</p>
            <p className="text-2xl font-extrabold mt-1 tabular-nums">{drill.units} pcs</p>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500">Orders</p>
            <p className="text-2xl font-extrabold mt-1 tabular-nums">{drill.ordersCount}</p>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500">Total Cost</p>
            <p className="text-xl font-extrabold mt-1 tabular-nums text-slate-700 dark:text-slate-200">
              ৳{drill.totalCost.toLocaleString()}
            </p>
            {showCostEdit ? (
              <div className="flex items-center gap-1 mt-1.5">
                <input
                  type="number"
                  value={editingCost}
                  onChange={(e) => setEditingCost(e.target.value)}
                  className="w-20 px-1.5 py-0.5 text-xs rounded border border-indigo-300 bg-white text-slate-900"
                />
                <button
                  type="button"
                  onClick={() => {
                    updateProductProfitCost(p.id, Number(editingCost) || 0);
                    setShowCostEdit(false);
                  }}
                  className="p-1 bg-indigo-600 text-white rounded cursor-pointer"
                >
                  <Check className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setEditingCost(String(p.costPriceBDT));
                  setShowCostEdit(true);
                }}
                className="text-[11px] font-semibold text-indigo-600 hover:underline mt-1 inline-flex items-center gap-1 cursor-pointer"
              >
                <Edit3 className="w-2.5 h-2.5" /> ৳{p.costPriceBDT.toLocaleString()}/pc
              </button>
            )}
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500">Revenue</p>
            <p className="text-xl font-extrabold mt-1 tabular-nums">
              ৳{drill.revenue.toLocaleString()}
            </p>
          </div>
          <div className="bg-emerald-50/70 dark:bg-emerald-950/30 rounded-2xl border border-emerald-200 dark:border-emerald-800 p-4">
            <p className="text-xs text-emerald-800 dark:text-emerald-200 font-semibold">Net Profit</p>
            <p
              className={`text-xl font-extrabold mt-1 tabular-nums ${
                drill.netProfit >= 0
                  ? 'text-emerald-700 dark:text-emerald-200'
                  : 'text-rose-600 dark:text-rose-300'
              }`}
            >
              ৳{drill.netProfit.toLocaleString()}
            </p>
            <p className="text-[11px] text-emerald-700/80 dark:text-emerald-300 mt-0.5 tabular-nums">
              {drill.marginPct}% net margin
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500">Delivery / Return</p>
            <p className="text-xl font-extrabold mt-1 tabular-nums">
              <span className="text-emerald-600">{drill.delRate}%</span>{' '}
              <span className="text-slate-300">/</span>{' '}
              <span className="text-rose-500">{drill.retRate}%</span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5">
            <h3 className="text-sm font-bold mb-3">Which size / variant sells</h3>
            <div className="space-y-2.5">
              {p.variants.map((v) => {
                const qty = drill.prodOrders.reduce(
                  (s, o) =>
                    s +
                    o.items
                      .filter((i) => i.productId === p.id && i.variant.includes(v))
                      .reduce((ss, ii) => ss + ii.quantity, 0),
                  0
                );
                return (
                  <div key={v} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold">{v}</span>
                      <span className="tabular-nums font-bold">{qty} pcs</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-[#EA580C] rounded-full"
                        style={{
                          width: `${Math.max(8, (qty / Math.max(1, drill.units)) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold">Where it sells</h3>
              <p className="text-xs text-slate-500 mb-3">Orders by division</p>
              <div className="space-y-1 text-xs">
                {BANGLADESH_DIVISIONS.map((d) => {
                  const c = drill.prodOrders.filter((o) => o.division === d.division).length;
                  if (!c) return null;
                  return (
                    <p key={d.division}>
                      <strong>{d.division}:</strong> {c} orders
                    </p>
                  );
                })}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('area-map')}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
            >
              Open Area map
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <AnalyticsHeaderBar
        filters={filters}
        setFilters={setFilters}
        onExportCsv={() => {
          downloadProductReportExcel(exportPayload);
          showToast('Exported Product Report Excel (.xlsx).');
        }}
      />

      {/* Executive Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
          <p className="text-xs text-slate-500">Units Sold · Orders</p>
          <p className="text-2xl font-extrabold mt-1 tabular-nums">
            {summary.totalUnits}{' '}
            <span className="text-xs font-semibold text-slate-400">
              pcs ({summary.totalOrders} orders)
            </span>
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
          <p className="text-xs text-slate-500">Total Cost (COGS)</p>
          <p className="text-2xl font-extrabold mt-1 tabular-nums text-slate-800 dark:text-slate-100">
            ৳{summary.totalCost.toLocaleString()}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
          <p className="text-xs text-slate-500">Total Revenue</p>
          <p className="text-2xl font-extrabold mt-1 tabular-nums text-indigo-600 dark:text-indigo-400">
            ৳{summary.totalRevenue.toLocaleString()}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
          <p className="text-xs text-slate-500">Net Profit</p>
          <div className="flex items-baseline gap-2 mt-1">
            <p
              className={`text-2xl font-extrabold tabular-nums ${
                summary.totalNetProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'
              }`}
            >
              ৳{summary.totalNetProfit.toLocaleString()}
            </p>
            <span className="text-xs font-semibold text-slate-500 tabular-nums">
              ({summary.netMarginPct}% margin)
            </span>
          </div>
        </div>
      </div>

      {/* Search, Filter, Sort & PDF/Excel Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search product, SKU or size..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={perfFilter}
            onChange={(e) =>
              setPerfFilter(
                e.target.value as 'all' | 'with_sales' | 'zero_sales' | 'low_stock'
              )
            }
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          >
            <option value="all">All Products</option>
            <option value="with_sales">With Sales</option>
            <option value="zero_sales">Zero Sales</option>
            <option value="low_stock">Low Stock (&lt; 15)</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as ProductSortKey)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          >
            <option value="revenue">Sort: Revenue</option>
            <option value="netProfit">Sort: Net Profit</option>
            <option value="units">Sort: Units Sold</option>
            <option value="cost">Sort: Cost</option>
            <option value="name">Sort: Name (A–Z)</option>
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={async () => {
              await downloadProductReportPdf(exportPayload, state.shopSettings.shopName);
              showToast('Downloaded product-performance-report.pdf');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-100 cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileText className="w-3.5 h-3.5" /> PDF
          </button>
          <button
            type="button"
            onClick={() => {
              downloadProductReportExcel(exportPayload);
              showToast('Downloaded product-performance-report.xlsx');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-100 cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
          </button>
        </div>
      </div>

      {/* Product Report Data Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-x-auto">
        <table className="w-full text-left text-xs min-w-[1060px]">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400">
              <th className="py-3 px-4">Product Name</th>
              <th className="py-3 px-3">SKU</th>
              <th className="py-3 px-3">Size</th>
              <th className="py-3 px-3 text-right">Units Sold</th>
              <th className="py-3 px-3 text-right">Orders</th>
              <th className="py-3 px-3 text-right">Cost</th>
              <th className="py-3 px-3 text-right">Revenue</th>
              <th className="py-3 px-3 text-right">Net Profit</th>
              <th className="py-3 px-3 text-center">Inspect</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredRows.length === 0 ? (
              <tr>
                <td colSpan={10} className="py-10 text-center text-slate-400">
                  No products match the current search or filter.
                </td>
              </tr>
            ) : (
              filteredRows.map((row) => {
                const p = row.product;
                const inRestock = state.restockListIds.includes(p.id);
                const sharePct =
                  summary.totalRevenue > 0
                    ? Math.round((row.revenue / summary.totalRevenue) * 100)
                    : 0;
                return (
                  <tr
                    key={p.id}
                    onClick={() => setSelectedProdId(p.id)}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        {p.image ? (
                          <img
                            src={p.image}
                            alt={p.name}
                            referrerPolicy="no-referrer"
                            className="w-9 h-9 rounded-lg object-cover shrink-0 border border-slate-200/70 dark:border-slate-700"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-[11px] flex items-center justify-center shrink-0">
                            {p.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 dark:text-slate-100 truncate max-w-[210px]">
                            {p.name}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {p.category} ·{' '}
                            <span
                              className={
                                p.stock < 10 ? 'text-rose-500 font-semibold' : ''
                              }
                            >
                              Stock {p.stock}
                            </span>
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {row.sku}
                    </td>
                    <td className="py-3 px-3 max-w-[170px]">
                      <p className="font-medium text-slate-700 dark:text-slate-200 truncate">
                        {row.sizeLabel}
                      </p>
                      {row.soldSizesSummary && (
                        <p className="text-[10px] text-indigo-600 dark:text-indigo-400 truncate">
                          Sold: {row.soldSizesSummary}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums whitespace-nowrap">
                      <span className="font-semibold">{row.units} pcs</span>
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums">{row.ordersCount}</td>
                    <td className="py-3 px-3 text-right tabular-nums whitespace-nowrap">
                      <p className="font-semibold text-slate-700 dark:text-slate-200">
                        ৳{row.totalCost.toLocaleString()}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        ৳{p.costPriceBDT.toLocaleString()}/pc
                      </p>
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums whitespace-nowrap">
                      <p className="font-bold text-slate-900 dark:text-white">
                        ৳{row.revenue.toLocaleString()}
                      </p>
                      {sharePct > 0 && (
                        <p className="text-[10px] text-slate-400">{sharePct}% share</p>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums whitespace-nowrap">
                      <p
                        className={`font-bold ${
                          row.netProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        ৳{row.netProfit.toLocaleString()}
                      </p>
                      {row.revenue > 0 && (
                        <p className="text-[10px] text-slate-400">{row.marginPct}% margin</p>
                      )}
                    </td>
                    <td
                      className="py-3 px-3 text-center whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedProdId(p.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-300 font-semibold hover:bg-indigo-100 dark:hover:bg-indigo-900/50 cursor-pointer"
                      >
                        <Eye className="w-3 h-3" /> Inspect
                      </button>
                    </td>
                    <td
                      className="py-3 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openQuickEdit(p)}
                          title="Edit SKU, Size, Cost or Price"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-indigo-300 hover:text-indigo-600 font-semibold cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleRestockList(p.id)}
                          title={inRestock ? 'Remove from restock list' : 'Add to restock list'}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                            inRestock
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-300'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-amber-300 hover:text-amber-600'
                          }`}
                        >
                          <PackagePlus className="w-3 h-3" />
                          {inRestock ? 'Queued' : 'Restock'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          {filteredRows.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-800/70 font-extrabold text-slate-900 dark:text-white">
                <td colSpan={3} className="py-3.5 px-4">
                  Grand Total{' '}
                  <span className="font-semibold text-slate-500 dark:text-slate-400 text-[11px] ml-1">
                    ({filteredRows.length} {filteredRows.length === 1 ? 'product' : 'products'})
                  </span>
                </td>
                <td className="py-3.5 px-3 text-right tabular-nums whitespace-nowrap">
                  {summary.totalUnits} pcs
                </td>
                <td className="py-3.5 px-3 text-right tabular-nums">
                  {summary.totalOrders}
                </td>
                <td className="py-3.5 px-3 text-right tabular-nums whitespace-nowrap">
                  ৳{summary.totalCost.toLocaleString()}
                </td>
                <td className="py-3.5 px-3 text-right tabular-nums text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                  ৳{summary.totalRevenue.toLocaleString()}
                </td>
                <td
                  className={`py-3.5 px-3 text-right tabular-nums whitespace-nowrap ${
                    summary.totalNetProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  ৳{summary.totalNetProfit.toLocaleString()}
                </td>
                <td colSpan={2} className="py-3.5 px-4 text-right text-[11px] font-semibold text-slate-500">
                  {summary.netMarginPct}% Net Margin
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* Quick Edit Product Report Modal */}
      {editModalProd && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditModalProd(null)}
        >
          <form
            onSubmit={handleSaveQuickEdit}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">Edit Product Details</h3>
                <p className="text-[11px] text-slate-500">
                  Update SKU, sizes, unit cost, price & stock directly
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditModalProd(null)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Product Name *</label>
              <input
                type="text"
                required
                value={editModalProd.name}
                onChange={(e) =>
                  setEditModalProd({ ...editModalProd, name: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">SKU</label>
                <input
                  type="text"
                  value={editModalProd.sku}
                  onChange={(e) =>
                    setEditModalProd({ ...editModalProd, sku: e.target.value })
                  }
                  placeholder="AS-SKU-001"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Stock Qty</label>
                <input
                  type="number"
                  min={0}
                  value={editModalProd.stock}
                  onChange={(e) =>
                    setEditModalProd({
                      ...editModalProd,
                      stock: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Size / Variants <span className="text-slate-400 font-normal">(comma separated)</span>
              </label>
              <input
                type="text"
                value={editSizesText}
                onChange={(e) => setEditSizesText(e.target.value)}
                placeholder="e.g. S, M, L, XL"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Unit Cost (৳)</label>
                <input
                  type="number"
                  min={0}
                  value={editModalProd.costPriceBDT}
                  onChange={(e) =>
                    setEditModalProd({
                      ...editModalProd,
                      costPriceBDT: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Selling Price (৳)</label>
                <input
                  type="number"
                  min={0}
                  value={editModalProd.priceBDT}
                  onChange={(e) =>
                    setEditModalProd({
                      ...editModalProd,
                      priceBDT: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs tabular-nums"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
              {confirmDeleteId === editModalProd.id ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      deleteProduct(editModalProd.id);
                      setEditModalProd(null);
                      if (selectedProdId === editModalProd.id) setSelectedProdId(null);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    Confirm Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="text-xs text-slate-400 cursor-pointer"
                  >
                    Keep
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(editModalProd.id)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </button>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditModalProd(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

// ==================== 6. STOCK REPORT ====================
export const StockReportView: React.FC = () => {
  const { state, toggleRestockList, showToast } = usePortalStore();
  const [filters, setFilters] = useState<AnalyticsFilters>(() =>
    createDefaultFilters('This month', 'Off')
  );
  const [deadDays, setDeadDays] = useState<30 | 60 | 90>(60);
  const [ledgerFilter, setLedgerFilter] = useState<'all' | StockMovementReason>('all');
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerDateFilter, setLedgerDateFilter] = useState<StockLedgerDateFilterValue>({
    preset: 'all',
    startDate: '',
    endDate: '',
  });
  const [stockModal, setStockModal] = useState<{
    open: boolean;
    productId?: string;
    type: StockMovementType;
  }>({ open: false, type: 'in' });

  const movements = state.stockMovements || [];

  const filteredMovements = useMemo(() => {
    const q = ledgerSearch.trim().toLowerCase();
    return movements.filter((m) => {
      if (!matchesStockLedgerDateFilter(m.createdAt, ledgerDateFilter)) return false;
      if (ledgerFilter !== 'all' && m.reason !== ledgerFilter) return false;
      if (q) {
        const hit =
          m.productName.toLowerCase().includes(q) ||
          m.sku.toLowerCase().includes(q) ||
          m.remark.toLowerCase().includes(q) ||
          (m.orderNumber || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [movements, ledgerDateFilter, ledgerFilter, ledgerSearch]);

  const dateFilteredMovements = useMemo(
    () => movements.filter((m) => matchesStockLedgerDateFilter(m.createdAt, ledgerDateFilter)),
    [movements, ledgerDateFilter]
  );

  const totalInQty = dateFilteredMovements
    .filter((m) => m.type === 'in')
    .reduce((s, m) => s + m.quantity, 0);
  const totalOutQty = dateFilteredMovements
    .filter((m) => m.type === 'out')
    .reduce((s, m) => s + m.quantity, 0);
  const totalUnitsInStock = state.products.reduce((s, p) => s + p.stock, 0);
  const totalStockValue = state.products.reduce(
    (s, p) => s + p.stock * p.priceBDT,
    0
  );

  return (
    <div className="space-y-5">
      <AnalyticsHeaderBar
        filters={filters}
        setFilters={setFilters}
        onExportCsv={() => showToast('Exported Stock Valuation & In/Out Ledger CSV.')}
      />

      {/* Stock Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
          <p className="text-xs text-slate-500">Live Stock Balance</p>
          <p className="text-2xl font-extrabold mt-1 tabular-nums">
            {totalUnitsInStock} pcs
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
          <p className="text-xs text-slate-500">Inventory Retail Value</p>
          <p className="text-2xl font-extrabold mt-1 tabular-nums text-indigo-600 dark:text-indigo-400">
            ৳{totalStockValue.toLocaleString()}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
          <p className="text-xs text-slate-500">Stock In (Returns + Manual)</p>
          <p className="text-2xl font-extrabold mt-1 tabular-nums text-emerald-600">
            +{totalInQty} pcs
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
          <p className="text-xs text-slate-500">Stock Out (Invoices + Manual)</p>
          <p className="text-2xl font-extrabold mt-1 tabular-nums text-rose-600">
            −{totalOutQty} pcs
          </p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h3 className="text-sm font-bold">Stock & days left</h3>
            <p className="text-xs text-slate-500">
              Red &lt; 7 days · amber &lt; 15 · green safe · use +In / −Out for manual stock adjustment
            </p>
          </div>
          <button
            type="button"
            onClick={() => setStockModal({ open: true, type: 'in' })}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EA580C] hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <ArrowDownLeft className="w-3.5 h-3.5" /> Manual Stock In / Out
          </button>
        </div>
        <table className="w-full text-left text-xs min-w-[820px]">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400">
              <th className="py-3">Product</th>
              <th className="py-3">In stock</th>
              <th className="py-3">Daily sales (30d)</th>
              <th className="py-3">Days left</th>
              <th className="py-3">Value</th>
              <th className="py-3 text-right">Stock In / Out & Restock</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {state.products.map((p) => {
              const soldUnits = state.orders.reduce(
                (s, o) =>
                  s +
                  o.items
                    .filter((i) => i.productId === p.id)
                    .reduce((ss, ii) => ss + ii.quantity, 0),
                0
              );
              const rawDaily = soldUnits / 30;
              const daily = Math.max(0.1, rawDaily);
              const daysLeft = p.stock <= 0 ? 0 : Math.round(p.stock / daily);
              const barColor =
                daysLeft <= 0
                  ? 'bg-slate-300 dark:bg-slate-700'
                  : daysLeft < 7
                  ? 'bg-rose-500'
                  : daysLeft < 15
                  ? 'bg-amber-500'
                  : 'bg-emerald-500';
              const daysTextColor =
                daysLeft <= 0
                  ? 'text-rose-600'
                  : daysLeft < 7
                  ? 'text-rose-600'
                  : daysLeft < 15
                  ? 'text-amber-600'
                  : 'text-emerald-600';
              const inList = state.restockListIds.includes(p.id);
              return (
                <tr key={p.id}>
                  <td className="py-3.5">
                    <p className="font-bold">{p.name}</p>
                    <p className="text-[11px] font-mono text-slate-400">{p.sku}</p>
                  </td>
                  <td className="py-3.5 font-bold tabular-nums">{p.stock} pcs</td>
                  <td className="py-3.5 tabular-nums">{rawDaily.toFixed(1)}/day</td>
                  <td className="py-3.5 w-44">
                    <p className={`text-[11px] font-bold tabular-nums mb-1 ${daysTextColor}`}>
                      {daysLeft.toLocaleString()} days left
                    </p>
                    <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full ${barColor} rounded-full`}
                        style={{
                          width:
                            daysLeft <= 0
                              ? '0%'
                              : `${Math.min(100, Math.max(12, (daysLeft / 365) * 100))}%`,
                        }}
                      />
                    </div>
                  </td>
                  <td className="py-3.5 font-bold tabular-nums">
                    ৳{(p.stock * p.priceBDT).toLocaleString()}
                  </td>
                  <td className="py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setStockModal({ open: true, productId: p.id, type: 'in' })}
                        className="px-2 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold hover:bg-emerald-100 cursor-pointer"
                      >
                        +In
                      </button>
                      <button
                        type="button"
                        onClick={() => setStockModal({ open: true, productId: p.id, type: 'out' })}
                        className="px-2 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 text-[11px] font-bold hover:bg-rose-100 cursor-pointer"
                      >
                        −Out
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleRestockList(p.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                          inList
                            ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {inList ? '✓ Queued' : 'Restock'}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Stock In / Out Audit Ledger */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-3 overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold">Stock In / Out Ledger</h3>
            <p className="text-xs text-slate-500">
              Automatic invoice stock-out, remarked return stock-in, and manual adjustments
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StockLedgerDateFilter
              value={ledgerDateFilter}
              onChange={setLedgerDateFilter}
            />
            <div className="relative min-w-[180px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={ledgerSearch}
                onChange={(e) => setLedgerSearch(e.target.value)}
                placeholder="Search SKU, invoice, remark..."
                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>
            <select
              value={ledgerFilter}
              onChange={(e) =>
                setLedgerFilter(e.target.value as 'all' | StockMovementReason)
              }
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            >
              <option value="all">All Sources</option>
              <option value="invoice">Auto Invoice (−)</option>
              <option value="return">Return with Remark (+)</option>
              <option value="manual_in">Manual Stock In (+)</option>
              <option value="manual_out">Manual Stock Out (−)</option>
            </select>
          </div>
        </div>

        <table className="w-full text-left text-xs min-w-[780px]">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400">
              <th className="py-2.5">Date & Time</th>
              <th className="py-2.5">Product & SKU</th>
              <th className="py-2.5">In / Out</th>
              <th className="py-2.5">Source / Invoice #</th>
              <th className="py-2.5 text-right">Qty</th>
              <th className="py-2.5 text-right">Balance</th>
              <th className="py-2.5 pl-4">Remark</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredMovements.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-400">
                  No stock movements match the filter.
                </td>
              </tr>
            ) : (
              filteredMovements.map((m) => (
                <tr key={m.id}>
                  <td className="py-3 text-slate-500 whitespace-nowrap tabular-nums">
                    {new Date(m.createdAt).toLocaleString()}
                  </td>
                  <td className="py-3">
                    <p className="font-bold">{m.productName}</p>
                    <p className="text-[11px] font-mono text-slate-400">{m.sku}</p>
                  </td>
                  <td className="py-3 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 font-bold ${
                        m.type === 'in' ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {m.type === 'in' ? (
                        <ArrowDownLeft className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      )}
                      {m.type === 'in' ? 'IN' : 'OUT'}
                    </span>
                  </td>
                  <td className="py-3 whitespace-nowrap">
                    {m.reason === 'invoice'
                      ? `Invoice #${m.orderNumber || ''}`
                      : m.reason === 'return'
                      ? `Return #${m.orderNumber || ''}`
                      : m.orderNumber
                      ? `Manual (${m.orderNumber})`
                      : 'Manual Entry'}
                  </td>
                  <td
                    className={`py-3 text-right font-extrabold tabular-nums whitespace-nowrap ${
                      m.type === 'in' ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {m.type === 'in' ? `+${m.quantity}` : `−${m.quantity}`} pcs
                  </td>
                  <td className="py-3 text-right tabular-nums whitespace-nowrap">
                    <span className="text-slate-400">{m.previousStock}</span> →{' '}
                    <strong>{m.newStock} pcs</strong>
                  </td>
                  <td className="py-3 pl-4 text-slate-600 dark:text-slate-300 max-w-xs">
                    {m.remark}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold">Dead stock</h3>
          <p className="text-xs text-slate-500">
            No sale in {deadDays} days — cash is stuck; push with offers or combos
          </p>
        </div>
        <div className="inline-flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs">
          {([30, 60, 90] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDeadDays(d)}
              className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                deadDays === d ? 'bg-[#EA580C] text-white' : ''
              }`}
            >
              {d} days
            </button>
          ))}
        </div>
      </div>

      <StockInOutModal
        open={stockModal.open}
        initialProductId={stockModal.productId}
        initialType={stockModal.type}
        onClose={() => setStockModal((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
};

// ==================== 7. SOURCE & CAMPAIGN ====================
const SOURCE_COLOR_MAP: Record<string, string> = {
  Messenger: '#2563EB',
  Facebook: '#1D4ED8',
  Instagram: '#E11D48',
  TikTok: '#F43F5E',
  'Phone call': '#10B981',
  Website: '#EA580C',
  'Landing Page': '#D97706',
  website: '#EA580C',
  landing_page: '#D97706',
  manual: '#0EA5E9',
  ai_agent: '#8B5CF6',
};

const CHANNEL_LABEL_MAP: Record<string, string> = {
  website: 'Website',
  landing_page: 'Landing Page',
  manual: 'Manual (Chat / Phone)',
  ai_agent: 'AI Agent',
};

export const SourceCampaignView: React.FC = () => {
  const { showToast } = usePortalStore();
  const [filters, setFilters] = useState<AnalyticsFilters>(() =>
    createDefaultFilters('This month', 'Prev')
  );
  const [mode, setMode] = useState<'Source' | 'Channel'>('Source');
  const orders = useFilteredOrders(filters);

  const grouped = useMemo(() => {
    const map: Record<
      string,
      {
        orders: number;
        confirmed: number;
        dispatched: number;
        delivered: number;
        returned: number;
        cod: number;
      }
    > = {};
    orders.forEach((o) => {
      const key = mode === 'Source' ? o.source : o.entryMode;
      if (!map[key]) {
        map[key] = {
          orders: 0,
          confirmed: 0,
          dispatched: 0,
          delivered: 0,
          returned: 0,
          cod: 0,
        };
      }
      map[key].orders += 1;
      const isConfirmed = ['confirmed', 'sent', 'received', 'return'].includes(o.status);
      const isDispatched = ['sent', 'received', 'return'].includes(o.status);
      const isDelivered = o.status === 'received' || o.courierStatus === 'delivered';
      const isReturned = o.status === 'return' || o.courierStatus === 'cancelled';

      if (isConfirmed) map[key].confirmed += 1;
      if (isDispatched) map[key].dispatched += 1;
      if (isDelivered) map[key].delivered += 1;
      if (isReturned) map[key].returned += 1;
      map[key].cod += o.codAmountBDT;
    });
    return Object.entries(map).sort((a, b) => b[1].orders - a[1].orders);
  }, [orders, mode]);

  const maxOrders = useMemo(
    () => Math.max(1, ...grouped.map(([, info]) => info.orders)),
    [grouped]
  );

  const totals = useMemo(() => {
    return grouped.reduce(
      (acc, [, info]) => ({
        orders: acc.orders + info.orders,
        confirmed: acc.confirmed + info.confirmed,
        dispatched: acc.dispatched + info.dispatched,
        delivered: acc.delivered + info.delivered,
        returned: acc.returned + info.returned,
        cod: acc.cod + info.cod,
      }),
      { orders: 0, confirmed: 0, dispatched: 0, delivered: 0, returned: 0, cod: 0 }
    );
  }, [grouped]);

  const utms = useMemo(() => {
    const map: Record<
      string,
      {
        orders: number;
        confirmed: number;
        dispatched: number;
        delivered: number;
        returned: number;
        cod: number;
      }
    > = {};
    orders.forEach((o) => {
      if (!o.utmCampaign) return;
      if (!map[o.utmCampaign]) {
        map[o.utmCampaign] = {
          orders: 0,
          confirmed: 0,
          dispatched: 0,
          delivered: 0,
          returned: 0,
          cod: 0,
        };
      }
      map[o.utmCampaign].orders += 1;
      if (['confirmed', 'sent', 'received', 'return'].includes(o.status)) {
        map[o.utmCampaign].confirmed += 1;
      }
      if (['sent', 'received', 'return'].includes(o.status)) {
        map[o.utmCampaign].dispatched += 1;
      }
      if (o.status === 'received' || o.courierStatus === 'delivered') {
        map[o.utmCampaign].delivered += 1;
      }
      if (o.status === 'return' || o.courierStatus === 'cancelled') {
        map[o.utmCampaign].returned += 1;
      }
      map[o.utmCampaign].cod += o.codAmountBDT;
    });
    return Object.entries(map).sort((a, b) => b[1].orders - a[1].orders);
  }, [orders]);

  const pctColor = (pct: number) =>
    pct >= 75 ? 'text-emerald-600' : pct >= 50 ? 'text-amber-600' : 'text-rose-600';

  const handleExportCsv = () => {
    const header = [mode, 'Orders', 'Confirmed', 'Confirm %', 'Delivered', 'Delivery %', 'Return', 'Return %', 'COD (BDT)'];
    const rows = grouped.map(([k, info]) => {
      const confPct = info.orders ? Math.round((info.confirmed / info.orders) * 100) : 0;
      const delDenom = info.dispatched || info.confirmed;
      const delPct = delDenom ? `${Math.round((info.delivered / delDenom) * 100)}%` : '—';
      const retPct = delDenom ? `${Math.round((info.returned / delDenom) * 100)}%` : '—';
      const label = mode === 'Channel' ? CHANNEL_LABEL_MAP[k] || k : k;
      return [label, info.orders, info.confirmed, `${confPct}%`, info.delivered, delPct, info.returned, retPct, info.cod];
    });
    const csv = [header, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `source-campaign-${mode.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported Source & Campaign Report CSV.');
  };

  const totalConfPct = totals.orders ? Math.round((totals.confirmed / totals.orders) * 100) : 0;
  const totalDelDenom = totals.dispatched || totals.confirmed;
  const totalDelPct = totalDelDenom ? Math.round((totals.delivered / totalDelDenom) * 100) : 0;
  const totalRetPct = totalDelDenom ? Math.round((totals.returned / totalDelDenom) * 100) : 0;

  return (
    <div>
      <AnalyticsHeaderBar
        filters={filters}
        setFilters={setFilters}
        onExportCsv={handleExportCsv}
      />

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 mb-5 overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-sm font-bold">Sources & channels</h3>
            <p className="text-xs text-slate-500">
              Channels: website, landing page, manual (moderator from chat), AI agent
            </p>
          </div>
          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs">
            {(['Source', 'Channel'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                  mode === m ? 'bg-[#EA580C] text-white' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <table className="w-full text-left text-xs min-w-[780px]">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400">
              <th className="py-2.5">{mode}</th>
              <th className="py-2.5">Orders</th>
              <th className="py-2.5 text-right">Confirmed</th>
              <th className="py-2.5 text-right">Confirm %</th>
              <th className="py-2.5 text-right">Delivered</th>
              <th className="py-2.5 text-right">Delivery %</th>
              <th className="py-2.5 text-right">Return</th>
              <th className="py-2.5 text-right">Return %</th>
              <th className="py-2.5 text-right">COD</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {grouped.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-8 text-center text-slate-400">
                  No orders found for this date range.
                </td>
              </tr>
            ) : (
              grouped.map(([k, info]) => {
                const confPct = Math.round((info.confirmed / Math.max(1, info.orders)) * 100);
                const delDenom = info.dispatched || info.confirmed;
                const delPct = delDenom ? Math.round((info.delivered / delDenom) * 100) : null;
                const retPct = delDenom ? Math.round((info.returned / delDenom) * 100) : null;
                const dotColor = SOURCE_COLOR_MAP[k] || '#64748B';
                const label = mode === 'Channel' ? CHANNEL_LABEL_MAP[k] || k.replace('_', ' ') : k;
                const barWidth = Math.max(6, Math.round((info.orders / maxOrders) * 100));

                return (
                  <tr key={k} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 font-bold">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: dotColor }}
                        />
                        <span>{label}</span>
                      </span>
                    </td>
                    <td className="py-3">
                      <div className="flex items-center gap-2.5 min-w-[96px]">
                        <span className="font-bold tabular-nums w-6 text-right">{info.orders}</span>
                        <div className="w-16 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-blue-600"
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-3 text-right font-semibold tabular-nums">{info.confirmed}</td>
                    <td className={`py-3 text-right font-bold tabular-nums ${pctColor(confPct)}`}>
                      {confPct}%
                    </td>
                    <td className="py-3 text-right font-semibold tabular-nums">{info.delivered}</td>
                    <td className="py-3 text-right font-bold tabular-nums">
                      {delPct === null ? (
                        <span className="text-slate-400">—</span>
                      ) : (
                        <span className={pctColor(delPct)}>{delPct}%</span>
                      )}
                    </td>
                    <td className="py-3 text-right font-semibold tabular-nums text-rose-600">
                      {info.returned}
                    </td>
                    <td className="py-3 text-right font-bold tabular-nums">
                      {retPct === null ? (
                        <span className="text-slate-400">—</span>
                      ) : (
                        <span className={retPct > 20 ? 'text-rose-600' : 'text-emerald-600'}>
                          {retPct}%
                        </span>
                      )}
                    </td>
                    <td className="py-3 text-right font-bold tabular-nums">
                      ৳{info.cod.toLocaleString()}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          {grouped.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 font-extrabold text-slate-900 dark:text-white">
                <td className="py-3 pl-1">Total</td>
                <td className="py-3 pl-1 tabular-nums">{totals.orders}</td>
                <td className="py-3 text-right tabular-nums">{totals.confirmed}</td>
                <td className={`py-3 text-right tabular-nums ${pctColor(totalConfPct)}`}>
                  {totalConfPct}%
                </td>
                <td className="py-3 text-right tabular-nums">{totals.delivered}</td>
                <td className={`py-3 text-right tabular-nums ${pctColor(totalDelPct)}`}>
                  {totalDelDenom ? `${totalDelPct}%` : '—'}
                </td>
                <td className="py-3 text-right tabular-nums text-rose-600">{totals.returned}</td>
                <td className="py-3 text-right tabular-nums text-emerald-600">
                  {totalDelDenom ? `${totalRetPct}%` : '—'}
                </td>
                <td className="py-3 text-right tabular-nums">৳{totals.cod.toLocaleString()}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 overflow-x-auto">
        <h3 className="text-sm font-bold">Campaign results (utm)</h3>
        <p className="text-xs text-slate-500 mb-3">Orders from tagged ad links · utm_campaign</p>
        <table className="w-full text-left text-xs min-w-[740px]">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400">
              <th className="py-2">Campaign</th>
              <th className="py-2 text-right">Orders</th>
              <th className="py-2 text-right">Confirmed</th>
              <th className="py-2 text-right">Confirm %</th>
              <th className="py-2 text-right">Delivered</th>
              <th className="py-2 text-right">Delivery %</th>
              <th className="py-2 text-right">Return</th>
              <th className="py-2 text-right">COD</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {utms.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-slate-400">
                  No UTM-tagged campaign orders in this period.
                </td>
              </tr>
            ) : (
              utms.map(([name, info]) => {
                const confPct = Math.round((info.confirmed / Math.max(1, info.orders)) * 100);
                const delDenom = info.dispatched || info.confirmed;
                const delPct = delDenom ? Math.round((info.delivered / delDenom) * 100) : null;
                return (
                  <tr key={name} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-2.5">
                      <p className="font-mono font-bold text-indigo-600 dark:text-indigo-400">{name}</p>
                      <p className="text-[10px] text-slate-400 font-mono">utm_campaign={name}</p>
                    </td>
                    <td className="py-2.5 text-right font-bold tabular-nums">{info.orders}</td>
                    <td className="py-2.5 text-right tabular-nums">{info.confirmed}</td>
                    <td className={`py-2.5 text-right font-semibold tabular-nums ${pctColor(confPct)}`}>
                      {confPct}%
                    </td>
                    <td className="py-2.5 text-right tabular-nums">{info.delivered}</td>
                    <td className="py-2.5 text-right font-semibold tabular-nums">
                      {delPct === null ? (
                        <span className="text-slate-400">—</span>
                      ) : (
                        <span className={pctColor(delPct)}>{delPct}%</span>
                      )}
                    </td>
                    <td className="py-2.5 text-right font-semibold tabular-nums text-rose-600">
                      {info.returned}
                    </td>
                    <td className="py-2.5 text-right font-bold tabular-nums">
                      ৳{info.cod.toLocaleString()}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ==================== 8. COURIER REPORT ====================
export const CourierReportView: React.FC = () => {
  const { state, showToast } = usePortalStore();
  const [filters, setFilters] = useState<AnalyticsFilters>(() =>
    createDefaultFilters('This month', 'Prev')
  );
  const orders = useFilteredOrders(filters);

  return (
    <div>
      <AnalyticsHeaderBar
        filters={filters}
        setFilters={setFilters}
        onExportCsv={() => showToast('Exported Courier Performance Report.')}
      />

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 mb-5 overflow-x-auto">
        <h3 className="text-sm font-bold mb-1">By courier</h3>
        <p className="text-xs text-slate-500 mb-4">Outcome of the parcels you sent</p>
        <table className="w-full text-left text-xs min-w-[680px]">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400">
              <th className="py-2.5">Courier</th>
              <th className="py-2.5">Parcels</th>
              <th className="py-2.5">Delivered %</th>
              <th className="py-2.5">Returned %</th>
              <th className="py-2.5">In transit</th>
              <th className="py-2.5 text-right">Pending COD</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {state.couriers
              .filter((c) => c.connected)
              .map((c) => {
                const list = orders.filter((o) => o.courier === c.id && o.courierStatus !== 'not_booked');
                const del = list.filter((o) => o.courierStatus === 'delivered').length;
                const ret = list.filter((o) => o.courierStatus === 'cancelled').length;
                const transit = list.filter(
                  (o) => o.courierStatus === 'in_review' || o.courierStatus === 'pending'
                ).length;
                const pendingCod = list
                  .filter((o) => o.courierStatus === 'in_review' || o.courierStatus === 'pending')
                  .reduce((s, o) => s + o.codAmountBDT, 0);
                return (
                  <tr key={c.id}>
                    <td className="py-3 font-bold flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: c.color }}
                      />
                      {c.id}
                    </td>
                    <td className="py-3 font-bold tabular-nums">{list.length}</td>
                    <td className="py-3 font-bold text-emerald-600 tabular-nums">
                      {list.length ? Math.round((del / list.length) * 100) : 0}%
                    </td>
                    <td className="py-3 font-bold text-rose-500 tabular-nums">
                      {list.length ? Math.round((ret / list.length) * 100) : 0}%
                    </td>
                    <td className="py-3 tabular-nums">{transit}</td>
                    <td className="py-3 text-right font-bold text-amber-600 tabular-nums">
                      ৳{pendingCod.toLocaleString()}
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 overflow-x-auto">
        <h3 className="text-sm font-bold mb-1">Which courier is best where</h3>
        <p className="text-xs text-slate-500 mb-4">Division × courier parcel volume & delivery rate</p>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400">
              <th className="py-2.5">Division</th>
              <th className="py-2.5">Steadfast</th>
              <th className="py-2.5">CarryBee</th>
              <th className="py-2.5">Pathao</th>
              <th className="py-2.5 text-right">Recommended</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {BANGLADESH_DIVISIONS.map((d) => {
              const divOrders = orders.filter((o) => o.division === d.division && o.courier);
              const sf = divOrders.filter((o) => o.courier === 'Steadfast').length;
              const cb = divOrders.filter((o) => o.courier === 'CarryBee').length;
              const pt = divOrders.filter((o) => o.courier === 'Pathao').length;
              const best =
                sf >= cb && sf >= pt ? 'Steadfast' : cb >= pt ? 'CarryBee' : 'Pathao';
              return (
                <tr key={d.division}>
                  <td className="py-2.5 font-bold">{d.division}</td>
                  <td className="py-2.5 tabular-nums">{sf} parcels</td>
                  <td className="py-2.5 tabular-nums">{cb} parcels</td>
                  <td className="py-2.5 tabular-nums">{pt} parcels</td>
                  <td className="py-2.5 text-right font-bold text-indigo-600">{best}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ==================== 9. CUSTOMER REPORT ====================
export const CustomerReportView: React.FC = () => {
  const { state, showToast } = usePortalStore();
  const [filters, setFilters] = useState<AnalyticsFilters>(() =>
    createDefaultFilters('This month', 'Prev')
  );
  const orders = useFilteredOrders(filters);
  const autoHoldThreshold = state.shopSettings.orderSettings.autoHoldBelowPct ?? 50;

  const uniquePhones = useMemo(() => {
    const counts: Record<string, number> = {};
    orders.forEach((o) => {
      counts[o.customerPhone] = (counts[o.customerPhone] || 0) + 1;
    });
    const list = Object.values(counts);
    const repeat = list.filter((c) => c > 1).length;
    const newC = list.length - repeat;
    const repeatRate = list.length ? Math.round((repeat / list.length) * 100) : 0;
    return { total: list.length, newC, repeat, repeatRate };
  }, [orders]);

  const gradeCOrders = orders.filter(
    (o) => classifyCustomerGrade(o.customerSuccessRate, autoHoldThreshold).grade === 'C'
  );
  const gradeBOrders = orders.filter(
    (o) => classifyCustomerGrade(o.customerSuccessRate, autoHoldThreshold).grade === 'B'
  );
  const gradeAOrders = orders.filter(
    (o) => classifyCustomerGrade(o.customerSuccessRate, autoHoldThreshold).grade === 'A'
  );
  const autoHeldCount = orders.filter((o) => o.status === 'hold').length;

  const avgTierRate = (list: PortalOrder[], fallbackPct: number) =>
    list.length
      ? Math.round(list.reduce((s, o) => s + o.customerSuccessRate, 0) / list.length)
      : fallbackPct;

  return (
    <div>
      <AnalyticsHeaderBar
        filters={filters}
        setFilters={setFilters}
        onExportCsv={() => showToast('Exported Customer Retention & Fraud Accuracy CSV.')}
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 mb-5">
        <div className="rounded-2xl p-4 text-white bg-gradient-to-br from-[#2563EB] to-[#1D4ED8]">
          <p className="text-xs font-semibold opacity-90">Customers (period)</p>
          <p className="text-3xl font-extrabold mt-2 tabular-nums">{uniquePhones.total}</p>
        </div>
        <div className="rounded-2xl p-4 text-white bg-gradient-to-br from-[#F97316] to-[#EA580C]">
          <p className="text-xs font-semibold opacity-90">New customers</p>
          <p className="text-3xl font-extrabold mt-2 tabular-nums">{uniquePhones.newC}</p>
        </div>
        <div className="rounded-2xl p-4 text-white bg-gradient-to-br from-[#059669] to-[#047857]">
          <p className="text-xs font-semibold opacity-90">Grade A (80–100%)</p>
          <p className="text-3xl font-extrabold mt-2 tabular-nums">{gradeAOrders.length}</p>
        </div>
        <div className="rounded-2xl p-4 text-white bg-gradient-to-br from-[#D97706] to-[#B45309]">
          <p className="text-xs font-semibold opacity-90">Grade B Signal (51–79%)</p>
          <p className="text-3xl font-extrabold mt-2 tabular-nums">{gradeBOrders.length}</p>
        </div>
        <div className="rounded-2xl p-4 text-white bg-gradient-to-br from-[#EF4444] to-[#DC2626]">
          <p className="text-xs font-semibold opacity-90">Grade C Risk / Auto-Hold</p>
          <p className="text-3xl font-extrabold mt-2 tabular-nums">
            {gradeCOrders.length}
            <span className="text-xs font-semibold opacity-85 ml-1.5">
              ({autoHeldCount} Hold)
            </span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5">
          <h3 className="text-sm font-bold">New vs repeat customers</h3>
          <p className="text-xs text-slate-500 mb-6">First-time buyers vs returning buyers</p>
          <div className="h-44 flex items-end gap-8 px-6 border-b border-slate-100 dark:border-slate-800 pb-2">
            <div className="flex-1 flex flex-col items-center justify-end h-full">
              <span className="text-xs font-bold mb-1">{uniquePhones.newC}</span>
              <div
                className="w-24 rounded-t-xl bg-amber-400"
                style={{
                  height: `${Math.max(15, (uniquePhones.newC / Math.max(1, uniquePhones.total)) * 100)}%`,
                }}
              />
              <span className="text-[11px] text-slate-500 mt-1">New buyers</span>
            </div>
            <div className="flex-1 flex flex-col items-center justify-end h-full">
              <span className="text-xs font-bold mb-1">{uniquePhones.repeat}</span>
              <div
                className="w-24 rounded-t-xl bg-indigo-600"
                style={{
                  height: `${Math.max(15, (uniquePhones.repeat / Math.max(1, uniquePhones.total)) * 100)}%`,
                }}
              />
              <span className="text-[11px] text-slate-500 mt-1">Repeat buyers</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold">Customer Grade (A / B / C) & Fraud Guard</h3>
            <p className="text-xs text-slate-500">
              ৮০–১০০% A গ্রেড · ৫১–৭৯% B গ্রেড · ≤{autoHoldThreshold}% C গ্রেড অটো-হোল্ড
            </p>
          </div>
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {gradeCOrders.length} Grade C Risk/Fraud & {gradeBOrders.length} Grade B Signal orders detected ({autoHeldCount} currently on Hold).
            </span>
          </div>

          {[
            {
              label: `Grade A · ভালো কাস্টমার (80–100%)`,
              count: gradeAOrders.length,
              pct: avgTierRate(gradeAOrders, 95),
              color: 'bg-emerald-500',
            },
            {
              label: `Grade B · মাঝারি / সতর্কতা (${autoHoldThreshold + 1}–79%)`,
              count: gradeBOrders.length,
              pct: avgTierRate(gradeBOrders, 64),
              color: 'bg-amber-500',
            },
            {
              label: `Grade C · Risk / Fraud (0–${autoHoldThreshold}%)`,
              count: gradeCOrders.length,
              pct: avgTierRate(gradeCOrders, 40),
              color: 'bg-rose-500',
            },
          ].map((tier) => (
            <div key={tier.label} className="space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="font-bold">
                  {tier.label}{' '}
                  <span className="font-normal text-slate-400">({tier.count} orders)</span>
                </span>
                <span className="font-bold tabular-nums">{tier.pct}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div className={`h-full ${tier.color}`} style={{ width: `${tier.pct}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
