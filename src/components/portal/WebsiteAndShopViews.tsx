import React, { useEffect, useState } from 'react';
import {
  Plus,
  Copy,
  ExternalLink,
  Edit3,
  Trash2,
  Star,
  X,
  Eye,
  EyeOff,
  ShoppingCart,
  Palette,
  Truck,
  CreditCard,
  Smartphone,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { usePortalStore } from '../../portal/usePortalStore';
import {
  CourierIntegration,
  DeliveryMethod,
} from '../../portal/types';

export { LandingPageBuilderView } from './LandingPageBuilderView';
export { TrackingCenterView as TrackingView } from './TrackingCenterView';
export { ShopDomainManagerView as ShopDomainView } from './ShopDomainManagerView';
export { SocialLinksManagerView as SocialLinksView } from './SocialLinksManagerView';
export { WebsitePolicyManagerView as WebsitePolicyView } from './WebsitePolicyManagerView';

// ==================== 2. DELIVERY CHARGE ====================
export const DeliveryChargeView: React.FC = () => {
  const { state, addOrUpdateDeliveryMethod, deleteDeliveryMethod } = usePortalStore();
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [scope, setScope] = useState<'Product Specific' | 'Global'>('Product Specific');
  const [type, setType] = useState<'Paid Delivery' | 'Free Delivery'>('Paid Delivery');
  const [insideFee, setInsideFee] = useState('80');
  const [outsideFee, setOutsideFee] = useState('130');

  const totalZones = state.deliveryMethods.reduce((s, m) => s + m.zones.length, 0);
  const freeZones = state.deliveryMethods.reduce(
    (s, m) => s + m.zones.filter((z) => z.feeBDT === 0).length,
    0
  );

  const openNew = () => {
    setEditingId(null);
    setName('');
    setScope('Product Specific');
    setType('Paid Delivery');
    setInsideFee('80');
    setOutsideFee('130');
    setShowModal(true);
  };

  const openEdit = (m: DeliveryMethod) => {
    setEditingId(m.id);
    setName(m.name);
    setScope(m.scope);
    setType(m.type);
    setInsideFee(String(m.zones[0]?.feeBDT ?? 0));
    setOutsideFee(String(m.zones[1]?.feeBDT ?? m.zones[0]?.feeBDT ?? 0));
    setShowModal(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    addOrUpdateDeliveryMethod({
      id: editingId || `dm-${Date.now()}`,
      name: name.trim(),
      scope,
      type,
      zones:
        type === 'Free Delivery'
          ? [{ id: `z-${Date.now()}`, label: 'সারা বাংলাদেশ (Nationwide Free)', feeBDT: 0 }]
          : [
              { id: `z1-${Date.now()}`, label: 'ঢাকার ভিতরে (Inside Dhaka)', feeBDT: Number(insideFee) || 0 },
              { id: `z2-${Date.now()}`, label: 'ঢাকার বাইরে (Outside Dhaka)', feeBDT: Number(outsideFee) || 0 },
            ],
    });
    setShowModal(false);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold">Delivery Charges</h2>
            <p className="text-xs text-slate-500">Set delivery methods and zone-based charges for your shop</p>
          </div>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EA580C] text-white text-xs font-semibold cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Create Delivery
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl p-4 text-white bg-gradient-to-br from-[#2563EB] to-[#1D4ED8]">
          <p className="text-xs opacity-90">Delivery methods</p>
          <p className="text-2xl font-extrabold mt-1 tabular-nums">{state.deliveryMethods.length}</p>
        </div>
        <div className="rounded-2xl p-4 text-white bg-gradient-to-br from-[#D97706] to-[#B45309]">
          <p className="text-xs opacity-90">Zones</p>
          <p className="text-2xl font-extrabold mt-1 tabular-nums">{totalZones}</p>
        </div>
        <div className="rounded-2xl p-4 text-white bg-gradient-to-br from-[#059669] to-[#047857]">
          <p className="text-xs opacity-90">Free zones</p>
          <p className="text-2xl font-extrabold mt-1 tabular-nums">{freeZones}</p>
        </div>
        <div className="rounded-2xl p-4 text-white bg-gradient-to-br from-[#F97316] to-[#EA580C]">
          <p className="text-xs opacity-90">Fee range</p>
          <p className="text-2xl font-extrabold mt-1 tabular-nums">৳65 – ৳130</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {state.deliveryMethods.map((m) => (
          <div
            key={m.id}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-sm font-bold">{m.name}</h3>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                    {m.scope}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      m.type === 'Free Delivery'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {m.type}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => openEdit(m)}
                  className="p-1.5 text-slate-400 hover:text-indigo-600 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteDeliveryMethod(m.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Delivery zones ({m.zones.length})
              </p>
              {m.zones.map((z) => (
                <div
                  key={z.id}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs"
                >
                  <span className="font-medium">{z.label}</span>
                  {z.feeBDT === 0 ? (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[10px]">
                      Free
                    </span>
                  ) : (
                    <span className="font-bold tabular-nums">৳{z.feeBDT.toFixed(2)}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowModal(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-3"
          >
            <h3 className="text-sm font-bold">{editingId ? 'Edit Delivery Method' : 'Create Delivery'}</h3>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Method Name (e.g. Express Dhaka)"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value as typeof scope)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              >
                <option value="Product Specific">Product Specific</option>
                <option value="Global">Global</option>
              </select>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as typeof type)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              >
                <option value="Paid Delivery">Paid Delivery</option>
                <option value="Free Delivery">Free Delivery</option>
              </select>
            </div>
            {type === 'Paid Delivery' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Inside Dhaka (৳)</label>
                  <input
                    type="number"
                    value={insideFee}
                    onChange={(e) => setInsideFee(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Outside Dhaka (৳)</label>
                  <input
                    type="number"
                    value={outsideFee}
                    onChange={(e) => setOutsideFee(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#EA580C] text-white text-xs font-semibold cursor-pointer"
              >
                Save Delivery
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

// ==================== 3. COURIER INTEGRATIONS ====================
interface PathaoStoreInfo {
  store_id: number;
  store_name: string;
  store_address: string;
  is_default_store?: number;
}

interface PathaoStatusResponse {
  connected: boolean;
  hasServerEnv: boolean;
  environment: 'sandbox' | 'live';
  baseUrl: string;
  clientIdPreview: string;
  stores: PathaoStoreInfo[];
  selectedStoreId: number | null;
  defaultDeliveryType?: 48 | 12;
  defaultItemType?: 2 | 1;
  defaultWeightKg?: number;
  webhookSecretConfigured?: boolean;
  lastWebhookAt?: string | null;
  lastWebhookStatus?: string | null;
  settingsConfirmed?: boolean;
  confirmedAt?: string | null;
  lastVerifiedAt: string | null;
  lastError: string | null;
}

export const CourierIntegrationsView: React.FC = () => {
  const { state, updateCourier, setDefaultCourier, showToast } = usePortalStore();
  const [configuring, setConfiguring] = useState<CourierIntegration | null>(null);
  const [pathaoStatus, setPathaoStatus] = useState<PathaoStatusResponse | null>(null);
  const [pathaoEnv, setPathaoEnv] = useState<'sandbox' | 'live'>('sandbox');
  const [pathaoUsername, setPathaoUsername] = useState('');
  const [pathaoPassword, setPathaoPassword] = useState('');
  const [pathaoStoreName, setPathaoStoreName] = useState('AS LUXURY Main Store');
  const [pathaoStoreId, setPathaoStoreId] = useState('10421');
  const [pathaoDeliveryType, setPathaoDeliveryType] = useState<48 | 12>(48);
  const [pathaoItemType, setPathaoItemType] = useState<2 | 1>(2);
  const [pathaoWeightKg, setPathaoWeightKg] = useState('0.5');
  const [pathaoWebhookSecret, setPathaoWebhookSecret] = useState('');
  const [pathaoDefaultNote, setPathaoDefaultNote] = useState(
    'Call customer before delivery. Allow open-box check on request.'
  );
  const [pathaoSetAsDefault, setPathaoSetAsDefault] = useState(false);
  const [showSecret, setShowSecret] = useState(false);
  const [connectingPathao, setConnectingPathao] = useState(false);
  const [savingPathaoComplete, setSavingPathaoComplete] = useState(false);
  const [syncingStores, setSyncingStores] = useState(false);
  const [testingWebhook, setTestingWebhook] = useState(false);
  const [webhookTestMsg, setWebhookTestMsg] = useState<string | null>(null);
  const [pathaoFormError, setPathaoFormError] = useState('');

  useEffect(() => {
    fetch('/api/couriers/pathao/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: PathaoStatusResponse | null) => {
        if (!data) return;
        setPathaoStatus(data);
        setPathaoEnv(data.environment || 'sandbox');
      })
      .catch(() => {
        // ignore if server route unavailable
      });
  }, []);

  const connectedCount = state.couriers.filter((c) => c.connected).length;
  const activeCount = state.couriers.filter((c) => c.active && c.connected).length;
  const defaultC = state.couriers.find((c) => c.isDefault)?.id || 'Steadfast';

  const openConfigure = (c: CourierIntegration) => {
    setPathaoFormError('');
    setWebhookTestMsg(null);
    setShowSecret(false);
    if (c.id === 'Pathao') {
      setPathaoEnv(c.environment || pathaoStatus?.environment || 'sandbox');
      setPathaoUsername(c.merchantEmail || '');
      setPathaoStoreName(c.pickupStore || 'AS LUXURY Main Store');
      setPathaoStoreId(
        String(c.storeId || pathaoStatus?.selectedStoreId || 10421)
      );
      setPathaoDeliveryType(
        c.defaultDeliveryType || pathaoStatus?.defaultDeliveryType || 48
      );
      setPathaoItemType(c.defaultItemType || pathaoStatus?.defaultItemType || 2);
      setPathaoWeightKg(
        String(c.defaultWeightKg || pathaoStatus?.defaultWeightKg || 0.5)
      );
      setPathaoWebhookSecret(c.webhookSecret || '');
      setPathaoDefaultNote(
        c.defaultNote || 'Call customer before delivery. Handle garment box carefully.'
      );
      setPathaoSetAsDefault(c.isDefault);
      setConfiguring({
        ...c,
        secretKey: c.secretKey.includes('•') ? '' : c.secretKey,
      });
    } else {
      setConfiguring(c);
    }
  };

  const handlePathaoConnect = async (useServerEnv = false) => {
    if (!configuring) return;
    setConnectingPathao(true);
    setPathaoFormError('');
    try {
      const resp = await fetch('/api/couriers/pathao/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          useServerEnv
            ? { useServerEnv: true }
            : {
                environment: pathaoEnv,
                clientId: configuring.apiKey.trim(),
                clientSecret: configuring.secretKey.trim(),
                username: pathaoUsername.trim(),
                password: pathaoPassword,
              }
        ),
      });
      const data = (await resp.json()) as PathaoStatusResponse & {
        ok?: boolean;
        error?: string;
      };
      if (!resp.ok || !data.ok) {
        setPathaoFormError(data.error || 'Pathao OAuth verification failed.');
        setPathaoStatus(data);
        return;
      }

      setPathaoStatus(data);
      const selectedStore =
        data.stores.find((s) => s.store_id === data.selectedStoreId) || data.stores[0];
      if (selectedStore) {
        setPathaoStoreName(selectedStore.store_name);
        setPathaoStoreId(String(selectedStore.store_id));
      }
      const liveWebhook =
        typeof window !== 'undefined'
          ? `${window.location.origin}/api/couriers/pathao/webhook`
          : configuring.webhookUrl;

      updateCourier({
        ...configuring,
        connected: true,
        active: true,
        environment: pathaoEnv,
        merchantEmail: pathaoUsername.trim() || configuring.merchantEmail,
        storeId: selectedStore ? selectedStore.store_id : Number(pathaoStoreId) || undefined,
        secretKey: configuring.secretKey.trim() || '••••••••••••',
        pickupStore: selectedStore ? selectedStore.store_name : pathaoStoreName,
        pickupApproved: Boolean(selectedStore),
        webhookUrl: liveWebhook,
        lastWebhookAgo: 'OAuth Verified just now',
      });
      setPathaoPassword('');
      showToast(
        `Pathao OAuth (${data.environment}) verified! ${
          data.stores.length
            ? `Synced ${data.stores.length} pickup store(s).`
            : 'Token verified.'
        }`
      );
    } catch {
      setPathaoFormError('Could not reach Pathao verification server.');
    } finally {
      setConnectingPathao(false);
    }
  };

  const handleSyncPathaoStores = async () => {
    setSyncingStores(true);
    try {
      const resp = await fetch('/api/couriers/pathao/stores');
      const data = (await resp.json()) as {
        ok?: boolean;
        stores?: PathaoStoreInfo[];
        selectedStoreId?: number;
        error?: string;
      };
      if (!resp.ok || !data.ok) {
        showToast(data.error || 'Connect Pathao OAuth first to sync live stores.');
        return;
      }
      setPathaoStatus((prev) =>
        prev
          ? {
              ...prev,
              stores: data.stores || [],
              selectedStoreId: data.selectedStoreId ?? prev.selectedStoreId,
            }
          : prev
      );
      const picked =
        data.stores?.find((s) => s.store_id === data.selectedStoreId) || data.stores?.[0];
      if (picked) {
        setPathaoStoreName(picked.store_name);
        setPathaoStoreId(String(picked.store_id));
      }
      showToast(`Synced ${data.stores?.length || 0} Pathao store(s).`);
    } catch {
      showToast('Could not reach Pathao stores endpoint.');
    } finally {
      setSyncingStores(false);
    }
  };

  const handleTestPathaoWebhook = async (courierObj?: CourierIntegration) => {
    setTestingWebhook(true);
    setWebhookTestMsg(null);
    try {
      const secret = pathaoWebhookSecret.trim() || courierObj?.webhookSecret || '';
      const resp = await fetch('/api/couriers/pathao/webhook', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(secret ? { 'x-pathao-signature': secret } : {}),
        },
        body: JSON.stringify({
          consignment_id: 'PT-TEST-1001',
          order_status: 'Delivered_Test_Ping',
          event: 'webhook_verification',
        }),
      });
      const json = (await resp.json()) as { received?: boolean; status?: string; error?: string };
      if (resp.ok && json.received) {
        setWebhookTestMsg('202 Accepted · Webhook Active & Verified');
        const target = courierObj || state.couriers.find((c) => c.id === 'Pathao');
        if (target) {
          updateCourier({ ...target, lastWebhookAgo: 'Tested & Verified just now' });
        }
        showToast('Pathao webhook test ping succeeded (202 Accepted).');
      } else {
        setWebhookTestMsg(json.error || 'Webhook test failed.');
      }
    } catch {
      setWebhookTestMsg('Could not reach webhook endpoint.');
    } finally {
      setTestingWebhook(false);
    }
  };

  const handleConfirmPathaoComplete = async () => {
    if (!configuring) return;
    if (!configuring.apiKey.trim()) {
      setPathaoFormError('Pathao Client ID দিন।');
      return;
    }
    if (!pathaoStoreName.trim()) {
      setPathaoFormError('Pickup Store Name দিন।');
      return;
    }

    setSavingPathaoComplete(true);
    setPathaoFormError('');
    const parsedStoreId = Math.max(1, Number(pathaoStoreId) || 10421);
    const parsedWeight = Math.max(0.1, Math.min(20, Number(pathaoWeightKg) || 0.5));
    const liveWebhook =
      typeof window !== 'undefined'
        ? `${window.location.origin}/api/couriers/pathao/webhook`
        : configuring.webhookUrl;

    try {
      const resp = await fetch('/api/couriers/pathao/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          environment: pathaoEnv,
          selectedStoreId: parsedStoreId,
          defaultDeliveryType: pathaoDeliveryType,
          defaultItemType: pathaoItemType,
          defaultWeightKg: parsedWeight,
          webhookSecret: pathaoWebhookSecret.trim(),
          settingsConfirmed: true,
        }),
      });
      if (resp.ok) {
        const updatedStatus = (await resp.json()) as PathaoStatusResponse;
        setPathaoStatus(updatedStatus);
      }
    } catch {
      // still persist locally in PortalState
    }

    const existingPathao = state.couriers.find((c) => c.id === 'Pathao') || configuring;
    updateCourier({
      ...existingPathao,
      apiKey: configuring.apiKey.trim(),
      secretKey: configuring.secretKey.trim() || existingPathao.secretKey || '••••••••••••',
      connected: true,
      active: true,
      environment: pathaoEnv,
      merchantEmail: pathaoUsername.trim() || existingPathao.merchantEmail,
      pickupStore: pathaoStoreName.trim(),
      storeId: parsedStoreId,
      pickupApproved: true,
      defaultDeliveryType: pathaoDeliveryType,
      defaultItemType: pathaoItemType,
      defaultWeightKg: parsedWeight,
      defaultNote: pathaoDefaultNote.trim() || undefined,
      webhookUrl: liveWebhook,
      webhookSecret: pathaoWebhookSecret.trim() || undefined,
      settingsConfirmed: true,
      confirmedAt: new Date().toISOString(),
      lastWebhookAgo: 'Confirmed & Active',
    });

    if (pathaoSetAsDefault) {
      setDefaultCourier('Pathao');
    }

    setSavingPathaoComplete(false);
    setConfiguring(null);
    showToast(
      `✓ Pathao Complete Settings Confirmed! (${pathaoStoreName.trim()} · ${
        pathaoDeliveryType === 12 ? '12h Express' : '48h Normal'
      } · ${parsedWeight}kg)`
    );
  };

  const handleSelectPathaoStore = async (storeId: number) => {
    try {
      const resp = await fetch('/api/couriers/pathao/select-store', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ storeId }),
      });
      if (!resp.ok) return;
      const picked = pathaoStatus?.stores.find((s) => s.store_id === storeId);
      setPathaoStatus((prev) => (prev ? { ...prev, selectedStoreId: storeId } : prev));
      const pathaoCourier = state.couriers.find((c) => c.id === 'Pathao');
      if (pathaoCourier && picked) {
        updateCourier({
          ...pathaoCourier,
          storeId: picked.store_id,
          pickupStore: picked.store_name,
          pickupApproved: true,
        });
      }
      if (picked) {
        showToast(`Pathao pickup store set to "${picked.store_name}".`);
      }
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5">
        <h2 className="text-base font-bold">Courier integrations</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Connect your courier accounts to book parcels and track deliveries automatically.
        </p>
        <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
          <Star className="w-3 h-3 fill-current" /> {defaultC} is currently configured and active.
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl p-4 text-white bg-gradient-to-br from-[#059669] to-[#047857]">
          <p className="text-xs opacity-90">Connected</p>
          <p className="text-2xl font-extrabold mt-1 tabular-nums">
            {connectedCount}/{state.couriers.length}
          </p>
        </div>
        <div className="rounded-2xl p-4 text-white bg-gradient-to-br from-[#2563EB] to-[#1D4ED8]">
          <p className="text-xs opacity-90">Active</p>
          <p className="text-2xl font-extrabold mt-1 tabular-nums">{activeCount}</p>
        </div>
        <div className="rounded-2xl p-4 text-white bg-gradient-to-br from-[#D97706] to-[#B45309]">
          <p className="text-xs opacity-90">Default courier</p>
          <p className="text-2xl font-extrabold mt-1">{defaultC}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {state.couriers.map((c) => {
          const isPathao = c.id === 'Pathao';
          const isPathaoLiveVerified = isPathao && Boolean(pathaoStatus?.connected);
          return (
            <div
              key={c.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: c.color }} />
                    <h3 className="text-sm font-bold">{c.id}</h3>
                    {c.isDefault && (
                      <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                        ★ Default
                      </span>
                    )}
                    {isPathao && c.settingsConfirmed && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                        <ShieldCheck className="w-3 h-3" /> Settings Confirmed
                      </span>
                    )}
                    {isPathaoLiveVerified && pathaoStatus && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                        <CheckCircle2 className="w-3 h-3" /> OAuth Live (
                        {pathaoStatus.environment === 'live' ? 'Production' : 'Sandbox'})
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{c.description}</p>
                  <div className="flex flex-wrap items-center gap-1.5 mt-2">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        c.connected
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {c.connected ? 'Connected' : 'Not connected'}
                    </span>
                    {isPathao && c.pickupStore && (
                      <span className="inline-block px-2 py-0.5 rounded-full bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 text-[10px] font-semibold">
                        Store: {c.pickupStore} {c.storeId ? `#${c.storeId}` : ''}
                      </span>
                    )}
                    {isPathao && c.settingsConfirmed && (
                      <span className="inline-block px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-semibold">
                        {c.defaultDeliveryType === 12 ? '12h Express' : '48h Normal'} ·{' '}
                        {c.defaultWeightKg || 0.5} kg
                      </span>
                    )}
                    {isPathao && c.connected && !c.settingsConfirmed && !isPathaoLiveVerified && (
                      <span className="inline-block px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[10px] font-semibold">
                        Click "Complete & Confirm" to finalize Pathao settings
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => updateCourier({ ...c, active: !c.active, connected: true })}
                  className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
                    c.active && c.connected ? 'bg-[#EA580C]' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white transition-transform ${
                      c.active && c.connected ? 'translate-x-5' : ''
                    }`}
                  />
                </button>
              </div>

              {isPathaoLiveVerified && pathaoStatus && pathaoStatus.stores.length > 0 && (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/50 text-xs">
                  <span className="font-semibold text-emerald-800 dark:text-emerald-300 shrink-0">
                    Pickup Store:
                  </span>
                  <select
                    value={pathaoStatus.selectedStoreId || pathaoStatus.stores[0].store_id}
                    onChange={(e) => handleSelectPathaoStore(Number(e.target.value))}
                    className="bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 rounded-lg px-2 py-1 text-xs font-semibold flex-1 min-w-0"
                  >
                    {pathaoStatus.stores.map((st) => (
                      <option key={st.store_id} value={st.store_id}>
                        {st.store_name} (#{st.store_id})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {c.connected && (
                <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 text-[11px] font-mono text-slate-500">
                  <span className="truncate">
                    {isPathao && typeof window !== 'undefined'
                      ? `${window.location.origin}/api/couriers/pathao/webhook`
                      : c.webhookUrl}
                  </span>
                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    {isPathao && (
                      <button
                        type="button"
                        onClick={() => void handleTestPathaoWebhook(c)}
                        className="text-emerald-600 font-sans font-semibold cursor-pointer hover:underline"
                      >
                        Test
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const url =
                          isPathao && typeof window !== 'undefined'
                            ? `${window.location.origin}/api/couriers/pathao/webhook`
                            : c.webhookUrl;
                        navigator.clipboard?.writeText(url);
                        showToast(`Copied ${c.id} Webhook URL.`);
                      }}
                      className="text-indigo-600 font-sans font-semibold cursor-pointer"
                    >
                      Copy
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => openConfigure(c)}
                    className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                      isPathao
                        ? 'bg-[#EA580C] text-white hover:bg-orange-700'
                        : 'border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {isPathao
                      ? c.settingsConfirmed
                        ? 'Edit Pathao Settings'
                        : 'Complete & Confirm Setup'
                      : 'Configure'}
                  </button>
                  {c.connected && !c.isDefault && (
                    <button
                      type="button"
                      onClick={() => setDefaultCourier(c.id)}
                      className="text-indigo-600 font-semibold hover:underline cursor-pointer"
                    >
                      ☆ Set as default
                    </button>
                  )}
                </div>
                {c.connected && (
                  <button
                    type="button"
                    onClick={() => {
                      if (isPathao) {
                        fetch('/api/couriers/pathao/disconnect', { method: 'POST' })
                          .then((r) => r.json())
                          .then((d: PathaoStatusResponse) => setPathaoStatus(d))
                          .catch(() => {});
                      }
                      updateCourier({ ...c, connected: false, active: false });
                    }}
                    className="text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    Disconnect
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {configuring && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setConfiguring(null)}
        >
          {configuring.id === 'Pathao' ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleConfirmPathaoComplete();
              }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-orange-50 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 text-[10px] font-bold mb-1">
                    <ShieldCheck className="w-3 h-3" /> PATHAO COMPLETE SETUP
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Pathao Merchant API, Pickup Store & Parcel Settings
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    সব সেটিংস যাচাই করে নিচে &quot;Confirm Pathao Complete Settings&quot; চাপলে কুরিয়ার বুকিং ওয়েবহুকসহ সক্রিয় হয়ে যাবে।
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setConfiguring(null)}
                  className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Readiness Checklist Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                {[
                  {
                    label: '1. API Keys',
                    done: Boolean(configuring.apiKey.trim()),
                  },
                  {
                    label: '2. Pickup Store',
                    done: Boolean(pathaoStoreName.trim()),
                  },
                  {
                    label: '3. Parcel Defaults',
                    done: Boolean(pathaoWeightKg),
                  },
                  {
                    label: '4. Webhook Ready',
                    done: true,
                  },
                ].map((step) => (
                  <div
                    key={step.label}
                    className={`px-2.5 py-1.5 rounded-xl border flex items-center gap-1.5 font-semibold ${
                      step.done
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-700 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-300'
                        : 'bg-slate-50 border-slate-200 text-slate-500 dark:bg-slate-800 dark:border-slate-700'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{step.label}</span>
                  </div>
                ))}
              </div>

              {pathaoStatus?.hasServerEnv && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 flex items-center justify-between gap-2 text-xs">
                  <span className="text-emerald-800 dark:text-emerald-300 font-semibold">
                    Server Env Secrets Detected (.env)
                  </span>
                  <button
                    type="button"
                    disabled={connectingPathao}
                    onClick={() => void handlePathaoConnect(true)}
                    className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {connectingPathao ? 'Verifying...' : 'Verify Server Env'}
                  </button>
                </div>
              )}

              {/* Section 1: API & OAuth Credentials */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    1. Environment & API Credentials
                  </p>
                  <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setPathaoEnv('sandbox')}
                      className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                        pathaoEnv === 'sandbox'
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-500'
                      }`}
                    >
                      Sandbox (Test)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPathaoEnv('live')}
                      className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                        pathaoEnv === 'live'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-500'
                      }`}
                    >
                      Production (Live)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Client ID *</label>
                    <input
                      type="text"
                      required
                      value={configuring.apiKey}
                      onChange={(e) =>
                        setConfiguring({ ...configuring, apiKey: e.target.value })
                      }
                      placeholder="e.g. nXe0n75bxr"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Client Secret</label>
                    <div className="relative">
                      <input
                        type={showSecret ? 'text' : 'password'}
                        value={configuring.secretKey}
                        onChange={(e) =>
                          setConfiguring({ ...configuring, secretKey: e.target.value })
                        }
                        placeholder="Paste Pathao Client Secret"
                        className="w-full pl-3 pr-9 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSecret((s) => !s)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showSecret ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Pathao Merchant Email (Live OAuth)
                    </label>
                    <input
                      type="email"
                      value={pathaoUsername}
                      onChange={(e) => setPathaoUsername(e.target.value)}
                      placeholder="merchant@email.com"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Pathao Password (Live OAuth)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="password"
                        value={pathaoPassword}
                        onChange={(e) => setPathaoPassword(e.target.value)}
                        placeholder="••••••••"
                        className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                      />
                      <button
                        type="button"
                        disabled={connectingPathao || !pathaoUsername.trim() || !pathaoPassword}
                        onClick={() => void handlePathaoConnect(false)}
                        className="px-3 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-[11px] font-bold cursor-pointer disabled:opacity-40 shrink-0"
                      >
                        {connectingPathao ? 'Checking...' : 'Verify OAuth'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 2: Pickup Store & Parcel Defaults */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    2. Pickup Store & Default Parcel Settings
                  </p>
                  <button
                    type="button"
                    disabled={syncingStores}
                    onClick={() => void handleSyncPathaoStores()}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-600 hover:underline cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3 h-3 ${syncingStores ? 'animate-spin' : ''}`} />
                    Sync Live Stores
                  </button>
                </div>

                {pathaoStatus?.stores && pathaoStatus.stores.length > 0 && (
                  <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
                    <label className="block text-[10px] font-bold text-emerald-700 dark:text-emerald-300 mb-1">
                      Fetched Live Pathao Stores
                    </label>
                    <select
                      value={pathaoStoreId}
                      onChange={(e) => {
                        const sid = Number(e.target.value);
                        setPathaoStoreId(String(sid));
                        const picked = pathaoStatus.stores.find((s) => s.store_id === sid);
                        if (picked) setPathaoStoreName(picked.store_name);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-700 text-xs font-semibold"
                    >
                      {pathaoStatus.stores.map((st) => (
                        <option key={st.store_id} value={st.store_id}>
                          {st.store_name} (#{st.store_id}) — {st.store_address}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold mb-1">
                      Pickup Store Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={pathaoStoreName}
                      onChange={(e) => setPathaoStoreName(e.target.value)}
                      placeholder="AS LUXURY Main Store"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Store ID</label>
                    <input
                      type="number"
                      value={pathaoStoreId}
                      onChange={(e) => setPathaoStoreId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Delivery Type</label>
                    <select
                      value={pathaoDeliveryType}
                      onChange={(e) =>
                        setPathaoDeliveryType(Number(e.target.value) as 48 | 12)
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
                    >
                      <option value={48}>48 · Normal (24–48h)</option>
                      <option value={12}>12 · On-Demand (12h)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Item Type</label>
                    <select
                      value={pathaoItemType}
                      onChange={(e) => setPathaoItemType(Number(e.target.value) as 2 | 1)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
                    >
                      <option value={2}>2 · Parcel</option>
                      <option value={1}>1 · Document</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Default Weight (kg)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      max="20"
                      value={pathaoWeightKg}
                      onChange={(e) => setPathaoWeightKg(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    Default Special Instruction for Rider
                  </label>
                  <input
                    type="text"
                    value={pathaoDefaultNote}
                    onChange={(e) => setPathaoDefaultNote(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                </div>
              </div>

              {/* Section 3: Webhook & Default Courier */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    3. Webhook Endpoint & Confirmation
                  </p>
                  <button
                    type="button"
                    disabled={testingWebhook}
                    onClick={() => void handleTestPathaoWebhook()}
                    className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold cursor-pointer"
                  >
                    {testingWebhook ? 'Pinging...' : 'Test Webhook Ping'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Callback Webhook URL
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={
                        typeof window !== 'undefined'
                          ? `${window.location.origin}/api/couriers/pathao/webhook`
                          : configuring.webhookUrl
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-[11px] font-mono text-slate-600 dark:text-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">
                      Webhook Secret (X-PATHAO-Signature)
                    </label>
                    <input
                      type="text"
                      value={pathaoWebhookSecret}
                      onChange={(e) => setPathaoWebhookSecret(e.target.value)}
                      placeholder="Optional webhook verification secret"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                    />
                  </div>
                </div>

                {webhookTestMsg && (
                  <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    ✓ {webhookTestMsg}
                  </p>
                )}

                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={pathaoSetAsDefault}
                    onChange={(e) => setPathaoSetAsDefault(e.target.checked)}
                    className="rounded border-slate-300 cursor-pointer"
                  />
                  <span>Set Pathao as Default Courier for parcel dispatch</span>
                </label>
              </div>

              {pathaoFormError && (
                <div className="flex items-start gap-2 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{pathaoFormError}</span>
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setConfiguring(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPathaoComplete}
                  className="px-5 py-2 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60 shadow-sm"
                >
                  {savingPathaoComplete
                    ? 'Confirming Settings...'
                    : 'Confirm Pathao Complete Settings ✓'}
                </button>
              </div>
            </form>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateCourier({ ...configuring, connected: true, active: true });
                setConfiguring(null);
              }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-3"
            >
              <h3 className="text-sm font-bold">Configure {configuring.id} API</h3>
              <div>
                <label className="block text-xs font-semibold mb-1">API Key / Client ID</label>
                <input
                  type="text"
                  required
                  value={configuring.apiKey}
                  onChange={(e) => setConfiguring({ ...configuring, apiKey: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Secret Key</label>
                <input
                  type="password"
                  required
                  value={configuring.secretKey}
                  onChange={(e) => setConfiguring({ ...configuring, secretKey: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfiguring(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#EA580C] text-white text-xs font-semibold cursor-pointer"
                >
                  Save & Connect
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
};

// ==================== 4. SMS CREDITS & NOTIFICATIONS ====================
interface SmsPackOption {
  credits: number;
  priceBDT: number;
  priceLabel: string;
  desc: string;
  popular?: boolean;
}

interface SmsPurchaseRecord {
  id: string;
  credits: number;
  priceLabel: string;
  method: string;
  senderPhone: string;
  trxId: string;
  date: string;
}

const SMS_PACKS: SmsPackOption[] = [
  {
    credits: 500,
    priceBDT: 225,
    priceLabel: '৳225',
    desc: '৳0.45 / SMS · Ideal for starter stores',
  },
  {
    credits: 2000,
    priceBDT: 800,
    priceLabel: '৳800',
    desc: '৳0.40 / SMS · Most popular pack',
    popular: true,
  },
  {
    credits: 5000,
    priceBDT: 1750,
    priceLabel: '৳1,750',
    desc: '৳0.35 / SMS · High volume discount',
  },
];

const PAYMENT_CHANNELS = [
  {
    id: 'bKash' as const,
    label: 'bKash',
    merchantNumber: '01711-000999',
    color: 'border-pink-400 bg-pink-50 dark:bg-pink-950/30 text-pink-700 dark:text-pink-300',
    instruction: 'bKash App > Make Payment / Send Money to 01711-000999',
  },
  {
    id: 'Nagad' as const,
    label: 'Nagad',
    merchantNumber: '01811-000999',
    color: 'border-orange-400 bg-orange-50 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300',
    instruction: 'Nagad App > Merchant Pay / Send Money to 01811-000999',
  },
  {
    id: 'Rocket' as const,
    label: 'Rocket',
    merchantNumber: '01911-000999',
    color: 'border-purple-400 bg-purple-50 dark:bg-purple-950/30 text-purple-700 dark:text-purple-300',
    instruction: 'Rocket App > Send Money to 01911-000999',
  },
  {
    id: 'Card' as const,
    label: 'Card / Bank',
    merchantNumber: 'SSLCommerz Gateway',
    color: 'border-indigo-400 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300',
    instruction: 'Pay securely via Visa, Mastercard, or DBBL Nexus Card',
  },
];

export const SmsCreditsView: React.FC = () => {
  const { state, buySmsCredits, showToast } = usePortalStore();
  const [tab, setTab] = useState<'Overview' | 'Buy credits' | 'History'>('Overview');
  const [selectedPack, setSelectedPack] = useState<SmsPackOption | null>(null);
  const [payMethod, setPayMethod] = useState<'bKash' | 'Nagad' | 'Rocket' | 'Card'>('bKash');
  const [senderPhone, setSenderPhone] = useState('');
  const [trxId, setTrxId] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [cardLast4, setCardLast4] = useState('');
  const [payError, setPayError] = useState('');
  const [purchases, setPurchases] = useState<SmsPurchaseRecord[]>(() => {
    try {
      const raw = localStorage.getItem('as_luxury_sms_purchases');
      if (raw) return JSON.parse(raw) as SmsPurchaseRecord[];
    } catch {
      // ignore storage errors
    }
    return [
      {
        id: 'TXN-INIT-200',
        credits: 200,
        priceLabel: '৳90',
        method: 'bKash',
        senderPhone: '01711-223344',
        trxId: 'BHK89X21LM',
        date: 'Nov 01, 2026',
      },
    ];
  });

  const used = state.smsTotalBought - state.smsBalance;
  const activeChannel = PAYMENT_CHANNELS.find((c) => c.id === payMethod) || PAYMENT_CHANNELS[0];

  const openPaymentModal = (pack: SmsPackOption) => {
    setSelectedPack(pack);
    setPayError('');
    setSenderPhone('');
    setTrxId('');
    setCardHolder('');
    setCardLast4('');
  };

  const handleConfirmPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPack) return;

    if (payMethod === 'Card') {
      if (!cardHolder.trim() || cardLast4.replace(/\D/g, '').length < 4) {
        setPayError('Please enter cardholder name and at least 4 card digits.');
        return;
      }
    } else {
      const digits = senderPhone.replace(/\D/g, '');
      if (digits.length < 11) {
        setPayError(`Please enter your 11-digit ${payMethod} account number.`);
        return;
      }
      if (trxId.trim().length < 5) {
        setPayError(`Please enter the ${payMethod} Transaction ID (TrxID).`);
        return;
      }
    }

    const record: SmsPurchaseRecord = {
      id: `PAY-${Date.now().toString().slice(-6)}`,
      credits: selectedPack.credits,
      priceLabel: selectedPack.priceLabel,
      method: payMethod,
      senderPhone:
        payMethod === 'Card'
          ? `Card •••• ${cardLast4.replace(/\D/g, '').slice(-4)}`
          : senderPhone.trim(),
      trxId:
        payMethod === 'Card'
          ? `CARD-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
          : trxId.trim().toUpperCase(),
      date: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      }),
    };

    const nextPurchases = [record, ...purchases];
    setPurchases(nextPurchases);
    try {
      localStorage.setItem('as_luxury_sms_purchases', JSON.stringify(nextPurchases));
    } catch {
      // ignore storage errors
    }

    buySmsCredits(selectedPack.credits, selectedPack.priceLabel, `${payMethod} · ${record.trxId}`);
    setSelectedPack(null);
    setTab('Overview');
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-6 border-b border-slate-200 dark:border-slate-800 text-xs font-bold">
        {(['Overview', 'Buy credits', 'History'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`pb-2.5 border-b-2 transition-colors cursor-pointer ${
              tab === t
                ? 'border-[#EA580C] text-[#EA580C]'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 rounded-2xl p-6 text-white bg-gradient-to-br from-[#EA580C] to-[#B45309] flex flex-col justify-between">
              <div>
                <p className="text-xs opacity-85">Credit balance</p>
                <p className="text-4xl font-extrabold mt-1 tabular-nums">{state.smsBalance}</p>
                <p className="text-xs opacity-80 mt-2 leading-relaxed">
                  One credit pays for one SMS part. Credits are shared across all notifications and never expire.
                </p>
              </div>
              <div className="mt-5 flex items-end justify-between">
                <div className="text-[11px] opacity-85">
                  <p>Total bought: {state.smsTotalBought}</p>
                  <p>Total used: {used}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('Buy credits')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-[#EA580C] text-xs font-bold shadow-sm cursor-pointer"
                >
                  <ShoppingCart className="w-3.5 h-3.5" /> Buy credits
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-2 gap-3.5">
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
                <p className="text-xs text-slate-500">Credits used</p>
                <p className="text-2xl font-extrabold mt-1 tabular-nums">{used}</p>
              </div>
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
                <p className="text-xs text-slate-500">Messages sent</p>
                <p className="text-2xl font-extrabold mt-1 tabular-nums">{state.smsLogs.length}</p>
              </div>
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
                <p className="text-xs text-slate-500">Failed / skipped</p>
                <p className="text-2xl font-extrabold mt-1 tabular-nums">0 / 3</p>
              </div>
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
                <p className="text-xs text-slate-500">Avg credits per SMS</p>
                <p className="text-2xl font-extrabold mt-1 tabular-nums">1</p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5">
            <h3 className="text-sm font-bold mb-4">Daily credit usage</h3>
            <div className="h-36 flex items-end gap-4 border-b border-slate-100 dark:border-slate-800 pb-2 px-4">
              {[7, 2, 4, 1, 5, 3, used || 2].map((v, i) => (
                <div key={i} className="flex-1 flex flex-col items-center justify-end h-full">
                  <div
                    className="w-full max-w-[48px] bg-[#EA580C] rounded-t-lg"
                    style={{ height: `${Math.min(100, Math.max(12, v * 12))}%` }}
                  />
                  <span className="text-[10px] text-slate-400 mt-1">Day {i + 1}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'Buy credits' && (
        <div className="space-y-4">
          <div className="bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-900/60 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs">
              <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                Pay via bKash, Nagad, Rocket or Visa/Mastercard. Credits are added instantly after payment confirmation.
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold">
              <span className="px-2 py-0.5 rounded-md bg-pink-100 text-pink-700">bKash</span>
              <span className="px-2 py-0.5 rounded-md bg-orange-100 text-orange-700">Nagad</span>
              <span className="px-2 py-0.5 rounded-md bg-purple-100 text-purple-700">Rocket</span>
              <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-700">Card</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {SMS_PACKS.map((pkg) => (
              <div
                key={pkg.credits}
                className={`bg-white dark:bg-slate-900 rounded-2xl border p-5 flex flex-col justify-between gap-4 ${
                  pkg.popular
                    ? 'border-indigo-400 dark:border-indigo-700 shadow-sm'
                    : 'border-slate-200/80 dark:border-slate-800'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-indigo-600">
                      {pkg.credits.toLocaleString()} SMS Credits
                    </p>
                    {pkg.popular && (
                      <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 text-[10px] font-bold">
                        Popular
                      </span>
                    )}
                  </div>
                  <p className="text-3xl font-extrabold mt-1 tabular-nums">{pkg.priceLabel}</p>
                  <p className="text-xs text-slate-500 mt-1">{pkg.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => openPaymentModal(pkg)}
                  className="w-full py-2.5 rounded-xl bg-[#EA580C] hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Pay & Purchase Pack
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'History' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-x-auto">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Credit Top-up & Payment History
              </h3>
              <span className="text-[11px] text-slate-400">{purchases.length} payments</span>
            </div>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400">
                  <th className="py-2.5 px-4">Date</th>
                  <th className="py-2.5 px-3">Method</th>
                  <th className="py-2.5 px-3">Account / Card</th>
                  <th className="py-2.5 px-3">TrxID</th>
                  <th className="py-2.5 px-3">Credits</th>
                  <th className="py-2.5 px-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {purchases.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 px-4 text-slate-500">{p.date}</td>
                    <td className="py-3 px-3 font-bold">{p.method}</td>
                    <td className="py-3 px-3 font-mono">{p.senderPhone}</td>
                    <td className="py-3 px-3 font-mono text-indigo-600 font-semibold">{p.trxId}</td>
                    <td className="py-3 px-3 font-bold text-emerald-600">+{p.credits}</td>
                    <td className="py-3 px-4 text-right font-bold tabular-nums">{p.priceLabel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-x-auto">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-xs font-bold text-slate-700 dark:text-slate-200">
                SMS Delivery Logs
              </h3>
            </div>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400">
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-3">Event</th>
                  <th className="py-3 px-3">Message</th>
                  <th className="py-3 px-4 text-right">Credits</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {state.smsLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-3 px-4 font-mono font-semibold">{log.phone}</td>
                    <td className="py-3 px-3 font-semibold">{log.event}</td>
                    <td className="py-3 px-3 text-slate-600 dark:text-slate-300">{log.message}</td>
                    <td className="py-3 px-4 text-right font-bold">{log.creditsUsed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Payment Checkout Modal */}
      {selectedPack && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmPayment}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold">SMS Credits Payment</h3>
                <p className="text-xs text-slate-500">
                  {selectedPack.credits.toLocaleString()} SMS Credits ·{' '}
                  <span className="font-bold text-indigo-600">{selectedPack.priceLabel}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPack(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold mb-2">Choose Payment Method</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {PAYMENT_CHANNELS.map((ch) => {
                  const active = payMethod === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        setPayMethod(ch.id);
                        setPayError('');
                      }}
                      className={`py-2 px-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                        active
                          ? ch.color
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {ch.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 flex items-center gap-1.5">
                  {payMethod === 'Card' ? (
                    <CreditCard className="w-3.5 h-3.5 text-indigo-600" />
                  ) : (
                    <Smartphone className="w-3.5 h-3.5 text-indigo-600" />
                  )}
                  <span>{payMethod === 'Card' ? 'Gateway' : `${payMethod} Number`}</span>
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono font-bold">{activeChannel.merchantNumber}</span>
                  {payMethod !== 'Card' && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(activeChannel.merchantNumber.replace('-', ''));
                        showToast(`Copied ${payMethod} number ${activeChannel.merchantNumber}`);
                      }}
                      className="p-1 rounded-md hover:bg-slate-200 dark:hover:bg-slate-700 text-indigo-600 cursor-pointer"
                      title="Copy number"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
              <p className="text-[11px] text-slate-500">{activeChannel.instruction}</p>
            </div>

            {payMethod === 'Card' ? (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Cardholder Name</label>
                  <input
                    type="text"
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value)}
                    placeholder="e.g. Salim Biswas"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Card Number</label>
                  <input
                    type="text"
                    value={cardLast4}
                    onChange={(e) => setCardLast4(e.target.value)}
                    placeholder="4532 •••• •••• 1234"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Your {payMethod} Number
                  </label>
                  <input
                    type="tel"
                    value={senderPhone}
                    onChange={(e) => setSenderPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Transaction ID (TrxID)
                  </label>
                  <input
                    type="text"
                    value={trxId}
                    onChange={(e) => setTrxId(e.target.value)}
                    placeholder="e.g. BHK89X21LM"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono uppercase"
                  />
                </div>
              </div>
            )}

            {payError && (
              <p className="text-[11px] font-semibold text-rose-600 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 rounded-lg">
                {payError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setSelectedPack(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#EA580C] hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
              >
                Confirm & Pay {selectedPack.priceLabel}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const SmsNotificationsView: React.FC = () => {
  const { state, updateShopSettings } = usePortalStore();
  const s = state.shopSettings.smsNotifications;

  const toggle = (k: keyof typeof s) =>
    updateShopSettings({
      ...state.shopSettings,
      smsNotifications: { ...s, [k]: !s[k] },
    });

  return (
    <div className="max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
      <h2 className="text-base font-bold">Automatic SMS Notifications</h2>
      <p className="text-xs text-slate-500">
        Automatically send branded AS LUXURY COLLECTION confirmation SMS (1 credit per message).
      </p>
      {[
        { key: 'onPlaced' as const, title: 'Send SMS when Order is Placed', sample: 'Thank you! Order #194542 received.' },
        { key: 'onConfirmed' as const, title: 'Send SMS when Order is Confirmed', sample: 'Your order is confirmed for courier dispatch.' },
        { key: 'onDelivered' as const, title: 'Send SMS when Parcel is Delivered', sample: 'Your AS LUXURY COLLECTION parcel was delivered.' },
      ].map((item) => (
        <div
          key={item.key}
          className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700"
        >
          <div>
            <p className="text-xs font-bold">{item.title}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">{item.sample}</p>
          </div>
          <button
            type="button"
            onClick={() => toggle(item.key)}
            className={`w-11 h-6 rounded-full p-0.5 cursor-pointer ${
              s[item.key] ? 'bg-[#EA580C]' : 'bg-slate-300'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white transition-transform ${
                s[item.key] ? 'translate-x-5' : ''
              }`}
            />
          </button>
        </div>
      ))}
    </div>
  );
};

// ==================== 5. WEBSITE CUSTOMIZATION, TRACKING, DOMAIN, SOCIAL & POLICY ====================
export { WebsiteCustomizationPanel as WebsiteCustomizationView } from './WebsiteCustomizationPanel';


