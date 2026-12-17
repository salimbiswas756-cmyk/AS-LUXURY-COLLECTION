import React, { useMemo, useState } from 'react';
import {
  FileText,
  FileSpreadsheet,
  Printer,
  Search,
  TrendingUp,
  Wallet,
  ShoppingBag,
  CheckCircle2,
  RotateCcw,
  Layers,
  CalendarDays,
  Receipt,
  Sparkles,
} from 'lucide-react';
import { usePortalStore } from '../../portal/usePortalStore';
import { OrderChannelType, OrderStatus, PortalOrder } from '../../portal/types';
import {
  DatePreset,
  DateRangePicker,
  formatShortRange,
  getPresetRange,
  toYmd,
} from './DateRangePicker';
import { classifyCustomerGrade } from '../../utils/customerRisk';
import {
  downloadSalesReportExcel,
  downloadSalesReportPdf,
  SalesReportDailyRow,
  SalesReportInvoiceRow,
  SalesReportSummary,
} from '../../utils/invoiceExport';

type SalesTab = 'daily' | 'ledger' | 'products';

const STATUS_STYLE: Record<OrderStatus, string> = {
  placed: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
  confirmed: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  hold: 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  waiting: 'bg-orange-50 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300',
  sent: 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300',
  received: 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300',
  return: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
  cancelled: 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300',
  incomplete: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
};

