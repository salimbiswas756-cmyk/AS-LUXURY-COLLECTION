import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Megaphone,
  Play,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { usePortalStore } from '../../portal/usePortalStore';
import { LandingPage, PortalProduct } from '../../portal/types';
import { SmartVideoPlayer } from '../SmartVideoPlayer';

export type AdPlatformId = 'facebook' | 'tiktok' | 'youtube';

export interface AdLaunchTarget {
  type: 'website' | 'landing' | 'product';
  landingPageId?: string;
  productId?: string;
}

interface AdLaunchModalProps {
  open: boolean;
  initialTarget?: AdLaunchTarget;
  initialPlatform?: AdPlatformId;
  onClose: () => void;
}

export function exportCatalogCsvForAds(
  products: PortalProduct[],
  landingPages: LandingPage[],
  domain: string
): void {
  const baseOrigin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : `https://${domain || 'asluxurycollection.com'}`;

  const headers = [
    'id',
    'title',
    'description',
    'availability',
    'condition',
    'price',
    'link',
    'image_link',
    'brand',
  ];

  const escapeCsv = (val: string) => `"${String(val || '').replace(/"/g, '""')}"`;

  const rows = products.map((p) => {
    const matchedLp = landingPages.find((lp) => lp.productId === p.id && lp.status === 'published');
    const link = matchedLp ? `${baseOrigin}/lp/${matchedLp.slug}` : `${baseOrigin}/?product=${p.id}`;
    const rawImage = p.image || '';
    const imageLink = rawImage.startsWith('http')
      ? rawImage
      : rawImage.startsWith('/')
        ? `${baseOrigin}${rawImage}`
        : `${baseOrigin}/`;

    return [
      escapeCsv(p.sku || p.id),
      escapeCsv(p.name),
      escapeCsv(p.shortDescription || p.description || p.name),
      escapeCsv(p.stock > 0 ? 'in stock' : 'out of stock'),
      escapeCsv('new'),
      escapeCsv(`${p.priceBDT} BDT`),
      escapeCsv(link),
      escapeCsv(imageLink),
      escapeCsv(p.brand || 'AS Luxury Collection'),
    ].join(',');
  });

  const csvContent = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `as-luxury-ads-catalog-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const AdLaunchModal: React.FC<AdLaunchModalProps> = ({
  open,
  initialTarget,
  initialPlatform = 'facebook',
  onClose,
}) => {
  const { state, updateTrackingSettings, showToast } = usePortalStore();
  const [platform, setPlatform] = useState<AdPlatformId>(initialPlatform);
  const [targetType, setTargetType] = useState<'website' | 'landing' | 'product'>(
    initialTarget?.type || 'website'
  );
  const [selectedLandingId, setSelectedLandingId] = useState<string>(
    initialTarget?.landingPageId || state.landingPages[0]?.id || ''
  );
  const [selectedProductId, setSelectedProductId] = useState<string>(
    initialTarget?.productId || state.products[0]?.id || ''
  );
  const [campaignTag, setCampaignTag] = useState('');
  const [plannedSpendBDT, setPlannedSpendBDT] = useState('2500');
  const [copiedFlag, setCopiedFlag] = useState<string | null>(null);

  // Quick inline Pixel editor inside Ad Launch modal
  const [quickPixelInput, setQuickPixelInput] = useState('');
  const [adHeadline, setAdHeadline] = useState('');
  const [adBodyText, setAdBodyText] = useState('');

  useEffect(() => {
    if (!open) return;
    setPlatform(initialPlatform);
    if (initialTarget?.type) setTargetType(initialTarget.type);
    if (initialTarget?.landingPageId) setSelectedLandingId(initialTarget.landingPageId);
    if (initialTarget?.productId) setSelectedProductId(initialTarget.productId);
  }, [open, initialPlatform, initialTarget]);

  const activeLanding = useMemo(
    () => state.landingPages.find((lp) => lp.id === selectedLandingId) || state.landingPages[0],
    [state.landingPages, selectedLandingId]
  );

  const activeProduct = useMemo(() => {
    if (targetType === 'landing' && activeLanding) {
      return state.products.find((p) => p.id === activeLanding.productId) || state.products[0];
    }
    return state.products.find((p) => p.id === selectedProductId) || state.products[0];
  }, [targetType, activeLanding, state.products, selectedProductId]);

  const derivedCampaignSlug = useMemo(() => {
    if (campaignTag.trim()) {
      return campaignTag
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, '_');
    }
    if (targetType === 'landing' && activeLanding) {
      return activeLanding.utmCampaign || `${activeLanding.slug.replace(/-/g, '_')}_${platform}`;
    }
    if (targetType === 'product' && activeProduct) {
      return `${activeProduct.id.replace(/[^a-z0-9]+/gi, '_')}_${platform}_ad`;
    }
    return `as_luxury_store_${platform}`;
  }, [campaignTag, targetType, activeLanding, activeProduct, platform]);

  // Sync suggested pixel + ad copy whenever target or platform changes
  useEffect(() => {
    if (!open) return;
    const ts = state.trackingSettings;
    if (platform === 'facebook') {
      setQuickPixelInput(
        (targetType === 'landing' ? activeLanding?.fbPixelIdOverride : '') || ts.metaPixelId || ''
      );
    } else if (platform === 'tiktok') {
      setQuickPixelInput(
        (targetType === 'landing' ? activeLanding?.tiktokPixelIdOverride : '') ||
          ts.tiktokPixelId ||
          ''
      );
    } else {
      setQuickPixelInput(
        (targetType === 'landing' ? activeLanding?.googleAdsIdOverride : '') ||
          ts.googleAdsConversionId ||
          ''
      );
    }
  }, [open, platform, targetType, activeLanding, state.trackingSettings]);

  useEffect(() => {
    if (!open) return;
    const prodName = activeProduct?.name || 'AS Luxury Collection';
    const price = activeProduct ? `৳${activeProduct.priceBDT.toLocaleString()}` : '';
    const phone = state.shopSettings.supportPhone.split(',')[0]?.trim() || '01741110872';

    if (targetType === 'landing' && activeLanding) {
      setAdHeadline(activeLanding.headline);
      setAdBodyText(
        `🔥 ${activeLanding.headline}\n✨ ${activeLanding.subheadline}\n💰 দাম: ${price}${
          activeLanding.wholesaleEnabled
            ? ` (হোলসেল ${activeLanding.wholesaleMinQty}+ পিসে ${activeLanding.wholesaleDiscountPercent}% ছাড়!)`
            : ''
        }\n🚚 সারাদেশে ক্যাশ অন ডেলিভারি ও চেক করে নেওয়ার সুবিধা।\n📞 অর্ডার হটলাইন: ${phone}\n#ASLuxuryCollection #MensFashionBD #Dhaka`
      );
    } else if (targetType === 'product' && activeProduct) {
      setAdHeadline(`${prodName} — AS Luxury Collection`);
      setAdBodyText(
        `✨ ${prodName} (${activeProduct.category})\n💎 ${activeProduct.shortDescription}\n💰 মাত্র ${price} — প্রিমিয়াম ফিনিশ ও পারফেক্ট ফিট!\n🚚 ৪৮ ঘন্টায় সারাদেশে ডেলিভারি (COD)।\n📞 কল/WhatsApp: ${phone}\n#ASLuxuryCollection #PremiumLookPerfectFit`
      );
    } else {
      setAdHeadline('AS Luxury Collection — Premium Look, Perfect Fit');
      setAdBodyText(
        `✨ প্রিমিয়াম Blazer, Panjabi Set, Royal Suit এবং Luxury Accessories কালেকশন!\n🚚 ক্যাশ অন ডেলিভারি ও ১৪ দিনের সহজ সাইজ এক্সচেঞ্জ সুবিধা।\n📞 যোগাযোগ: ${phone}\n#ASLuxuryCollection #LuxuryMenswearBD`
      );
    }
  }, [open, targetType, activeLanding, activeProduct, state.shopSettings.supportPhone]);

  if (!open) return null;

  const baseOrigin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : `https://${state.shopSettings.domain || 'asluxurycollection.com'}`;

  const destinationPath =
    targetType === 'landing' && activeLanding ? `/lp/${activeLanding.slug}` : '/';

  const qp = new URLSearchParams();
  qp.set('utm_source', platform);
  qp.set('utm_medium', platform === 'facebook' ? 'paid_social' : 'paid_video');
  qp.set('utm_campaign', derivedCampaignSlug);
  if (targetType === 'product' && activeProduct) {
    qp.set('utm_content', activeProduct.sku || activeProduct.id);
  }
  const trackedAdUrl = `${baseOrigin}${destinationPath}?${qp.toString()}`;

  const activeMediaImage =
    (targetType === 'landing' ? activeLanding?.bannerImage : undefined) ||
    activeProduct?.image ||
    state.websiteSettings.heroImage ||
    '/src/assets/images/hero_royal_atelier_1797242969896.jpg';

  const activeVideoUrl =
    (targetType === 'landing' ? activeLanding?.videoUrl : undefined) ||
    activeProduct?.videoUrl ||
    (targetType === 'website' ? state.websiteSettings.heroVideoUrl : undefined) ||
    '';

  const platformMeta = {
    facebook: {
      name: 'Facebook & Instagram Ads',
      badge: 'Meta Ads Manager',
      color: 'from-[#1877F2] to-[#0E5AC7]',
      pixelLabel: 'Facebook Pixel ID',
      pixelPlaceholder: 'e.g. 123456789012345',
      adsManagerUrl: 'https://adsmanager.facebook.com/adsmanager/manage/campaigns',
      launchLabel: 'Facebook Ads Manager ওপেন করুন',
      guide:
        'প্রথমে অ্যাড লিংক ও টেক্সট কপি করুন, তারপর নিচের বাটনে ক্লিক করে Meta Ads Manager-এ Website/Sales ক্যাম্পেইন পাবলিশ করুন। আপনার Pixel অটোমেটিক অর্ডার ট্র্যাক করবে।',
    },
    tiktok: {
      name: 'TikTok Ads (Spark / Video)',
      badge: 'TikTok Ads Manager',
      color: 'from-[#111114] to-[#27272A]',
      pixelLabel: 'TikTok Pixel ID',
      pixelPlaceholder: 'e.g. C9ABCDEF1234567890',
      adsManagerUrl: 'https://ads.tiktok.com/i18n/creation',
      launchLabel: 'TikTok Ads Manager ওপেন করুন',
      guide:
        'TikTok ভিডিও অ্যাডে প্রোডাক্ট ভিডিও সহ নিচের শর্ট লিংকটি দিন — কাস্টমার ক্লিক করলেই সরাসরি অর্ডার ফর্ম ওয়েবসাইটে খুলবে এবং TikTok Pixel কনভার্সন ট্র্যাক করবে।',
    },
    youtube: {
      name: 'YouTube Video & Shorts Ads',
      badge: 'Google / YouTube Ads',
      color: 'from-[#DC2626] to-[#991B1B]',
      pixelLabel: 'Google Ads Conversion ID (AW-...)',
      pixelPlaceholder: 'e.g. AW-1122334455',
      adsManagerUrl: 'https://ads.google.com/aw/campaigns/new/video',
      launchLabel: 'YouTube / Google Ads ওপেন করুন',
      guide:
        'YouTube ভিডিও বা Shorts প্রমোশনে "Shop Now" বাটনে নিচের ট্র্যাকড লিংকটি ব্যবহার করুন। অর্ডার হলে Google Ads কনভার্সন ও ROAS ড্যাশবোর্ডে অটো দেখাবে।',
    },
  }[platform];

  const handleCopy = (label: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedFlag(label);
    showToast(`${label} কপি করা হয়েছে!`);
    window.setTimeout(() => setCopiedFlag(null), 2200);
  };

  const handleQuickSavePixel = () => {
    const val = quickPixelInput.trim();
    if (!val) {
      showToast('একটি সঠিক Pixel বা Conversion ID লিখুন।');
      return;
    }
    if (platform === 'facebook') {
      updateTrackingSettings({
        ...state.trackingSettings,
        metaPixelId: val,
        metaEnabled: true,
        metaBrowserTracking: true,
      });
    } else if (platform === 'tiktok') {
      updateTrackingSettings({
        ...state.trackingSettings,
        tiktokPixelId: val,
        tiktokEnabled: true,
      });
    } else {
      updateTrackingSettings({
        ...state.trackingSettings,
        googleAdsConversionId: val,
        googleAdsEnabled: true,
      });
    }
    showToast(`${platformMeta.pixelLabel} সেভ ও অ্যাক্টিভ হয়েছে!`);
  };

  const handlePrepareAndRecordLaunch = () => {
    const budget = Number(plannedSpendBDT) || 0;
    if (budget > 0) {
      updateTrackingSettings({
        ...state.trackingSettings,
        adSpendByCampaign: {
          ...(state.trackingSettings.adSpendByCampaign || {}),
          [derivedCampaignSlug]: budget,
        },
      });
    }
    navigator.clipboard?.writeText(`${adHeadline}\n\n${adBodyText}\n\nOrder Now: ${trackedAdUrl}`);
    showToast('অ্যাড লিংক ও ক্যাপশন কপি হয়েছে — Ads Manager খুলছে!');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="bg-white dark:bg-[#141418] text-slate-900 dark:text-stone-100 border border-orange-500/25 rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 sticky top-0 bg-white/95 dark:bg-[#141418]/95 backdrop-blur-md z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#EA580C] to-[#F97316] text-white flex items-center justify-center shadow-sm">
              <Megaphone className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold">
                Direct Ad Launcher — Facebook, TikTok &amp; YouTube
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-stone-400">
                ওয়েবসাইট ও ল্যান্ডিং পেজ থেকে সহজে সরাসরি বিজ্ঞাপন চালান — অটো UTM, Pixel ও Ad Copy সহ
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                exportCatalogCsvForAds(
                  state.products,
                  state.landingPages,
                  state.shopSettings.domain
                );
                showToast('Meta / TikTok / Google Catalog CSV ডাউনলোড হয়েছে।');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-orange-200 dark:border-orange-900/60 bg-orange-50 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300 text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Catalog Feed CSV</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Ad Launcher"
              className="w-9 h-9 rounded-xl border border-slate-200 dark:border-white/15 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-5">
          {/* Step 1: Select Platform */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {(
              [
                { id: 'facebook', title: 'Facebook & Instagram', sub: 'Meta Ads Manager + Pixel' },
                { id: 'tiktok', title: 'TikTok Ads', sub: 'Spark & Video Ads + ttq Pixel' },
                { id: 'youtube', title: 'YouTube Ads', sub: 'In-Stream & Shorts + Google Ads' },
              ] as const
            ).map((p) => {
              const active = platform === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPlatform(p.id)}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'border-[#EA580C] bg-orange-50/70 dark:bg-orange-950/30 shadow-xs'
                      : 'border-slate-200 dark:border-white/10 hover:border-orange-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">{p.title}</span>
                    {active && <CheckCircle2 className="w-4 h-4 text-[#EA580C] shrink-0" />}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-stone-400 mt-0.5">{p.sub}</p>
                </button>
              );
            })}
          </div>

          {/* Step 2: Target Destination & Pixel Quick-Setup */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 space-y-4">
              {/* Target selector */}
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/60 dark:bg-white/[0.02] space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5 text-[#EA580C]" /> কোন পেজে কাস্টমার আসবে?
                  </span>
                  <div className="inline-flex p-0.5 rounded-lg bg-slate-200/70 dark:bg-white/10">
                    {(
                      [
                        { id: 'website', label: 'Main Website' },
                        { id: 'landing', label: 'Landing Page' },
                        { id: 'product', label: 'Product' },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTargetType(t.id)}
                        className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                          targetType === t.id
                            ? 'bg-[#EA580C] text-white'
                            : 'text-slate-600 dark:text-stone-300'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                {targetType === 'landing' && (
                  <select
                    value={activeLanding?.id || ''}
                    onChange={(e) => setSelectedLandingId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#1C1C22] font-semibold"
                  >
                    {state.landingPages.map((lp) => (
                      <option key={lp.id} value={lp.id}>
                        /lp/{lp.slug} — {lp.categoryTag || 'Campaign'} ({lp.status})
                      </option>
                    ))}
                  </select>
                )}

                {targetType === 'product' && (
                  <select
                    value={activeProduct?.id || ''}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#1C1C22] font-semibold"
                  >
                    {state.products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — ৳{p.priceBDT.toLocaleString()} ({p.stock} pcs)
                      </option>
                    ))}
                  </select>
                )}

                {/* Campaign UTM & Budget */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Campaign Name (UTM)
                    </label>
                    <input
                      type="text"
                      value={campaignTag}
                      onChange={(e) => setCampaignTag(e.target.value)}
                      placeholder={derivedCampaignSlug}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#1C1C22] font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Ad Budget / Spend (৳ for ROAS)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={plannedSpendBDT}
                      onChange={(e) => setPlannedSpendBDT(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#1C1C22] font-bold tabular-nums"
                    />
                  </div>
                </div>

                {/* Tracked URL */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Ready Tracked Ad URL (অ্যাডে এই লিংকটি দিন)
                  </label>
                  <div className="flex items-center gap-2 p-2 rounded-xl bg-white dark:bg-[#1C1C22] border border-orange-200 dark:border-orange-900/50">
                    <span className="flex-1 truncate font-mono text-[11px] text-[#EA580C]">
                      {trackedAdUrl}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy('Ad Link', trackedAdUrl)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EA580C] text-white text-[11px] font-semibold shrink-0 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" /> {copiedFlag === 'Ad Link' ? 'Copied' : 'Copy Link'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Quick Pixel Check */}
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-white/10 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold">{platformMeta.pixelLabel}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      quickPixelInput.trim()
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                    }`}
                  >
                    {quickPixelInput.trim() ? 'Tracking Active' : 'Not Connected Yet'}
                  </span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={quickPixelInput}
                    onChange={(e) => setQuickPixelInput(e.target.value)}
                    placeholder={platformMeta.pixelPlaceholder}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#1C1C22] font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleQuickSavePixel}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-[#EA580C] text-white font-semibold cursor-pointer"
                  >
                    Save Pixel
                  </button>
                </div>
              </div>

              {/* Ready Ad Copy Editor */}
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-white/10 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#EA580C]" /> Auto-Generated Ad Copy (এডিট করা যাবে)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy('Ad Copy', `${adHeadline}\n\n${adBodyText}\n\n${trackedAdUrl}`)
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#EA580C] hover:underline cursor-pointer"
                  >
                    <Copy className="w-3 h-3" /> Copy Full Post
                  </button>
                </div>
                <input
                  type="text"
                  value={adHeadline}
                  onChange={(e) => setAdHeadline(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#1C1C22] font-semibold"
                />
                <textarea
                  rows={5}
                  value={adBodyText}
                  onChange={(e) => setAdBodyText(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#1C1C22] leading-relaxed"
                />
              </div>
            </div>

            {/* Right: Live Ad Preview & 1-Click Ads Manager Launch */}
            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-2xl border border-slate-200 dark:border-white/10 overflow-hidden bg-slate-50 dark:bg-[#0B0B0C]">
                <div
                  className={`px-4 py-2.5 text-white text-xs font-bold flex items-center justify-between bg-gradient-to-r ${platformMeta.color}`}
                >
                  <span>{platformMeta.badge} Preview</span>
                  <span className="text-[10px] opacity-85 uppercase tracking-wider">Sponsored</span>
                </div>

                <div className="p-3.5 space-y-3 text-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-[#EA580C] text-white font-bold flex items-center justify-center text-[11px]">
                      AS
                    </div>
                    <div>
                      <p className="font-bold">AS Luxury Collection</p>
                      <p className="text-[10px] text-slate-400">Sponsored · {platformMeta.name}</p>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-600 dark:text-stone-300 line-clamp-4 whitespace-pre-line">
                    {adBodyText}
                  </p>

                  <div className="aspect-[16/10] rounded-xl overflow-hidden bg-black relative">
                    {activeVideoUrl ? (
                      <SmartVideoPlayer url={activeVideoUrl} title={adHeadline} poster={activeMediaImage} />
                    ) : (
                      <img src={activeMediaImage} alt={adHeadline} className="w-full h-full object-cover" />
                    )}
                    {!activeVideoUrl && (platform === 'tiktok' || platform === 'youtube') && (
                      <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500 text-black text-[10px] font-bold">
                        <Play className="w-3 h-3" /> Tip: ভিডিও যোগ করলে আরো ভালো রেজাল্ট পাবেন
                      </span>
                    )}
                  </div>

                  <div className="p-2.5 rounded-xl bg-white dark:bg-[#141418] border border-slate-200 dark:border-white/10 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] text-slate-400 truncate">
                        {state.shopSettings.domain}
                      </p>
                      <p className="font-bold truncate">{adHeadline}</p>
                    </div>
                    <span className="px-3 py-1.5 rounded-lg bg-[#EA580C] text-white text-[11px] font-bold shrink-0">
                      Order Now
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-orange-50/70 dark:bg-orange-950/25 border border-orange-200 dark:border-orange-900/50 space-y-3 text-xs">
                <p className="text-[11px] text-slate-700 dark:text-stone-300 leading-relaxed">
                  {platformMeta.guide}
                </p>

                <a
                  href={platformMeta.adsManagerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handlePrepareAndRecordLaunch}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#F97316] text-white text-xs sm:text-sm font-bold shadow-md hover:brightness-105 transition-all"
                >
                  <span>{platformMeta.launchLabel}</span>
                  <ExternalLink className="w-4 h-4" />
                </a>

                <p className="text-[10px] text-center text-slate-500">
                  বাটনে ক্লিক করলে অ্যাড লিংক ও ক্যাপশন কপি হবে এবং বাজেট ROAS ট্র্যাকারে সেভ হয়ে Ads Manager খুলবে।
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
