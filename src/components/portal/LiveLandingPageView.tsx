import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Clock,
  Globe,
  Layers,
  Megaphone,
  MessageCircle,
  PackageCheck,
  Play,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Star,
  Truck,
} from 'lucide-react';
import { usePortalStore } from '../../portal/usePortalStore';
import { BANGLADESH_DIVISIONS } from '../../portal/seedData';
import { LandingPage, LandingSectionKey, OrderChannelType } from '../../portal/types';
import { CartItem } from '../../types';
import {
  DEFAULT_ENABLED_LANDING_SECTIONS,
  DEFAULT_LANDING_SECTIONS_ORDER,
} from '../../portal/websiteDefaults';
import { formatVariantWithColor, getColorHex } from '../../utils/colors';
import { SmartVideoPlayer } from '../SmartVideoPlayer';
import {
  captureUtmParams,
  dispatchTrackingEvent,
  getOrCreateVisitorId,
  LandingAdsTrackingOverride,
} from '../../utils/trackingClient';

const ALL_DISTRICTS = Array.from(
  new Set(BANGLADESH_DIVISIONS.flatMap((d) => d.districts))
);

function formatRemainingTime(endIso?: string): { d: number; h: number; m: number; s: number } | null {
  if (!endIso) {
    const now = new Date();
    const midnight = new Date(now);
    midnight.setHours(23, 59, 59, 999);
    const diff = Math.max(0, midnight.getTime() - now.getTime());
    return {
      d: 0,
      h: Math.floor(diff / 3600000),
      m: Math.floor((diff % 3600000) / 60000),
      s: Math.floor((diff % 60000) / 1000),
    };
  }
  const diff = new Date(endIso).getTime() - Date.now();
  if (!Number.isFinite(diff) || diff <= 0) return { d: 0, h: 0, m: 0, s: 0 };
  return {
    d: Math.floor(diff / 86400000),
    h: Math.floor((diff % 86400000) / 3600000),
    m: Math.floor((diff % 3600000) / 60000),
    s: Math.floor((diff % 60000) / 1000),
  };
}