export const SalesReportView: React.FC = () => {
  const { state, showToast } = usePortalStore();
  const initialRange = useMemo(() => getPresetRange('This month'), []);
  const [period, setPeriod] = useState<DatePreset>('This month');
  const [startDate, setStartDate] = useState(initialRange.startDate);
  const [endDate, setEndDate] = useState(initialRange.endDate);
  const [channelFilter, setChannelFilter] = useState<'all' | OrderChannelType>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<SalesTab>('daily');

  const productCostMap = useMemo(() => {
    const map: Record<string, number> = {};
    state.products.forEach((p) => {
      map[p.id] = p.costPriceBDT;
    });
    return map;
  }, [state.products]);

  const computeOrderProfit = (o: PortalOrder): number => {
    if (o.status === 'cancelled' || o.status === 'return') return 0;
    const cogs = o.items.reduce(
      (s, it) => s + (productCostMap[it.productId] ?? Math.round(it.unitPriceBDT * 0.6)) * it.quantity,
      0
    );
    const productRevenue = Math.max(0, o.subtotalBDT - o.discountBDT);
    return productRevenue - cogs;
  };

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.orders
      .filter((o) => {
        if (period !== 'Lifetime') {
          const ymd = toYmd(new Date(o.createdAt));
          if (startDate && ymd < startDate) return false;
          if (endDate && ymd > endDate) return false;
        }
        if (channelFilter !== 'all' && (o.orderType || 'retail') !== channelFilter) {
          return false;
        }
        if (sourceFilter !== 'all' && o.source !== sourceFilter) return false;
        if (q) {
          const hit =
            o.orderNumber.toLowerCase().includes(q) ||
            o.customerName.toLowerCase().includes(q) ||
            o.customerPhone.toLowerCase().includes(q) ||
            o.items.some((i) => i.productName.toLowerCase().includes(q));
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [state.orders, period, startDate, endDate, channelFilter, sourceFilter, search]);

  const periodLabel = useMemo(() => {
    if (period === 'Lifetime') return 'Lifetime';
    return `${period} (${formatShortRange(startDate, endDate)})`;
  }, [period, startDate, endDate]);

  const metrics = useMemo(() => {
    let grossSalesBDT = 0;
    let netConfirmedSalesBDT = 0;
    let collectedCodBDT = 0;
    let pendingCodBDT = 0;
    let cancelledOrReturnLossBDT = 0;
    let estProfitBDT = 0;
    let totalUnits = 0;
    let totalDiscountBDT = 0;
    let totalDeliveryBDT = 0;

    let retailOrders = 0;
    let retailSales = 0;
    let wholesaleOrders = 0;
    let wholesaleSales = 0;

    let deliveredCount = 0;
    let activeTransitCount = 0;
    let holdOrPlacedCount = 0;
    let failedCount = 0;

    const sourceMap: Record<string, { orders: number; sales: number }> = {};

    filteredOrders.forEach((o) => {
      const qty = o.items.reduce((s, it) => s + it.quantity, 0);
      totalUnits += qty;
      grossSalesBDT += o.codAmountBDT;
      totalDiscountBDT += o.discountBDT;
      totalDeliveryBDT += o.deliveryChargeBDT;

      const isFailed = o.status === 'cancelled' || o.status === 'return' || o.courierStatus === 'cancelled';
      const isDelivered = o.status === 'received' || o.courierStatus === 'delivered';

      if (isFailed) {
        cancelledOrReturnLossBDT += o.codAmountBDT;
        failedCount += 1;
      } else {
        netConfirmedSalesBDT += o.codAmountBDT;
        estProfitBDT += computeOrderProfit(o);
        if (isDelivered) {
          collectedCodBDT += o.codAmountBDT;
          deliveredCount += 1;
        } else {
          pendingCodBDT += o.codAmountBDT;
          if (o.status === 'confirmed' || o.status === 'sent') {
            activeTransitCount += 1;
          } else {
            holdOrPlacedCount += 1;
          }
        }
      }

      if (o.orderType === 'wholesale') {
        wholesaleOrders += 1;
        wholesaleSales += o.codAmountBDT;
      } else {
        retailOrders += 1;
        retailSales += o.codAmountBDT;
      }

      if (!sourceMap[o.source]) sourceMap[o.source] = { orders: 0, sales: 0 };
      sourceMap[o.source].orders += 1;
      sourceMap[o.source].sales += o.codAmountBDT;
    });

    const totalOrders = filteredOrders.length;
    const activeOrdersCount = totalOrders - failedCount;
    const avgOrderValueBDT = activeOrdersCount > 0 ? Math.round(netConfirmedSalesBDT / activeOrdersCount) : 0;
    const marginPct =
      netConfirmedSalesBDT > 0 ? Math.round((estProfitBDT / netConfirmedSalesBDT) * 100) : 0;

    const topSources = Object.entries(sourceMap)
      .map(([name, v]) => ({
        name,
        orders: v.orders,
        sales: v.sales,
        pct: grossSalesBDT > 0 ? Math.round((v.sales / grossSalesBDT) * 100) : 0,
      }))
      .sort((a, b) => b.sales - a.sales);

    return {
      totalOrders,
      totalUnits,
      grossSalesBDT,
      netConfirmedSalesBDT,
      collectedCodBDT,
      pendingCodBDT,
      cancelledOrReturnLossBDT,
      estProfitBDT,
      totalDiscountBDT,
      totalDeliveryBDT,
      avgOrderValueBDT,
      marginPct,
      retailOrders,
      retailSales,
      wholesaleOrders,
      wholesaleSales,
      deliveredCount,
      activeTransitCount,
      holdOrPlacedCount,
      failedCount,
      topSources,
    };
  }, [filteredOrders, productCostMap]);

  const dailyRows: SalesReportDailyRow[] = useMemo(() => {
    const byDay: Record<string, SalesReportDailyRow> = {};
    filteredOrders.forEach((o) => {
      const ymd = toYmd(new Date(o.createdAt));
      if (!byDay[ymd]) {
        byDay[ymd] = {
          dateLabel: ymd,
          ordersCount: 0,
          units: 0,
          retailOrders: 0,
          wholesaleOrders: 0,
          grossSalesBDT: 0,
          discountBDT: 0,
          deliveryBDT: 0,
          netSalesBDT: 0,
          estProfitBDT: 0,
          deliveredCount: 0,
          returnedCount: 0,
        };
      }
      const row = byDay[ymd];
      const qty = o.items.reduce((s, it) => s + it.quantity, 0);
      row.ordersCount += 1;
      row.units += qty;
      if (o.orderType === 'wholesale') row.wholesaleOrders += 1;
      else row.retailOrders += 1;

      row.grossSalesBDT += o.codAmountBDT;
      row.discountBDT += o.discountBDT;
      row.deliveryBDT += o.deliveryChargeBDT;

      const isFailed = o.status === 'cancelled' || o.status === 'return' || o.courierStatus === 'cancelled';
      const isDelivered = o.status === 'received' || o.courierStatus === 'delivered';
      if (isFailed) {
        row.returnedCount += 1;
      } else {
        row.netSalesBDT += o.codAmountBDT;
        row.estProfitBDT += computeOrderProfit(o);
        if (isDelivered) row.deliveredCount += 1;
      }
    });
    return Object.values(byDay).sort((a, b) => b.dateLabel.localeCompare(a.dateLabel));
  }, [filteredOrders, productCostMap]);

  const invoiceRows: SalesReportInvoiceRow[] = useMemo(
    () =>
      filteredOrders.map((o) => ({
        orderNumber: o.orderNumber,
        dateLabel: toYmd(new Date(o.createdAt)),
        customerName: o.customerName,
        customerPhone: o.customerPhone,
        channel: o.orderType === 'wholesale' ? 'Wholesale' : 'Retail',
        source: o.source,
        itemsSummary: o.items.map((i) => `${i.productName} ×${i.quantity}`).join(', '),
        units: o.items.reduce((s, it) => s + it.quantity, 0),
        subtotalBDT: o.subtotalBDT,
        discountBDT: o.discountBDT,
        deliveryBDT: o.deliveryChargeBDT,
        netSalesBDT: o.codAmountBDT,
        estProfitBDT: computeOrderProfit(o),
        status: o.status,
      })),
    [filteredOrders, productCostMap]
  );

  const topProducts = useMemo(() => {
    const map: Record<
      string,
      { name: string; units: number; orders: number; revenue: number; profit: number }
    > = {};
    filteredOrders.forEach((o) => {
      if (o.status === 'cancelled' || o.status === 'return') return;
      o.items.forEach((it) => {
        if (!map[it.productId]) {
          map[it.productId] = {
            name: it.productName,
            units: 0,
            orders: 0,
            revenue: 0,
            profit: 0,
          };
        }
        const itemRev = it.unitPriceBDT * it.quantity;
        const itemCost =
          (productCostMap[it.productId] ?? Math.round(it.unitPriceBDT * 0.6)) * it.quantity;
        map[it.productId].units += it.quantity;
        map[it.productId].orders += 1;
        map[it.productId].revenue += itemRev;
        map[it.productId].profit += itemRev - itemCost;
      });
    });
    const list = Object.values(map).sort((a, b) => b.revenue - a.revenue);
    const maxRev = Math.max(1, ...list.map((p) => p.revenue));
    return list.map((p) => ({ ...p, sharePct: Math.round((p.revenue / maxRev) * 100) }));
  }, [filteredOrders, productCostMap]);

  const exportSummary: SalesReportSummary = {
    periodLabel,
    totalOrders: metrics.totalOrders,
    totalUnits: metrics.totalUnits,
    grossSalesBDT: metrics.grossSalesBDT,
    netConfirmedSalesBDT: metrics.netConfirmedSalesBDT,
    collectedCodBDT: metrics.collectedCodBDT,
    pendingCodBDT: metrics.pendingCodBDT,
    estProfitBDT: metrics.estProfitBDT,
    cancelledOrReturnLossBDT: metrics.cancelledOrReturnLossBDT,
  };

  const autoHoldThreshold = state.shopSettings.orderSettings.autoHoldBelowPct ?? 50;

  return (
    <div className="space-y-5">
      {/* Top Hero Banner + Easy Filters & Export */}
      <div className="rounded-2xl bg-gradient-to-br from-zinc-950 via-zinc-900 to-neutral-900 text-white border border-zinc-800 p-5 shadow-lg">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-500/15 border border-orange-500/30 text-orange-400 text-[11px] font-bold mb-2">
              <Sparkles className="w-3.5 h-3.5" /> Unique & Easy Sales Sheet
            </div>
            <h2 className="text-xl font-extrabold tracking-tight">
              Sales Report · সহজ সেলস রিপোর্ট
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              এক নজরে দৈনিক বিক্রি, ক্যাশ কালেকশন, বাকি COD, চ্যানেল পারফরম্যান্স ও আনুমানিক লাভ দেখুন
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            <button
              type="button"
              disabled={invoiceRows.length === 0}
              onClick={() => {
                void downloadSalesReportPdf(
                  invoiceRows,
                  exportSummary,
                  state.shopSettings.shopName
                );
                showToast('Sales Report PDF downloaded.');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white text-xs font-bold cursor-pointer transition-colors"
            >
              <FileText className="w-3.5 h-3.5" /> PDF Download
            </button>
            <button
              type="button"
              disabled={invoiceRows.length === 0}
              onClick={() => {
                downloadSalesReportExcel(invoiceRows, dailyRows, exportSummary);
                showToast('Sales Report Excel (.xlsx) downloaded.');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-bold cursor-pointer transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Excel (.xlsx)
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-100 text-xs font-semibold cursor-pointer transition-colors"
            >
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
          </div>
        </div>

        {/* Easy Filter Row */}
        <div className="mt-4 pt-4 border-t border-zinc-800 flex flex-wrap items-center gap-2.5 no-print">
          <div className="text-slate-900">
            <DateRangePicker
              value={{ period, startDate, endDate }}
              onChange={(r) => {
                setPeriod(r.period);
                setStartDate(r.startDate);
                setEndDate(r.endDate);
              }}
            />
          </div>

          <div className="inline-flex p-0.5 rounded-xl bg-zinc-800 border border-zinc-700 text-xs">
            {(
              [
                { id: 'all', label: 'All Channels' },
                { id: 'retail', label: 'Online Retail' },
                { id: 'wholesale', label: 'Wholesale' },
              ] as const
            ).map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => setChannelFilter(ch.id)}
                className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition-colors ${
                  channelFilter === ch.id
                    ? 'bg-[#EA580C] text-white'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                {ch.label}
              </button>
            ))}
          </div>

          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-100 focus:outline-none cursor-pointer"
          >
            <option value="all">Source: All</option>
            {['Website', 'Landing Page', 'Messenger', 'Facebook', 'TikTok', 'Instagram', 'Phone call'].map(
              (s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              )
            )}
          </select>

          <div className="relative flex-1 min-w-[200px] max-w-xs ml-auto">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search invoice, customer, product..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-zinc-800 border border-zinc-700 text-xs text-white placeholder:text-zinc-400 focus:outline-none focus:border-orange-500"
            />
          </div>
        </div>
      </div>

      {/* 4 Crisp KPI Snapshot Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Gross Sales · মোট অর্ডার
            </span>
            <span className="w-8 h-8 rounded-xl bg-orange-50 dark:bg-orange-950/50 text-[#EA580C] flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-2 tabular-nums">
            ৳{metrics.grossSalesBDT.toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            {metrics.totalOrders} invoices · {metrics.totalUnits} pcs sold
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Net Active Sales · কার্যকর বিক্রি
            </span>
            <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-extrabold text-emerald-600 mt-2 tabular-nums">
            ৳{metrics.netConfirmedSalesBDT.toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Avg Order Value: <strong className="text-slate-700 dark:text-slate-200">৳{metrics.avgOrderValueBDT.toLocaleString()}</strong>
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Cash & Pending COD
            </span>
            <span className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-2 tabular-nums">
            ৳{metrics.collectedCodBDT.toLocaleString()}
            <span className="text-xs font-semibold text-blue-600 ml-1.5">collected</span>
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Pending/In-Transit: <strong className="text-amber-600">৳{metrics.pendingCodBDT.toLocaleString()}</strong>
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Est. Net Profit · আনুমানিক লাভ
            </span>
            <span className="w-8 h-8 rounded-xl bg-violet-50 dark:bg-violet-950/50 text-violet-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-2 tabular-nums">
            ৳{metrics.estProfitBDT.toLocaleString()}
            <span className="ml-1.5 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px] font-bold">
              {metrics.marginPct}%
            </span>
          </p>
          <p className="text-[11px] text-rose-500 mt-1 inline-flex items-center gap-1">
            <RotateCcw className="w-3 h-3" /> Return/Cancel: ৳{metrics.cancelledOrReturnLossBDT.toLocaleString()}
          </p>
        </div>
      </div>

      {/* 3-Card Easy Breakdown Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Card 1: Retail vs Wholesale */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              Retail vs Wholesale Split
            </h3>
            <Layers className="w-4 h-4 text-[#EA580C]" />
          </div>
          {(() => {
            const total = Math.max(1, metrics.retailSales + metrics.wholesaleSales);
            const retailPct = Math.round((metrics.retailSales / total) * 100);
            const wholesalePct = 100 - retailPct;
            return (
              <>
                <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
                  <div className="bg-emerald-500 h-full" style={{ width: `${retailPct}%` }} />
                  <div className="bg-[#EA580C] h-full" style={{ width: `${wholesalePct}%` }} />
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/50">
                    <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                      Online Retail ({retailPct}%)
                    </p>
                    <p className="font-extrabold text-sm tabular-nums mt-0.5">
                      ৳{metrics.retailSales.toLocaleString()}
                    </p>
                    <p className="text-[10px] text-slate-500">{metrics.retailOrders} orders</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-orange-50/70 dark:bg-orange-950/30 border border-orange-200/70 dark:border-orange-900/50">
                    <p className="text-[11px] font-semibold text-orange-700 dark:text-orange-300">
                      Wholesale ({wholesalePct}%)
                    </p>
                    <p className="font-extrabold text-sm tabular-nums mt-0.5">
                      ৳{metrics.wholesaleSales.toLocaleString()}
                    </p>
                    <p className="text-[10px] text-slate-500">{metrics.wholesaleOrders} orders</p>
                  </div>
                </div>
              </>
            );
          })()}
        </div>

        {/* Card 2: Sales by Source */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-2.5">
          <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
            Sales by Source · কোন মাধ্যম থেকে বিক্রি
          </h3>
          {metrics.topSources.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">No sales in selected range.</p>
          ) : (
            <div className="space-y-2">
              {metrics.topSources.slice(0, 4).map((src) => (
                <div key={src.name} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {src.name}{' '}
                      <span className="text-[10px] text-slate-400 font-normal">
                        ({src.orders})
                      </span>
                    </span>
                    <span className="font-bold tabular-nums">
                      ৳{src.sales.toLocaleString()}{' '}
                      <span className="text-[10px] text-slate-400 font-normal">({src.pct}%)</span>
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#EA580C] to-amber-500"
                      style={{ width: `${Math.max(4, src.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Card 3: Order Outcome Snapshot */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-2.5">
          <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
            Order Outcome · ডেলিভারি ও রিটার্ন অবস্থা
          </h3>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200/70 dark:border-teal-900/50">
              <p className="text-[11px] font-semibold text-teal-700 dark:text-teal-300">Delivered</p>
              <p className="text-lg font-extrabold tabular-nums">{metrics.deliveredCount}</p>
            </div>
            <div className="p-2.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900/50">
              <p className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                Confirmed / Sent
              </p>
              <p className="text-lg font-extrabold tabular-nums">{metrics.activeTransitCount}</p>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/50">
              <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                Placed / Hold
              </p>
              <p className="text-lg font-extrabold tabular-nums">{metrics.holdOrPlacedCount}</p>
            </div>
            <div className="p-2.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-900/50">
              <p className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                Return / Cancel
              </p>
              <p className="text-lg font-extrabold tabular-nums">{metrics.failedCount}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Easy Sales Tables */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('daily')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                activeTab === 'daily'
                  ? 'bg-[#EA580C] text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" /> Daily Sales Sheet ({dailyRows.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ledger')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                activeTab === 'ledger'
                  ? 'bg-[#EA580C] text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Receipt className="w-3.5 h-3.5" /> Invoice Ledger ({invoiceRows.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('products')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                activeTab === 'products'
                  ? 'bg-[#EA580C] text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" /> Top Products ({topProducts.length})
            </button>
          </div>
          <span className="text-[11px] font-medium text-slate-400">
            Showing {periodLabel}
          </span>
        </div>

        {/* TAB 1: DAILY SALES SHEET */}
        {activeTab === 'daily' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[780px]">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-3 text-right">Orders</th>
                  <th className="py-3 px-3 text-right">Qty</th>
                  <th className="py-3 px-3">Retail / Wholesale</th>
                  <th className="py-3 px-3 text-right">Gross Sales</th>
                  <th className="py-3 px-3 text-right">Discount</th>
                  <th className="py-3 px-3 text-right">Net Active</th>
                  <th className="py-3 px-3 text-right">Est. Profit</th>
                  <th className="py-3 px-4 text-right">Delivered / Ret.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {dailyRows.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-slate-400">
                      No orders found for the selected filter.
                    </td>
                  </tr>
                ) : (
                  dailyRows.map((d) => (
                    <tr
                      key={d.dateLabel}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-white tabular-nums">
                        {d.dateLabel}
                      </td>
                      <td className="py-3 px-3 text-right font-bold tabular-nums">
                        {d.ordersCount}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums text-slate-500">
                        {d.units} pcs
                      </td>
                      <td className="py-3 px-3">
                        <span className="text-emerald-600 font-semibold">{d.retailOrders} R</span>
                        <span className="text-slate-300 mx-1">·</span>
                        <span className="text-orange-600 font-semibold">{d.wholesaleOrders} W</span>
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums">
                        ৳{d.grossSalesBDT.toLocaleString()}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums text-slate-400">
                        {d.discountBDT > 0 ? `-৳${d.discountBDT.toLocaleString()}` : '-'}
                      </td>
                      <td className="py-3 px-3 text-right font-extrabold text-slate-900 dark:text-white tabular-nums">
                        ৳{d.netSalesBDT.toLocaleString()}
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-emerald-600 tabular-nums">
                        ৳{d.estProfitBDT.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums">
                        <span className="text-teal-600 font-bold">{d.deliveredCount}</span>
                        <span className="text-slate-300 mx-1">/</span>
                        <span className="text-rose-500 font-bold">{d.returnedCount}</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {dailyRows.length > 0 && (
                <tfoot>
                  <tr className="border-t-2 border-slate-200 dark:border-slate-700 bg-orange-50/60 dark:bg-orange-950/20 font-extrabold text-slate-900 dark:text-white">
                    <td className="py-3.5 px-4">Grand Total ({dailyRows.length} days)</td>
                    <td className="py-3.5 px-3 text-right tabular-nums">{metrics.totalOrders}</td>
                    <td className="py-3.5 px-3 text-right tabular-nums">{metrics.totalUnits} pcs</td>
                    <td className="py-3.5 px-3">
                      {metrics.retailOrders} R · {metrics.wholesaleOrders} W
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums">
                      ৳{metrics.grossSalesBDT.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums text-rose-600">
                      -৳{metrics.totalDiscountBDT.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums text-[#EA580C]">
                      ৳{metrics.netConfirmedSalesBDT.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums text-emerald-600">
                      ৳{metrics.estProfitBDT.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums">
                      {metrics.deliveredCount} / {metrics.failedCount}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}

        {/* TAB 2: INVOICE-BY-INVOICE LEDGER */}
        {activeTab === 'ledger' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[900px]">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-4">Invoice & Date</th>
                  <th className="py-3 px-3">Customer</th>
                  <th className="py-3 px-3">Channel / Source</th>
                  <th className="py-3 px-3">Products</th>
                  <th className="py-3 px-3 text-right">Qty</th>
                  <th className="py-3 px-3 text-right">Discount</th>
                  <th className="py-3 px-3 text-right">Net COD</th>
                  <th className="py-3 px-3 text-right">Est. Profit</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-slate-400">
                      No matching invoices.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((o) => {
                    const qty = o.items.reduce((s, it) => s + it.quantity, 0);
                    const profit = computeOrderProfit(o);
                    const gradeInfo = classifyCustomerGrade(
                      o.customerSuccessRate,
                      autoHoldThreshold
                    );
                    return (
                      <tr key={o.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4">
                          <p className="font-bold text-slate-900 dark:text-white tabular-nums">
                            #{o.orderNumber}
                          </p>
                          <p className="text-[10px] text-slate-400 tabular-nums">
                            {toYmd(new Date(o.createdAt))}
                          </p>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold">{o.customerName}</span>
                            <span
                              className={`px-1.5 py-0.5 rounded-full border text-[9px] font-bold ${gradeInfo.badgeClass}`}
                            >
                              {gradeInfo.shortLabel}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400 font-mono">{o.customerPhone}</p>
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              o.orderType === 'wholesale'
                                ? 'bg-orange-100 text-orange-700'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {o.orderType === 'wholesale' ? 'Wholesale' : 'Retail'}
                          </span>
                          <p className="text-[10px] text-slate-400 mt-0.5">{o.source}</p>
                        </td>
                        <td className="py-3 px-3 max-w-[220px]">
                          <p className="truncate font-medium text-slate-700 dark:text-slate-200">
                            {o.items.map((i) => `${i.productName} ×${i.quantity}`).join(', ')}
                          </p>
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums">{qty}</td>
                        <td className="py-3 px-3 text-right tabular-nums text-slate-400">
                          {o.discountBDT > 0 ? `-৳${o.discountBDT.toLocaleString()}` : '-'}
                        </td>
                        <td className="py-3 px-3 text-right font-extrabold tabular-nums">
                          ৳{o.codAmountBDT.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-right font-bold text-emerald-600 tabular-nums">
                          ৳{profit.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold capitalize ${STATUS_STYLE[o.status]}`}
                          >
                            {o.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              {filteredOrders.length > 0 && (
                <tfoot>
                  <tr className="border-t-2 border-slate-200 dark:border-slate-700 bg-orange-50/60 dark:bg-orange-950/20 font-extrabold text-slate-900 dark:text-white">
                    <td colSpan={4} className="py-3.5 px-4">
                      Grand Total ({filteredOrders.length} invoices)
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums">{metrics.totalUnits}</td>
                    <td className="py-3.5 px-3 text-right tabular-nums text-rose-600">
                      -৳{metrics.totalDiscountBDT.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums text-[#EA580C]">
                      ৳{metrics.grossSalesBDT.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums text-emerald-600">
                      ৳{metrics.estProfitBDT.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4" />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}

        {/* TAB 3: TOP SELLING PRODUCTS */}
        {activeTab === 'products' && (
          <div className="p-5 space-y-3">
            {topProducts.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">
                No confirmed product sales in selected range.
              </p>
            ) : (
              topProducts.map((p, idx) => (
                <div
                  key={p.name}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-zinc-900 text-white text-[11px] font-bold flex items-center justify-center">
                        #{idx + 1}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">{p.name}</span>
                      <span className="text-[11px] text-slate-500">
                        {p.units} pcs · {p.orders} orders
                      </span>
                    </div>
                    <div className="flex items-center gap-4 tabular-nums">
                      <span className="font-extrabold text-slate-900 dark:text-white">
                        Revenue: ৳{p.revenue.toLocaleString()}
                      </span>
                      <span className="font-bold text-emerald-600">
                        Profit: ৳{p.profit.toLocaleString()}
                      </span>
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#EA580C] to-amber-500"
                      style={{ width: `${Math.max(5, p.sharePct)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
