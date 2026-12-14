import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  Filter,
  FlaskConical,
  KeyRound,
  Layers,
  Megaphone,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { usePortalStore } from '../../portal/usePortalStore';
import { TrackingEventName, TrackingSettings } from '../../portal/types';
import { DEFAULT_TRACKING_SETTINGS } from '../../portal/websiteDefaults';
import { dispatchTrackingEvent, injectConfiguredPixels } from '../../utils/trackingClient';
import {
  AdLaunchModal,
  AdPlatformId,
  exportCatalogCsvForAds,
} from './AdLaunchModal';
import {
  GlobalSettingsToolbar,
  PermissionGuardBanner,
  useWebsitePermission,
} from './WebsiteModuleShared';

interface TrackingServerStatus {
  metaTokenConfigured: boolean;
  metaTokenPreview: string;
  tiktokTokenConfigured: boolean;
  tiktokTokenPreview: string;
}

const ALL_EVENTS: { key: TrackingEventName; desc: string }[] = [
  { key: 'PageView', desc: 'Storefront and landing page views' },
  { key: 'ViewContent', desc: 'Product detail modal opens and hero impressions' },
  { key: 'Search', desc: 'Catalog search queries (debounced)' },
  { key: 'AddToCart', desc: 'Item added to shopping bag' },
  { key: 'RemoveFromCart', desc: 'Item removed from shopping bag' },
  { key: 'InitiateCheckout', desc: 'Shopping bag or landing checkout started' },
  { key: 'AddPaymentInfo', desc: 'COD or card payment selection confirmed' },
  { key: 'Purchase', desc: 'Completed order with BDT value and deduplicated event_id' },
  { key: 'Lead', desc: 'Pre-order or inquiry submission' },
  { key: 'Contact', desc: 'WhatsApp concierge or Messenger chat clicks' },
  { key: 'CompleteRegistration', desc: 'Customer profile / club registration' },
];

type TrackingTab = 'analytics' | 'platforms' | 'events' | 'logs' | 'diagnostics';