export const LiveLandingPageView: React.FC<{
  landingPage: LandingPage;
  onBackToPortal: () => void;
  onVisitMainWebsite?: () => void;
  onOpenAdLaunch?: (lp: LandingPage) => void;
  onAddToBag?: (item: CartItem) => void;
  onOpenCartDrawer?: () => void;
  cartCount?: number;
  previewDevice?: 'desktop' | 'mobile';
  embeddedPreview?: boolean;
  isPublicCustomerView?: boolean;
}> = ({
  landingPage,
  onBackToPortal,
  onVisitMainWebsite,
  onOpenAdLaunch,
  onAddToBag,
  onOpenCartDrawer,
  cartCount = 0,
  previewDevice = 'desktop',
  embeddedPreview = false,
  isPublicCustomerView = false,
}) => {
  const {
    state,
    createOrder,
    incrementLandingPageView,
    logTrackingEvent,
    recordVisitorSession,
    showToast,
  } = usePortalStore();

  const livePage =
    state.landingPages.find((lp) => lp.id === landingPage.id) || landingPage;

  const initialProduct =
    state.products.find((p) => p.id === livePage.productId) || state.products[0];

  const [selectedProductId, setSelectedProductId] = useState(initialProduct?.id || '');
  const activeProduct =
    state.products.find((p) => p.id === selectedProductId) || initialProduct;

  const [selectedVariant, setSelectedVariant] = useState(activeProduct?.variants[0] || 'Standard');
  const [selectedColor, setSelectedColor] = useState(activeProduct?.colors?.[0] || '');
  const [orderType, setOrderType] = useState<OrderChannelType>('retail');
  const [quantity, setQuantity] = useState(1);

  const [customerName, setCustomerName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [district, setDistrict] = useState('Dhaka');
  const [area, setArea] = useState('Gulshan');
  const [fullAddress, setFullAddress] = useState('');
  const [orderNotes, setOrderNotes] = useState('');

  const [activeGalleryImg, setActiveGalleryImg] = useState(
    livePage.bannerImage || activeProduct?.image || ''
  );
  const [openFaqId, setOpenFaqId] = useState<string | null>(livePage.faqs?.[0]?.id || null);
  const [countdown, setCountdown] = useState(() => formatRemainingTime(livePage.countdownEndsAt));
  const [placedOrderNo, setPlacedOrderNo] = useState<string | null>(null);
  const [placedOrderType, setPlacedOrderType] = useState<OrderChannelType>('retail');
  const [formError, setFormError] = useState('');
  const [hasTrackedCheckoutStart, setHasTrackedCheckoutStart] = useState(false);

  const wholesaleAllowed = livePage.wholesaleEnabled ?? true;
  const wholesaleMinQty = Math.max(2, livePage.wholesaleMinQty ?? 5);
  const wholesaleDiscountPct = livePage.wholesaleDiscountPercent ?? 18;

  const adsOverride: LandingAdsTrackingOverride = useMemo(
    () => ({
      fbPixelId: livePage.fbPixelIdOverride,
      tiktokPixelId: livePage.tiktokPixelIdOverride,
      googleAdsId: livePage.googleAdsIdOverride,
      googleAdsLabel: livePage.googleAdsLabelOverride,
      utmSource: livePage.utmSource,
      utmMedium: livePage.utmMedium,
      utmCampaign: livePage.utmCampaign || livePage.slug,
    }),
    [
      livePage.fbPixelIdOverride,
      livePage.tiktokPixelIdOverride,
      livePage.googleAdsIdOverride,
      livePage.googleAdsLabelOverride,
      livePage.utmSource,
      livePage.utmMedium,
      livePage.utmCampaign,
      livePage.slug,
    ]
  );

  // Sync when switching between landing pages
  useEffect(() => {
    setSelectedProductId(initialProduct?.id || '');
    setSelectedVariant(initialProduct?.variants[0] || 'Standard');
    setSelectedColor(initialProduct?.colors?.[0] || '');
    setActiveGalleryImg(livePage.bannerImage || initialProduct?.image || '');
    setOrderType('retail');
    setQuantity(1);
    setPlacedOrderNo(null);
  }, [livePage.id, livePage.bannerImage, initialProduct]);

  // Dynamic SEO Head Tags & Product JSON-LD when viewing live page
  useEffect(() => {
    if (embeddedPreview || typeof document === 'undefined') return;
    const prevTitle = document.title;
    const seoTitle =
      livePage.seoTitle ||
      `${livePage.headline} | AS Luxury Collection — Premium Look, Perfect Fit`;
    document.title = seoTitle;

    const descContent = livePage.metaDescription || livePage.subheadline;
    const upsertMeta = (attr: 'name' | 'property', key: string, content: string) => {
      let el = document.querySelector(`meta[${attr}="${key}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    upsertMeta('name', 'description', descContent);
    upsertMeta('property', 'og:title', seoTitle);
    upsertMeta('property', 'og:description', descContent);
    upsertMeta('property', 'og:type', 'product');

    const schemaId = 'as-luxury-lp-jsonld';
    let scriptEl = document.getElementById(schemaId) as HTMLScriptElement | null;
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = schemaId;
      scriptEl.type = 'application/ld+json';
      document.head.appendChild(scriptEl);
    }
    if (activeProduct) {
      scriptEl.text = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: activeProduct.name,
        description: descContent,
        sku: activeProduct.sku,
        brand: {
          '@type': 'Brand',
          name: 'AS Luxury Collection',
        },
        offers: {
          '@type': 'Offer',
          priceCurrency: 'BDT',
          price: activeProduct.priceBDT,
          availability:
            activeProduct.stock > 0
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
        },
      });
    }

    return () => {
      document.title = prevTitle;
      const existingSchema = document.getElementById(schemaId);
      existingSchema?.remove();
    };
  }, [
    embeddedPreview,
    livePage.seoTitle,
    livePage.headline,
    livePage.metaDescription,
    livePage.subheadline,
    activeProduct,
  ]);

  // View count + Ads PageView / ViewContent tracking
  useEffect(() => {
    if (embeddedPreview) return;
    incrementLandingPageView(livePage.id);
    const utm = captureUtmParams();
    recordVisitorSession({
      visitorId: getOrCreateVisitorId(),
      utmSource: utm.utmSource || livePage.utmSource,
      utmMedium: utm.utmMedium || livePage.utmMedium,
      utmCampaign: utm.utmCampaign || livePage.utmCampaign || livePage.slug,
      utmContent: utm.utmContent,
      utmTerm: utm.utmTerm,
      landingSlug: livePage.slug,
    });
    void dispatchTrackingEvent({
      eventName: 'PageView',
      settings: state.trackingSettings,
      landingSlug: livePage.slug,
      override: adsOverride,
      onLog: logTrackingEvent,
    });
    void dispatchTrackingEvent({
      eventName: 'ViewContent',
      settings: state.trackingSettings,
      valueBDT: activeProduct?.priceBDT,
      currency: 'BDT',
      landingSlug: livePage.slug,
      itemIds: activeProduct ? [activeProduct.id] : [],
      override: adsOverride,
      onLog: logTrackingEvent,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [livePage.id, embeddedPreview]);

  useEffect(() => {
    const t = window.setInterval(() => {
      setCountdown(formatRemainingTime(livePage.countdownEndsAt));
    }, 1000);
    return () => window.clearInterval(t);
  }, [livePage.countdownEndsAt]);

  const divisionAreas = useMemo(() => {
    const matchedDiv = BANGLADESH_DIVISIONS.find(
      (d) => d.districts.includes(district) || d.division === district
    );
    return matchedDiv ? matchedDiv.thanas : ['Sadar', 'Kotwali', 'Central'];
  }, [district]);

  const galleryImages = useMemo(() => {
    const list = [
      livePage.bannerImage,
      activeProduct?.image,
      ...(livePage.galleryImages || []),
      ...(activeProduct?.galleryImages || []),
    ].filter((u): u is string => Boolean(u && u.trim()));
    return Array.from(new Set(list));
  }, [livePage.bannerImage, livePage.galleryImages, activeProduct?.image, activeProduct?.galleryImages]);

  const liveStock = activeProduct?.stock ?? 0;
  const isOutOfStock = !activeProduct || !activeProduct.inStock || liveStock <= 0;

  // Live synced retail & wholesale pricing
  const basePriceBDT = activeProduct?.priceBDT || 0;
  const compareAtPriceBDT =
    activeProduct?.compareAtPriceBDT && activeProduct.compareAtPriceBDT > basePriceBDT
      ? activeProduct.compareAtPriceBDT
      : 0;
  const catalogDiscountPct = compareAtPriceBDT
    ? Math.round(((compareAtPriceBDT - basePriceBDT) / compareAtPriceBDT) * 100)
    : 0;

  const wholesaleUnitPriceBDT = livePage.wholesalePriceBDT
    ? livePage.wholesalePriceBDT
    : Math.max(100, Math.round(basePriceBDT * (1 - wholesaleDiscountPct / 100)));

  const effectiveUnitPriceBDT =
    orderType === 'wholesale' ? wholesaleUnitPriceBDT : basePriceBDT;

  const retailPromoPct = orderType === 'retail' ? livePage.discountPercent || 0 : 0;
  const retailFixedOff = orderType === 'retail' ? livePage.discountAmountBDT || 0 : 0;

  const subtotalBDT = effectiveUnitPriceBDT * quantity;
  const pctDiscount = retailPromoPct ? Math.round((subtotalBDT * retailPromoPct) / 100) : 0;
  const totalDiscountBDT = Math.min(subtotalBDT, pctDiscount + retailFixedOff);

  const retailHeroNetUnit = Math.max(
    0,
    basePriceBDT -
      Math.round((basePriceBDT * (livePage.discountPercent || 0)) / 100) -
      (livePage.discountAmountBDT || 0)
  );

  const isInsideDhaka = district.toLowerCase() === 'dhaka';
  const websiteDelivery =
    state.deliveryMethods.find((m) => m.scope === 'Global') || state.deliveryMethods[0];
  const insideFee = websiteDelivery?.zones[0]?.feeBDT ?? 65;
  const outsideFee = websiteDelivery?.zones[1]?.feeBDT ?? 115;
  const deliveryChargeBDT =
    subtotalBDT - totalDiscountBDT >= 15000 ? 0 : isInsideDhaka ? insideFee : outsideFee;
  const finalTotalBDT = Math.max(0, subtotalBDT - totalDiscountBDT + deliveryChargeBDT);

  const sectionsOrder: LandingSectionKey[] =
    livePage.sectionsOrder && livePage.sectionsOrder.length > 0
      ? livePage.sectionsOrder
      : DEFAULT_LANDING_SECTIONS_ORDER;

  const isSectionEnabled = (key: LandingSectionKey) =>
    livePage.enabledSections?.[key] ?? DEFAULT_ENABLED_LANDING_SECTIONS[key];

  const socialLandingLinks = (state.shopSettings.socialLinksList || [])
    .filter((s) => s.enabled && s.showOnLanding)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const whatsappDigits = (
    livePage.whatsappNumber ||
    state.shopSettings.socialWidgets?.floatingWhatsappNumber ||
    '+8801741110872'
  ).replace(/\D/g, '');

  const handleModeSwitch = (nextMode: OrderChannelType) => {
    setOrderType(nextMode);
    if (nextMode === 'wholesale') {
      const cap = liveStock > 0 ? Math.min(wholesaleMinQty, liveStock) : wholesaleMinQty;
      setQuantity((q) => Math.max(cap, q));
    } else {
      setQuantity(1);
    }
  };

  const handleDirectAddToBag = (openDrawerAfter = false) => {
    if (!activeProduct) return;
    if (isOutOfStock) {
      showToast('This item is currently out of stock.');
      return;
    }
    const chosenVariant = formatVariantWithColor(
      selectedVariant || activeProduct.variants[0] || 'Standard',
      selectedColor
    );
    const bagUnitBDT =
      orderType === 'wholesale'
        ? wholesaleUnitPriceBDT
        : Math.max(100, retailHeroNetUnit || activeProduct.priceBDT);
    const bagUnitUSD = Math.max(1, Math.round(bagUnitBDT / 110));

    onAddToBag?.({
      productId: activeProduct.id,
      name:
        orderType === 'wholesale'
          ? `${activeProduct.name} [Wholesale]`
          : activeProduct.name,
      category: activeProduct.category,
      priceBDT: bagUnitBDT,
      priceUSD: bagUnitUSD,
      variant: chosenVariant,
      quantity,
      image: activeGalleryImg || activeProduct.image,
      artworkType: activeProduct.artworkType,
      orderType,
      landingPageSlug: livePage.slug,
    });

    if (!embeddedPreview) {
      void dispatchTrackingEvent({
        eventName: 'AddToCart',
        settings: state.trackingSettings,
        valueBDT: bagUnitBDT * quantity,
        currency: 'BDT',
        landingSlug: livePage.slug,
        itemIds: [activeProduct.id],
        override: adsOverride,
        onLog: logTrackingEvent,
      });
    }

    if (openDrawerAfter && onOpenCartDrawer) {
      onOpenCartDrawer();
    } else if (!onAddToBag) {
      scrollToOrderForm();
    }
  };

  const handleCheckoutInteraction = () => {
    if (embeddedPreview || hasTrackedCheckoutStart) return;
    setHasTrackedCheckoutStart(true);
    void dispatchTrackingEvent({
      eventName: 'InitiateCheckout',
      settings: state.trackingSettings,
      valueBDT: finalTotalBDT,
      currency: 'BDT',
      landingSlug: livePage.slug,
      itemIds: activeProduct ? [activeProduct.id] : [],
      override: adsOverride,
      onLog: logTrackingEvent,
    });
  };

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProduct) return;
    if (isOutOfStock) {
      setFormError('Selected product is currently out of stock.');
      return;
    }
    if (orderType === 'wholesale' && quantity < wholesaleMinQty && liveStock >= wholesaleMinQty) {
      setFormError(`Wholesale orders require a minimum of ${wholesaleMinQty} pieces.`);
      return;
    }
    if (!customerName.trim() || !mobileNumber.trim() || !fullAddress.trim()) {
      setFormError('Please enter your Full Name, Mobile Number, and Full Address.');
      return;
    }
    setFormError('');

    const utm = captureUtmParams();
    const variantDisplay =
      [selectedVariant, selectedColor].filter(Boolean).join(' · ') || 'Standard';

    const ord = createOrder({
      customerName: customerName.trim(),
      customerPhone: mobileNumber.trim(),
      address: `${fullAddress.trim()}, ${area}, ${district}`,
      district,
      thana: area,
      deliveryZoneName: isInsideDhaka ? 'Inside Dhaka' : 'Outside Dhaka',
      deliveryChargeBDT,
      discountBDT: totalDiscountBDT,
      codAmountBDT: finalTotalBDT,
      source: 'Landing Page',
      entryMode: 'landing_page',
      orderType,
      companyName: orderType === 'wholesale' ? companyName.trim() || undefined : undefined,
      courierNote: orderNotes.trim() || undefined,
      utmSource: utm.utmSource || livePage.utmSource,
      utmMedium: utm.utmMedium || livePage.utmMedium,
      utmCampaign: utm.utmCampaign || livePage.utmCampaign || livePage.slug,
      utmContent: utm.utmContent,
      utmTerm: utm.utmTerm,
      landingPageId: livePage.id,
      landingPageSlug: livePage.slug,
      items: [
        {
          productId: activeProduct.id,
          productName: activeProduct.name,
          variant: variantDisplay,
          quantity,
          unitPriceBDT: effectiveUnitPriceBDT,
          image: activeProduct.image,
        },
      ],
    });

    setPlacedOrderType(orderType);
    setPlacedOrderNo(ord.orderNumber);

    if (!embeddedPreview) {
      void dispatchTrackingEvent({
        eventName: 'AddPaymentInfo',
        settings: state.trackingSettings,
        valueBDT: finalTotalBDT,
        currency: 'BDT',
        landingSlug: livePage.slug,
        override: adsOverride,
        onLog: logTrackingEvent,
      });
      void dispatchTrackingEvent({
        eventName: 'Purchase',
        settings: state.trackingSettings,
        valueBDT: finalTotalBDT,
        currency: 'BDT',
        orderNumber: ord.orderNumber,
        phone: mobileNumber.trim(),
        landingSlug: livePage.slug,
        itemIds: [activeProduct.id],
        override: adsOverride,
        onLog: logTrackingEvent,
      });
    }
  };

  const scrollToOrderForm = () => {
    const el = document.getElementById(`lp-order-form-${livePage.id}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const renderSection = (key: LandingSectionKey) => {
    if (!isSectionEnabled(key)) return null;

    switch (key) {
      case 'promo_headline':
        return (
          <div
            key={key}
            className="rounded-xl px-4 py-2.5 text-center text-xs font-semibold text-white bg-gradient-to-r from-[#EA580C] via-[#F97316] to-[#C2410C] shadow-sm"
          >
            {livePage.promoHeadline ||
              'AS Luxury Collection · Premium Look, Perfect Fit · Nationwide COD Inspection'}
          </div>
        );

      case 'hero_banner':
        return (
          <section
            key={key}
            className="rounded-2xl overflow-hidden bg-[#141416] border border-orange-500/25 shadow-2xl"
          >
            {(activeGalleryImg || activeProduct?.image) && (
              <div className="relative h-80 sm:h-[420px] bg-black overflow-hidden">
                <img
                  src={activeGalleryImg || activeProduct?.image}
                  alt={livePage.headline}
                  className="w-full h-full object-cover opacity-90"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0C] via-black/45 to-transparent flex flex-col justify-between p-5 sm:p-8 text-white">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EA580C] text-white text-[10px] font-bold uppercase tracking-widest">
                      {livePage.categoryTag || activeProduct?.category || 'Luxury Edition'}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-bold tabular-nums border ${
                        isOutOfStock
                          ? 'bg-rose-950/90 border-rose-500 text-rose-200'
                          : liveStock <= 10
                            ? 'bg-amber-950/90 border-orange-400 text-orange-200'
                            : 'bg-black/75 border-white/20 text-emerald-300'
                      }`}
                    >
                      {isOutOfStock
                        ? 'Out of Stock'
                        : liveStock <= 10
                          ? `Only ${liveStock} Left`
                          : `In Stock · ${liveStock} pcs`}
                    </span>
                  </div>

                  <div>
                    <p className="text-[11px] uppercase tracking-[0.24em] font-semibold text-orange-400">
                      AS LUXURY COLLECTION · PREMIUM LOOK, PERFECT FIT
                    </p>
                    <h1 className="font-serif text-2xl sm:text-4xl font-semibold mt-1.5 leading-tight text-white">
                      {livePage.headline}
                    </h1>
                    <p className="text-xs sm:text-sm text-stone-300 mt-2 max-w-2xl leading-relaxed">
                      {livePage.subheadline}
                    </p>
                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        disabled={isOutOfStock}
                        onClick={scrollToOrderForm}
                        className="px-5 py-3 rounded-xl bg-[#EA580C] hover:bg-[#F97316] disabled:opacity-45 text-white text-xs sm:text-sm font-bold cursor-pointer min-h-[44px] shadow-lg transition-colors tabular-nums"
                      >
                        Express Order — ৳{retailHeroNetUnit.toLocaleString()}
                      </button>
                      {onAddToBag && (
                        <button
                          type="button"
                          disabled={isOutOfStock}
                          onClick={() => handleDirectAddToBag(true)}
                          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-orange-400/50 text-white text-xs sm:text-sm font-semibold cursor-pointer min-h-[44px] transition-colors disabled:opacity-45"
                        >
                          <ShoppingBag className="w-4 h-4 text-orange-400" /> Add to Bag &amp; Checkout
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>
        );

      case 'product_gallery':
        if (galleryImages.length <= 1) return null;
        return (
          <section key={key} className="bg-[#141416] rounded-2xl border border-white/10 p-4">
            <p className="text-[11px] uppercase tracking-wider text-orange-400 font-semibold mb-2.5">
              Atelier Gallery
            </p>
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {galleryImages.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setActiveGalleryImg(imgUrl)}
                  className={`w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                    activeGalleryImg === imgUrl
                      ? 'border-[#F97316]'
                      : 'border-white/10 opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={imgUrl} alt={`View ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </section>
        );

      case 'product_video': {
        const activeVideoUrl = (livePage.videoUrl || activeProduct?.videoUrl || '').trim();
        if (!activeVideoUrl) return null;
        return (
          <section key={key} className="bg-[#141416] rounded-2xl border border-white/10 p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-orange-400">
              <Play className="w-4 h-4" /> Craftsmanship Film
            </div>
            <div className="aspect-video rounded-xl overflow-hidden bg-black border border-white/10">
              <SmartVideoPlayer url={activeVideoUrl} title="Product showcase video" />
            </div>
          </section>
        );
      }

      case 'product_details':
        if (!activeProduct) return null;
        return (
          <section
            key={key}
            className="bg-[#141416] rounded-2xl border border-white/10 p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-widest text-orange-400 font-semibold">
                  {activeProduct.category} · SKU {activeProduct.sku} ·{' '}
                  <span className={liveStock > 0 ? 'text-emerald-400' : 'text-rose-400'}>
                    {liveStock > 0 ? `${liveStock} in stock` : 'Out of stock'}
                  </span>
                </p>
                <h2 className="font-serif text-xl sm:text-2xl font-semibold text-white mt-0.5">
                  {activeProduct.name}
                </h2>
              </div>
              <div className="text-right tabular-nums">
                <div className="flex items-baseline justify-end gap-2">
                  <span className="text-2xl font-extrabold text-orange-400">
                    ৳{effectiveUnitPriceBDT.toLocaleString()}
                  </span>
                  {compareAtPriceBDT > 0 && orderType === 'retail' && (
                    <span className="text-sm line-through text-stone-500">
                      ৳{compareAtPriceBDT.toLocaleString()}
                    </span>
                  )}
                </div>
                {catalogDiscountPct > 0 && orderType === 'retail' && (
                  <p className="text-[11px] font-bold text-emerald-400">
                    Save {catalogDiscountPct}% off catalog price
                  </p>
                )}
                {orderType === 'wholesale' && (
                  <p className="text-[11px] font-bold text-orange-300">
                    Wholesale Unit Rate ({wholesaleMinQty}+ pcs)
                  </p>
                )}
              </div>
            </div>

            <p className="text-sm text-stone-300 leading-relaxed">{activeProduct.description}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 text-xs text-stone-400 border-t border-white/10">
              <div>
                <span>Materials:</span>{' '}
                <strong className="text-stone-100">{activeProduct.materials}</strong>
              </div>
              <div>
                <span>Provenance:</span>{' '}
                <strong className="text-stone-100">{activeProduct.origin}</strong>
              </div>
            </div>
          </section>
        );

      case 'product_features': {
        const items = livePage.features?.length ? livePage.features : livePage.benefits;
        if (!items?.length) return null;
        return (
          <section
            key={key}
            className="bg-[#141416] rounded-2xl border border-white/10 p-5 sm:p-6 space-y-3"
          >
            <h3 className="text-sm font-bold text-white">Signature Tailoring &amp; Privileges</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {items.map((feat, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 p-3 rounded-xl bg-[#0B0B0C] border border-white/10 text-xs text-stone-200"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </section>
        );
      }

      case 'special_discount':
        if (
          !totalDiscountBDT &&
          !livePage.discountPercent &&
          !livePage.discountAmountBDT &&
          !wholesaleAllowed
        ) {
          return null;
        }
        return (
          <section
            key={key}
            className="rounded-2xl p-4 sm:p-5 bg-gradient-to-r from-[#EA580C]/20 via-[#141416] to-[#EA580C]/15 border border-orange-500/40 flex flex-wrap items-center justify-between gap-3"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-orange-400">
                {orderType === 'wholesale' ? 'Showroom Wholesale Tier' : 'Campaign Privilege'}
              </p>
              <p className="text-sm font-semibold text-white mt-0.5">
                {orderType === 'wholesale'
                  ? `${wholesaleDiscountPct}% Boutique Bulk Savings on ${wholesaleMinQty}+ Pieces`
                  : `${livePage.discountPercent ? `${livePage.discountPercent}% Campaign Off` : 'Special Atelier Offer'}${
                      livePage.discountAmountBDT
                        ? ` + ৳${livePage.discountAmountBDT.toLocaleString()} Instant Off`
                        : ''
                    }`}
              </p>
            </div>
            <span className="text-sm font-extrabold text-orange-300 tabular-nums">
              {orderType === 'wholesale'
                ? `৳${wholesaleUnitPriceBDT.toLocaleString()} / pc`
                : `Save ৳${totalDiscountBDT.toLocaleString()} at Checkout`}
            </span>
          </section>
        );

      case 'countdown_timer':
        if (!countdown) return null;
        return (
          <section
            key={key}
            className="rounded-2xl bg-[#141416] border border-orange-500/30 text-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-[#F97316] shrink-0" />
              <div>
                <p className="text-xs font-bold">Limited Atelier Allocation Window</p>
                <p className="text-[11px] text-stone-400">Priority COD dispatch guarantee</p>
              </div>
            </div>
            <div className="flex items-center gap-2 tabular-nums text-center">
              {[
                ['Days', countdown.d],
                ['Hrs', countdown.h],
                ['Min', countdown.m],
                ['Sec', countdown.s],
              ].map(([lbl, val]) => (
                <div
                  key={String(lbl)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0B0B0C] border border-orange-500/30 min-w-[48px]"
                >
                  <p className="text-base font-extrabold leading-none text-orange-400">
                    {String(val).padStart(2, '0')}
                  </p>
                  <p className="text-[10px] text-stone-400 mt-1">{lbl}</p>
                </div>
              ))}
            </div>
          </section>
        );

      case 'variant_selection':
        if (!activeProduct) return null;
        return (
          <section
            key={key}
            className="bg-[#141416] rounded-2xl border border-white/10 p-5 space-y-4"
          >
            {wholesaleAllowed && (
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
                <div>
                  <p className="text-xs font-bold text-white">Order Type</p>
                  <p className="text-[11px] text-stone-400">
                    Switch between single retail or wholesale boutique bulk
                  </p>
                </div>
                <div className="inline-flex p-1 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs">
                  <button
                    type="button"
                    onClick={() => handleModeSwitch('retail')}
                    className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition-colors ${
                      orderType === 'retail'
                        ? 'bg-[#EA580C] text-white'
                        : 'text-stone-400 hover:text-white'
                    }`}
                  >
                    Online Retail
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeSwitch('wholesale')}
                    className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition-colors ${
                      orderType === 'wholesale'
                        ? 'bg-[#EA580C] text-white'
                        : 'text-stone-400 hover:text-white'
                    }`}
                  >
                    Wholesale ({wholesaleMinQty}+ pcs)
                  </button>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-stone-200 mb-2">
                Select {activeProduct.variantLabel || 'Size / Edition'}
              </label>
              <div className="flex flex-wrap gap-2">
                {activeProduct.variants.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setSelectedVariant(v)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer min-h-[40px] transition-colors ${
                      selectedVariant === v
                        ? 'border-[#EA580C] bg-[#EA580C] text-white'
                        : 'border-white/15 bg-[#0B0B0C] text-stone-300 hover:border-orange-500/60'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            {activeProduct.colors && activeProduct.colors.length > 0 && (
              <div>
                <label className="block text-xs font-bold text-stone-200 mb-2">
                  Finish / Color:{' '}
                  <span className="font-semibold text-orange-400">{selectedColor}</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {activeProduct.colors.map((c) => {
                    const active = selectedColor === c;
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setSelectedColor(c)}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer min-h-[40px] transition-colors ${
                          active
                            ? 'border-[#EA580C] bg-[#EA580C] text-white'
                            : 'border-white/15 bg-[#0B0B0C] text-stone-300 hover:border-orange-500/60'
                        }`}
                      >
                        <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 14 14">
                          <circle
                            cx="7"
                            cy="7"
                            r="6"
                            fill={getColorHex(c)}
                            stroke={active ? '#FFFFFF' : 'rgba(255,255,255,0.35)'}
                            strokeWidth="1"
                          />
                        </svg>
                        <span>{c}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {onAddToBag && (
              <div className="pt-2 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={() => handleDirectAddToBag(false)}
                  className="flex-1 min-w-[160px] py-3 px-4 rounded-xl border border-orange-500 text-orange-400 hover:bg-orange-500/10 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer min-h-[44px] disabled:opacity-45"
                >
                  <ShoppingBag className="w-4 h-4" /> Add to Bag ({quantity} pcs)
                </button>
                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={scrollToOrderForm}
                  className="flex-1 min-w-[160px] py-3 px-4 rounded-xl bg-[#EA580C] hover:bg-[#F97316] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer min-h-[44px] disabled:opacity-45"
                >
                  <ShoppingCart className="w-4 h-4" /> Direct COD Order
                </button>
              </div>
            )}
          </section>
        );

      case 'customer_reviews':
        if (!livePage.reviews?.length) return null;
        return (
          <section
            key={key}
            className="bg-[#141416] rounded-2xl border border-white/10 p-5 sm:p-6 space-y-3"
          >
            <h3 className="text-sm font-bold text-white">Verified Client Reviews</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {livePage.reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-4 rounded-xl bg-[#0B0B0C] border border-white/10 space-y-2 text-xs"
                >
                  <div className="flex items-center gap-1 text-[#F97316]">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </div>
                  <p className="text-stone-300 leading-relaxed">“{rev.comment}”</p>
                  <p className="text-[11px] font-semibold text-stone-400">
                    {rev.author} · {rev.city}
                  </p>
                </div>
              ))}
            </div>
          </section>
        );

      case 'faq':
        if (!livePage.faqs?.length) return null;
        return (
          <section
            key={key}
            className="bg-[#141416] rounded-2xl border border-white/10 p-5 sm:p-6 space-y-2.5"
          >
            <h3 className="text-sm font-bold text-white mb-1">Frequently Asked Questions</h3>
            {livePage.faqs.map((faq) => {
              const open = openFaqId === faq.id;
              return (
                <div key={faq.id} className="rounded-xl border border-white/10 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(open ? null : faq.id)}
                    className="w-full px-4 py-3 text-left flex items-center justify-between text-xs font-bold text-white bg-[#0B0B0C] cursor-pointer"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-orange-400 transition-transform ${
                        open ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {open && (
                    <div className="px-4 py-3 text-xs text-stone-300 bg-[#141416] border-t border-white/10">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        );

      case 'delivery_info':
        return (
          <section
            key={key}
            className="bg-[#141416] rounded-2xl border border-white/10 p-5 flex items-start gap-3"
          >
            <Truck className="w-5 h-5 text-[#F97316] shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <p className="font-bold text-white">Insured Delivery &amp; Seal Inspection</p>
              <p className="text-stone-300 leading-relaxed">{livePage.deliveryInfo}</p>
            </div>
          </section>
        );

      case 'order_form':
        return (
          <section key={key} id={`lp-order-form-${livePage.id}`}>
            {placedOrderNo ? (
              <div className="bg-[#141416] border border-emerald-500/40 rounded-2xl p-7 text-center space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
                <p className="text-[11px] uppercase tracking-widest text-orange-400 font-bold">
                  {placedOrderType === 'wholesale' ? 'Wholesale Order Logged' : 'Online Retail Order'}
                </p>
                <h2 className="font-serif text-2xl font-bold text-white">
                  Order #{placedOrderNo} Confirmed!
                </h2>
                <p className="text-xs text-stone-300 max-w-md mx-auto">
                  Your order has been synced directly with AS Luxury Collection Order Management &amp;
                  courier queue.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setPlacedOrderNo(null)}
                    className="px-4 py-2.5 rounded-xl bg-[#EA580C] text-white text-xs font-semibold cursor-pointer"
                  >
                    Place Another Order
                  </button>
                  {onVisitMainWebsite && !embeddedPreview && (
                    <button
                      type="button"
                      onClick={onVisitMainWebsite}
                      className="px-4 py-2.5 rounded-xl border border-white/20 text-white text-xs font-semibold cursor-pointer"
                    >
                      Visit Main Website
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <form
                onSubmit={handlePlaceOrder}
                onFocus={handleCheckoutInteraction}
                className="bg-[#141416] rounded-2xl border border-orange-500/35 p-5 sm:p-7 shadow-xl space-y-4 text-white"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-2xl font-semibold text-white">
                      {orderType === 'wholesale'
                        ? 'Wholesale Bulk Order Form'
                        : 'Express COD Order Form'}
                    </h2>
                    <p className="text-xs text-stone-400 mt-0.5">
                      Inspect your parcel on arrival — pay only after verifying quality.
                    </p>
                  </div>

                  {wholesaleAllowed && (
                    <div className="inline-flex p-1 rounded-xl bg-[#0B0B0C] border border-white/15 text-xs">
                      <button
                        type="button"
                        onClick={() => handleModeSwitch('retail')}
                        className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                          orderType === 'retail'
                            ? 'bg-[#EA580C] text-white'
                            : 'text-stone-400 hover:text-white'
                        }`}
                      >
                        Retail
                      </button>
                      <button
                        type="button"
                        onClick={() => handleModeSwitch('wholesale')}
                        className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                          orderType === 'wholesale'
                            ? 'bg-[#EA580C] text-white'
                            : 'text-stone-400 hover:text-white'
                        }`}
                      >
                        Wholesale
                      </button>
                    </div>
                  )}
                </div>

                {/* Product, Size, Color, Quantity */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-stone-200 mb-1">
                      Product (Live Stock Synced) *
                    </label>
                    <select
                      value={selectedProductId}
                      onChange={(e) => {
                        const p = state.products.find((x) => x.id === e.target.value);
                        setSelectedProductId(e.target.value);
                        setSelectedVariant(p?.variants[0] || 'Standard');
                        setSelectedColor(p?.colors?.[0] || '');
                      }}
                      className="w-full px-3 py-2.5 rounded-xl border border-white/15 bg-[#0B0B0C] text-white text-xs font-semibold min-h-[42px]"
                    >
                      {state.products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} — ৳{p.priceBDT.toLocaleString()} ({p.stock} pcs)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-200 mb-1">
                      Quantity {orderType === 'wholesale' ? `(Min ${wholesaleMinQty} pcs)` : '*'}
                    </label>
                    <div className="flex items-center border border-white/15 rounded-xl bg-[#0B0B0C] min-h-[42px]">
                      <button
                        type="button"
                        onClick={() => {
                          const minQ = orderType === 'wholesale' ? wholesaleMinQty : 1;
                          setQuantity((q) => Math.max(minQ, q - 1));
                        }}
                        className="px-4 py-2 font-bold text-orange-400 cursor-pointer"
                      >
                        −
                      </button>
                      <span className="flex-1 text-center text-xs font-bold tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const maxQ =
                            orderType === 'wholesale'
                              ? Math.max(50, liveStock)
                              : Math.max(1, liveStock || 20);
                          setQuantity((q) => Math.min(maxQ, q + 1));
                        }}
                        className="px-4 py-2 font-bold text-orange-400 cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-200 mb-1">
                      {activeProduct?.variantLabel || 'Size'}
                    </label>
                    <select
                      value={selectedVariant}
                      onChange={(e) => setSelectedVariant(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-white/15 bg-[#0B0B0C] text-white text-xs min-h-[42px]"
                    >
                      {(activeProduct?.variants.length
                        ? activeProduct.variants
                        : ['Standard']
                      ).map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-200 mb-1">
                      Color / Finish
                    </label>
                    {activeProduct?.colors?.length ? (
                      <select
                        value={selectedColor}
                        onChange={(e) => setSelectedColor(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-white/15 bg-[#0B0B0C] text-white text-xs min-h-[42px]"
                      >
                        {activeProduct.colors.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={selectedColor}
                        onChange={(e) => setSelectedColor(e.target.value)}
                        placeholder="Default Atelier Finish"
                        className="w-full px-3 py-2.5 rounded-xl border border-white/15 bg-[#0B0B0C] text-white text-xs min-h-[42px]"
                      />
                    )}
                  </div>
                </div>

                {orderType === 'wholesale' && (
                  <div>
                    <label className="block text-xs font-bold text-orange-300 mb-1">
                      Boutique / Showroom / Business Name (Wholesale)
                    </label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-orange-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="e.g. Royal Menswear House, Sylhet"
                        className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-orange-500/40 bg-[#0B0B0C] text-white text-xs min-h-[42px]"
                      />
                    </div>
                  </div>
                )}

                {/* Customer Name & Mobile */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-stone-200 mb-1">
                      Customer Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#0B0B0C] text-white text-xs min-h-[42px]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-200 mb-1">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={mobileNumber}
                      onChange={(e) => setMobileNumber(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#0B0B0C] text-white text-xs font-mono min-h-[42px]"
                    />
                  </div>
                </div>

                {/* District & Area */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-stone-200 mb-1">
                      District *
                    </label>
                    <select
                      value={district}
                      onChange={(e) => {
                        const nextDist = e.target.value;
                        setDistrict(nextDist);
                        const match = BANGLADESH_DIVISIONS.find((d) =>
                          d.districts.includes(nextDist)
                        );
                        if (match?.thanas[0]) setArea(match.thanas[0]);
                      }}
                      className="w-full px-3 py-2.5 rounded-xl border border-white/15 bg-[#0B0B0C] text-white text-xs min-h-[42px]"
                    >
                      {ALL_DISTRICTS.map((dist) => (
                        <option key={dist} value={dist}>
                          {dist}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-200 mb-1">
                      Area / Thana *
                    </label>
                    <input
                      type="text"
                      list={`lp-areas-${livePage.id}`}
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      placeholder="e.g. Banani, Uttara, Panchlaish"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#0B0B0C] text-white text-xs min-h-[42px]"
                    />
                    <datalist id={`lp-areas-${livePage.id}`}>
                      {divisionAreas.map((th) => (
                        <option key={th} value={th} />
                      ))}
                    </datalist>
                  </div>
                </div>

                {/* Full Address */}
                <div>
                  <label className="block text-xs font-bold text-stone-200 mb-1">
                    Full Address *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullAddress}
                    onChange={(e) => setFullAddress(e.target.value)}
                    placeholder="House / Flat, Road No., Landmark"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#0B0B0C] text-white text-xs min-h-[42px]"
                  />
                </div>

                {/* Order Notes */}
                <div>
                  <label className="block text-xs font-bold text-stone-200 mb-1">
                    Order Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder="Preferred delivery time, bulk size breakdown, or sizing note..."
                    className="w-full px-3.5 py-2 rounded-xl border border-white/15 bg-[#0B0B0C] text-white text-xs"
                  />
                </div>

                {/* Automatic Order Summary Calculation */}
                <div className="p-4 rounded-xl bg-[#0B0B0C] border border-orange-500/30 space-y-1.5 text-xs">
                  <div className="flex justify-between text-stone-300">
                    <span>
                      {orderType === 'wholesale' ? 'Wholesale Subtotal' : 'Retail Subtotal'} (
                      {quantity} × ৳{effectiveUnitPriceBDT.toLocaleString()})
                    </span>
                    <span className="font-semibold tabular-nums">
                      ৳{subtotalBDT.toLocaleString()}
                    </span>
                  </div>
                  {totalDiscountBDT > 0 && (
                    <div className="flex justify-between text-emerald-400">
                      <span>Campaign Discount</span>
                      <span className="font-semibold tabular-nums">
                        −৳{totalDiscountBDT.toLocaleString()}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-stone-300">
                    <span>Delivery ({isInsideDhaka ? 'Inside Dhaka' : 'Outside Dhaka'})</span>
                    <span className="font-semibold tabular-nums">
                      {deliveryChargeBDT === 0
                        ? 'Complimentary'
                        : `৳${deliveryChargeBDT.toLocaleString()}`}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm font-extrabold text-orange-400 pt-2 border-t border-white/10">
                    <span>Total COD Payable</span>
                    <span className="tabular-nums">৳{finalTotalBDT.toLocaleString()}</span>
                  </div>
                </div>

                {formError && (
                  <p className="text-xs font-semibold text-rose-300 bg-rose-950/60 border border-rose-500/40 px-3 py-2 rounded-lg">
                    {formError}
                  </p>
                )}

                <div className="flex flex-col sm:flex-row gap-2.5">
                  {onAddToBag && (
                    <button
                      type="button"
                      disabled={isOutOfStock}
                      onClick={() => handleDirectAddToBag(true)}
                      className="sm:w-1/3 py-3.5 rounded-xl border border-orange-500 text-orange-400 hover:bg-orange-500/10 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer min-h-[46px] disabled:opacity-45"
                    >
                      <ShoppingBag className="w-4 h-4" /> Add to Bag
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={isOutOfStock}
                    className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#F97316] hover:brightness-110 text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer min-h-[46px] shadow-lg disabled:opacity-45"
                  >
                    <PackageCheck className="w-4 h-4" />
                    {isOutOfStock
                      ? 'Out of Stock'
                      : `Confirm ${orderType === 'wholesale' ? 'Wholesale' : 'Retail'} Order — ৳${finalTotalBDT.toLocaleString()}`}
                  </button>
                </div>
              </form>
            )}
          </section>
        );

      case 'whatsapp_button':
        return (
          <section key={key} className="flex justify-center">
            <a
              href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
                `Assalamu alaikum! I want to inquire/order from "${livePage.headline}" (${activeProduct?.name || ''} · ${orderType.toUpperCase()}).`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                if (!embeddedPreview) {
                  void dispatchTrackingEvent({
                    eventName: 'Contact',
                    settings: state.trackingSettings,
                    landingSlug: livePage.slug,
                    override: adsOverride,
                    onLog: logTrackingEvent,
                  });
                }
              }}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm min-h-[44px]"
            >
              <MessageCircle className="w-4 h-4" /> Chat or Order via WhatsApp Concierge
            </a>
          </section>
        );

      case 'related_products': {
        const relatedIds = livePage.relatedProductIds?.length
          ? livePage.relatedProductIds
          : state.products.filter((p) => p.id !== activeProduct?.id).slice(0, 3).map((p) => p.id);
        const relatedItems = state.products.filter(
          (p) => relatedIds.includes(p.id) && p.id !== activeProduct?.id
        );
        if (!relatedItems.length) return null;
        return (
          <section
            key={key}
            className="bg-[#141416] rounded-2xl border border-white/10 p-5 sm:p-6 space-y-3"
          >
            <h3 className="text-sm font-bold text-white">Complementary Atelier Pieces</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {relatedItems.map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => {
                    setSelectedProductId(rel.id);
                    setSelectedVariant(rel.variants[0] || 'Standard');
                    setSelectedColor(rel.colors?.[0] || '');
                    setActiveGalleryImg(rel.image || '');
                    scrollToOrderForm();
                  }}
                  className="text-left rounded-xl border border-white/10 overflow-hidden hover:border-orange-500 cursor-pointer bg-[#0B0B0C] transition-colors"
                >
                  <img src={rel.image} alt={rel.name} className="w-full h-28 object-cover" />
                  <div className="p-3">
                    <p className="text-xs font-bold text-white truncate">{rel.name}</p>
                    <p className="text-xs text-orange-400 font-semibold mt-0.5 tabular-nums">
                      ৳{rel.priceBDT.toLocaleString()} · {rel.stock} pcs
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        );
      }

      case 'footer':
        return (
          <footer
            key={key}
            className="bg-[#141416] border border-white/10 text-stone-300 rounded-2xl p-6 text-xs space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-serif text-base font-semibold text-white">
                  AS LUXURY COLLECTION
                </p>
                <p className="text-[11px] text-orange-400 font-semibold">
                  Premium Look, Perfect Fit
                </p>
                <p className="text-[11px] text-stone-400 mt-1">
                  {state.shopSettings.address} · {state.shopSettings.supportPhone}
                </p>
              </div>
              {socialLandingLinks.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {socialLandingLinks.map((soc) => (
                    <a
                      key={soc.id}
                      href={soc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 rounded-lg bg-[#0B0B0C] border border-white/10 hover:border-orange-500 text-white text-[11px] font-medium"
                    >
                      {soc.label}
                    </a>
                  ))}
                </div>
              )}
            </div>
            <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-400">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-orange-400" />
                {state.shopSettings.policies.returnPolicy}
              </span>
              <span className="font-mono text-orange-400">/lp/{livePage.slug}</span>
            </div>
          </footer>
        );

      default:
        return null;
    }
  };

  return (
    <div
      className={`${
        embeddedPreview
          ? previewDevice === 'mobile'
            ? 'max-w-[390px] mx-auto border-[6px] border-stone-900 rounded-[28px] overflow-hidden shadow-2xl bg-[#0B0B0C]'
            : 'w-full border border-orange-500/20 rounded-2xl overflow-hidden shadow-md bg-[#0B0B0C]'
          : 'min-h-screen bg-[#0B0B0C] pb-20 sm:pb-6'
      } text-white`}
    >
      {!embeddedPreview && (
        <header className="bg-[#0B0B0C]/95 backdrop-blur-md border-b border-orange-500/25 px-4 sm:px-6 h-14 flex items-center justify-between gap-3 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onVisitMainWebsite || onBackToPortal}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-300 hover:text-orange-400 cursor-pointer shrink-0"
            >
              <Globe className="w-3.5 h-3.5 text-orange-400" />
              <span className="hidden sm:inline">Main Website</span>
            </button>
            <span className="text-stone-600 hidden sm:inline">/</span>
            <div className="min-w-0">
              <p className="font-serif text-sm font-semibold tracking-wider text-white truncate">
                AS LUXURY COLLECTION
              </p>
              <p className="text-[10px] text-orange-400 tracking-wide truncate hidden sm:block">
                Premium Look, Perfect Fit
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isPublicCustomerView && onOpenAdLaunch && (
              <button
                type="button"
                onClick={() => onOpenAdLaunch(livePage)}
                title="Run Facebook, TikTok & YouTube Ads directly from this landing page"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#EA580C]/20 border border-[#EA580C]/50 text-[11px] font-bold text-orange-300 hover:bg-[#EA580C] hover:text-white cursor-pointer transition-colors"
              >
                <Megaphone className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Run Ad</span>
              </button>
            )}
            {!isPublicCustomerView && (
              <button
                type="button"
                onClick={onBackToPortal}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#141416] border border-white/15 text-[11px] font-semibold text-stone-200 hover:text-orange-400 cursor-pointer"
              >
                <ArrowLeft className="w-3 h-3" /> Dashboard
              </button>
            )}

            {onOpenCartDrawer && (
              <button
                type="button"
                onClick={onOpenCartDrawer}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EA580C] hover:bg-[#F97316] text-white text-xs font-bold cursor-pointer tabular-nums"
              >
                <ShoppingBag className="w-3.5 h-3.5" /> Bag ({cartCount})
              </button>
            )}
          </div>
        </header>
      )}

      {livePage.status === 'scheduled' && livePage.scheduledAt && !embeddedPreview && (
        <div className="bg-orange-950/70 border-b border-orange-500/40 px-4 py-2 text-center text-xs text-orange-200 flex items-center justify-center gap-2">
          <CalendarClock className="w-3.5 h-3.5" />
          Scheduled Campaign Preview · Goes live {new Date(livePage.scheduledAt).toLocaleString()}
        </div>
      )}

      <div
        className={`mx-auto ${
          embeddedPreview && previewDevice === 'mobile'
            ? 'px-3 py-4 space-y-4'
            : 'max-w-3xl px-4 py-6 sm:py-8 space-y-5'
        }`}
      >
        {sectionsOrder.map((sec) => renderSection(sec))}
      </div>

      {/* Compact Sticky Mobile Action Bar */}
      {!embeddedPreview && activeProduct && !placedOrderNo && (
        <div className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-[#0B0B0C]/95 backdrop-blur-md border-t border-orange-500/35 px-3 py-2.5 flex items-center justify-between gap-2">
          <div className="min-w-0 tabular-nums">
            <p className="text-[10px] text-orange-400 font-bold uppercase truncate">
              {orderType === 'wholesale' ? 'Wholesale Rate' : 'Campaign Price'}
            </p>
            <p className="text-sm font-extrabold text-white">
              ৳{(orderType === 'wholesale' ? wholesaleUnitPriceBDT : retailHeroNetUnit).toLocaleString()}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onAddToBag && (
              <button
                type="button"
                disabled={isOutOfStock}
                onClick={() => handleDirectAddToBag(true)}
                className="px-3 py-2 rounded-lg border border-orange-500 text-orange-400 text-xs font-bold flex items-center gap-1 min-h-[40px]"
              >
                <Layers className="w-3.5 h-3.5" /> Bag
              </button>
            )}
            <button
              type="button"
              disabled={isOutOfStock}
              onClick={scrollToOrderForm}
              className="px-4 py-2 rounded-lg bg-[#EA580C] text-white text-xs font-bold min-h-[40px]"
            >
              Order Now
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
