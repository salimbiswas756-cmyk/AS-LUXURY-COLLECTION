import React, { useMemo, useState } from 'react';
import {
  Send,
  Sparkles,
  Plus,
  Search,
  CheckCircle2,
  CreditCard,
  LifeBuoy,
  PlayCircle,
  X,
  SlidersHorizontal,
  Phone,
  MapPin,
  RotateCcw,
  FileText,
  FileSpreadsheet,
  Trash2,
  Edit3,
} from 'lucide-react';
import { usePortalStore } from '../../portal/usePortalStore';
import { BANGLADESH_DIVISIONS } from '../../portal/seedData';
import { Moderator, PortalPageId } from '../../portal/types';
import {
  BillingInvoiceRecord,
  downloadAllInvoicesPdf,
  downloadCustomersExcel,
  downloadCustomersPdf,
  downloadInvoicePdf,
  downloadInvoicesExcel,
} from '../../utils/invoiceExport';
import { classifyCustomerGrade } from '../../utils/customerRisk';
import { getNextAsInvoiceNumber } from '../../utils/invoiceNumbering';
import { ModeratorAvatar } from './ModeratorAvatar';

// ==================== 1. INBOX VIEW ====================
export const InboxView: React.FC<{ onNavigate: (p: PortalPageId) => void }> = ({ onNavigate }) => {
  const { state, sendInboxReply, createOrder } = usePortalStore();
  const [selectedId, setSelectedId] = useState(state.inbox[0]?.id || '');
  const [draft, setDraft] = useState('');

  const activeConv = state.inbox.find((c) => c.id === selectedId) || state.inbox[0];

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !draft.trim()) return;
    sendInboxReply(activeConv.id, draft);
    setDraft('');
  };

  const handleCaptureOrder = () => {
    if (!activeConv) return;
    const prod = state.products[0];
    const order = createOrder({
      customerName: activeConv.customerName,
      customerPhone: activeConv.customerPhone || '01712889944',
      address: 'House 8, Road 3, Uttara Sector 7, Dhaka',
      deliveryZoneName: 'Inside Dhaka',
      deliveryChargeBDT: 65,
      source: activeConv.platform === 'WhatsApp' ? 'Messenger' : activeConv.platform,
      entryMode: 'ai',
      items: [
        {
          productId: prod.id,
          productName: prod.name,
          variant: prod.variants[0] || 'Standard',
          quantity: 1,
          unitPriceBDT: prod.priceBDT,
          image: prod.image,
        },
      ],
    });
    sendInboxReply(
      activeConv.id,
      `Order #${order.orderNumber} confirmed! COD ৳${order.codAmountBDT.toLocaleString()}.`
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[540px]">
      <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3 space-y-1.5">
        <p className="px-2 py-1 text-xs font-bold text-slate-400 uppercase tracking-wider">
          Social Inbox ({state.inbox.length})
        </p>
        {state.inbox.map((conv) => (
          <button
            key={conv.id}
            type="button"
            onClick={() => setSelectedId(conv.id)}
            className={`w-full text-left p-3 rounded-xl transition-colors cursor-pointer ${
              conv.id === activeConv?.id
                ? 'bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800'
                : 'hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold">{conv.customerName}</span>
              <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold">
                {conv.platform}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 truncate mt-1">
              {conv.messages[conv.messages.length - 1]?.text}
            </p>
          </button>
        ))}
      </div>

      {activeConv && (
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold">{activeConv.customerName}</h3>
              <p className="text-[11px] text-slate-400">
                {activeConv.platform} · {activeConv.customerPhone}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCaptureOrder}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EA580C] text-white text-xs font-semibold cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" /> 1-Click AI Order from Chat
              </button>
              <button
                type="button"
                onClick={() => onNavigate('orders')}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
              >
                View Orders
              </button>
            </div>
          </div>

          <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[380px]">
            {activeConv.messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.sender === 'agent' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-xs ${
                    m.sender === 'agent'
                      ? 'bg-[#EA580C] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
                  }`}
                >
                  <p>{m.text}</p>
                  <p className="text-[10px] opacity-70 mt-1">{m.time}</p>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSend}
            className="p-3 border-t border-slate-100 dark:border-slate-800 flex gap-2"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Write a reply..."
              className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EA580C] text-white text-xs font-semibold cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" /> Send
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

// ==================== 2. CUSTOMERS DIRECTORY ====================
export const CustomersView: React.FC = () => {
  const { state } = usePortalStore();
  const [search, setSearch] = useState('');
  const [customerFilter, setCustomerFilter] = useState<
    'all' | 'repeat' | 'new' | 'high_trust' | 'grade_b' | 'low_trust'
  >('all');
  const [phoneFilter, setPhoneFilter] = useState('');
  const [regionFilter, setRegionFilter] = useState<string>('all');
  const [ordersFilter, setOrdersFilter] = useState<
    'all' | '1' | '2-4' | '5+' | 'most' | 'fewest'
  >('all');

  const autoHoldThreshold = state.shopSettings.orderSettings.autoHoldBelowPct ?? 50;

  const allCustomers = useMemo(() => {
    const map: Record<
      string,
      {
        name: string;
        phone: string;
        division: string;
        ordersCount: number;
        deliveredCount: number;
        returnedCount: number;
        totalSpent: number;
        successRate: number;
      }
    > = {};
    state.orders.forEach((o) => {
      if (!map[o.customerPhone]) {
        map[o.customerPhone] = {
          name: o.customerName,
          phone: o.customerPhone,
          division: o.division,
          ordersCount: 0,
          deliveredCount: 0,
          returnedCount: 0,
          totalSpent: 0,
          successRate: o.customerSuccessRate,
        };
      }
      map[o.customerPhone].ordersCount += 1;
      if (o.status === 'received' || o.courierStatus === 'delivered') {
        map[o.customerPhone].deliveredCount += 1;
      }
      if (o.status === 'return' || o.status === 'cancelled' || o.courierStatus === 'cancelled') {
        map[o.customerPhone].returnedCount += 1;
      }
      map[o.customerPhone].totalSpent += o.codAmountBDT;
    });
    return Object.values(map).map((c) => {
      const completed = c.deliveredCount + c.returnedCount;
      const computedRate =
        completed > 0
          ? c.deliveredCount === 0 && c.successRate > 0 && c.successRate <= autoHoldThreshold
            ? c.successRate
            : Math.round((c.deliveredCount / completed) * 100)
          : c.successRate;
      return { ...c, successRate: computedRate };
    });
  }, [state.orders, autoHoldThreshold]);

  const gradeCounts = useMemo(() => {
    let a = 0;
    let b = 0;
    let c = 0;
    allCustomers.forEach((cust) => {
      const g = classifyCustomerGrade(cust.successRate, autoHoldThreshold).grade;
      if (g === 'A') a += 1;
      else if (g === 'B') b += 1;
      else c += 1;
    });
    return { a, b, c };
  }, [allCustomers, autoHoldThreshold]);

  const customers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const phoneDigits = phoneFilter.replace(/\D/g, '');

    const filtered = allCustomers.filter((c) => {
      if (q) {
        const matchesSearch =
          c.name.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          c.division.toLowerCase().includes(q) ||
          String(c.ordersCount) === q;
        if (!matchesSearch) return false;
      }

      if (phoneDigits) {
        if (!c.phone.replace(/\D/g, '').includes(phoneDigits)) return false;
      }

      const g = classifyCustomerGrade(c.successRate, autoHoldThreshold).grade;
      if (customerFilter === 'repeat' && c.ordersCount < 2) return false;
      if (customerFilter === 'new' && c.ordersCount !== 1) return false;
      if (customerFilter === 'high_trust' && g !== 'A') return false;
      if (customerFilter === 'grade_b' && g !== 'B') return false;
      if (customerFilter === 'low_trust' && g !== 'C') return false;

      if (regionFilter !== 'all' && c.division !== regionFilter) return false;

      if (ordersFilter === '1' && c.ordersCount !== 1) return false;
      if (ordersFilter === '2-4' && (c.ordersCount < 2 || c.ordersCount > 4)) return false;
      if (ordersFilter === '5+' && c.ordersCount < 5) return false;

      return true;
    });

    if (ordersFilter === 'most') {
      return [...filtered].sort((a, b) => b.ordersCount - a.ordersCount);
    }
    if (ordersFilter === 'fewest') {
      return [...filtered].sort((a, b) => a.ordersCount - b.ordersCount);
    }
    return filtered;
  }, [allCustomers, search, phoneFilter, customerFilter, regionFilter, ordersFilter]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    Boolean(phoneFilter.trim()) ||
    customerFilter !== 'all' ||
    regionFilter !== 'all' ||
    ordersFilter !== 'all';

  const resetFilters = () => {
    setSearch('');
    setPhoneFilter('');
    setCustomerFilter('all');
    setRegionFilter('all');
    setOrdersFilter('all');
  };

  const totalOrders = customers.reduce((s, c) => s + c.ordersCount, 0);
  const totalCod = customers.reduce((s, c) => s + c.totalSpent, 0);
  const avgTrust = customers.length
    ? Math.round(customers.reduce((s, c) => s + c.successRate, 0) / customers.length)
    : 0;

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          {/* Customer / Global Search */}
          <div className="relative min-w-[180px] flex-1 max-w-[220px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone, region..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-indigo-400"
            />
          </div>

          {/* Customer Segment Filter */}
          <select
            value={customerFilter}
            onChange={(e) =>
              setCustomerFilter(e.target.value as typeof customerFilter)
            }
            aria-label="Filter by customer type"
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium cursor-pointer"
          >
            <option value="all">Customer: All ({allCustomers.length})</option>
            <option value="high_trust">Grade A · ভালো 80–100% ({gradeCounts.a})</option>
            <option value="grade_b">Grade B · সতর্কতা 51–79% ({gradeCounts.b})</option>
            <option value="low_trust">Grade C · Risk/Fraud ≤{autoHoldThreshold}% ({gradeCounts.c})</option>
            <option value="repeat">Repeat (2+ orders)</option>
            <option value="new">New (1 order)</option>
          </select>

          {/* Phone Filter */}
          <div className="relative w-[135px]">
            <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={phoneFilter}
              onChange={(e) => setPhoneFilter(e.target.value)}
              placeholder="Phone 017..."
              aria-label="Filter by phone number"
              className="w-full pl-8 pr-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono focus:outline-none focus:border-indigo-400"
            />
          </div>

          {/* Region Filter */}
          <div className="relative">
            <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              aria-label="Filter by region"
              className="pl-7 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium cursor-pointer"
            >
              <option value="all">Region: All</option>
              {BANGLADESH_DIVISIONS.map((d) => (
                <option key={d.division} value={d.division}>
                  {d.division}
                </option>
              ))}
            </select>
          </div>

          {/* Orders Filter & Sort */}
          <select
            value={ordersFilter}
            onChange={(e) => setOrdersFilter(e.target.value as typeof ordersFilter)}
            aria-label="Filter or sort by orders"
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium cursor-pointer"
          >
            <option value="all">Orders: All</option>
            <option value="1">1 order</option>
            <option value="2-4">2–4 orders</option>
            <option value="5+">5+ orders</option>
            <option value="most">Most orders first</option>
            <option value="fewest">Fewest orders first</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
            {customers.length} of {allCustomers.length} customers
          </span>
          <button
            type="button"
            disabled={customers.length === 0}
            onClick={() => {
              void downloadCustomersPdf(customers, state.shopSettings.shopName);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 text-[11px] font-semibold hover:bg-rose-100 disabled:opacity-40 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" /> PDF
          </button>
          <button
            type="button"
            disabled={customers.length === 0}
            onClick={() => downloadCustomersExcel(customers)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold hover:bg-emerald-100 disabled:opacity-40 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400">
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-3">Phone</th>
              <th className="py-3 px-3">Ratio %</th>
              <th className="py-3 px-3">Region</th>
              <th className="py-3 px-3">Orders</th>
              <th className="py-3 px-3">Courier Trust</th>
              <th className="py-3 px-4 text-right">Lifetime COD</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {customers.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 px-4 text-center text-slate-400">
                  <p className="text-xs font-medium">No customers match your selected filters.</p>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="mt-2 px-3 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 text-xs font-semibold cursor-pointer"
                    >
                      Clear all filters
                    </button>
                  )}
                </td>
              </tr>
            ) : (
              customers.map((c) => {
                const failRate = Math.max(0, 100 - c.successRate);
                const gradeInfo = classifyCustomerGrade(c.successRate, autoHoldThreshold);
                const ratioTextColor =
                  gradeInfo.grade === 'A'
                    ? 'text-emerald-600'
                    : gradeInfo.grade === 'B'
                    ? 'text-amber-600'
                    : 'text-rose-600';

                return (
                  <tr key={c.phone} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3.5 px-4 font-bold">{c.name}</td>
                    <td className="py-3.5 px-3 font-mono whitespace-nowrap">{c.phone}</td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-2 min-w-[118px]">
                        <span className={`font-bold tabular-nums w-9 ${ratioTextColor}`}>
                          {c.successRate}%
                        </span>
                        <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden flex min-w-[52px]">
                          <div
                            className={`${gradeInfo.barClass} h-full`}
                            style={{ width: `${c.successRate}%` }}
                          />
                          <div
                            className="bg-rose-500/80 h-full"
                            style={{ width: `${failRate}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-semibold text-rose-500 tabular-nums">
                          {failRate}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3">{c.division}</td>
                    <td className="py-3.5 px-3 font-bold tabular-nums">{c.ordersCount}</td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${gradeInfo.badgeClass}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${gradeInfo.dotClass}`} />
                        {gradeInfo.shortLabel} ({c.successRate}%)
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold tabular-nums">
                      ৳{c.totalSpent.toLocaleString()}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          {customers.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-800/70 font-extrabold text-slate-900 dark:text-white">
                <td colSpan={2} className="py-3.5 px-4">
                  Grand Total{' '}
                  <span className="font-semibold text-slate-500 dark:text-slate-400 text-[11px] ml-1">
                    ({customers.length} {customers.length === 1 ? 'customer' : 'customers'})
                  </span>
                </td>
                <td className="py-3.5 px-3 tabular-nums text-emerald-600">
                  {avgTrust}% avg
                </td>
                <td className="py-3.5 px-3" />
                <td className="py-3.5 px-3 tabular-nums text-indigo-600 dark:text-indigo-400">
                  {totalOrders}
                </td>
                <td className="py-3.5 px-3 tabular-nums text-emerald-600">
                  {avgTrust}% avg
                </td>
                <td className="py-3.5 px-4 text-right tabular-nums text-indigo-600 dark:text-indigo-400">
                  ৳{totalCod.toLocaleString()}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
};

// ==================== 3. MODERATORS TEAM VIEW ====================
const MODERATOR_AVATAR_COLORS = [
  '#EA580C',
  '#059669',
  '#D97706',
  '#D97706',
  '#E11D48',
  '#0284C7',
];

const DEFAULT_MODERATOR_PERMISSIONS: Moderator['permissions'] = {
  orders: true,
  products: true,
  analytics: true,
  customers: true,
  website: false,
  shop: false,
  inbox: true,
};

function computeInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'M';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export const ModeratorsView: React.FC = () => {
  const { state, addModerator, updateModerator, deleteModerator, showToast } = usePortalStore();
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<Moderator | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<Moderator['role']>('Senior Moderator');
  const [avatarColor, setAvatarColor] = useState(MODERATOR_AVATAR_COLORS[0]);
  const [online, setOnline] = useState(true);
  const [permissions, setPermissions] = useState<Moderator['permissions']>(
    DEFAULT_MODERATOR_PERMISSIONS
  );

  const openAddModal = () => {
    setName('');
    setEmail('');
    setPhone('');
    setRole('Senior Moderator');
    setAvatarColor(
      MODERATOR_AVATAR_COLORS[state.moderators.length % MODERATOR_AVATAR_COLORS.length]
    );
    setOnline(true);
    setPermissions({ ...DEFAULT_MODERATOR_PERMISSIONS });
    setShowAdd(true);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const cleanEmail = email.trim();
    const cleanPhone = phone.trim();
    if (
      cleanEmail &&
      state.moderators.some((m) => m.email && m.email.toLowerCase() === cleanEmail.toLowerCase())
    ) {
      showToast('A moderator with this email already exists.');
      return;
    }
    if (
      cleanPhone &&
      state.moderators.some((m) => m.phone && m.phone.trim() === cleanPhone)
    ) {
      showToast('A moderator with this phone number already exists.');
      return;
    }
    addModerator({
      name: name.trim(),
      email: cleanEmail,
      phone: cleanPhone || undefined,
      initials: computeInitials(name),
      avatarColor,
      shopName: state.shopSettings.shopName,
      online,
      role,
      permissions,
    });
    setName('');
    setEmail('');
    setPhone('');
    setShowAdd(false);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) return;
    updateModerator({
      ...editing,
      name: editing.name.trim(),
      email: editing.email.trim(),
      phone: editing.phone?.trim() || undefined,
      initials: computeInitials(editing.name),
    });
    setEditing(null);
    setConfirmDeleteId(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Moderators</h2>
          <p className="text-xs text-slate-500">
            Add team moderators, assign roles & manage what each moderator can access
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" /> Add Moderator
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
          <p className="text-2xl font-extrabold tabular-nums">{state.moderators.length}</p>
          <p className="text-xs text-slate-500">
            Team moderators ({state.moderators.filter((m) => m.online).length} online)
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
          <p className="text-2xl font-extrabold tabular-nums">1/1</p>
          <p className="text-xs text-slate-500">Shops covered</p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
          <p className="text-2xl font-extrabold tabular-nums">{state.orders.length}</p>
          <p className="text-xs text-slate-500">Orders placed this month</p>
        </div>
      </div>

      <div className="relative max-w-xs">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, phone, email or role..."
          className="w-full pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
        />
      </div>

      <div className="space-y-2.5">
        {state.moderators
          .filter(
            (m) =>
              m.name.toLowerCase().includes(search.toLowerCase()) ||
              m.email.toLowerCase().includes(search.toLowerCase()) ||
              (m.phone || '').includes(search.trim()) ||
              m.role.toLowerCase().includes(search.toLowerCase())
          )
          .map((mod) => {
            const modOrders = state.orders.filter((o) => o.moderatorId === mod.id);
            const conf = modOrders.filter(
              (o) => o.status !== 'placed' && o.status !== 'cancelled'
            ).length;
            const pct = modOrders.length ? Math.round((conf / modOrders.length) * 100) : 0;
            const contactLabel = [mod.phone, mod.email].filter(Boolean).join(' · ');
            return (
              <div
                key={mod.id}
                onClick={() => {
                  setEditing(mod);
                  setConfirmDeleteId(null);
                }}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-4 hover:border-indigo-300 cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3 min-w-[220px]">
                  <ModeratorAvatar moderator={mod} size="lg" showOnlineDot />
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-bold">{mod.name}</p>
                      <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-[10px] font-semibold">
                        {mod.role}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      {contactLabel || 'No email / phone added'}
                    </p>
                  </div>
                </div>

                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {mod.shopName}
                </p>

                <div className="flex items-center gap-1">
                  {Object.entries(mod.permissions).map(([k, enabled]) => (
                    <span
                      key={k}
                      title={`${k}: ${enabled ? 'Allowed' : 'Restricted'}`}
                      className={`w-6 h-6 rounded-lg text-[10px] font-bold uppercase flex items-center justify-center ${
                        enabled
                          ? 'bg-[#EA580C] text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                      }`}
                    >
                      {k[0]}
                    </span>
                  ))}
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-36 text-right">
                    <p className="text-xs font-bold tabular-nums">{modOrders.length} orders</p>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="flex-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-amber-500 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[10px] text-slate-500 tabular-nums">{pct}% conf.</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditing(mod);
                      setConfirmDeleteId(null);
                    }}
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-indigo-600 hover:border-indigo-300 cursor-pointer"
                    title="Edit moderator"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
      </div>

      {/* Add Moderator Modal */}
      {showAdd && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowAdd(false)}
        >
          <form
            onSubmit={handleCreate}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-3.5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">Add Team Moderator</h3>
                <p className="text-[11px] text-slate-500">
                  Create a new moderator profile with role & portal permissions
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Arif Rahman"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Phone <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Email <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="arif@asluxury.com"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as Moderator['role'])}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                >
                  <option value="Lead Moderator">Lead Moderator</option>
                  <option value="Senior Moderator">Senior Moderator</option>
                  <option value="Support Agent">Support Agent</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Status</label>
                <button
                  type="button"
                  onClick={() => setOnline((v) => !v)}
                  className={`w-full px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between cursor-pointer ${
                    online
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:border-emerald-900 dark:text-emerald-300'
                      : 'border-slate-200 bg-slate-50 text-slate-500 dark:bg-slate-800 dark:border-slate-700'
                  }`}
                >
                  <span>{online ? '● Online (Active)' : '○ Offline'}</span>
                  <span className="text-[10px] underline">Toggle</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Avatar Color</label>
              <div className="flex items-center gap-2">
                {MODERATOR_AVATAR_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setAvatarColor(c)}
                    className={`w-7 h-7 rounded-full cursor-pointer transition-transform ${
                      avatarColor === c ? 'ring-2 ring-offset-2 ring-indigo-500 scale-110' : ''
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold">Access Permissions</label>
                <button
                  type="button"
                  onClick={() =>
                    setPermissions({
                      orders: true,
                      products: true,
                      analytics: true,
                      customers: true,
                      website: true,
                      shop: true,
                      inbox: true,
                    })
                  }
                  className="text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer"
                >
                  Allow All
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(permissions) as (keyof Moderator['permissions'])[]).map((perm) => (
                  <label
                    key={perm}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs cursor-pointer"
                  >
                    <span className="capitalize font-semibold">{perm}</span>
                    <input
                      type="checkbox"
                      checked={permissions[perm]}
                      onChange={() =>
                        setPermissions((prev) => ({ ...prev, [perm]: !prev[perm] }))
                      }
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
              >
                Add Moderator
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Moderator & Permissions Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => {
            setEditing(null);
            setConfirmDeleteId(null);
          }}
        >
          <form
            onSubmit={handleSaveEdit}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-3.5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Edit Moderator — {editing.name}</h3>
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setConfirmDeleteId(null);
                }}
                className="p-1 text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Phone <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="tel"
                  value={editing.phone || ''}
                  onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
                  placeholder="017XXXXXXXX"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Email <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="email"
                  value={editing.email}
                  onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                  placeholder="Optional"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Role</label>
                <select
                  value={editing.role}
                  onChange={(e) =>
                    setEditing({ ...editing, role: e.target.value as Moderator['role'] })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                >
                  <option value="Lead Moderator">Lead Moderator</option>
                  <option value="Senior Moderator">Senior Moderator</option>
                  <option value="Support Agent">Support Agent</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Status</label>
                <button
                  type="button"
                  onClick={() => setEditing({ ...editing, online: !editing.online })}
                  className={`w-full px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between cursor-pointer ${
                    editing.online
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:border-emerald-900 dark:text-emerald-300'
                      : 'border-slate-200 bg-slate-50 text-slate-500 dark:bg-slate-800 dark:border-slate-700'
                  }`}
                >
                  <span>{editing.online ? '● Online' : '○ Offline'}</span>
                  <span className="text-[10px] underline">Toggle</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Avatar Color</label>
              <div className="flex items-center gap-2">
                {MODERATOR_AVATAR_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setEditing({ ...editing, avatarColor: c })}
                    className={`w-7 h-7 rounded-full cursor-pointer transition-transform ${
                      editing.avatarColor === c
                        ? 'ring-2 ring-offset-2 ring-indigo-500 scale-110'
                        : ''
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Access Permissions</label>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(editing.permissions) as (keyof Moderator['permissions'])[]).map(
                  (perm) => (
                    <label
                      key={perm}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs cursor-pointer"
                    >
                      <span className="capitalize font-semibold">{perm} Access</span>
                      <input
                        type="checkbox"
                        checked={editing.permissions[perm]}
                        onChange={() =>
                          setEditing({
                            ...editing,
                            permissions: {
                              ...editing.permissions,
                              [perm]: !editing.permissions[perm],
                            },
                          })
                        }
                      />
                    </label>
                  )
                )}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
              {state.moderators.length > 1 ? (
                confirmDeleteId === editing.id ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        deleteModerator(editing.id);
                        setEditing(null);
                        setConfirmDeleteId(null);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                    >
                      Confirm Remove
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
                    onClick={() => setConfirmDeleteId(editing.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                )
              ) : (
                <span className="text-[11px] text-slate-400">Primary moderator</span>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(null);
                    setConfirmDeleteId(null);
                  }}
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

// ==================== 4. SHOP SETTINGS, BILLING, HELP & SUPPORT ====================
export const ShopSettingsView: React.FC = () => {
  const { state, updateShopSettings, resetDemoData } = usePortalStore();
  const [form, setForm] = useState(state.shopSettings);

  return (
    <div className="max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-indigo-600" /> Shop Settings
        </h2>
        <button
          type="button"
          onClick={resetDemoData}
          className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
        >
          Reset Demo Workspace
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold mb-1">Shop Name</label>
          <input
            type="text"
            value={form.shopName}
            onChange={(e) => setForm({ ...form, shopName: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Support Phone</label>
          <input
            type="text"
            value={form.supportPhone}
            onChange={(e) => setForm({ ...form, supportPhone: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          />
        </div>
      </div>
      <div>
        <label className="block text-xs font-semibold mb-1">Atelier / Pickup Address</label>
        <input
          type="text"
          value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
        />
      </div>
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => updateShopSettings(form)}
          className="px-5 py-2.5 rounded-xl bg-[#EA580C] text-white text-xs font-semibold cursor-pointer"
        >
          Save Shop Settings
        </button>
      </div>
    </div>
  );
};

export const BillingView: React.FC = () => {
  const {
    state,
    showToast,
    addBillingInvoice,
    deleteBillingInvoice,
    clearAllBillingInvoices,
  } = usePortalStore();

  const invoices = state.billingInvoices || [];
  const activeOperator =
    state.moderators.find((m) => m.id === state.activeOperatorId) || state.moderators[0];
  const isAdmin = activeOperator?.role === 'Lead Moderator';

  const nextInvoiceId = useMemo(
    () =>
      getNextAsInvoiceNumber([
        ...invoices.map((inv) => inv.id),
        ...state.orders.map((o) => o.orderNumber),
        ...(state.deletedOrders || []).map((d) => d.order.orderNumber),
      ]),
    [invoices, state.orders, state.deletedOrders]
  );

  const invoiceStats = useMemo(() => {
    const orderInvoices = invoices.filter((i) => i.invoiceType === 'order');
    const activeTotalBDT = invoices
      .filter((i) => i.status !== 'Cancelled' && i.status !== 'Returned')
      .reduce((sum, i) => sum + i.amountBDT, 0);
    return {
      totalCount: invoices.length,
      orderCount: orderInvoices.length,
      activeTotalBDT,
    };
  }, [invoices]);

  const todayFormatted = useMemo(
    () =>
      new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      }),
    []
  );

  const defaultPeriod = useMemo(() => {
    const now = new Date();
    const first = new Date(now.getFullYear(), now.getMonth(), 1);
    const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const fmt = (d: Date) =>
      d.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
    return `${fmt(first)} – ${fmt(last)}, ${now.getFullYear()}`;
  }, []);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [draftDate, setDraftDate] = useState(todayFormatted);
  const [draftPeriod, setDraftPeriod] = useState(defaultPeriod);
  const [draftAmount, setDraftAmount] = useState('1490');
  const [draftMethod, setDraftMethod] = useState('bKash Merchant');
  const [draftStatus, setDraftStatus] = useState<'Paid' | 'Pending' | 'Due'>('Paid');

  const handleCreateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = Math.max(0, Number(draftAmount) || 0);
    addBillingInvoice({
      id: nextInvoiceId,
      date: draftDate.trim() || todayFormatted,
      period: draftPeriod.trim() || defaultPeriod,
      amountBDT: amountNum,
      status: draftStatus,
      paymentMethod: draftMethod.trim() || 'bKash Merchant',
      invoiceType: 'subscription',
    });
    setShowCreateForm(false);
  };

  const handleDownloadPdf = async (inv: BillingInvoiceRecord) => {
    await downloadInvoicePdf(inv, state.shopSettings);
    showToast(`Downloaded ${inv.id}.pdf`);
  };

  const handleDownloadExcel = (inv: BillingInvoiceRecord) => {
    downloadInvoicesExcel([inv], state.shopSettings, `${inv.id}.xlsx`);
    showToast(`Downloaded ${inv.id}.xlsx`);
  };

  return (
    <div className="max-w-3xl space-y-4">
      <div className="rounded-2xl p-6 text-white bg-gradient-to-br from-[#EA580C] to-[#F97316] flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-bold">
            ● {state.shopSettings.subscriptionStatus} · Auto-Sync Active
          </span>
          <h2 className="text-xl font-extrabold mt-2">{state.shopSettings.planName}</h2>
          <p className="text-xs opacity-85 mt-1">
            Order Create / Place / Confirm হলেই অটোমেটিক Billing & Invoices আপডেট হয়।
          </p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-extrabold tabular-nums">
            ৳{invoiceStats.activeTotalBDT.toLocaleString()}
          </p>
          <p className="text-[11px] opacity-90 font-mono">
            Next Invoice #: {nextInvoiceId}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5">
          <p className="text-[11px] font-semibold text-slate-500">Total Invoices</p>
          <p className="text-lg font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
            {invoiceStats.totalCount}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5">
          <p className="text-[11px] font-semibold text-slate-500">Confirmed Order Invoices</p>
          <p className="text-lg font-extrabold text-indigo-600 tabular-nums mt-0.5">
            {invoiceStats.orderCount}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5">
          <p className="text-[11px] font-semibold text-slate-500">Net Billed Amount</p>
          <p className="text-lg font-extrabold text-emerald-600 tabular-nums mt-0.5">
            ৳{invoiceStats.activeTotalBDT.toLocaleString()}
          </p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-indigo-600" /> Billing & Invoices ({invoices.length})
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Invoice format starts sequentially from{' '}
              <span className="font-mono font-semibold text-slate-600 dark:text-slate-300">
                AS-001-{new Date().getFullYear()}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EA580C] text-white text-xs font-semibold hover:brightness-110 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> New Invoice ({nextInvoiceId})
            </button>
            {invoices.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={async () => {
                    await downloadAllInvoicesPdf(invoices, state.shopSettings);
                    showToast('Downloaded billing-invoices-statement.pdf');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-100 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" /> All PDF
                </button>
                <button
                  type="button"
                  onClick={() => {
                    downloadInvoicesExcel(
                      invoices,
                      state.shopSettings,
                      'billing-invoices-all.xlsx'
                    );
                    showToast('Downloaded billing-invoices-all.xlsx');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-100 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" /> All Excel
                </button>
                {isAdmin && !confirmClearAll && (
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-rose-600 text-xs font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Clear All
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {confirmClearAll && isAdmin && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-rose-700 dark:text-rose-300">
              সব Billing Invoice ডিলিট করে AS-001 থেকে নতুন করে শুরু করবেন?
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  clearAllBillingInvoices();
                  setConfirmClearAll(false);
                }}
                className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
              >
                Confirm Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                className="px-3 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {showCreateForm && (
          <form
            onSubmit={handleCreateInvoice}
            className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Create Billing Invoice · <span className="font-mono text-[#EA580C]">{nextInvoiceId}</span>
              </p>
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Invoice Number
                </label>
                <input
                  type="text"
                  value={nextInvoiceId}
                  readOnly
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 font-mono font-bold text-slate-700 dark:text-slate-200"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Billing Date
                </label>
                <input
                  type="text"
                  value={draftDate}
                  onChange={(e) => setDraftDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Billing Period
                </label>
                <input
                  type="text"
                  value={draftPeriod}
                  onChange={(e) => setDraftPeriod(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Amount (BDT)
                </label>
                <input
                  type="number"
                  min={0}
                  value={draftAmount}
                  onChange={(e) => setDraftAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Payment Method
                </label>
                <input
                  type="text"
                  value={draftMethod}
                  onChange={(e) => setDraftMethod(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Status
                </label>
                <select
                  value={draftStatus}
                  onChange={(e) => setDraftStatus(e.target.value as 'Paid' | 'Pending' | 'Due')}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="Paid">Paid</option>
                  <option value="Pending">Pending</option>
                  <option value="Due">Due</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#EA580C] text-white text-xs font-bold cursor-pointer"
              >
                Save Invoice ({nextInvoiceId})
              </button>
            </div>
          </form>
        )}

        <div className="space-y-2 text-xs">
          {invoices.length === 0 ? (
            <div className="py-10 px-4 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/30 space-y-2">
              <p className="font-bold text-slate-700 dark:text-slate-200">
                কোনো Billing Invoice নেই — অর্ডার Confirm হলেই অটোমেটিক এখানে ইনভয়েস যোগ হবে
              </p>
              <p className="text-[11px] text-slate-500">
                নতুন অর্ডার Confirm বা Billing Invoice তৈরি করলে নম্বর শুরু হবে{' '}
                <span className="font-mono font-bold text-[#EA580C]">{nextInvoiceId}</span> থেকে।
              </p>
            </div>
          ) : (
            invoices.map((inv) => {
              const isOrderInv = inv.invoiceType === 'order' || Boolean(inv.customerName);
              return (
                <div
                  key={inv.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold font-mono text-slate-900 dark:text-white">{inv.id}</p>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isOrderInv
                            ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                            : 'bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {isOrderInv ? 'Order Invoice' : 'Billing Invoice'}
                      </span>
                    </div>
                    {isOrderInv && inv.customerName && (
                      <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 mt-0.5 truncate">
                        {inv.customerName} {inv.customerPhone ? `· ${inv.customerPhone}` : ''}
                      </p>
                    )}
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">
                      {inv.date} · {inv.itemsSummary || inv.period} · {inv.paymentMethod}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold tabular-nums">৳{inv.amountBDT.toLocaleString()}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                        inv.status === 'Paid'
                          ? 'bg-emerald-50 text-emerald-700'
                          : inv.status === 'Confirmed'
                          ? 'bg-indigo-50 text-indigo-700'
                          : inv.status === 'Pending'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {inv.status}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDownloadPdf(inv)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 text-[11px] font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <FileText className="w-3 h-3" /> PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadExcel(inv)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-900/60 text-emerald-600 dark:text-emerald-400 text-[11px] font-semibold hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3 h-3" /> Excel
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => deleteBillingInvoice(inv.id)}
                        title="Delete Invoice (Admin Only)"
                        className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export const HelpSupportView: React.FC = () => {
  const { showToast } = usePortalStore();
  const [ticket, setTicket] = useState('');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
        <h3 className="text-sm font-bold flex items-center gap-2">
          <LifeBuoy className="w-4 h-4 text-indigo-600" /> Direct Merchant Support
        </h3>
        <textarea
          rows={3}
          value={ticket}
          onChange={(e) => setTicket(e.target.value)}
          placeholder="Describe your question about Courier API, Domain DNS, or Meta CAPI..."
          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
        />
        <button
          type="button"
          onClick={() => {
            if (!ticket.trim()) return;
            showToast('Support ticket sent! Concierge replies within 10 minutes.');
            setTicket('');
          }}
          className="px-4 py-2 rounded-xl bg-[#EA580C] text-white text-xs font-semibold cursor-pointer"
        >
          Send Support Message
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
        <h3 className="text-sm font-bold flex items-center gap-2">
          <PlayCircle className="w-4 h-4 text-indigo-600" /> Merchant Masterclasses & Guides
        </h3>
        {[
          { title: 'How to Scale Luxury E-Commerce with Meta Pixel + CAPI', dur: '18 mins' },
          { title: 'Reducing Return Rates Using Customer History & Fraud Ratio', dur: '12 mins' },
          { title: 'Steadfast & Pathao 1-Click Automated Booking Workflow', dur: '9 mins' },
        ].map((course) => (
          <div
            key={course.title}
            onClick={() => showToast(`Opening video guide: ${course.title}`)}
            className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-between text-xs hover:bg-indigo-50 cursor-pointer"
          >
            <span className="font-semibold">{course.title}</span>
            <span className="text-indigo-600 font-bold shrink-0 ml-2">{course.dur} ▶</span>
          </div>
        ))}
      </div>
    </div>
  );
};

// ==================== 5. LIVE CUSTOMER LANDING PAGE CHECKOUT ====================
export { LiveLandingPageView } from './LiveLandingPageView';