export const TrackingCenterView: React.FC = () => {
  const {
    state,
    updateTrackingSettings,
    logTrackingEvent,
    clearTrackingLogs,
    showToast,
  } = usePortalStore();
  const { hasPermission } = useWebsitePermission('website');

  const [tab, setTab] = useState<TrackingTab>('analytics');
  const [ts, setTs] = useState<TrackingSettings>(state.trackingSettings);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [adLaunchOpen, setAdLaunchOpen] = useState(false);
  const [adLaunchPlatform, setAdLaunchPlatform] = useState<AdPlatformId>('facebook');

  // Server-only secrets state (never saved to localStorage)
  const [serverStatus, setServerStatus] = useState<TrackingServerStatus>({
    metaTokenConfigured: false,
    metaTokenPreview: '',
    tiktokTokenConfigured: false,
    tiktokTokenPreview: '',
  });
  const [metaTokenInput, setMetaTokenInput] = useState('');
  const [tiktokTokenInput, setTiktokTokenInput] = useState('');
  const [savingSecrets, setSavingSecrets] = useState(false);

  // Event & Error Logs filters
  const [logStatusFilter, setLogStatusFilter] = useState<'all' | 'sent' | 'logged' | 'error'>('all');
  const [logEventFilter, setLogEventFilter] = useState<string>('all');

  // Test Runner
  const [testEventName, setTestEventName] = useState<TrackingEventName>('Purchase');
  const [testValueBDT, setTestValueBDT] = useState('4500');
  const [testRunning, setTestRunning] = useState(false);
  const [testResponse, setTestResponse] = useState<string | null>(null);

  // UTM Builder Helper
  const [utmSource, setUtmSource] = useState('facebook');
  const [utmMedium, setUtmMedium] = useState('paid_social');
  const [utmCampaign, setUtmCampaign] = useState('eid_luxury_drop');
  const [utmContent, setUtmContent] = useState('carousel_a');
  const [utmTerm, setUtmTerm] = useState('');

  useEffect(() => {
    setTs(state.trackingSettings);
    setDirty(false);
  }, [state.trackingSettings]);

  const loadServerStatus = async () => {
    try {
      const resp = await fetch('/api/tracking/status');
      if (resp.ok) {
        const data = (await resp.json()) as TrackingServerStatus;
        setServerStatus(data);
      }
    } catch {
      // ignore if endpoint offline
    }
  };

  useEffect(() => {
    void loadServerStatus();
  }, []);

  const updateField = <K extends keyof TrackingSettings>(key: K, value: TrackingSettings[K]) => {
    setTs((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  };

  const handleSave = (publishMsg?: string) => {
    if (!hasPermission) {
      setErrorMsg('Active operator does not have website tracking edit permission.');
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    updateTrackingSettings(ts);
    injectConfiguredPixels(ts);
    setDirty(false);
    setSaving(false);
    setSuccessMsg(publishMsg || 'Tracking configuration saved.');
  };

  const handleSaveServerCredentials = async () => {
    if (!hasPermission) {
      setErrorMsg('Active operator does not have permission to configure server credentials.');
      return;
    }
    if (!metaTokenInput.trim() && !tiktokTokenInput.trim()) {
      setErrorMsg('Enter a Meta CAPI token or TikTok Events API token to save on the server.');
      return;
    }
    setSavingSecrets(true);
    setErrorMsg(null);
    try {
      const resp = await fetch('/api/tracking/credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(metaTokenInput.trim() ? { metaAccessToken: metaTokenInput.trim() } : {}),
          ...(tiktokTokenInput.trim() ? { tiktokAccessToken: tiktokTokenInput.trim() } : {}),
        }),
      });
      if (!resp.ok) {
        throw new Error('Failed to store server-side tracking credentials.');
      }
      const data = (await resp.json()) as TrackingServerStatus;
      setServerStatus(data);
      setMetaTokenInput('');
      setTiktokTokenInput('');
      setSuccessMsg(
        'Access tokens stored strictly in server memory for this runtime (never saved in browser localStorage).'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error saving server tokens');
    } finally {
      setSavingSecrets(false);
    }
  };

  const handleClearServerToken = async (target: 'meta' | 'tiktok') => {
    if (!hasPermission) return;
    setSavingSecrets(true);
    try {
      const resp = await fetch('/api/tracking/credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          target === 'meta' ? { clearMetaToken: true } : { clearTiktokToken: true }
        ),
      });
      if (resp.ok) {
        const data = (await resp.json()) as TrackingServerStatus;
        setServerStatus(data);
        showToast(
          target === 'meta' ? 'Meta CAPI server token cleared.' : 'TikTok server token cleared.'
        );
      }
    } finally {
      setSavingSecrets(false);
    }
  };

  const handleReset = () => {
    if (!hasPermission) return;
    setTs(DEFAULT_TRACKING_SETTINGS);
    setDirty(true);
    setSuccessMsg('Tracking defaults loaded into draft. Click Save Changes to apply.');
  };

  const handleRunTestEvent = async () => {
    setTestRunning(true);
    setTestResponse(null);
    try {
      const val = Number(testValueBDT) || 0;
      const res = await dispatchTrackingEvent({
        eventName: testEventName,
        settings: ts,
        valueBDT: val > 0 ? val : undefined,
        orderNumber: testEventName === 'Purchase' ? `TEST-${Date.now().toString().slice(-4)}` : undefined,
        phone: '01700000000',
        landingSlug: state.landingPages[0]?.slug,
        onLog: logTrackingEvent,
      });
      setTestResponse(JSON.stringify(res, null, 2));
    } catch (err) {
      setTestResponse(err instanceof Error ? err.message : 'Test event dispatch failed.');
    } finally {
      setTestRunning(false);
    }
  };

  // ==================== ANALYTICS AGGREGATIONS ====================
  const analytics = useMemo(() => {
    const sessions = state.visitorSessions || [];
    const logs = state.trackingLogs || [];
    const totalVisitors = sessions.length;
    const uniqueVisitors = new Set(sessions.map((s) => s.visitorId)).size;

    const productViews = logs.filter((l) => l.eventName === 'ViewContent').length;
    const addToCarts = logs.filter((l) => l.eventName === 'AddToCart').length;
    const checkouts = logs.filter((l) => l.eventName === 'InitiateCheckout').length;
    const totalPurchases = state.orders.length;
    const conversionRate = totalVisitors > 0 ? (totalPurchases / totalVisitors) * 100 : 0;

    // Traffic Sources
    const sourceMap: Record<string, { sessions: number; orders: number; revenue: number }> = {};
    sessions.forEach((s) => {
      const src = (s.utmSource || 'Direct / Organic').trim();
      if (!sourceMap[src]) sourceMap[src] = { sessions: 0, orders: 0, revenue: 0 };
      sourceMap[src].sessions += 1;
    });
    state.orders.forEach((o) => {
      const src = (o.utmSource || o.source || 'Direct').trim();
      if (!sourceMap[src]) sourceMap[src] = { sessions: 0, orders: 0, revenue: 0 };
      sourceMap[src].orders += 1;
      sourceMap[src].revenue += o.codAmountBDT;
    });

    // Social traffic subset
    const socialKeywords = ['facebook', 'instagram', 'tiktok', 'messenger', 'whatsapp', 'youtube', 'pinterest', 'telegram'];
    const socialRows = Object.entries(sourceMap)
      .filter(([src]) => socialKeywords.some((k) => src.toLowerCase().includes(k)))
      .map(([source, data]) => ({ source, ...data }))
      .sort((a, b) => b.revenue - a.revenue || b.sessions - a.sessions);

    // Campaign performance + ROAS (only calculated when adSpend > 0)
    const campaignMap: Record<string, { sessions: number; orders: number; revenue: number }> = {};
    sessions.forEach((s) => {
      if (!s.utmCampaign) return;
      if (!campaignMap[s.utmCampaign]) {
        campaignMap[s.utmCampaign] = { sessions: 0, orders: 0, revenue: 0 };
      }
      campaignMap[s.utmCampaign].sessions += 1;
    });
    state.orders.forEach((o) => {
      const key = o.utmCampaign?.trim() || `${o.source} (Organic / Direct)`;
      if (!campaignMap[key]) campaignMap[key] = { sessions: 0, orders: 0, revenue: 0 };
      campaignMap[key].orders += 1;
      campaignMap[key].revenue += o.codAmountBDT;
    });
    const campaignRows = Object.entries(campaignMap)
      .map(([campaign, d]) => {
        const spend = Number(ts.adSpendByCampaign?.[campaign] || 0);
        const roas = spend > 0 ? d.revenue / spend : null;
        return { campaign, ...d, spend, roas };
      })
      .sort((a, b) => b.revenue - a.revenue);

    // Landing page attribution
    const lpRows = state.landingPages.map((lp) => {
      const matchedOrders = state.orders.filter(
        (o) => o.landingPageId === lp.id || o.landingPageSlug === lp.slug
      );
      const ordCount = Math.max(lp.ordersCount, matchedOrders.length);
      const rev = matchedOrders.reduce((s, o) => s + o.codAmountBDT, 0);
      const cvr = lp.views > 0 ? (ordCount / lp.views) * 100 : 0;
      return { id: lp.id, slug: lp.slug, headline: lp.headline, views: lp.views, ordCount, rev, cvr };
    });

    return {
      totalVisitors,
      uniqueVisitors,
      productViews,
      addToCarts,
      checkouts,
      totalPurchases,
      conversionRate,
      trafficSources: Object.entries(sourceMap)
        .map(([source, d]) => ({ source, ...d }))
        .sort((a, b) => b.revenue - a.revenue || b.sessions - a.sessions),
      socialRows,
      campaignRows,
      lpRows,
    };
  }, [state.visitorSessions, state.trackingLogs, state.orders, state.landingPages, ts.adSpendByCampaign]);

  const filteredLogs = useMemo(() => {
    return (state.trackingLogs || []).filter((log) => {
      if (logStatusFilter !== 'all' && log.status !== logStatusFilter) return false;
      if (logEventFilter !== 'all' && log.eventName !== logEventFilter) return false;
      return true;
    });
  }, [state.trackingLogs, logStatusFilter, logEventFilter]);

  const generatedUtmUrl = useMemo(() => {
    const base = `https://${state.shopSettings.canonicalDomain?.replace(/^https?:\/\//, '') || state.shopSettings.domain}/`;
    const qp = new URLSearchParams();
    if (utmSource.trim()) qp.set('utm_source', utmSource.trim());
    if (utmMedium.trim()) qp.set('utm_medium', utmMedium.trim());
    if (utmCampaign.trim()) qp.set('utm_campaign', utmCampaign.trim());
    if (utmContent.trim()) qp.set('utm_content', utmContent.trim());
    if (utmTerm.trim()) qp.set('utm_term', utmTerm.trim());
    const qs = qp.toString();
    return qs ? `${base}?${qs}` : base;
  }, [state.shopSettings, utmSource, utmMedium, utmCampaign, utmContent, utmTerm]);

  return (
    <div className="space-y-5">
      <PermissionGuardBanner permissionKey="website" moduleTitle="Marketing Tracking Center" />

      <GlobalSettingsToolbar
        title="Tracking & Attribution Center"
        subtitle="Meta Pixel & CAPI, GA4, GTM, Google Ads, TikTok Events API, UTM Attribution & Consent"
        dirty={dirty}
        saving={saving}
        canEdit={hasPermission}
        successMessage={successMsg}
        errorMessage={errorMsg}
        onDismissAlert={() => {
          setSuccessMsg(null);
          setErrorMsg(null);
        }}
        onSave={() => handleSave()}
        onCancel={() => {
          setTs(state.trackingSettings);
          setDirty(false);
        }}
        onPreview={() => setShowPreviewModal(true)}
        onPublish={() => handleSave('Tracking pixels, events, and consent configuration published.')}
        onReset={handleReset}
      />

      {/* Direct Ad Launchpad Bar */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0B0B0C] via-[#141416] to-[#1F1209] border border-orange-500/35 p-4 flex flex-wrap items-center justify-between gap-3 text-white shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#EA580C] text-white flex items-center justify-center shrink-0">
            <Megaphone className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-white">
              Direct Ad Launchpad — Facebook · TikTok · YouTube
            </p>
            <p className="text-[11px] text-stone-300">
              যেকোনো ওয়েবসাইট, ল্যান্ডিং পেজ বা প্রোডাক্ট থেকে ১-ক্লিকে UTM লিংক, পিক্সেল ও Ads Manager ক্যাম্পেইন চালু করুন
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setAdLaunchPlatform('facebook');
              setAdLaunchOpen(true);
            }}
            className="px-3 py-1.5 rounded-xl bg-[#1877F2] hover:brightness-110 text-white text-xs font-bold cursor-pointer"
          >
            Facebook Ad
          </button>
          <button
            type="button"
            onClick={() => {
              setAdLaunchPlatform('tiktok');
              setAdLaunchOpen(true);
            }}
            className="px-3 py-1.5 rounded-xl bg-black border border-white/25 hover:border-orange-400 text-white text-xs font-bold cursor-pointer"
          >
            TikTok Ad
          </button>
          <button
            type="button"
            onClick={() => {
              setAdLaunchPlatform('youtube');
              setAdLaunchOpen(true);
            }}
            className="px-3 py-1.5 rounded-xl bg-[#DC2626] hover:brightness-110 text-white text-xs font-bold cursor-pointer"
          >
            YouTube Ad
          </button>
          <button
            type="button"
            onClick={() => {
              exportCatalogCsvForAds(
                state.products,
                state.landingPages,
                state.shopSettings.domain
              );
              showToast('Downloaded Meta / TikTok / Google Merchant product catalog CSV.');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EA580C] hover:bg-[#F97316] text-white text-xs font-bold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Catalog CSV
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-2">
        {(
          [
            { id: 'analytics', label: 'Analytics Dashboard', icon: BarChart3 },
            { id: 'platforms', label: 'Meta, Google & TikTok', icon: Layers },
            { id: 'events', label: '11 Events, UTM & Consent', icon: ShieldCheck },
            {
              id: 'logs',
              label: `Event & Error Logs (${(state.trackingLogs || []).length})`,
              icon: Activity,
            },
            { id: 'diagnostics', label: 'Test & Pixel Status', icon: FlaskConical },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                active
                  ? 'bg-[#EA580C] text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: ANALYTICS DASHBOARD */}
      {tab === 'analytics' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
            {[
              { label: 'Total Visitors', val: analytics.totalVisitors.toLocaleString() },
              { label: 'Unique Visitors', val: analytics.uniqueVisitors.toLocaleString() },
              { label: 'Product Views', val: analytics.productViews.toLocaleString() },
              { label: 'Add to Cart', val: analytics.addToCarts.toLocaleString() },
              { label: 'Checkout Init.', val: analytics.checkouts.toLocaleString() },
              { label: 'Purchases', val: analytics.totalPurchases.toLocaleString() },
              { label: 'Conversion Rate', val: `${analytics.conversionRate.toFixed(1)}%` },
            ].map((k) => (
              <div
                key={k.label}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4"
              >
                <p className="text-[11px] text-slate-500 font-medium">{k.label}</p>
                <p className="text-xl font-extrabold mt-1 tabular-nums">{k.val}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Campaign Performance & ROAS */}
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold">Campaign Performance & Revenue</h3>
                  <p className="text-[11px] text-slate-500">
                    ROAS is computed only when actual ad spend (৳) is entered for a campaign
                  </p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400">
                      <th className="py-2.5 px-4">Campaign / Attribution</th>
                      <th className="py-2.5 px-3 text-right">Orders</th>
                      <th className="py-2.5 px-3 text-right">Revenue</th>
                      <th className="py-2.5 px-3 text-right">Ad Spend (৳)</th>
                      <th className="py-2.5 px-4 text-right">ROAS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {analytics.campaignRows.map((row) => (
                      <tr key={row.campaign}>
                        <td className="py-3 px-4 font-semibold">{row.campaign}</td>
                        <td className="py-3 px-3 text-right tabular-nums">{row.orders}</td>
                        <td className="py-3 px-3 text-right font-bold tabular-nums">
                          ৳{row.revenue.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <input
                            type="number"
                            min={0}
                            disabled={!hasPermission}
                            value={ts.adSpendByCampaign?.[row.campaign] ?? ''}
                            placeholder="0"
                            onChange={(e) => {
                              const nextVal = Math.max(0, Number(e.target.value) || 0);
                              updateField('adSpendByCampaign', {
                                ...(ts.adSpendByCampaign || {}),
                                [row.campaign]: nextVal,
                              });
                            }}
                            className="w-24 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-right text-xs tabular-nums"
                          />
                        </td>
                        <td className="py-3 px-4 text-right font-bold tabular-nums">
                          {row.roas !== null ? (
                            <span className="text-emerald-600">{row.roas.toFixed(2)}x</span>
                          ) : (
                            <span className="text-slate-400 font-normal">Add ad spend</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Traffic Sources & Social Traffic */}
            <div className="lg:col-span-5 space-y-5">
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
                <h3 className="text-sm font-bold">Traffic Sources</h3>
                <div className="space-y-2 text-xs">
                  {analytics.trafficSources.map((src) => (
                    <div
                      key={src.source}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800"
                    >
                      <div>
                        <p className="font-semibold">{src.source}</p>
                        <p className="text-[11px] text-slate-400 tabular-nums">
                          {src.sessions} sessions · {src.orders} orders
                        </p>
                      </div>
                      <span className="font-bold tabular-nums">
                        ৳{src.revenue.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
                <h3 className="text-sm font-bold">Social Media Traffic</h3>
                {analytics.socialRows.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No tagged social UTM visits recorded yet. Share UTM links generated in the 11 Events tab.
                  </p>
                ) : (
                  <div className="space-y-2 text-xs">
                    {analytics.socialRows.map((s) => (
                      <div
                        key={s.source}
                        className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800"
                      >
                        <span className="font-semibold">{s.source}</span>
                        <span className="tabular-nums text-slate-500">
                          {s.orders} orders · <strong className="text-slate-900 dark:text-white">৳{s.revenue.toLocaleString()}</strong>
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Landing Page Performance */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold">Landing Page Performance</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400">
                    <th className="py-2.5 px-4">Landing Page</th>
                    <th className="py-2.5 px-3">URL Slug</th>
                    <th className="py-2.5 px-3 text-right">Views</th>
                    <th className="py-2.5 px-3 text-right">Orders</th>
                    <th className="py-2.5 px-3 text-right">CVR %</th>
                    <th className="py-2.5 px-4 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {analytics.lpRows.map((lp) => (
                    <tr key={lp.id}>
                      <td className="py-3 px-4 font-semibold">{lp.headline}</td>
                      <td className="py-3 px-3 font-mono text-indigo-600">/{lp.slug}</td>
                      <td className="py-3 px-3 text-right tabular-nums">{lp.views}</td>
                      <td className="py-3 px-3 text-right font-bold tabular-nums">{lp.ordCount}</td>
                      <td className="py-3 px-3 text-right tabular-nums">{lp.cvr.toFixed(1)}%</td>
                      <td className="py-3 px-4 text-right font-bold tabular-nums">
                        ৳{lp.rev.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: META, GOOGLE & TIKTOK */}
      {tab === 'platforms' && (
        <div className="space-y-5">
          {/* Meta Tracking */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h3 className="text-sm font-bold">A. Meta Tracking (Pixel & Conversions API)</h3>
                <p className="text-xs text-slate-500">
                  Browser Pixel + Server CAPI with automatic event_id deduplication
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!hasPermission}
                  checked={ts.metaEnabled}
                  onChange={(e) => updateField('metaEnabled', e.target.checked)}
                />
                Enable Meta Tracking
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-semibold mb-1">Facebook Pixel ID</label>
                <input
                  type="text"
                  disabled={!hasPermission}
                  value={ts.metaPixelId}
                  onChange={(e) => updateField('metaPixelId', e.target.value)}
                  placeholder="e.g. 928417205310492"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Meta Test Event Code</label>
                <input
                  type="text"
                  disabled={!hasPermission}
                  value={ts.metaTestEventCode}
                  onChange={(e) => updateField('metaTestEventCode', e.target.value)}
                  placeholder="e.g. TEST12345"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
              </div>
              <div className="space-y-2 pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={!hasPermission}
                    checked={ts.metaCapiEnabled}
                    onChange={(e) => updateField('metaCapiEnabled', e.target.checked)}
                  />
                  Meta Conversions API (CAPI)
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={!hasPermission}
                    checked={ts.metaDeduplicationEnabled}
                    onChange={(e) => updateField('metaDeduplicationEnabled', e.target.checked)}
                  />
                  Event Deduplication (event_id)
                </label>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={!hasPermission}
                      checked={ts.metaBrowserTracking}
                      onChange={(e) => updateField('metaBrowserTracking', e.target.checked)}
                    />
                    Browser
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={!hasPermission}
                      checked={ts.metaServerTracking}
                      onChange={(e) => updateField('metaServerTracking', e.target.checked)}
                    />
                    Server
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Google Tracking */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
            <h3 className="text-sm font-bold">B. Google Tracking (GA4, GTM, Ads & Search Console)</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold">GA4 Measurement ID</label>
                  <input
                    type="checkbox"
                    disabled={!hasPermission}
                    checked={ts.ga4Enabled}
                    onChange={(e) => updateField('ga4Enabled', e.target.checked)}
                  />
                </div>
                <input
                  type="text"
                  disabled={!hasPermission}
                  value={ts.ga4MeasurementId}
                  onChange={(e) => updateField('ga4MeasurementId', e.target.value)}
                  placeholder="G-XXXXXXXXXX"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold">Google Tag Manager ID</label>
                  <input
                    type="checkbox"
                    disabled={!hasPermission}
                    checked={ts.gtmEnabled}
                    onChange={(e) => updateField('gtmEnabled', e.target.checked)}
                  />
                </div>
                <input
                  type="text"
                  disabled={!hasPermission}
                  value={ts.gtmId}
                  onChange={(e) => updateField('gtmId', e.target.value)}
                  placeholder="GTM-XXXXXXX"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Google Search Console Verification</label>
                <input
                  type="text"
                  disabled={!hasPermission}
                  value={ts.googleSearchConsoleVerification}
                  onChange={(e) => updateField('googleSearchConsoleVerification', e.target.value)}
                  placeholder="google-site-verification content code"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold">Google Ads Conversion ID</label>
                  <input
                    type="checkbox"
                    disabled={!hasPermission}
                    checked={ts.googleAdsEnabled}
                    onChange={(e) => updateField('googleAdsEnabled', e.target.checked)}
                  />
                </div>
                <input
                  type="text"
                  disabled={!hasPermission}
                  value={ts.googleAdsConversionId}
                  onChange={(e) => updateField('googleAdsConversionId', e.target.value)}
                  placeholder="AW-XXXXXXXXX"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Google Ads Conversion Label</label>
                <input
                  type="text"
                  disabled={!hasPermission}
                  value={ts.googleAdsConversionLabel}
                  onChange={(e) => updateField('googleAdsConversionLabel', e.target.value)}
                  placeholder="Conversion label"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
              </div>
            </div>
          </div>

          {/* TikTok & Clarity */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">C. TikTok Tracking</h3>
                <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={!hasPermission}
                    checked={ts.tiktokEnabled}
                    onChange={(e) => updateField('tiktokEnabled', e.target.checked)}
                  />
                  Enable TikTok
                </label>
              </div>
              <div>
                <label className="block font-semibold mb-1">TikTok Pixel ID</label>
                <input
                  type="text"
                  disabled={!hasPermission}
                  value={ts.tiktokPixelId}
                  onChange={(e) => updateField('tiktokPixelId', e.target.value)}
                  placeholder="CXXXXXXXXXXXX"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!hasPermission}
                  checked={ts.tiktokEventsApi}
                  onChange={(e) => updateField('tiktokEventsApi', e.target.checked)}
                />
                Enable Server-Side TikTok Events API (v1.3)
              </label>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">Microsoft Clarity</h3>
                <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={!hasPermission}
                    checked={ts.clarityEnabled}
                    onChange={(e) => updateField('clarityEnabled', e.target.checked)}
                  />
                  Enable Clarity
                </label>
              </div>
              <div>
                <label className="block font-semibold mb-1">Clarity Project ID</label>
                <input
                  type="text"
                  disabled={!hasPermission}
                  value={ts.clarityId}
                  onChange={(e) => updateField('clarityId', e.target.value)}
                  placeholder="clr_xxxxxxxx"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
              </div>
            </div>
          </div>

          {/* Secure Server-Side Access Tokens */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-indigo-200/80 dark:border-indigo-900 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-indigo-600" />
              <div>
                <h3 className="text-sm font-bold">Secure Server-Side API Access Tokens</h3>
                <p className="text-[11px] text-slate-500">
                  Tokens are posted directly to <span className="font-mono">/api/tracking/credentials</span> and kept exclusively on the Node server (never written to browser JavaScript or localStorage).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-semibold">Meta Conversions API Access Token</label>
                  {serverStatus.metaTokenConfigured ? (
                    <span className="text-emerald-600 font-semibold">
                      Configured ({serverStatus.metaTokenPreview})
                    </span>
                  ) : (
                    <span className="text-amber-600 font-semibold">Not set on server</span>
                  )}
                </div>
                <div className="flex gap-2">
                  <input
                    type="password"
                    disabled={!hasPermission}
                    value={metaTokenInput}
                    onChange={(e) => setMetaTokenInput(e.target.value)}
                    placeholder="Paste EAAG... token (stays on server only)"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                  {serverStatus.metaTokenConfigured && (
                    <button
                      type="button"
                      disabled={!hasPermission || savingSecrets}
                      onClick={() => void handleClearServerToken('meta')}
                      className="px-3 py-2 rounded-xl border border-rose-200 text-rose-600 font-semibold cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-semibold">TikTok Events API Access Token</label>
                  {serverStatus.tiktokTokenConfigured ? (
                    <span className="text-emerald-600 font-semibold">
                      Configured ({serverStatus.tiktokTokenPreview})
                    </span>
                  ) : (
                    <span className="text-amber-600 font-semibold">Not set on server</span>
                  )}
                </div>
                <div className="flex gap-2">
                  <input
                    type="password"
                    disabled={!hasPermission}
                    value={tiktokTokenInput}
                    onChange={(e) => setTiktokTokenInput(e.target.value)}
                    placeholder="Paste TikTok server token"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                  {serverStatus.tiktokTokenConfigured && (
                    <button
                      type="button"
                      disabled={!hasPermission || savingSecrets}
                      onClick={() => void handleClearServerToken('tiktok')}
                      className="px-3 py-2 rounded-xl border border-rose-200 text-rose-600 font-semibold cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={!hasPermission || savingSecrets}
                onClick={() => void handleSaveServerCredentials()}
                className="px-4 py-2 rounded-xl bg-[#EA580C] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {savingSecrets ? 'Updating Server Vault...' : 'Save Tokens to Server Memory'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: 11 EVENTS, UTM & CONSENT */}
      {tab === 'events' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
            <h3 className="text-sm font-bold">D. Standard Ecommerce & Conversion Events (11)</h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {ALL_EVENTS.map((ev) => (
                <label
                  key={ev.key}
                  className="py-2.5 flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div>
                    <p className="text-xs font-bold font-mono">{ev.key}</p>
                    <p className="text-[11px] text-slate-500">{ev.desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    disabled={!hasPermission}
                    checked={Boolean(ts.enabledEvents?.[ev.key])}
                    onChange={(e) =>
                      updateField('enabledEvents', {
                        ...ts.enabledEvents,
                        [ev.key]: e.target.checked,
                      })
                    }
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            {/* Cookie Consent & Privacy */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-3 text-xs">
              <h3 className="text-sm font-bold">Privacy & Cookie Consent Management</h3>
              <label className="flex items-center gap-2 cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  disabled={!hasPermission}
                  checked={ts.cookieConsentEnabled}
                  onChange={(e) => updateField('cookieConsentEnabled', e.target.checked)}
                />
                Show Storefront Cookie Consent Banner
              </label>
              <label className="flex items-center gap-2 cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  disabled={!hasPermission}
                  checked={ts.anonymizeIp}
                  onChange={(e) => updateField('anonymizeIp', e.target.checked)}
                />
                Anonymize Visitor IP in GA4 Events
              </label>
              <div>
                <label className="block font-semibold mb-1">Banner Consent Message</label>
                <textarea
                  rows={3}
                  disabled={!hasPermission}
                  value={ts.cookieConsentText}
                  onChange={(e) => updateField('cookieConsentText', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
            </div>

            {/* UTM Builder */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-3 text-xs">
              <h3 className="text-sm font-bold">E. Campaign UTM Link Generator</h3>
              <p className="text-[11px] text-slate-500">
                Visitors arriving with these query tags automatically store attribution across sessions and COD orders.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={utmSource}
                  onChange={(e) => setUtmSource(e.target.value)}
                  placeholder="utm_source"
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
                <input
                  type="text"
                  value={utmMedium}
                  onChange={(e) => setUtmMedium(e.target.value)}
                  placeholder="utm_medium"
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
                <input
                  type="text"
                  value={utmCampaign}
                  onChange={(e) => setUtmCampaign(e.target.value)}
                  placeholder="utm_campaign"
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
                <input
                  type="text"
                  value={utmContent}
                  onChange={(e) => setUtmContent(e.target.value)}
                  placeholder="utm_content"
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
                <input
                  type="text"
                  value={utmTerm}
                  onChange={(e) => setUtmTerm(e.target.value)}
                  placeholder="utm_term (optional)"
                  className="col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-between gap-2 font-mono text-[11px]">
                <span className="truncate">{generatedUtmUrl}</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(generatedUtmUrl);
                    showToast('Copied UTM campaign link.');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EA580C] text-white font-sans font-semibold shrink-0 cursor-pointer"
                >
                  <Copy className="w-3 h-3" /> Copy
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: EVENT & ERROR LOGS */}
      {tab === 'logs' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={logStatusFilter}
                onChange={(e) => setLogStatusFilter(e.target.value as typeof logStatusFilter)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                <option value="all">All Statuses</option>
                <option value="sent">Sent to Server</option>
                <option value="logged">Browser / Logged</option>
                <option value="error">Errors</option>
              </select>
              <select
                value={logEventFilter}
                onChange={(e) => setLogEventFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                <option value="all">All Events</option>
                {ALL_EVENTS.map((ev) => (
                  <option key={ev.key} value={ev.key}>
                    {ev.key}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              disabled={!hasPermission}
              onClick={clearTrackingLogs}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 text-xs font-semibold cursor-pointer disabled:opacity-45"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear Logs
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400">
                  <th className="py-2.5 px-4">Time</th>
                  <th className="py-2.5 px-3">Event</th>
                  <th className="py-2.5 px-3">Deduplication ID</th>
                  <th className="py-2.5 px-3">Channel</th>
                  <th className="py-2.5 px-3">UTM / Order</th>
                  <th className="py-2.5 px-3">Value</th>
                  <th className="py-2.5 px-4">Status / Error</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400">
                      No matching tracking event logs.
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 px-4 text-slate-500 whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 font-bold font-mono">{log.eventName}</td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">
                        {log.eventId}
                      </td>
                      <td className="py-2.5 px-3">{log.platform}</td>
                      <td className="py-2.5 px-3 text-[11px]">
                        {log.orderNumber && <span className="font-bold mr-1.5">#{log.orderNumber}</span>}
                        {log.utmSource && (
                          <span className="text-indigo-600">
                            {log.utmSource}/{log.utmCampaign || '-'}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 tabular-nums">
                        {typeof log.valueBDT === 'number' ? `৳${log.valueBDT.toLocaleString()}` : '—'}
                      </td>
                      <td className="py-2.5 px-4">
                        {log.status === 'error' ? (
                          <span className="text-rose-600 font-semibold flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{log.errorDetail || 'Server relay error'}</span>
                          </span>
                        ) : (
                          <span className="text-emerald-600 font-semibold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span className="capitalize">{log.status}</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: TEST & DIAGNOSTICS */}
      {tab === 'diagnostics' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
            <h3 className="text-sm font-bold">Pixel & Integration Connection Status</h3>
            <div className="space-y-2 text-xs">
              {[
                {
                  name: 'Meta Browser Pixel',
                  ok: ts.metaEnabled && Boolean(ts.metaPixelId.trim()),
                  detail: ts.metaPixelId.trim() ? `Pixel ${ts.metaPixelId}` : 'Pixel ID missing',
                },
                {
                  name: 'Meta Conversions API (Server)',
                  ok:
                    ts.metaEnabled &&
                    ts.metaCapiEnabled &&
                    Boolean(ts.metaPixelId.trim()) &&
                    serverStatus.metaTokenConfigured,
                  detail: serverStatus.metaTokenConfigured
                    ? `Token ${serverStatus.metaTokenPreview}`
                    : 'Server token not configured',
                },
                {
                  name: 'Google Analytics 4 (GA4)',
                  ok: ts.ga4Enabled && Boolean(ts.ga4MeasurementId.trim()),
                  detail: ts.ga4MeasurementId.trim() || 'Not configured',
                },
                {
                  name: 'Google Tag Manager (GTM)',
                  ok: ts.gtmEnabled && Boolean(ts.gtmId.trim()),
                  detail: ts.gtmId.trim() || 'Not configured',
                },
                {
                  name: 'TikTok Pixel & Events API',
                  ok:
                    ts.tiktokEnabled &&
                    Boolean(ts.tiktokPixelId.trim()) &&
                    (!ts.tiktokEventsApi || serverStatus.tiktokTokenConfigured),
                  detail: ts.tiktokPixelId.trim()
                    ? serverStatus.tiktokTokenConfigured
                      ? `Pixel ${ts.tiktokPixelId} + Server API ready`
                      : `Pixel ${ts.tiktokPixelId} (Browser only — server token unset)`
                    : 'Pixel ID missing',
                },
              ].map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800"
                >
                  <div>
                    <p className="font-bold">{item.name}</p>
                    <p className="text-[11px] text-slate-500 font-mono">{item.detail}</p>
                  </div>
                  <span
                    className={`font-bold ${
                      item.ok ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  >
                    {item.ok ? 'Ready' : 'Action Needed'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
            <h3 className="text-sm font-bold">Send Live Test Tracking Event</h3>
            <p className="text-xs text-slate-500">
              Fires a deduplicated test event through both browser pixels and <span className="font-mono">/api/tracking/event</span> and logs the exact result.
            </p>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Event Name</label>
                <select
                  value={testEventName}
                  onChange={(e) => setTestEventName(e.target.value as TrackingEventName)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                >
                  {ALL_EVENTS.map((ev) => (
                    <option key={ev.key} value={ev.key}>
                      {ev.key}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Test Value (BDT)</label>
                <input
                  type="number"
                  value={testValueBDT}
                  onChange={(e) => setTestValueBDT(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={testRunning}
              onClick={() => void handleRunTestEvent()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#EA580C] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              <FlaskConical className="w-4 h-4" />
              {testRunning ? 'Sending Test Event...' : 'Dispatch Test Event Now'}
            </button>

            {testResponse && (
              <pre className="p-3 rounded-xl bg-slate-900 text-emerald-300 text-[11px] font-mono overflow-x-auto">
                {testResponse}
              </pre>
            )}
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {showPreviewModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowPreviewModal(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Eye className="w-4 h-4 text-indigo-600" /> Storefront Tracking & Consent Preview
              </h3>
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="p-1 text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 rounded-xl bg-[#1C1917] text-[#FAF8F5] text-xs space-y-3">
              <p>{ts.cookieConsentText}</p>
              <div className="flex justify-end gap-2">
                <span className="px-3 py-1 border border-white/30">Decline</span>
                <span className="px-3 py-1 bg-[#FAF8F5] text-[#1C1917] font-semibold">
                  Accept Cookies
                </span>
              </div>
            </div>
            <div className="text-xs text-slate-500 space-y-1">
              <p>
                Active Events:{' '}
                <strong className="text-slate-900 dark:text-white">
                  {ALL_EVENTS.filter((e) => ts.enabledEvents?.[e.key]).length} / 11
                </strong>
              </p>
              <p>
                Meta Pixel: <strong className="font-mono">{ts.metaPixelId || 'Unset'}</strong> · CAPI:{' '}
                <strong>{ts.metaCapiEnabled ? 'On' : 'Off'}</strong>
              </p>
            </div>
          </div>
        </div>
      )}

      <AdLaunchModal
        open={adLaunchOpen}
        initialTarget={{ type: 'website' }}
        initialPlatform={adLaunchPlatform}
        onClose={() => setAdLaunchOpen(false)}
      />
    </div>
  );
};
