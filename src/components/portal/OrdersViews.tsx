import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  PenLine,
  Plus,
  Trash2,
  Search,
  Phone,
  MessageCircle,
  Truck,
  CheckCircle2,
  Printer,
  Copy,
  RotateCcw,
  Download,
  Clock,
  ArrowRightCircle,
  X,
  Package,
  SlidersHorizontal,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Lock,
} from 'lucide-react';
import { usePortalStore } from '../../portal/usePortalStore';
import {
  CourierName,
  CourierStatus,
  OrderChannelType,
  OrderItem,
  OrderSource,
  OrderStatus,
  PortalOrder,
  PortalPageId,
} from '../../portal/types';
import { detectLocationFromAddress } from '../../portal/seedData';
import { formatVariantWithColor, getColorHex } from '../../utils/colors';
import {
  classifyCustomerGrade,
  CustomerGrade,
  evaluateCustomerTrustFromOrders,
  isOrderDeliveryBlocked,
} from '../../utils/customerRisk';

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins} minutes ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hours ago`;
  const days = Math.floor(hrs / 24);
  return `${days} days ago`;
}

// ==================== 1. CREATE ORDER VIEW ====================
export const CreateOrderView: React.FC<{ onNavigate: (p: PortalPageId) => void }> = ({
  onNavigate,
}) => {
  const { state, createOrder, showToast } = usePortalStore();
  const [entryMode, setEntryMode] = useState<'ai' | 'manual'>('manual');
  const [aiRawText, setAiRawText] = useState('');

  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [items, setItems] = useState<OrderItem[]>([]);
  const [deliveryZone, setDeliveryZone] = useState<'Inside Dhaka' | 'Outside Dhaka' | 'Free Delivery'>('Inside Dhaka');
  const [orderSource, setOrderSource] = useState<OrderSource>('Messenger');
  const [orderType, setOrderType] = useState<OrderChannelType>('retail');
  const [companyName, setCompanyName] = useState('');
  const [moderatorId, setModeratorId] = useState<string>(
    () => state.moderators[0]?.id || 'mod-hridoy'
  );
  const [courierNote, setCourierNote] = useState('');
  const [customCod, setCustomCod] = useState<string>('');
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [pickerColors, setPickerColors] = useState<Record<string, string>>({});
  const [rateOverride, setRateOverride] = useState<number | undefined>(undefined);

  const orderCfg = state.shopSettings.orderSettings;
  const autoHoldThreshold = orderCfg.autoHoldBelowPct ?? 50;
  const autoHoldEnabled = orderCfg.autoFraudAlert && (orderCfg.autoHoldRiskyCustomer ?? true);

  const liveTrust = useMemo(() => {
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length < 6 && rateOverride === undefined) return null;
    return evaluateCustomerTrustFromOrders(state.orders, phone, {
      explicitRateOverride: rateOverride,
      autoHoldBelowPct: autoHoldThreshold,
      autoHoldEnabled,
      signalGradeB: orderCfg.signalGradeB ?? true,
    });
  }, [
    state.orders,
    phone,
    rateOverride,
    autoHoldThreshold,
    autoHoldEnabled,
    orderCfg.signalGradeB,
  ]);

  const deliveryFee = deliveryZone === 'Inside Dhaka' ? 65 : deliveryZone === 'Outside Dhaka' ? 130 : 0;
  const subtotal = items.reduce((s, i) => s + i.unitPriceBDT * i.quantity, 0);
  const computedCod = subtotal + deliveryFee;
  const finalCod = customCod.trim() !== '' ? Number(customCod) || 0 : computedCod;

  const handlePhoneChange = (val: string) => {
    setPhone(val);
    const cleaned = val.replace(/\D/g, '');
    if (cleaned.length >= 6) {
      const matches = state.orders.filter((o) =>
        o.customerPhone.replace(/\D/g, '').includes(cleaned)
      );
      if (matches.length > 0) {
        const latest = matches[0];
        if (!name) setName(latest.customerName);
        if (!address) setAddress(latest.address);
      }
    }
  };

  const handleAiParse = (raw?: string) => {
    const text = (raw ?? aiRawText).trim();
    if (!text) return;

    // Extract BD Phone number
    const phoneMatch = text.match(/(?:\+?88)?01[3-9]\d{8}/);
    if (phoneMatch) {
      handlePhoneChange(phoneMatch[0].replace(/^\+?88/, ''));
    }

    // Remove phone & quantity tokens to guess name and address
    const lines = text
      .split(/[\n,;]+/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length >= 1) {
      const firstLineClean = lines[0].replace(/(?:\+?88)?01[3-9]\d{8}/g, '').trim();
      if (firstLineClean && firstLineClean.length < 40) {
        setName(firstLineClean);
      }
    }

    const addressLines = lines
      .slice(1)
      .map((l) => l.replace(/(?:\+?88)?01[3-9]\d{8}/g, '').trim())
      .filter((l) => l.length > 3);
    if (addressLines.length > 0) {
      const joinedAddr = addressLines.join(', ');
      setAddress(joinedAddr);
      const loc = detectLocationFromAddress(joinedAddr);
      setDeliveryZone(loc.isInsideDhaka ? 'Inside Dhaka' : 'Outside Dhaka');
    }

    // Match product keywords
    const lower = text.toLowerCase();
    const matchedProd = state.products.find((p) => {
      const words = p.name.toLowerCase().split(' ').filter((w) => w.length > 3);
      return words.some((w) => lower.includes(w));
    });
    if (matchedProd) {
      setItems((prev) => {
        if (prev.some((i) => i.productId === matchedProd.id)) return prev;
        return [
          ...prev,
          {
            productId: matchedProd.id,
            productName: matchedProd.name,
            variant: matchedProd.variants[0] || 'Standard',
            quantity: 1,
            unitPriceBDT: matchedProd.priceBDT,
            image: matchedProd.image,
          },
        ];
      });
    }

    showToast('AI Order parsed customer & product details.');
  };

  const addProductItem = (prodId: string, variant: string) => {
    const prod = state.products.find((p) => p.id === prodId);
    if (!prod) return;
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.productId === prod.id && i.variant === variant);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [
        ...prev,
        {
          productId: prod.id,
          productName: prod.name,
          variant,
          quantity: 1,
          unitPriceBDT: prod.priceBDT,
          image: prod.image,
        },
      ];
    });
    setShowProductPicker(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim() || !name.trim() || !address.trim()) {
      showToast('Please enter customer phone, name, and delivery address.');
      return;
    }
    if (items.length === 0) {
      showToast('Please add at least one product to this order.');
      return;
    }

    createOrder({
      customerName: name,
      customerPhone: phone,
      address,
      deliveryZoneName: deliveryZone,
      deliveryChargeBDT: deliveryFee,
      codAmountBDT: finalCod,
      source: orderSource,
      entryMode: entryMode,
      orderType,
      companyName: orderType === 'wholesale' ? companyName.trim() || undefined : undefined,
      moderatorId: moderatorId || state.moderators[0]?.id,
      courierNote: courierNote.trim() || undefined,
      items,
      customerSuccessRateOverride: rateOverride,
    });

    onNavigate('orders');
  };

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Create order</h2>
          <p className="text-xs text-slate-500">
            Type the phone — previous details fill in, or switch to AI Order to paste chat details
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <button
            type="button"
            onClick={() => setEntryMode('ai')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              entryMode === 'ai'
                ? 'bg-[#EA580C] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" /> AI Order
          </button>
          <button
            type="button"
            onClick={() => setEntryMode('manual')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              entryMode === 'manual'
                ? 'bg-[#EA580C] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <PenLine className="w-3.5 h-3.5" /> Manual
          </button>
        </div>
      </div>

      {entryMode === 'ai' && (
        <div className="mb-5 bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-950/40 dark:to-purple-950/30 border border-indigo-200 dark:border-indigo-900/60 rounded-2xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="text-xs font-bold text-indigo-800 dark:text-indigo-200 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-indigo-600" /> AI Smart Order Extractor
            </span>
            <button
              type="button"
              onClick={() => {
                const sample =
                  'Tasnim Akter, 01712889944, House 18 Road 6 Banani Dhaka, ব্লেজার (Blazer)';
                setAiRawText(sample);
                handleAiParse(sample);
              }}
              className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-300 hover:underline cursor-pointer"
            >
              Paste Sample Message
            </button>
          </div>
          <textarea
            rows={2}
            value={aiRawText}
            onChange={(e) => setAiRawText(e.target.value)}
            placeholder="Paste raw Messenger / WhatsApp customer message (Name, 01XXXXXXXXX, Full Address, Product name)..."
            className="w-full rounded-xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <div className="mt-2 flex justify-end">
            <button
              type="button"
              onClick={() => handleAiParse()}
              className="px-4 py-1.5 rounded-lg bg-[#EA580C] text-white text-xs font-semibold hover:bg-indigo-700 cursor-pointer"
            >
              Extract Details Automatically
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-5">
          {/* Step 1: Customer */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-bold flex items-center justify-center">
                  1
                </span>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Customer</h3>
              </div>
              {liveTrust && (
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold ${liveTrust.gradeInfo.badgeClass}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${liveTrust.gradeInfo.dotClass}`} />
                  {liveTrust.gradeInfo.titleBn} ({liveTrust.successRate}%) ·{' '}
                  {liveTrust.priorOrdersCount} prior
                </span>
              )}
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  placeholder="Enter phone number (e.g. 01625269817 or 01811009988)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                {/* Quick Risk Ratio Selector / Fraud Check Test */}
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px]">
                  <span className="font-semibold text-slate-500">Courier Ratio Check:</span>
                  {[
                    { label: 'Auto History', val: undefined },
                    { label: 'Grade A (92%)', val: 92 },
                    { label: 'Grade B (64%)', val: 64 },
                    { label: 'Grade C Risk (38%)', val: 38 },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setRateOverride(opt.val)}
                      className={`px-2 py-0.5 rounded-md font-semibold border cursor-pointer transition-colors ${
                        rateOverride === opt.val
                          ? 'bg-slate-900 text-white border-slate-900 dark:bg-orange-600 dark:border-orange-600'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {liveTrust && (
                <div
                  className={`p-3 rounded-xl border text-xs space-y-1.5 ${liveTrust.gradeInfo.cardClass}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold inline-flex items-center gap-1.5">
                      {liveTrust.gradeInfo.grade === 'C' ? (
                        <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                      ) : liveTrust.gradeInfo.grade === 'B' ? (
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      ) : (
                        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      )}
                      {liveTrust.gradeInfo.titleBn} ({liveTrust.gradeInfo.rangeLabel})
                    </span>
                    <span className="font-extrabold tabular-nums">
                      Success {liveTrust.successRate}% · Fail {100 - liveTrust.successRate}%
                    </span>
                  </div>
                  <p className="text-[11px] opacity-90">{liveTrust.gradeInfo.actionHintBn}</p>
                  {liveTrust.shouldAutoHold && (
                    <p className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                      ⛔ এই অর্ডারটি সাবমিট করলে অটোমেটিক Hold অবস্থায় যাবে এবং Verify & Confirm করার পর ডেলিভারি যাবে।
                    </p>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Customer Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter customer name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Address
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    const loc = detectLocationFromAddress(e.target.value);
                    if (e.target.value.length > 6) {
                      setDeliveryZone(loc.isInsideDhaka ? 'Inside Dhaka' : 'Outside Dhaka');
                    }
                  }}
                  placeholder="Enter delivery address (House, Road, Area, District)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* Step 2: Products */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-bold flex items-center justify-center">
                  2
                </span>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Products</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowProductPicker(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>

            {items.length === 0 ? (
              <button
                type="button"
                onClick={() => setShowProductPicker(true)}
                className="w-full py-7 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-500 hover:border-indigo-400 hover:text-indigo-600 transition-colors cursor-pointer"
              >
                + Add a product
              </button>
            ) : (
              <div className="space-y-2.5">
                {items.map((item, idx) => (
                  <div
                    key={`${item.productId}-${item.variant}`}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {item.productName}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {item.variant} · ৳{item.unitPriceBDT.toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="inline-flex items-center border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900">
                        <button
                          type="button"
                          onClick={() =>
                            setItems((prev) =>
                              prev
                                .map((it, i) =>
                                  i === idx ? { ...it, quantity: it.quantity - 1 } : it
                                )
                                .filter((it) => it.quantity > 0)
                            )
                          }
                          className="px-2 py-1 text-xs font-bold cursor-pointer"
                        >
                          -
                        </button>
                        <span className="px-2 text-xs font-bold tabular-nums">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setItems((prev) =>
                              prev.map((it, i) =>
                                i === idx ? { ...it, quantity: it.quantity + 1 } : it
                              )
                            )
                          }
                          className="px-2 py-1 text-xs font-bold cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Step 3: Summary */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-bold flex items-center justify-center">
              3
            </span>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Summary</h3>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Delivery
            </label>
            <select
              value={deliveryZone}
              onChange={(e) => setDeliveryZone(e.target.value as typeof deliveryZone)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none"
            >
              <option value="Inside Dhaka">Inside Dhaka (৳65)</option>
              <option value="Outside Dhaka">Outside Dhaka (৳130)</option>
              <option value="Free Delivery">Free Delivery (৳0)</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Order channel
              </label>
              <select
                value={orderType}
                onChange={(e) => setOrderType(e.target.value as OrderChannelType)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none font-semibold"
              >
                <option value="retail">Online Retail</option>
                <option value="wholesale">Wholesale (Bulk)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Order source
              </label>
              <select
                value={orderSource}
                onChange={(e) => setOrderSource(e.target.value as OrderSource)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none"
              >
                <option value="Messenger">Messenger</option>
                <option value="Facebook">Facebook</option>
                <option value="Instagram">Instagram</option>
                <option value="TikTok">TikTok</option>
                <option value="Phone call">Phone call</option>
                <option value="Website">Website</option>
                <option value="Landing Page">Landing Page</option>
              </select>
            </div>
          </div>

          {orderType === 'wholesale' && (
            <div>
              <label className="block text-xs font-semibold text-orange-600 dark:text-orange-400 mb-1">
                Boutique / Showroom Name (Wholesale)
              </label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Wholesale buyer shop or company name"
                className="w-full px-3.5 py-2.5 rounded-xl border border-orange-300 dark:border-orange-800 bg-orange-50/40 dark:bg-slate-800 text-sm focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Moderator (Taken by)
            </label>
            <select
              value={moderatorId}
              onChange={(e) => setModeratorId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none"
            >
              {state.moderators.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.role})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Courier note
            </label>
            <input
              type="text"
              value={courierNote}
              onChange={(e) => setCourierNote(e.target.value)}
              placeholder="Note for the courier (optional)"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none"
            />
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700 space-y-2.5 text-xs">
            <div className="flex justify-between text-slate-600 dark:text-slate-300">
              <span>Subtotal</span>
              <span className="font-semibold tabular-nums">৳{subtotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-300">
              <span>Delivery charge</span>
              <span className="font-semibold tabular-nums">৳{deliveryFee}</span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-700">
              <span className="font-semibold text-slate-700 dark:text-slate-200">COD amount</span>
              <input
                type="number"
                value={customCod !== '' ? customCod : computedCod}
                onChange={(e) => setCustomCod(e.target.value)}
                className="w-28 text-right px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold tabular-nums"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <div>
              <p className="text-[11px] text-slate-400">
                Total · {items.reduce((s, i) => s + i.quantity, 0)} items
              </p>
              <p className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                ৳{finalCod.toLocaleString()}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('orders')}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#EA580C] text-white text-xs font-semibold hover:bg-indigo-700 shadow-sm cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" /> Place Order
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* Product Picker Modal */}
      {showProductPicker && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowProductPicker(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Select Product</h3>
              <button
                type="button"
                onClick={() => setShowProductPicker(false)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="relative mb-3">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search by product name or SKU..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>
            <div className="max-h-80 overflow-y-auto space-y-2">
              {state.products
                .filter(
                  (p) =>
                    p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
                    p.sku.toLowerCase().includes(productSearch.toLowerCase())
                )
                .map((p) => {
                  const activeColor = p.colors?.length
                    ? pickerColors[p.id] || p.colors[0]
                    : undefined;
                  return (
                    <div
                      key={p.id}
                      className="p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 w-full">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {p.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          ৳{p.priceBDT.toLocaleString()} · Stock: {p.stock}
                        </p>

                        {p.colors && p.colors.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1 mt-1.5">
                            <span className="text-[10px] font-semibold text-slate-400 mr-0.5">
                              Color:
                            </span>
                            {p.colors.map((c) => {
                              const selected = activeColor === c;
                              return (
                                <button
                                  key={c}
                                  type="button"
                                  onClick={() =>
                                    setPickerColors((prev) => ({ ...prev, [p.id]: c }))
                                  }
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border cursor-pointer ${
                                    selected
                                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                                      : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                                  }`}
                                >
                                  <svg className="w-2.5 h-2.5 shrink-0" viewBox="0 0 12 12">
                                    <circle
                                      cx="6"
                                      cy="6"
                                      r="5"
                                      fill={getColorHex(c)}
                                      stroke="rgba(148,163,184,0.6)"
                                      strokeWidth="1"
                                    />
                                  </svg>
                                  <span>{c}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {p.variants.map((v) => (
                            <button
                              key={v}
                              type="button"
                              onClick={() =>
                                addProductItem(p.id, formatVariantWithColor(v, activeColor))
                              }
                              className="px-2 py-1 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[10px] font-semibold hover:bg-indigo-100 cursor-pointer"
                            >
                              + {v}
                              {activeColor ? ` (${activeColor})` : ''}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ==================== 2. ORDERS TABLE VIEW ====================
export const OrdersListView: React.FC<{
  onNavigate: (p: PortalPageId) => void;
  initialStatusFilter?: OrderStatus | 'all';
  initialCourierStatusFilter?: CourierStatus | 'all';
}> = ({ onNavigate, initialStatusFilter = 'all', initialCourierStatusFilter = 'all' }) => {
  const {
    state,
    updateOrderStatus,
    verifyAndConfirmOrder,
    bulkConfirmOrders,
    sendOrdersToCourier,
    updateCourierStatus,
    markOrderReturnedWithRemark,
    showToast,
  } = usePortalStore();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>(initialStatusFilter);
  const [courierStatusFilter, setCourierStatusFilter] = useState<CourierStatus | 'all'>(
    initialCourierStatusFilter
  );
  const [courierFilter, setCourierFilter] = useState<CourierName | 'all'>('all');
  const [takenByFilter, setTakenByFilter] = useState<string>('all');
  const [orderTypeFilter, setOrderTypeFilter] = useState<'all' | OrderChannelType>('all');
  const [gradeFilter, setGradeFilter] = useState<'all' | CustomerGrade | 'needs_confirm'>('all');
  const [timeFilter, setTimeFilter] = useState<'all' | 'today' | '7d' | '30d'>('all');

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkCourier, setBulkCourier] = useState<CourierName>('Steadfast');
  const [stickerOrders, setStickerOrders] = useState<PortalOrder[] | null>(null);
  const [returnTargetOrder, setReturnTargetOrder] = useState<PortalOrder | null>(null);
  const [orderReturnRemark, setOrderReturnRemark] = useState('');
  const [orderReturnRestock, setOrderReturnRestock] = useState(true);
  const [verifyTargetOrder, setVerifyTargetOrder] = useState<PortalOrder | null>(null);
  const [verifyCallNote, setVerifyCallNote] = useState('');

  const autoHoldThreshold = state.shopSettings.orderSettings.autoHoldBelowPct ?? 50;
  const requireConfirm =
    state.shopSettings.orderSettings.requireConfirmBeforeDelivery ?? true;

  const retailCount = useMemo(
    () => state.orders.filter((o) => (o.orderType || 'retail') === 'retail').length,
    [state.orders]
  );
  const wholesaleCount = useMemo(
    () => state.orders.filter((o) => o.orderType === 'wholesale').length,
    [state.orders]
  );

  const gradeStats = useMemo(() => {
    let gradeA = 0;
    let gradeB = 0;
    let gradeC = 0;
    let needsConfirm = 0;
    state.orders.forEach((o) => {
      const g = classifyCustomerGrade(o.customerSuccessRate, autoHoldThreshold).grade;
      if (g === 'A') gradeA += 1;
      else if (g === 'B') gradeB += 1;
      else gradeC += 1;
      if (isOrderDeliveryBlocked(o, requireConfirm) && o.status !== 'cancelled' && o.status !== 'return') {
        needsConfirm += 1;
      }
    });
    return { gradeA, gradeB, gradeC, needsConfirm };
  }, [state.orders, autoHoldThreshold, requireConfirm]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = Date.now();
    return state.orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (courierStatusFilter !== 'all' && o.courierStatus !== courierStatusFilter) return false;
      if (courierFilter !== 'all' && o.courier !== courierFilter) return false;
      if (takenByFilter !== 'all' && o.moderatorId !== takenByFilter) return false;
      if (orderTypeFilter !== 'all' && (o.orderType || 'retail') !== orderTypeFilter) return false;
      if (gradeFilter === 'needs_confirm') {
        if (!isOrderDeliveryBlocked(o, requireConfirm) || o.status === 'cancelled' || o.status === 'return') {
          return false;
        }
      } else if (gradeFilter !== 'all') {
        const g = classifyCustomerGrade(o.customerSuccessRate, autoHoldThreshold).grade;
        if (g !== gradeFilter) return false;
      }
      if (timeFilter === 'today') {
        if (o.createdAt.slice(0, 10) !== new Date().toISOString().slice(0, 10)) return false;
      } else if (timeFilter === '7d') {
        if (now - new Date(o.createdAt).getTime() > 7 * 86400000) return false;
      } else if (timeFilter === '30d') {
        if (now - new Date(o.createdAt).getTime() > 30 * 86400000) return false;
      }
      if (q) {
        const hit =
          o.orderNumber.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.customerPhone.toLowerCase().includes(q) ||
          (o.companyName || '').toLowerCase().includes(q) ||
          o.items.some((i) => i.productName.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [
    state.orders,
    search,
    statusFilter,
    courierStatusFilter,
    courierFilter,
    takenByFilter,
    orderTypeFilter,
    gradeFilter,
    timeFilter,
    autoHoldThreshold,
    requireConfirm,
  ]);

  const toggleAll = () => {
    if (selectedIds.length === filtered.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filtered.map((o) => o.id));
    }
  };

  const toggleOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const statusBadge = (status: OrderStatus) => {
    const map: Record<OrderStatus, string> = {
      placed: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
      confirmed: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
      hold: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
      waiting: 'bg-orange-50 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300',
      sent: 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300',
      received: 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300',
      return: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
      cancelled: 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300',
      incomplete: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    };
    return map[status];
  };

  const stepStage = (status: OrderStatus): number => {
    if (status === 'placed') return 1;
    if (status === 'confirmed' || status === 'hold' || status === 'waiting') return 2;
    if (status === 'sent') return 3;
    if (status === 'received') return 4;
    return 1;
  };

  return (
    <div className="space-y-4">
      {/* Customer Trust Grading & Auto-Hold Strip */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setGradeFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              gradeFilter === 'all'
                ? 'bg-slate-900 text-white border-slate-900 dark:bg-orange-600 dark:border-orange-600'
                : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            All ({state.orders.length})
          </button>
          <button
            type="button"
            onClick={() => setGradeFilter('A')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              gradeFilter === 'A'
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-current" />
            Grade A · ভালো (80–100%) · {gradeStats.gradeA}
          </button>
          <button
            type="button"
            onClick={() => setGradeFilter('B')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              gradeFilter === 'B'
                ? 'bg-amber-600 text-white border-amber-600'
                : 'bg-amber-50/70 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-current" />
            Grade B · মাঝারি (51–79%) · {gradeStats.gradeB}
          </button>
          <button
            type="button"
            onClick={() => setGradeFilter('C')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              gradeFilter === 'C'
                ? 'bg-rose-600 text-white border-rose-600'
                : 'bg-rose-50/80 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/60'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            Grade C · Risk/Fraud (0–{autoHoldThreshold}%) · {gradeStats.gradeC}
          </button>
          {gradeStats.needsConfirm > 0 && (
            <button
              type="button"
              onClick={() => setGradeFilter('needs_confirm')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                gradeFilter === 'needs_confirm'
                  ? 'bg-orange-600 text-white border-orange-600'
                  : 'bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 border-orange-300 dark:border-orange-800'
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              Hold / Confirm Needed ({gradeStats.needsConfirm})
            </button>
          )}
        </div>
        <span className="text-[11px] text-slate-500 font-medium">
          Auto-Hold ≤ {autoHoldThreshold}% · Confirm before courier dispatch
        </span>
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative min-w-[200px] flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Order no., name, phone"
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as OrderStatus | 'all')}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium"
          >
            <option value="all">● Status: All</option>
            <option value="placed">Placed</option>
            <option value="confirmed">Confirmed</option>
            <option value="hold">Hold</option>
            <option value="sent">Sent</option>
            <option value="received">Received</option>
            <option value="return">Return</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            value={courierStatusFilter}
            onChange={(e) => setCourierStatusFilter(e.target.value as CourierStatus | 'all')}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium"
          >
            <option value="all">Courier status: All</option>
            <option value="not_booked">Not booked</option>
            <option value="in_review">In review</option>
            <option value="pending">Pending</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled by courier</option>
          </select>

          <select
            value={courierFilter}
            onChange={(e) => setCourierFilter(e.target.value as CourierName | 'all')}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium"
          >
            <option value="all">Courier: All</option>
            {state.couriers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.id}
              </option>
            ))}
          </select>

          <select
            value={takenByFilter}
            onChange={(e) => setTakenByFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium"
          >
            <option value="all">Taken by: All</option>
            {state.moderators.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          <select
            value={timeFilter}
            onChange={(e) => setTimeFilter(e.target.value as typeof timeFilter)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium"
          >
            <option value="all">All time</option>
            <option value="today">Today</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
          </select>

          <div className="inline-flex p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">
            <button
              type="button"
              onClick={() => setOrderTypeFilter('all')}
              className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                orderTypeFilter === 'all' ? 'bg-slate-900 text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              All ({state.orders.length})
            </button>
            <button
              type="button"
              onClick={() => setOrderTypeFilter('retail')}
              className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                orderTypeFilter === 'retail' ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Retail ({retailCount})
            </button>
            <button
              type="button"
              onClick={() => setOrderTypeFilter('wholesale')}
              className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                orderTypeFilter === 'wholesale' ? 'bg-[#EA580C] text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Wholesale ({wholesaleCount})
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('create-order')}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EA580C] text-white text-xs font-semibold hover:bg-indigo-700 shadow-xs shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Create order
        </button>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
            {selectedIds.length} order(s) selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                bulkConfirmOrders(selectedIds);
                setSelectedIds([]);
              }}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
            >
              ✓ Confirm Selected
            </button>
            <div className="inline-flex items-center rounded-lg border border-indigo-200 dark:border-indigo-700 bg-white dark:bg-slate-900 overflow-hidden">
              <select
                value={bulkCourier}
                onChange={(e) => setBulkCourier(e.target.value as CourierName)}
                className="px-2 py-1.5 text-xs font-semibold bg-transparent focus:outline-none"
              >
                {state.couriers
                  .filter((c) => c.connected)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.id}
                    </option>
                  ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  sendOrdersToCourier(selectedIds, bulkCourier);
                  setSelectedIds([]);
                }}
                className="px-3 py-1.5 bg-[#EA580C] text-white text-xs font-semibold hover:bg-indigo-700 cursor-pointer"
              >
                Send to Courier
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                const picked = state.orders.filter((o) => selectedIds.includes(o.id));
                setStickerOrders(picked);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Print Shipping Stickers
            </button>
          </div>
        </div>
      )}

      {/* Orders Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[920px]">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              <th className="py-3 pl-4 pr-2 w-8">
                <input
                  type="checkbox"
                  checked={filtered.length > 0 && selectedIds.length === filtered.length}
                  onChange={toggleAll}
                  className="rounded border-slate-300 cursor-pointer"
                />
              </th>
              <th className="py-3 px-3">Order</th>
              <th className="py-3 px-3">Customer</th>
              <th className="py-3 px-3">Products</th>
              <th className="py-3 px-3">Amount</th>
              <th className="py-3 px-3">Status & Courier</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {filtered.map((order) => {
              const mod = state.moderators.find((m) => m.id === order.moderatorId);
              const stage = stepStage(order.status);
              const failRate = Math.max(0, 100 - order.customerSuccessRate);
              const gradeInfo = classifyCustomerGrade(
                order.customerSuccessRate,
                autoHoldThreshold
              );
              const deliveryBlocked = isOrderDeliveryBlocked(order, requireConfirm);

              return (
                <tr
                  key={order.id}
                  className={`transition-colors ${
                    order.status === 'hold' && gradeInfo.grade === 'C'
                      ? 'bg-rose-50/45 dark:bg-rose-950/15 hover:bg-rose-50/75 dark:hover:bg-rose-950/25'
                      : gradeInfo.grade === 'B' && !order.riskVerified
                      ? 'bg-amber-50/35 dark:bg-amber-950/10 hover:bg-amber-50/60 dark:hover:bg-amber-950/20'
                      : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <td className="py-3.5 pl-4 pr-2 align-top">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(order.id)}
                      onChange={() => toggleOne(order.id)}
                      className="rounded border-slate-300 cursor-pointer mt-1"
                    />
                  </td>
                  <td className="py-3.5 px-3 align-top">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`w-1 h-7 rounded-full ${
                          order.status === 'hold' || gradeInfo.grade === 'C'
                            ? 'bg-rose-500'
                            : order.status === 'confirmed' || order.status === 'received'
                            ? 'bg-emerald-500'
                            : order.status === 'cancelled' || order.status === 'return'
                            ? 'bg-rose-500'
                            : 'bg-blue-500'
                        }`}
                      />
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white tabular-nums">
                          #{order.orderNumber}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {formatRelativeTime(order.createdAt)}
                        </p>
                        <div className="flex flex-wrap items-center gap-1 mt-1">
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                            {order.entryMode === 'ai'
                              ? '✨ AI'
                              : order.entryMode === 'website'
                              ? '🌐 Website'
                              : order.entryMode === 'landing_page'
                              ? `⚡ /lp/${order.landingPageSlug || 'landing'}`
                              : 'Manual'}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              order.orderType === 'wholesale'
                                ? 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300'
                                : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            }`}
                          >
                            {order.orderType === 'wholesale' ? 'Wholesale' : 'Retail'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-3 align-top">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {order.customerName}
                      </span>
                      {order.companyName && (
                        <span className="px-1.5 py-0.5 rounded bg-orange-100 text-orange-800 text-[10px] font-semibold">
                          {order.companyName}
                        </span>
                      )}
                      <span className="px-1.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold">
                        {order.customerPriorOrders} orders
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[10px] font-extrabold ${gradeInfo.badgeClass}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${gradeInfo.dotClass}`} />
                        {gradeInfo.shortLabel}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-500 mt-0.5 tabular-nums">
                      <span>{order.customerPhone}</span>
                      <a
                        href={`tel:${order.customerPhone}`}
                        className="text-slate-400 hover:text-indigo-600"
                        title="Call customer"
                      >
                        <Phone className="w-3 h-3" />
                      </a>
                      <span className="text-emerald-500" title="WhatsApp verified">
                        <MessageCircle className="w-3 h-3" />
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400 truncate max-w-[200px]">
                      {order.address} ({order.division})
                    </p>
                    {/* Customer Courier Success Rate Ratio Bar */}
                    <div className="mt-1.5 flex items-center gap-1.5 max-w-[180px]">
                      <span
                        className={`text-[10px] font-bold tabular-nums ${
                          gradeInfo.grade === 'A'
                            ? 'text-emerald-600'
                            : gradeInfo.grade === 'B'
                            ? 'text-amber-600'
                            : 'text-rose-600'
                        }`}
                      >
                        {order.customerSuccessRate}%
                      </span>
                      <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden flex">
                        <div
                          className={`${gradeInfo.barClass} h-full`}
                          style={{ width: `${order.customerSuccessRate}%` }}
                        />
                        <div
                          className="bg-rose-500/80 h-full"
                          style={{ width: `${failRate}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-bold text-rose-500 tabular-nums">
                        {failRate}%
                      </span>
                    </div>

                    {/* Risk / Auto-Hold Signal Banner */}
                    {order.status === 'hold' ? (
                      <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-[10px] font-bold">
                        <ShieldAlert className="w-3 h-3 shrink-0" />
                        <span>{order.holdReason || 'AUTO-HOLD · Call & Confirm Before Delivery'}</span>
                      </div>
                    ) : order.riskVerified && gradeInfo.grade !== 'A' ? (
                      <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                        <ShieldCheck className="w-3 h-3 shrink-0" />
                        <span>Verified by {order.verifiedBy || 'Moderator'}</span>
                      </div>
                    ) : order.riskSignal || gradeInfo.grade !== 'A' ? (
                      <div
                        className={`mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold ${
                          gradeInfo.grade === 'C'
                            ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                            : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        <AlertTriangle className="w-3 h-3 shrink-0" />
                        <span>
                          {order.riskSignal ||
                            (gradeInfo.grade === 'C'
                              ? 'Risk Signal — কল করে কনফার্ম করুন'
                              : 'Grade B Signal — ডেলিভারির আগে যাচাই করুন')}
                        </span>
                      </div>
                    ) : null}
                  </td>

                  <td className="py-3.5 px-3 align-top">
                    {order.items.map((item, i) => (
                      <div key={i} className="mb-1">
                        <p className="font-semibold text-slate-800 dark:text-slate-200">
                          {item.productName}{' '}
                          <span className="text-slate-400 font-normal">
                            · {item.variant} ×{item.quantity}
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-400">{item.quantity} pcs</p>
                      </div>
                    ))}
                  </td>

                  <td className="py-3.5 px-3 align-top">
                    <p className="font-extrabold text-slate-900 dark:text-white tabular-nums">
                      ৳{order.codAmountBDT.toLocaleString()}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      COD{' '}
                      {order.discountBDT > 0 && (
                        <span className="text-emerald-600 font-semibold">
                          · ৳{order.discountBDT} off
                        </span>
                      )}
                    </p>
                  </td>

                  <td className="py-3.5 px-3 align-top">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-bold capitalize ${statusBadge(
                          order.status
                        )}`}
                      >
                        {order.status}
                      </span>
                      {order.courierStatus !== 'not_booked' && (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-semibold">
                          {order.courierStatus.replace('_', ' ')}
                        </span>
                      )}
                    </div>

                    {/* 4-Step Pipeline Dots */}
                    <div className="flex items-center gap-1 my-1.5">
                      {[1, 2, 3, 4].map((n) => (
                        <React.Fragment key={n}>
                          <span
                            className={`w-2 h-2 rounded-full ${
                              n <= stage ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-700'
                            }`}
                          />
                          {n < 4 && (
                            <span
                              className={`w-3 h-0.5 ${
                                n < stage ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-700'
                              }`}
                            />
                          )}
                        </React.Fragment>
                      ))}
                    </div>

                    {order.courier ? (
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                        <span className="font-bold text-slate-700 dark:text-slate-200">
                          {order.courier}
                        </span>
                        {order.trackingCode ? (
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(order.trackingCode!);
                              showToast(`Copied tracking ID: ${order.trackingCode}`);
                            }}
                            className="font-mono text-[10px] text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-0.5 hover:underline cursor-pointer"
                          >
                            {order.trackingCode} <Copy className="w-2.5 h-2.5" />
                          </button>
                        ) : (
                          <span>· not booked</span>
                        )}
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-400">No courier yet</p>
                    )}
                  </td>

                  <td className="py-3.5 px-4 align-top text-right">
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      {deliveryBlocked &&
                        order.status !== 'cancelled' &&
                        order.status !== 'return' && (
                          <button
                            type="button"
                            onClick={() => {
                              setVerifyTargetOrder(order);
                              setVerifyCallNote('');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold shadow-xs cursor-pointer"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" /> Verify & Confirm
                          </button>
                        )}
                      {!deliveryBlocked && order.status === 'placed' && (
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(order.id, 'confirmed')}
                          className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold hover:bg-emerald-100 cursor-pointer"
                        >
                          Confirm
                        </button>
                      )}
                      {(order.status === 'confirmed' ||
                        order.status === 'placed' ||
                        order.status === 'hold') &&
                        !order.trackingCode &&
                        (deliveryBlocked ? (
                          <button
                            type="button"
                            onClick={() =>
                              showToast(
                                `⚠️ আগে #${order.orderNumber} কল করে Verify & Confirm করুন — তারপর কুরিয়ারে ডেলিভারি যাবে!`
                              )
                            }
                            title="Confirm customer before courier delivery"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-400 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold cursor-not-allowed"
                          >
                            <Lock className="w-3 h-3" /> Confirm First
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => sendOrdersToCourier([order.id])}
                            className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[11px] font-semibold hover:bg-indigo-100 cursor-pointer"
                          >
                            Book Courier
                          </button>
                        ))}
                      {order.status === 'sent' && (
                        <select
                          value={order.courierStatus}
                          onChange={(e) =>
                            updateCourierStatus(order.id, e.target.value as CourierStatus)
                          }
                          className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-semibold"
                        >
                          <option value="in_review">In Review</option>
                          <option value="pending">On the way</option>
                          <option value="delivered">Mark Delivered</option>
                          <option value="cancelled">Courier Return</option>
                        </select>
                      )}
                      {order.status !== 'return' &&
                        order.status !== 'cancelled' &&
                        !order.returnAccepted && (
                          <button
                            type="button"
                            onClick={() => {
                              setReturnTargetOrder(order);
                              setOrderReturnRemark('');
                              setOrderReturnRestock(true);
                            }}
                            title="Mark Return with Remark & Restock"
                            className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}
                      <button
                        type="button"
                        onClick={() => setStickerOrders([order])}
                        title="Print Invoice / Shipping Label"
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                      {mod && (
                        <span
                          title={`Moderator: ${mod.name}`}
                          className="w-6 h-6 rounded-full text-white text-[10px] font-bold inline-flex items-center justify-center shrink-0"
                          style={{ backgroundColor: mod.avatarColor }}
                        >
                          {mod.initials}
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Shipping Sticker Print Modal */}
      {stickerOrders && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setStickerOrders(null)}
        >
          <div
            className="bg-white text-slate-900 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-200 no-print">
              <h3 className="text-sm font-bold">
                Courier Shipping Labels ({stickerOrders.length})
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#EA580C] text-white text-xs font-semibold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> Print Label
                </button>
                <button
                  type="button"
                  onClick={() => setStickerOrders(null)}
                  className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {stickerOrders.map((o) => (
                <div
                  key={o.id}
                  className="border-2 border-slate-900 rounded-xl p-4 text-xs space-y-2.5 bg-white"
                >
                  <div className="flex items-center justify-between border-b border-slate-900 pb-2">
                    <div>
                      <p className="font-extrabold tracking-wider text-sm">AS LUXURY COLLECTION</p>
                      <p className="text-[10px] text-slate-500">{state.shopSettings.supportPhone}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-slate-900 text-white font-bold text-[10px]">
                      {o.courier || 'STEADFAST'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10px] text-slate-500 uppercase">Invoice / Order ID</p>
                      <p className="font-mono font-bold text-sm">#{o.orderNumber}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-slate-500 uppercase">COD Payable</p>
                      <p className="font-extrabold text-base tabular-nums">
                        ৳{o.codAmountBDT.toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-lg bg-slate-100 space-y-0.5">
                    <p className="font-bold">{o.customerName}</p>
                    <p className="font-mono font-semibold">{o.customerPhone}</p>
                    <p className="text-[11px] text-slate-700">
                      {o.address}, {o.thana}, {o.division}
                    </p>
                  </div>

                  <div className="text-[11px] border-t border-dashed border-slate-300 pt-2">
                    {o.items.map((it, idx) => (
                      <p key={idx} className="truncate">
                        • {it.productName} ({it.variant}) ×{it.quantity}
                      </p>
                    ))}
                  </div>

                  <div className="pt-1 flex items-center justify-between font-mono text-[10px] text-slate-500">
                    <span>TRK: {o.trackingCode || 'PENDING-BOOKING'}</span>
                    <span>|||| ||| || ||||| |||</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {/* Verify & Confirm Before Delivery Modal */}
      {verifyTargetOrder && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setVerifyTargetOrder(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              verifyAndConfirmOrder(
                verifyTargetOrder.id,
                verifyCallNote.trim() || 'Phone call verified by operator'
              );
              setVerifyTargetOrder(null);
            }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4"
          >
            {(() => {
              const g = classifyCustomerGrade(
                verifyTargetOrder.customerSuccessRate,
                autoHoldThreshold
              );
              return (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-extrabold mb-1.5 ${g.badgeClass}`}
                      >
                        {g.titleBn} ({verifyTargetOrder.customerSuccessRate}%)
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Verify & Confirm Order #{verifyTargetOrder.orderNumber}
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        কাস্টমারকে কল করে ঠিকানা ও COD (৳
                        {verifyTargetOrder.codAmountBDT.toLocaleString()}) যাচাই করুন
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setVerifyTargetOrder(null)}
                      className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {verifyTargetOrder.customerName}
                      </span>
                      <a
                        href={`tel:${verifyTargetOrder.customerPhone}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold hover:bg-emerald-700"
                      >
                        <Phone className="w-3 h-3" /> Call {verifyTargetOrder.customerPhone}
                      </a>
                    </div>
                    <p className="text-[11px] text-slate-500">{verifyTargetOrder.address}</p>
                    {verifyTargetOrder.holdReason && (
                      <p className="text-[11px] font-bold text-rose-600 dark:text-rose-400">
                        {verifyTargetOrder.holdReason}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Verification Call Note
                    </label>
                    <input
                      type="text"
                      value={verifyCallNote}
                      onChange={(e) => setVerifyCallNote(e.target.value)}
                      placeholder="e.g. কাস্টমার কল রিসিভ করে ঠিকানা কনফার্ম করেছেন"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                    />
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {[
                      'কল করে ঠিকানা ও অর্ডার কনফার্ম করা হয়েছে',
                      'অ্যাডভান্স ডেলিভারি চার্জ পাওয়া গেছে',
                      'WhatsApp-এ কনফার্মেশন দিয়েছে',
                    ].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setVerifyCallNote(preset)}
                        className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-orange-50 text-[10px] font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        updateOrderStatus(
                          verifyTargetOrder.id,
                          'cancelled',
                          verifyCallNote.trim() || 'Cancelled after fraud/risk verification call'
                        );
                        setVerifyTargetOrder(null);
                      }}
                      className="px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-800 text-rose-600 text-xs font-semibold hover:bg-rose-50 cursor-pointer"
                    >
                      Cancel Fake Order
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setVerifyTargetOrder(null)}
                        className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                      >
                        Keep Hold
                      </button>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Confirm & Unlock Delivery
                      </button>
                    </div>
                  </div>
                </>
              );
            })()}
          </form>
        </div>
      )}

      {/* Return Order with Remark Modal */}
      {returnTargetOrder && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setReturnTargetOrder(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!orderReturnRemark.trim()) {
                showToast('Please enter a return remark.');
                return;
              }
              markOrderReturnedWithRemark(
                returnTargetOrder.id,
                orderReturnRemark.trim(),
                orderReturnRestock
              );
              setReturnTargetOrder(null);
            }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">
                  Return Invoice #{returnTargetOrder.orderNumber}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {returnTargetOrder.customerName} ·{' '}
                  {returnTargetOrder.items
                    .map((i) => `${i.productName} ×${i.quantity}`)
                    .join(', ')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReturnTargetOrder(null)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Return Remark *</label>
              <input
                type="text"
                required
                value={orderReturnRemark}
                onChange={(e) => setOrderReturnRemark(e.target.value)}
                placeholder="e.g. Customer refused parcel, sealed intact"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                'Customer refused parcel',
                'Wrong size / exchange',
                'Customer unreachable',
                'Verified intact stock',
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setOrderReturnRemark(preset)}
                  className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 text-[10px] font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={orderReturnRestock}
                onChange={(e) => setOrderReturnRestock(e.target.checked)}
              />
              <span>Add exact returned quantity back into stock now</span>
            </label>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setReturnTargetOrder(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
              >
                Confirm Return & Restock
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

// ==================== 3. PRE-ORDERS VIEW ====================
export const PreOrdersView: React.FC = () => {
  const { state, addPreOrder, convertPreOrderToOrder } = usePortalStore();
  const [tab, setTab] = useState<'all' | 'pending' | 'sourcing' | 'ready' | 'converted'>('all');
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [address, setAddress] = useState('');
  const [productTitle, setProductTitle] = useState('');
  const [linkedProductId, setLinkedProductId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [priceTold, setPriceTold] = useState('');
  const [followUpDate, setFollowUpDate] = useState(
    new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
  );
  const [note, setNote] = useState('');

  const openRequests = state.preOrders.filter((p) => p.status !== 'converted');
  const convertedRequests = state.preOrders.filter((p) => p.status === 'converted');

  const filtered = state.preOrders.filter((p) => {
    if (tab === 'all' && p.status === 'converted') return false;
    if (tab !== 'all' && p.status !== tab) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        p.customerName.toLowerCase().includes(q) ||
        p.customerPhone.includes(q) ||
        p.productTitle.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productTitle.trim() || !customerPhone.trim()) return;
    addPreOrder({
      customerName: customerName.trim() || 'Guest Pre-order',
      customerPhone: customerPhone.trim(),
      address: address.trim() || undefined,
      productTitle: productTitle.trim(),
      linkedProductId: linkedProductId || undefined,
      quantity,
      priceToldBDT: priceTold ? Number(priceTold) : undefined,
      followUpDate,
      note: note.trim() || undefined,
    });
    setShowModal(false);
    setProductTitle('');
    setCustomerName('');
    setCustomerPhone('');
    setNote('');
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl p-5 bg-gradient-to-br from-[#EA580C] to-[#F97316] text-white">
          <p className="text-xs font-semibold opacity-90">Open requests</p>
          <p className="text-3xl font-extrabold mt-1 tabular-nums">{openRequests.length}</p>
          <p className="text-xs opacity-80 mt-1">
            {openRequests.filter((p) => p.status === 'pending').length} pending ·{' '}
            {openRequests.filter((p) => p.status === 'sourcing').length} sourcing
          </p>
        </div>
        <div className="rounded-2xl p-5 bg-gradient-to-br from-[#059669] to-[#047857] text-white">
          <p className="text-xs font-semibold opacity-90">Converted</p>
          <p className="text-3xl font-extrabold mt-1 tabular-nums">{convertedRequests.length}</p>
          <p className="text-xs opacity-80 mt-1">Became real orders</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'pending', 'sourcing', 'ready', 'converted'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize cursor-pointer ${
                tab === t
                  ? 'bg-[#EA580C] text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {t === 'all' ? 'All open' : t}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EA580C] text-white text-xs font-semibold hover:bg-indigo-700 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> New pre-order
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, phone, product or note"
          className="w-full pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((pre) => (
          <div
            key={pre.id}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {pre.productTitle}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {pre.customerName} · {pre.customerPhone}
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold capitalize">
                  {pre.status}
                </span>
              </div>
              {pre.note && <p className="text-xs text-slate-500 mt-2">{pre.note}</p>}
              <div className="flex flex-wrap items-center gap-4 mt-3 text-[11px] text-slate-500">
                <span>Qty: {pre.quantity}</span>
                {pre.priceToldBDT && (
                  <span>Quoted: ৳{pre.priceToldBDT.toLocaleString()}</span>
                )}
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Follow up: {pre.followUpDate}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end pt-3 border-t border-slate-100 dark:border-slate-800">
              {pre.status !== 'converted' ? (
                <button
                  type="button"
                  onClick={() => convertPreOrderToOrder(pre.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
                >
                  <ArrowRightCircle className="w-3.5 h-3.5" /> Convert to Order
                </button>
              ) : (
                <span className="text-xs font-bold text-emerald-600">
                  ✓ Converted (#{pre.convertedOrderNumber})
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* New Pre-order Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowModal(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">New pre-order</h3>
                <p className="text-xs text-slate-500">
                  Save who wants what. No product in the catalog is needed.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Customer Name</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Name"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Phone *</label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Address (optional)</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Delivery address"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Product *</label>
              <input
                type="text"
                required
                value={productTitle}
                onChange={(e) => setProductTitle(e.target.value)}
                placeholder="e.g. Black leather wallet"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
              <select
                value={linkedProductId}
                onChange={(e) => {
                  setLinkedProductId(e.target.value);
                  const found = state.products.find((p) => p.id === e.target.value);
                  if (found && !productTitle) setProductTitle(found.name);
                }}
                className="mt-1.5 w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] text-indigo-600"
              >
                <option value="">🔗 Link a catalog product (optional)</option>
                {state.products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Quantity</label>
                <div className="flex items-center justify-between px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="font-bold px-2 cursor-pointer"
                  >
                    -
                  </button>
                  <span className="text-xs font-bold tabular-nums">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="font-bold px-2 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Price told</label>
                <input
                  type="number"
                  value={priceTold}
                  onChange={(e) => setPriceTold(e.target.value)}
                  placeholder="৳ Optional"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Follow-up date</label>
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
                {[3, 7, 15, 30].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() =>
                      setFollowUpDate(new Date(Date.now() + d * 86400000).toISOString().slice(0, 10))
                    }
                    className="px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 text-[11px] font-semibold hover:bg-slate-100 cursor-pointer"
                  >
                    {d} days
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Note</label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Size, colour, model, link, anything that helps you find it"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#EA580C] text-white text-xs font-semibold cursor-pointer"
              >
                Save pre-order
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

// ==================== 4. RETURN ORDERS VIEW ====================
const RETURN_REMARK_PRESETS = [
  'Customer refused parcel',
  'Wrong size / exchange request',
  'Customer unreachable by phone',
  'Seal intact · verified good stock',
];

export const ReturnOrdersView: React.FC = () => {
  const { state, acceptReturnOrder, markOrderReturnedWithRemark, showToast } =
    usePortalStore();
  const [remarksByOrder, setRemarksByOrder] = useState<Record<string, string>>({});
  const [showLogForm, setShowLogForm] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [newReturnRemark, setNewReturnRemark] = useState('');
  const [restockImmediately, setRestockImmediately] = useState(true);

  const returnOrders = state.orders.filter(
    (o) => o.status === 'return' || o.courierStatus === 'cancelled'
  );

  const eligibleInvoices = state.orders.filter(
    (o) => o.status !== 'return' && o.courierStatus !== 'cancelled' && !o.returnAccepted
  );

  const handleLogInvoiceReturn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrderId || !newReturnRemark.trim()) {
      showToast('Please select an invoice and enter a return remark.');
      return;
    }
    markOrderReturnedWithRemark(selectedOrderId, newReturnRemark.trim(), restockImmediately);
    setSelectedOrderId('');
    setNewReturnRemark('');
    setShowLogForm(false);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-rose-500" /> Return Orders & Remarked Stock Recovery
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Write a return remark to add returned item quantities back into live stock (verified once per invoice — never duplicated).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-xs font-bold text-rose-600 dark:text-rose-400">
            {returnOrders.filter((o) => !o.returnAccepted).length} awaiting stock check-in
          </span>
          <button
            type="button"
            onClick={() => setShowLogForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EA580C] hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Return by Invoice #
          </button>
        </div>
      </div>

      {showLogForm && (
        <form
          onSubmit={handleLogInvoiceReturn}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-indigo-200 dark:border-indigo-900 p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              Mark Invoice / Order Returned with Remark
            </h3>
            <button
              type="button"
              onClick={() => setShowLogForm(false)}
              className="text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold mb-1">Select Invoice / Order *</label>
              <select
                required
                value={selectedOrderId}
                onChange={(e) => setSelectedOrderId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              >
                <option value="">Choose invoice #...</option>
                {eligibleInvoices.map((o) => (
                  <option key={o.id} value={o.id}>
                    #{o.orderNumber} · {o.customerName} ({o.items.map((i) => `${i.productName} ×${i.quantity}`).join(', ')})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold mb-1">Return Remark *</label>
              <input
                type="text"
                required
                value={newReturnRemark}
                onChange={(e) => setNewReturnRemark(e.target.value)}
                placeholder="e.g. Customer refused parcel, sealed intact"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {RETURN_REMARK_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setNewReturnRemark(preset)}
                  className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 text-[10px] font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={restockImmediately}
                  onChange={(e) => setRestockImmediately(e.target.checked)}
                />
                <span>Add qty back to stock immediately</span>
              </label>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
              >
                Save Return & Restock
              </button>
            </div>
          </div>
        </form>
      )}

      {returnOrders.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-12 text-center">
          <Package className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">No returned parcels</p>
        </div>
      ) : (
        <div className="space-y-3">
          {returnOrders.map((order) => {
            const totalUnits = order.items.reduce((s, i) => s + i.quantity, 0);
            const draftRemark =
              remarksByOrder[order.id] ?? order.returnRemark ?? order.cancelOrReturnReason ?? '';
            return (
              <div
                key={order.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-bold text-sm font-mono">#{order.orderNumber}</span>
                      <span className="text-slate-400">·</span>
                      <span className="font-semibold text-rose-600">
                        {order.courier || 'Courier'} {order.trackingCode ? `· ${order.trackingCode}` : ''}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="font-bold tabular-nums text-slate-600 dark:text-slate-300">
                        {totalUnits} pcs
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                      {order.customerName} ({order.customerPhone}) —{' '}
                      {order.items
                        .map((i) => `${i.productName} (${i.variant}) ×${i.quantity}`)
                        .join(', ')}
                    </p>
                  </div>

                  {order.returnAccepted ? (
                    <div className="text-right">
                      <span className="inline-block px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                        ✓ Restocked (+{totalUnits} pcs)
                      </span>
                      {order.returnAcceptedAt && (
                        <p className="text-[10px] text-slate-400 mt-1">
                          {new Date(order.returnAcceptedAt).toLocaleString()}
                        </p>
                      )}
                    </div>
                  ) : (
                    <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                      Pending Return Check-In
                    </span>
                  )}
                </div>

                {order.returnAccepted ? (
                  <div className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-xs text-slate-600 dark:text-slate-300">
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      Return Remark:
                    </span>{' '}
                    {order.returnRemark || order.cancelOrReturnReason || 'Verified & restocked'}
                  </div>
                ) : (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={draftRemark}
                        onChange={(e) =>
                          setRemarksByOrder((prev) => ({
                            ...prev,
                            [order.id]: e.target.value,
                          }))
                        }
                        placeholder="Write return remark (e.g. Unpacked intact, customer refused)..."
                        className="flex-1 min-w-[220px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!draftRemark.trim()) {
                            showToast('Please enter a return remark before adding back to stock.');
                            return;
                          }
                          acceptReturnOrder(order.id, draftRemark.trim());
                        }}
                        className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer whitespace-nowrap"
                      >
                        Confirm Return & Add +{totalUnits} Stock
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {RETURN_REMARK_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() =>
                            setRemarksByOrder((prev) => ({
                              ...prev,
                              [order.id]: preset,
                            }))
                          }
                          className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 text-[10px] font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ==================== 5. EXPORT ORDERS VIEW ====================
export const ExportOrdersView: React.FC = () => {
  const { state, showToast } = usePortalStore();
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [selectedCourierStatus, setSelectedCourierStatus] = useState<string>('All');
  const [courier, setCourier] = useState<string>('All');
  const [dateType, setDateType] = useState('Order date');
  const [period, setPeriod] = useState('This month');
  const [includeCourier, setIncludeCourier] = useState(true);
  const [includeSource, setIncludeSource] = useState(true);
  const [includeRisk, setIncludeRisk] = useState(false);

  const matchingOrders = useMemo(() => {
    return state.orders.filter((o) => {
      if (selectedStatus !== 'All' && o.status !== selectedStatus.toLowerCase()) return false;
      if (
        selectedCourierStatus !== 'All' &&
        o.courierStatus !== selectedCourierStatus.toLowerCase().replace(' ', '_')
      )
        return false;
      if (courier !== 'All' && o.courier !== courier) return false;
      if (period === 'Today') {
        return o.createdAt.slice(0, 10) === new Date().toISOString().slice(0, 10);
      }
      if (period === 'Last 7 days') {
        return Date.now() - new Date(o.createdAt).getTime() <= 7 * 86400000;
      }
      return true;
    });
  }, [state.orders, selectedStatus, selectedCourierStatus, courier, period]);

  const handleDownloadCsv = () => {
    const headers = [
      'OrderNumber',
      'Date',
      'CustomerName',
      'Phone',
      'Address',
      'Division',
      'Products',
      'COD_BDT',
      'Status',
      ...(includeCourier ? ['Courier', 'TrackingCode', 'CourierStatus'] : []),
      ...(includeSource ? ['Source', 'EntryMode', 'Moderator'] : []),
      ...(includeRisk ? ['RiskLevel', 'SuccessRatePct'] : []),
    ];
    const rows = matchingOrders.map((o) => {
      const mod = state.moderators.find((m) => m.id === o.moderatorId)?.name || 'Admin';
      const prods = o.items.map((i) => `${i.productName} (${i.variant}) x${i.quantity}`).join('; ');
      return [
        o.orderNumber,
        o.createdAt.slice(0, 10),
        o.customerName,
        o.customerPhone,
        o.address.replace(/,/g, ' '),
        o.division,
        prods.replace(/,/g, ' '),
        String(o.codAmountBDT),
        o.status,
        ...(includeCourier ? [o.courier || '', o.trackingCode || '', o.courierStatus] : []),
        ...(includeSource ? [o.source, o.entryMode, mod] : []),
        ...(includeRisk ? [o.riskLevel, `${o.customerSuccessRate}%`] : []),
      ].join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `as-luxury-orders-${selectedStatus.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${matchingOrders.length} orders to CSV.`);
  };

  const orderStatuses = [
    'All',
    'Placed',
    'Confirmed',
    'Hold',
    'Waiting',
    'Sent',
    'Received',
    'Return',
    'Cancelled',
    'Incomplete',
  ];

  const courierStatuses = ['All', 'In review', 'Pending', 'Delivered', 'Partial delivered', 'Cancelled'];

  return (
    <div className="max-w-3xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 space-y-5">
      <div>
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Export Orders</h2>
        <p className="text-xs text-slate-500">
          Download your orders as a spreadsheet (Excel or CSV). One row per order.
        </p>
      </div>

      <div>
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">Which orders</p>
        <div className="flex flex-wrap gap-1.5">
          {orderStatuses.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setSelectedStatus(st)}
              className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                selectedStatus === st
                  ? 'bg-[#EA580C] text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
          Or by courier status (booked orders only)
        </p>
        <div className="flex flex-wrap gap-1.5">
          {courierStatuses.map((cs) => (
            <button
              key={cs}
              type="button"
              onClick={() => setSelectedCourierStatus(cs)}
              className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                selectedCourierStatus === cs
                  ? 'bg-[#EA580C] text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {cs}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Courier</p>
        <select
          value={courier}
          onChange={(e) => setCourier(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
        >
          <option value="All">All couriers</option>
          {state.couriers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.id}
            </option>
          ))}
        </select>
      </div>

      <div>
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">Filter by date</p>
        <div className="flex flex-wrap gap-1.5 mb-3">
          {['Order date', 'Confirmed date', 'Courier update', 'Cancelled date'].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDateType(d)}
              className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                dateType === d
                  ? 'bg-[#EA580C] text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {d}
            </button>
          ))}
        </div>

        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">Period</p>
        <div className="flex flex-wrap gap-1.5">
          {['Today', 'Yesterday', 'Last 7 days', 'This month', 'Last month'].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                period === p
                  ? 'bg-[#EA580C] text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
          Columns (Always included: order, customer, address, products, quantity and amounts)
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 flex items-start gap-2 cursor-pointer text-xs">
            <input
              type="checkbox"
              checked={includeCourier}
              onChange={(e) => setIncludeCourier(e.target.checked)}
              className="mt-0.5"
            />
            <div>
              <p className="font-bold">Courier</p>
              <p className="text-[11px] text-slate-400">Courier, consignment ID, tracking code, status</p>
            </div>
          </label>
          <label className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 flex items-start gap-2 cursor-pointer text-xs">
            <input
              type="checkbox"
              checked={includeSource}
              onChange={(e) => setIncludeSource(e.target.checked)}
              className="mt-0.5"
            />
            <div>
              <p className="font-bold">Source & team</p>
              <p className="text-[11px] text-slate-400">Channel, source, created by</p>
            </div>
          </label>
          <label className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 flex items-start gap-2 cursor-pointer text-xs">
            <input
              type="checkbox"
              checked={includeRisk}
              onChange={(e) => setIncludeRisk(e.target.checked)}
              className="mt-0.5"
            />
            <div>
              <p className="font-bold">Customer risk</p>
              <p className="text-[11px] text-slate-400">Risk level and delivery history</p>
            </div>
          </label>
        </div>
      </div>

      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <span className="text-xs text-slate-500">
          Matching orders: <strong className="text-slate-900 dark:text-white">{matchingOrders.length}</strong>
        </span>
        <button
          type="button"
          onClick={handleDownloadCsv}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#EA580C] text-white text-xs font-semibold hover:bg-indigo-700 cursor-pointer"
        >
          <Download className="w-4 h-4" /> Download CSV / Excel
        </button>
      </div>
    </div>
  );
};

// ==================== 6. ORDER SETTINGS VIEW ====================
export const OrderSettingsView: React.FC = () => {
  const { state, updateShopSettings, showToast } = usePortalStore();
  const s = state.shopSettings.orderSettings;
  const threshold = s.autoHoldBelowPct ?? 50;

  const toggle = (
    key:
      | 'autoConfirmWebsite'
      | 'autoFraudAlert'
      | 'autoHoldRiskyCustomer'
      | 'signalGradeB'
      | 'requireConfirmBeforeDelivery'
      | 'requireNoteOnHold'
  ) => {
    const current =
      key === 'autoHoldRiskyCustomer' || key === 'signalGradeB' || key === 'requireConfirmBeforeDelivery'
        ? s[key] ?? true
        : Boolean(s[key]);
    updateShopSettings({
      ...state.shopSettings,
      orderSettings: { ...s, [key]: !current },
    });
  };

  return (
    <div className="max-w-3xl space-y-5">
      {/* Grade A / B / C Rule Explainer Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-[#EA580C]" />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Customer Grade (A / B / C) & Auto-Hold Rules
              </h2>
              <p className="text-xs text-slate-500">
                ভালো ও রিস্ক কাস্টমার আলাদা করে অটো-হোল্ড ও কনফার্ম-বিফোর-ডেলিভারি সিস্টেম
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70">
            <p className="font-extrabold text-emerald-700 dark:text-emerald-300">
              Grade A · 80–100%
            </p>
            <p className="text-[11px] font-semibold text-emerald-900 dark:text-emerald-200 mt-1">
              ভালো কাস্টমার (Safe)
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1">
              দ্রুত কনফার্ম ও সরাসরি কুরিয়ার ডেলিভারির জন্য উপযুক্ত।
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70">
            <p className="font-extrabold text-amber-700 dark:text-amber-300">
              Grade B · {threshold + 1}–79%
            </p>
            <p className="text-[11px] font-semibold text-amber-900 dark:text-amber-200 mt-1">
              মাঝারি কাস্টমার (Signal)
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1">
              হলুদ সিগন্যাল দেখাবে — ডেলিভারির আগে কল করে যাচাই করুন।
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-rose-50/90 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/70">
            <p className="font-extrabold text-rose-700 dark:text-rose-300">
              Grade C · 0–{threshold}% (30–50%)
            </p>
            <p className="text-[11px] font-semibold text-rose-900 dark:text-rose-200 mt-1">
              Risk / Fraud কাস্টমার (Auto-Hold)
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1">
              অর্ডার অটো-হোল্ড হবে। Verify & Confirm ছাড়া ডেলিভারি যাবে না।
            </p>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-slate-900 dark:text-white">
              Auto-Hold Ratio Threshold (Grade C / Risk Cutoff)
            </p>
            <p className="text-[11px] text-slate-500">
              এই শতাংশ বা তার নিচে ডেলিভারি রেশিও থাকলে অর্ডার অটোমেটিক Hold হবে (ডিফল্ট ≤ 50%)
            </p>
          </div>
          <div className="flex items-center gap-2">
            {[30, 40, 50, 60].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => {
                  updateShopSettings({
                    ...state.shopSettings,
                    orderSettings: { ...s, autoHoldBelowPct: pct },
                  });
                  showToast(`Auto-Hold threshold updated to ≤ ${pct}%`);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer border ${
                  threshold === pct
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                ≤ {pct}%
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Automation Toggles */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-[#EA580C]" />
          <h2 className="text-base font-bold">Order Automation & Workflow Settings</h2>
        </div>

        {[
          {
            key: 'autoHoldRiskyCustomer' as const,
            value: s.autoHoldRiskyCustomer ?? true,
            title: 'Auto-Hold Grade C / Risk & Fraud Customers',
            desc: `Automatically place orders with delivery ratio ≤ ${threshold}% into Hold status so fake/risky orders never go straight to courier.`,
          },
          {
            key: 'signalGradeB' as const,
            value: s.signalGradeB ?? true,
            title: 'Flag Grade B Customers with Verification Signal',
            desc: 'Display an amber verification alert for 51–79% delivery ratio customers before dispatching parcels.',
          },
          {
            key: 'requireConfirmBeforeDelivery' as const,
            value: s.requireConfirmBeforeDelivery ?? true,
            title: 'Block Courier Dispatch Until Confirmed (Confirm-Before-Delivery)',
            desc: 'Prevent Hold or unverified Risk orders from being booked to Steadfast/Pathao/CarryBee until verified & confirmed.',
          },
          {
            key: 'autoConfirmWebsite' as const,
            value: s.autoConfirmWebsite,
            title: 'Auto-confirm Safe (Grade A) Website & Landing Page orders',
            desc: 'Move Grade A (80–100%) website & landing page orders directly to Confirmed while holding risky ones.',
          },
          {
            key: 'autoFraudAlert' as const,
            value: s.autoFraudAlert,
            title: 'Enable Real-Time Fraud & Risk Ratio Detection',
            desc: 'Evaluate every incoming phone number against prior delivery, return, and cancellation history.',
          },
          {
            key: 'requireNoteOnHold' as const,
            value: s.requireNoteOnHold,
            title: 'Require Verification Note when Confirming Hold Orders',
            desc: 'Prompt moderators to log call verification details when confirming flagged or held orders.',
          },
        ].map((row) => (
          <div
            key={row.key}
            className="flex items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700"
          >
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">{row.title}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">{row.desc}</p>
            </div>
            <button
              type="button"
              onClick={() => toggle(row.key)}
              className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
                row.value ? 'bg-[#EA580C]' : 'bg-slate-300 dark:bg-slate-600'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  row.value ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
