import React, { useMemo, useState } from 'react';
import {
  ShoppingCart,
  CheckCircle2,
  PauseCircle,
  XCircle,
  FileText,
  Truck,
  PackageCheck,
  PackageX,
  HelpCircle,
  Check,
  Users,
  Info,
} from 'lucide-react';
import { usePortalStore } from '../../portal/usePortalStore';
import { CourierName, CourierStatus, OrderStatus, PortalPageId } from '../../portal/types';

interface DashboardViewProps {
  onNavigate: (page: PortalPageId) => void;
  onFilterOrders?: (status?: OrderStatus, courierStatus?: CourierStatus) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate, onFilterOrders }) => {
  const { state } = usePortalStore();
  const [selectedCourierTab, setSelectedCourierTab] = useState<'All' | CourierName>('All');

  const todayDateStr = new Date().toISOString().slice(0, 10);

  const metrics = useMemo(() => {
    const byStatus = (s: OrderStatus) => state.orders.filter((o) => o.status === s);
    const sumCod = (list: typeof state.orders) => list.reduce((acc, o) => acc + o.codAmountBDT, 0);

    const placed = byStatus('placed');
    const confirmed = byStatus('confirmed');
    const hold = byStatus('hold');
    const cancelled = byStatus('cancelled');

    const courierFiltered =
      selectedCourierTab === 'All'
        ? state.orders.filter((o) => o.courierStatus !== 'not_booked')
        : state.orders.filter((o) => o.courier === selectedCourierTab && o.courierStatus !== 'not_booked');

    const byCourierStatus = (cs: CourierStatus) =>
      courierFiltered.filter((o) => o.courierStatus === cs);

    const todayOrders = state.orders.filter((o) => o.createdAt.slice(0, 10) === todayDateStr);
    const websiteToday = todayOrders.filter((o) => o.entryMode === 'website').length;
    const landingToday = todayOrders.filter((o) => o.entryMode === 'landing_page').length;

    // Order entry breakdown (for chart: all today's orders or fallback to recent)
    const chartPool = todayOrders.length > 0 ? todayOrders : state.orders;
    const manualList = chartPool.filter((o) => o.entryMode === 'manual');
    const aiList = chartPool.filter((o) => o.entryMode === 'ai');
    const webList = chartPool.filter((o) => o.entryMode === 'website' || o.entryMode === 'landing_page');

    // Source breakdown
    const sourceMap: Record<string, { count: number; cod: number }> = {};
    chartPool.forEach((o) => {
      if (!sourceMap[o.source]) sourceMap[o.source] = { count: 0, cod: 0 };
      sourceMap[o.source].count += 1;
      sourceMap[o.source].cod += o.codAmountBDT;
    });

    return {
      placedCount: placed.length,
      placedCod: sumCod(placed),
      confirmedCount: confirmed.length,
      confirmedCod: sumCod(confirmed),
      holdCount: hold.length,
      holdCod: sumCod(hold),
      cancelledCount: cancelled.length,
      cancelledCod: sumCod(cancelled),
      inReview: byCourierStatus('in_review'),
      pending: byCourierStatus('pending'),
      delivered: byCourierStatus('delivered'),
      partialDelivered: byCourierStatus('partial_delivered'),
      courierCancelled: byCourierStatus('cancelled'),
      websiteToday,
      landingToday,
      chartTotal: chartPool.length,
      manualCount: manualList.length,
      manualCod: sumCod(manualList),
      aiCount: aiList.length,
      aiCod: sumCod(aiList),
      webCount: webList.length,
      webCod: sumCod(webList),
      sources: Object.entries(sourceMap).sort((a, b) => b[1].count - a[1].count),
    };
  }, [state.orders, selectedCourierTab, todayDateStr]);

  const moderatorStats = useMemo(() => {
    return state.moderators
      .map((mod) => {
        const modOrders = state.orders.filter((o) => o.moderatorId === mod.id);
        const placed = modOrders.length;
        const confirmed = modOrders.filter((o) =>
          ['confirmed', 'sent', 'received'].includes(o.status)
        ).length;
        return {
          ...mod,
          placed,
          entryConf: placed > 0 ? Math.min(placed, confirmed + 1) : 0,
          confirmed,
        };
      })
      .sort((a, b) => b.placed - a.placed);
  }, [state.moderators, state.orders]);

  const goToOrders = (status?: OrderStatus, courierStatus?: CourierStatus) => {
    if (onFilterOrders) {
      onFilterOrders(status, courierStatus);
    } else {
      onNavigate('orders');
    }
  };

  // Donut calculations for Order Entry
  const entrySegments = [
    { label: 'Manual', count: metrics.manualCount, cod: metrics.manualCod, color: '#F59E0B' },
    { label: 'AI agent', count: metrics.aiCount, cod: metrics.aiCod, color: '#10B981' },
    { label: 'Storefront / LP', count: metrics.webCount, cod: metrics.webCod, color: '#F97316' },
  ].filter((s) => s.count > 0);

  const sourceColors = ['#F97316', '#EC4899', '#10B981', '#F59E0B', '#3B82F6', '#8B5CF6'];

  const renderDonut = (
    segments: { label: string; count: number; color: string }[],
    centerNum: number,
    centerSub: string
  ) => {
    const total = segments.reduce((s, x) => s + x.count, 0) || 1;
    const radius = 38;
    const circumference = 2 * Math.PI * radius;
    let cumulative = 0;

    return (
      <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="transparent"
            stroke="#E2E8F0"
            strokeWidth="12"
            className="dark:stroke-slate-800"
          />
          {segments.map((seg) => {
            const fraction = seg.count / total;
            const dash = fraction * circumference;
            const offset = -cumulative * circumference;
            cumulative += fraction;
            return (
              <circle
                key={seg.label}
                cx="50"
                cy="50"
                r={radius}
                fill="transparent"
                stroke={seg.color}
                strokeWidth="12"
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={offset}
                strokeLinecap="butt"
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-lg font-extrabold text-slate-900 dark:text-white tabular-nums leading-none">
            {centerNum}
          </span>
          <span className="text-[10px] text-slate-400 mt-0.5">{centerSub}</span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Top 4 Gradient Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Placed */}
        <button
          type="button"
          onClick={() => goToOrders('placed')}
          className="relative overflow-hidden rounded-2xl p-5 text-left text-white bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] shadow-sm hover:brightness-105 transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-semibold opacity-95">
            <span className="flex items-center gap-1.5">
              Placed <Info className="w-3.5 h-3.5 opacity-75" />
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 text-[10px]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-300" /> now
            </span>
          </div>
          <p className="text-3xl font-extrabold mt-2 tabular-nums">{metrics.placedCount}</p>
          <p className="text-xs font-medium mt-1.5 opacity-90 tabular-nums">
            COD ৳{metrics.placedCod.toLocaleString('en-US')}
          </p>
          <ShoppingCart className="w-16 h-16 absolute -right-2 -bottom-2 opacity-15" />
        </button>

        {/* Confirmed */}
        <button
          type="button"
          onClick={() => goToOrders('confirmed')}
          className="relative overflow-hidden rounded-2xl p-5 text-left text-white bg-gradient-to-br from-[#059669] to-[#047857] shadow-sm hover:brightness-105 transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-semibold opacity-95">
            <span className="flex items-center gap-1.5">
              Confirmed <Info className="w-3.5 h-3.5 opacity-75" />
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 text-[10px]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-200" /> now
            </span>
          </div>
          <p className="text-3xl font-extrabold mt-2 tabular-nums">{metrics.confirmedCount}</p>
          <p className="text-xs font-medium mt-1.5 opacity-90 tabular-nums">
            COD ৳{metrics.confirmedCod.toLocaleString('en-US')}
          </p>
          <CheckCircle2 className="w-16 h-16 absolute -right-2 -bottom-2 opacity-15" />
        </button>

        {/* Hold */}
        <button
          type="button"
          onClick={() => goToOrders('hold')}
          className="relative overflow-hidden rounded-2xl p-5 text-left text-white bg-gradient-to-br from-[#F59E0B] to-[#EA580C] shadow-sm hover:brightness-105 transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-semibold opacity-95">
            <span className="flex items-center gap-1.5">
              Hold <Info className="w-3.5 h-3.5 opacity-75" />
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 text-[10px]">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-100" /> now
            </span>
          </div>
          <p className="text-3xl font-extrabold mt-2 tabular-nums">{metrics.holdCount}</p>
          <p className="text-xs font-medium mt-1.5 opacity-90 tabular-nums">
            COD ৳{metrics.holdCod.toLocaleString('en-US')}
          </p>
          <PauseCircle className="w-16 h-16 absolute -right-2 -bottom-2 opacity-15" />
        </button>

        {/* Cancelled */}
        <button
          type="button"
          onClick={() => goToOrders('cancelled')}
          className="relative overflow-hidden rounded-2xl p-5 text-left text-white bg-gradient-to-br from-[#EF4444] to-[#DC2626] shadow-sm hover:brightness-105 transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-semibold opacity-95">
            <span className="flex items-center gap-1.5">
              Cancelled <Info className="w-3.5 h-3.5 opacity-75" />
            </span>
            <span className="px-2 py-0.5 rounded-full bg-white/15 text-[10px]">This month</span>
          </div>
          <p className="text-3xl font-extrabold mt-2 tabular-nums">{metrics.cancelledCount}</p>
          <p className="text-xs font-medium mt-1.5 opacity-90 tabular-nums">
            COD ৳{metrics.cancelledCod.toLocaleString('en-US')}
          </p>
          <XCircle className="w-16 h-16 absolute -right-2 -bottom-2 opacity-15" />
        </button>
      </div>

      {/* Courier Status Section */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              Courier status <Info className="w-3.5 h-3.5 text-slate-400" />
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Where parcels are after booking — click a card to open those orders
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', 'Steadfast', 'CarryBee', 'Pathao'] as const).map((tab) => {
              const active = selectedCourierTab === tab;
              const dotColor =
                tab === 'Steadfast'
                  ? 'bg-emerald-500'
                  : tab === 'CarryBee'
                  ? 'bg-indigo-500'
                  : tab === 'Pathao'
                  ? 'bg-rose-500'
                  : '';
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setSelectedCourierTab(tab)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#EA580C] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {dotColor && <span className={`w-2 h-2 rounded-full ${dotColor}`} />}
                  <span>{tab}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {[
            {
              group: 'Booked',
              label: 'In Review',
              dot: 'bg-indigo-500',
              border: 'border-t-indigo-500',
              list: metrics.inReview,
              cs: 'in_review' as CourierStatus,
              icon: <FileText className="w-7 h-7 text-indigo-500/20" />,
            },
            {
              group: 'On the way',
              label: 'Pending',
              dot: 'bg-purple-500',
              border: 'border-t-purple-500',
              list: metrics.pending,
              cs: 'pending' as CourierStatus,
              icon: <Truck className="w-7 h-7 text-purple-500/20" />,
            },
            {
              group: 'Finished',
              label: 'Delivered',
              dot: 'bg-emerald-500',
              border: 'border-t-emerald-500',
              list: metrics.delivered,
              cs: 'delivered' as CourierStatus,
              icon: <PackageCheck className="w-7 h-7 text-emerald-500/20" />,
            },
            {
              group: 'Partial',
              label: 'Partial Delivered',
              dot: 'bg-teal-500',
              border: 'border-t-teal-500',
              list: metrics.partialDelivered,
              cs: 'partial_delivered' as CourierStatus,
              icon: <PackageCheck className="w-7 h-7 text-teal-500/20" />,
            },
            {
              group: 'This month',
              label: 'Cancelled by courier',
              dot: 'bg-rose-500',
              border: 'border-t-rose-500',
              list: metrics.courierCancelled,
              cs: 'cancelled' as CourierStatus,
              icon: <PackageX className="w-7 h-7 text-rose-500/20" />,
            },
            {
              group: 'Check',
              label: 'Unknown',
              dot: 'bg-red-500',
              border: 'border-t-red-500',
              list: [],
              cs: undefined,
              icon: <HelpCircle className="w-7 h-7 text-red-500/20" />,
            },
          ].map((card) => {
            const cod = card.list.reduce((s, o) => s + o.codAmountBDT, 0);
            return (
              <div key={card.label} className="space-y-1.5">
                <p className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                  <span className={`w-1.5 h-1.5 rounded-full ${card.dot}`} />
                  {card.group}
                </p>
                <button
                  type="button"
                  onClick={() => goToOrders(undefined, card.cs)}
                  className={`w-full relative overflow-hidden text-left p-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 border-t-2 ${card.border} hover:bg-white dark:hover:bg-slate-800 transition-colors cursor-pointer`}
                >
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 truncate">
                    <span className={`w-1.5 h-1.5 rounded-full ${card.dot} shrink-0`} />
                    <span className="truncate">{card.label}</span>
                  </p>
                  <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-2 tabular-nums">
                    {card.list.length}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500 mt-1 tabular-nums">
                    COD ৳{cod.toLocaleString('en-US')}
                  </p>
                  <div className="absolute right-2 bottom-2">{card.icon}</div>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Shop Overview Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white font-bold text-sm flex items-center justify-center">
              AS
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {state.shopSettings.shopName}
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold">
                  ✓ domain active
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Luxury Maison · {state.shopSettings.domain}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('billing')}
              className="px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-semibold cursor-pointer hover:bg-emerald-100"
            >
              ✓ Subscription active
            </button>
            <button
              type="button"
              onClick={() => onNavigate('sms-credits')}
              className="px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-semibold tabular-nums cursor-pointer hover:bg-emerald-100"
            >
              💬 SMS {state.smsBalance}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-4">
          <div className="space-y-3">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-slate-500">Website today</p>
                <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums">
                  {metrics.websiteToday}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Landing page today</p>
                <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums">
                  {metrics.landingToday}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500">Channel accounts</p>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 mt-1">
                  Facebook Page · Instagram · WhatsApp Business
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('inbox')}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                Open Inbox →
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-slate-500">Courier accounts</p>
                <button
                  type="button"
                  onClick={() => onNavigate('courier-integrations')}
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  Configure
                </button>
              </div>
              <div className="space-y-2">
                {state.couriers
                  .filter((c) => c.connected)
                  .map((c) => (
                    <div key={c.id} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: c.color }}
                        />
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {c.id}
                        </span>
                        {c.isDefault && (
                          <span className="px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-200 text-[10px] font-semibold">
                            default
                          </span>
                        )}
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold inline-flex items-center gap-1">
                        <Check className="w-3 h-3" /> connected
                      </span>
                    </div>
                  ))}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500">Pixels</p>
                <div className="flex flex-wrap items-center gap-2 mt-1 text-xs font-semibold">
                  <span className="text-slate-800 dark:text-slate-200">
                    Meta Pixel {state.trackingSettings.metaCapiEnabled ? '+ CAPI' : ''}
                  </span>
                  <span className="text-emerald-600">· TikTok Events</span>
                  {state.trackingSettings.clarityEnabled && (
                    <span className="text-indigo-600">· Clarity Live</span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('tracking')}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                Manage
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Moderator Board */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              Moderator board <Info className="w-3.5 h-3.5 text-slate-400" />
            </h2>
            <p className="text-xs text-slate-500">Who is online and how much they are doing</p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => onNavigate('moderators')}
              className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 font-semibold hover:bg-indigo-100 cursor-pointer"
            >
              + Add Moderator
            </button>
            <button
              type="button"
              onClick={() => onNavigate('moderator-report')}
              className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline cursor-pointer"
            >
              Full Report →
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 mb-3">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span className="tabular-nums">
            {state.moderators.filter((m) => m.online).length}/{state.moderators.length} online
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
          {moderatorStats.slice(0, 2).map((mod, idx) => (
            <div
              key={mod.id}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border ${
                idx === 0
                  ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-200/70 dark:border-amber-900/40'
                  : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200/60 dark:border-slate-700'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 text-[11px] font-bold flex items-center justify-center">
                {idx + 1}
              </span>
              <span
                className="w-6 h-6 rounded-full text-white text-[11px] font-bold flex items-center justify-center"
                style={{ backgroundColor: mod.avatarColor }}
              >
                {mod.initials}
              </span>
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{mod.name}</span>
              <span className="text-xs font-bold text-slate-500 tabular-nums">{mod.placed}</span>
            </div>
          ))}
        </div>

        <div className="space-y-2.5">
          {moderatorStats.map((mod) => (
            <div
              key={mod.id}
              className="flex flex-wrap items-center justify-between gap-4 p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40"
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-9 h-9 rounded-full text-white text-sm font-bold flex items-center justify-center shrink-0"
                  style={{ backgroundColor: mod.avatarColor }}
                >
                  {mod.initials}
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">{mod.name}</p>
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    {mod.online ? 'online' : 'offline'}
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        mod.online ? 'bg-emerald-500' : 'bg-slate-400'
                      }`}
                    />
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-6 gap-4 sm:gap-7 text-center">
                <div>
                  <p className="text-xs font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {mod.placed}
                  </p>
                  <p className="text-[10px] text-slate-400">placed</p>
                </div>
                <div>
                  <p className="text-xs font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {mod.entryConf}
                  </p>
                  <p className="text-[10px] text-slate-400">entry conf.</p>
                </div>
                <div>
                  <p className="text-xs font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {mod.confirmed}
                  </p>
                  <p className="text-[10px] text-slate-400">conf.</p>
                </div>
                <div>
                  <p className="text-xs font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {mod.repliesToday}
                  </p>
                  <p className="text-[10px] text-slate-400">replies</p>
                </div>
                <div>
                  <p className="text-xs font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {mod.openChats}
                  </p>
                  <p className="text-[10px] text-slate-400">open</p>
                </div>
                <div>
                  <p className="text-xs font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {mod.avgReplyMinutes}m
                  </p>
                  <p className="text-[10px] text-slate-400">avg reply</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Order Entry & Customer Source Donut Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              Order entry <Info className="w-3.5 h-3.5 text-slate-400" />
            </h3>
            <p className="text-xs text-slate-500 mb-4">How recent orders got entered</p>

            <div className="flex flex-col sm:flex-row items-center gap-6">
              {renderDonut(entrySegments, metrics.chartTotal, 'orders')}
              <div className="flex-1 w-full space-y-2.5">
                {entrySegments.map((seg) => {
                  const pct = Math.round((seg.count / (metrics.chartTotal || 1)) * 100);
                  return (
                    <div key={seg.label} className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-medium">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: seg.color }}
                        />
                        {seg.label}
                      </span>
                      <span className="tabular-nums text-slate-600 dark:text-slate-400">
                        ৳{seg.cod.toLocaleString('en-US')}{' '}
                        <strong className="text-slate-900 dark:text-white ml-2">{pct}%</strong>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium">
              <Users className="w-3.5 h-3.5 text-indigo-500" />
              Meta Purchase{' '}
              <span className="font-bold text-emerald-600">
                SENT {state.orders.filter((o) => o.status !== 'cancelled').length}
              </span>
            </span>
            <span className="text-slate-300">·</span>
            <span className="text-slate-600 dark:text-slate-300 font-medium">
              TikTok{' '}
              <span className="font-bold text-emerald-600">
                SENT {state.orders.filter((o) => o.source === 'TikTok').length}
              </span>
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            Customer source <Info className="w-3.5 h-3.5 text-slate-400" />
          </h3>
          <p className="text-xs text-slate-500 mb-4">Which platform brought recent orders</p>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            {renderDonut(
              metrics.sources.map(([name, info], idx) => ({
                label: name,
                count: info.count,
                color: sourceColors[idx % sourceColors.length],
              })),
              metrics.chartTotal,
              'orders'
            )}
            <div className="flex-1 w-full space-y-2.5">
              {metrics.sources.slice(0, 5).map(([name, info], idx) => {
                const pct = Math.round((info.count / (metrics.chartTotal || 1)) * 100);
                return (
                  <div key={name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-medium">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: sourceColors[idx % sourceColors.length] }}
                      />
                      {name}
                    </span>
                    <span className="tabular-nums text-slate-600 dark:text-slate-400">
                      ৳{info.cod.toLocaleString('en-US')}{' '}
                      <strong className="text-slate-900 dark:text-white ml-2">{pct}%</strong>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
