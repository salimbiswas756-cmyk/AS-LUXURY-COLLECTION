import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Heart, Megaphone, Search, Sparkles, X } from 'lucide-react';
import { CartItem, Currency, OrderRecord, Product, ProductCategory } from './types';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { AtelierStory } from './components/AtelierStory';
import { CartDrawer } from './components/CartDrawer';
import { OrdersModal } from './components/OrdersModal';
import { Footer } from './components/Footer';
import { formatVariantWithColor } from './utils/colors';
import { PolicyContentRenderer } from './components/portal/WebsitePolicyManagerView';
import { LiveLandingPageView } from './components/portal/LiveLandingPageView';
import { SocialIconGlyph } from './components/portal/SocialIconGlyph';
import { SmartVideoPlayer } from './components/SmartVideoPlayer';
import {
  AdLaunchModal,
  AdLaunchTarget,
  AdPlatformId,
} from './components/portal/AdLaunchModal';
import {
  captureUtmParams,
  dispatchTrackingEvent,
  getCookieConsentState,
  getOrCreateVisitorId,
  injectConfiguredPixels,
  setCookieConsentState,
} from './utils/trackingClient';

import { PortalProvider, usePortalStore } from './portal/usePortalStore';
import {
  CourierStatus,
  LandingPage,
  OrderStatus,
  PolicyPageItem,
  PortalPageId,
  ViewMode,
} from './portal/types';
import { PortalLayout } from './components/portal/PortalLayout';
import { DashboardView } from './components/portal/DashboardView';
import {
  CreateOrderView,
  ExportOrdersView,
  OrdersListView,
  OrderSettingsView,
  PreOrdersView,
  ReturnOrdersView,
} from './components/portal/OrdersViews';
import { ProductsListView } from './components/portal/ProductsViews';
import {
  AreaMapView,
  CourierReportView,
  CustomerReportView,
  ModeratorReportView,
  OverviewAnalyticsView,
  ProductReportView,
  SalesTrendView,
  SourceCampaignView,
  StockReportView,
} from './components/portal/AnalyticsViews';
import {
  CourierIntegrationsView,
  DeliveryChargeView,
  LandingPageBuilderView,
  ShopDomainView,
  SmsCreditsView,
  SmsNotificationsView,
  SocialLinksView,
  TrackingView,
  WebsiteCustomizationView,
  WebsitePolicyView,
} from './components/portal/WebsiteAndShopViews';
import {
  BillingView,
  CustomersView,
  HelpSupportView,
  InboxView,
  ModeratorsView,
  ShopSettingsView,
} from './components/portal/OperationsViews';

const REMOVED_LEGACY_CATEGORIES = new Set([
  'Leather Goods',
  'Timepieces',
  'Fragrance',
  'Jewelry',
]);

function extractLandingSlugFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const pathMatch = window.location.pathname.match(/^\/lp\/([a-z0-9-]+)\/?$/i);
  if (pathMatch?.[1]) return pathMatch[1].toLowerCase();
  const params = new URLSearchParams(window.location.search);
  const querySlug = params.get('lp')?.trim();
  return querySlug ? querySlug.toLowerCase() : null;
}

function getCategoryTabStyle(category: string, active: boolean): string {
  const key = category.toLowerCase();
  if (key === 'all') {
    return active
      ? 'bg-[#171513] text-[#F3D179] border border-[#171513]'
      : 'bg-[#F3EEE6] text-[#4A453E] border border-[#E5DDD0] hover:border-[#171513] hover:text-[#171513]';
  }
  if (key.includes('blazer')) {
    return active
      ? 'bg-[#1E3A8A] text-white border border-[#1E3A8A]'
      : 'bg-[#EEF3FB] text-[#1E3A8A] border border-[#C7D7F2] hover:border-[#1E3A8A]';
  }
  if (key.includes('panjabi')) {
    return active
      ? 'bg-[#0B4F46] text-white border border-[#0B4F46]'
      : 'bg-[#EDF6F3] text-[#0B4F46] border border-[#BFE0D4] hover:border-[#0B4F46]';
  }
  if (key.includes('prince')) {
    return active
      ? 'bg-[#881337] text-white border border-[#881337]'
      : 'bg-[#FBF0F2] text-[#881337] border border-[#EDC9D1] hover:border-[#881337]';
  }
  return active
    ? 'bg-[#92400E] text-white border border-[#92400E]'
    : 'bg-[#FDF6E7] text-[#92400E] border border-[#EED9AC] hover:border-[#92400E]';
}

type SortOption = 'featured' | 'price-asc' | 'price-desc';

interface StorefrontViewProps {
  onBackToPortal: () => void;
  onOpenLandingPage: (lp: LandingPage) => void;
  onOpenAdLaunch?: (target?: AdLaunchTarget, platform?: AdPlatformId) => void;
  currency: Currency;
  onChangeCurrency: (c: Currency) => void;
  cart: CartItem[];
  onAddCartItem: (item: CartItem) => void;
  onOpenCart: () => void;
  onOpenOrders: () => void;
}

const StorefrontView: React.FC<StorefrontViewProps> = ({
  onBackToPortal,
  onOpenLandingPage,
  onOpenAdLaunch,
  currency,
  onChangeCurrency,
  cart,
  onAddCartItem,
  onOpenCart,
  onOpenOrders,
}) => {
  const { state, logTrackingEvent, recordVisitorSession } = usePortalStore();

  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('as_luxury_wishlist');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [activeCategory, setActiveCategory] = useState<ProductCategory>('All');
  const [newArrivalsOnly, setNewArrivalsOnly] = useState(false);
  const [flashSaleOnly, setFlashSaleOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [activePolicy, setActivePolicy] = useState<PolicyPageItem | null>(null);
  const [policyLang, setPolicyLang] = useState<'en' | 'bn'>('en');
  const [cookieConsent, setCookieConsent] = useState<'granted' | 'declined' | 'unset'>(() =>
    getCookieConsentState()
  );

  useEffect(() => {
    localStorage.setItem('as_luxury_wishlist', JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    injectConfiguredPixels(state.trackingSettings);
    const utm = captureUtmParams();
    const visitorId = getOrCreateVisitorId();
    recordVisitorSession({
      visitorId,
      utmSource: utm.utmSource,
      utmMedium: utm.utmMedium,
      utmCampaign: utm.utmCampaign,
      utmContent: utm.utmContent,
      utmTerm: utm.utmTerm,
    });
    void dispatchTrackingEvent({
      eventName: 'PageView',
      settings: state.trackingSettings,
      onLog: logTrackingEvent,
    });
    // Track initial storefront PageView once on entry
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) return;
    const timer = window.setTimeout(() => {
      void dispatchTrackingEvent({
        eventName: 'Search',
        settings: state.trackingSettings,
        searchTerm: trimmed,
        onLog: logTrackingEvent,
      });
    }, 650);
    return () => window.clearTimeout(timer);
  }, [searchQuery, state.trackingSettings, logTrackingEvent]);

  const totalBagCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const storefrontCategories = useMemo<ProductCategory[]>(() => {
    const productCatSet = new Set(state.products.map((p) => p.category).filter(Boolean));
    const ordered = [
      ...state.categories.map((c) => c.name),
      ...Array.from(productCatSet),
    ].filter((name) => {
      if (!name || name === 'All') return false;
      if (REMOVED_LEGACY_CATEGORIES.has(name) && !productCatSet.has(name)) return false;
      return true;
    });
    return ['All', ...Array.from(new Set(ordered))];
  }, [state.categories, state.products]);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = state.products.filter((product) => {
      if (activeCategory !== 'All' && product.category !== activeCategory) return false;
      if (newArrivalsOnly && !product.isNewArrival) return false;
      if (flashSaleOnly && !(product.compareAtPriceBDT && product.compareAtPriceBDT > product.priceBDT)) {
        return false;
      }
      if (savedOnly && !wishlist.includes(product.id)) return false;
      if (query) {
        const matches =
          product.name.toLowerCase().includes(query) ||
          product.category.toLowerCase().includes(query) ||
          product.materials.toLowerCase().includes(query) ||
          product.shortDescription.toLowerCase().includes(query);
        if (!matches) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.priceBDT - b.priceBDT);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.priceBDT - a.priceBDT);
    }
    return list;
  }, [state.products, activeCategory, newArrivalsOnly, flashSaleOnly, savedOnly, searchQuery, sortBy, wishlist]);

  const handleNavigateSection = (sectionId: string, filterNewOnly = false) => {
    if (sectionId === 'collection') {
      setNewArrivalsOnly(filterNewOnly);
      setFlashSaleOnly(false);
      if (filterNewOnly) {
        setActiveCategory('All');
        setSavedOnly(false);
      }
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSelectProduct = (product: Product) => {
    setSelectedProduct(product);
    void dispatchTrackingEvent({
      eventName: 'ViewContent',
      settings: state.trackingSettings,
      valueBDT: product.priceBDT,
      itemIds: [product.id],
      onLog: logTrackingEvent,
    });
  };

  const handleOpenCartDrawer = () => {
    onOpenCart();
  };

  const handleToggleWishlist = (productId: string) => {
    setWishlist((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const handleAddToCart = (product: Product, variant: string, quantity: number) => {
    onAddCartItem({
      productId: product.id,
      name: product.name,
      category: product.category,
      priceBDT: product.priceBDT,
      priceUSD: product.priceUSD,
      variant,
      quantity,
      image: product.image,
      artworkType: product.artworkType,
      orderType: 'retail',
    });
    setToastMessage(`Added ${product.name} (${variant}) to your bag.`);
  };

  const handleQuickAdd = (product: Product) => {
    const defaultVariant = product.variants[0] ?? 'Standard';
    const defaultColor = product.colors?.[0];
    handleAddToCart(product, formatVariantWithColor(defaultVariant, defaultColor), 1);
  };

  const publishedLandings = useMemo(
    () => state.landingPages.filter((lp) => lp.status === 'published'),
    [state.landingPages]
  );

  const handleFooterCategorySelect = (category: ProductCategory) => {
    setActiveCategory(category);
    setNewArrivalsOnly(false);
    setFlashSaleOnly(false);
    setSavedOnly(false);
    const el = document.getElementById('collection');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleFooterFlashSale = () => {
    setActiveCategory('All');
    setNewArrivalsOnly(false);
    setSavedOnly(false);
    setFlashSaleOnly(true);
    const el = document.getElementById('collection');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const widgets = state.shopSettings.socialWidgets;
  const whatsappClean = (widgets?.floatingWhatsappNumber || '').replace(/[^\d]/g, '');

  return (
    <div className="min-h-screen flex flex-col bg-[#FCF9F4] text-[#171513]">
      <Navbar
        cartCount={totalBagCount}
        onOpenCart={handleOpenCartDrawer}
        onOpenOrders={onOpenOrders}
        onNavigateSection={handleNavigateSection}
        onOpenPortal={onBackToPortal}
        onOpenAdLaunch={onOpenAdLaunch ? () => onOpenAdLaunch({ type: 'website' }) : undefined}
        announcementText={state.websiteSettings.announcementText}
        socialLinks={state.shopSettings.socialLinksList}
      />

      <main className="flex-1">
        <Hero
          onExplore={() => handleNavigateSection('collection', false)}
          onReadCraft={() => handleNavigateSection('atelier')}
          onSelectCategory={handleFooterCategorySelect}
          heroTitle={state.websiteSettings.heroTitle}
          heroSubtitle={state.websiteSettings.heroSubtitle}
          heroMediaType={state.websiteSettings.heroMediaType}
          heroImage={state.websiteSettings.heroImage}
          heroVideoUrl={state.websiteSettings.heroVideoUrl}
          productCount={state.products.length}
        />

        <section id="collection" className="max-w-[1280px] mx-auto px-4 sm:px-8 py-14 lg:py-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#E5DDD0]">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-[#0B4F46] font-semibold mb-2">
                Curated Atelier Catalog
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#171513]">
                {flashSaleOnly
                  ? 'Flash Sale'
                  : newArrivalsOnly
                    ? 'New Arrivals'
                    : 'Signature Collection'}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 sm:flex-none sm:w-60">
                <Search
                  className="w-4 h-4 text-[#0B4F46] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search pieces or fabrics..."
                  aria-label="Search collection"
                  className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-white border border-[#DED4C5] focus:outline-none focus:border-[#0B4F46] min-h-[40px]"
                />
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort products"
                className="px-3 py-2 text-xs sm:text-sm bg-white border border-[#DED4C5] text-[#171513] focus:outline-none focus:border-[#0B4F46] min-h-[40px] cursor-pointer"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>

              <div className="inline-flex border border-[#DED4C5] bg-white min-h-[40px]">
                <button
                  type="button"
                  onClick={() => onChangeCurrency('BDT')}
                  className={`px-3 text-xs font-semibold cursor-pointer transition-colors ${
                    currency === 'BDT'
                      ? 'bg-[#0B4F46] text-white'
                      : 'bg-white text-[#57534E] hover:text-[#0B4F46]'
                  }`}
                >
                  BDT ৳
                </button>
                <button
                  type="button"
                  onClick={() => onChangeCurrency('USD')}
                  className={`px-3 text-xs font-semibold cursor-pointer transition-colors ${
                    currency === 'USD'
                      ? 'bg-[#0B4F46] text-white'
                      : 'bg-white text-[#57534E] hover:text-[#0B4F46]'
                  }`}
                >
                  USD $
                </button>
              </div>
            </div>
          </div>

          <div className="py-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {storefrontCategories.map((category) => {
                const active =
                  activeCategory === category &&
                  !newArrivalsOnly &&
                  !flashSaleOnly &&
                  !savedOnly;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => {
                      setActiveCategory(category);
                      setNewArrivalsOnly(false);
                      setFlashSaleOnly(false);
                      setSavedOnly(false);
                    }}
                    className={`px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[38px] ${getCategoryTabStyle(
                      category,
                      active
                    )}`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setNewArrivalsOnly((prev) => !prev)}
                className={`px-3.5 py-2 text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] transition-colors ${
                  newArrivalsOnly
                    ? 'border-[#B45309] bg-[#B45309] text-white'
                    : 'border-[#EED9AC] bg-[#FDF6E7] text-[#92400E] hover:border-[#B45309]'
                }`}
              >
                New Arrivals
              </button>

              <button
                type="button"
                onClick={() => setSavedOnly((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] transition-colors ${
                  savedOnly
                    ? 'border-[#881337] bg-[#881337] text-white'
                    : 'border-[#EDC9D1] bg-[#FBF0F2] text-[#881337] hover:border-[#881337]'
                }`}
              >
                <Heart
                  className={`w-3.5 h-3.5 ${
                    savedOnly ? 'fill-white text-white' : 'text-[#881337]'
                  }`}
                />
                <span className="tabular-nums">Saved ({wishlist.length})</span>
              </button>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="py-16 text-center border border-[#E5DDD0] bg-gradient-to-br from-[#F3EEE6]/60 to-[#EDF6F3]/60">
              <p className="font-serif text-2xl text-[#171513]">No matching pieces found</p>
              <p className="text-sm text-[#5C554C] mt-2">
                Adjust your search or category filter to view all curated items.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('All');
                  setNewArrivalsOnly(false);
                  setFlashSaleOnly(false);
                  setSavedOnly(false);
                  setSearchQuery('');
                }}
                className="mt-5 px-5 py-2.5 bg-[#0B4F46] hover:bg-[#083D36] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer transition-colors"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  currency={currency}
                  isWishlisted={wishlist.includes(product.id)}
                  onToggleWishlist={handleToggleWishlist}
                  onSelectProduct={handleSelectProduct}
                  onQuickAdd={handleQuickAdd}
                />
              ))}
            </div>
          )}
        </section>

        {/* Exclusive Campaigns & Category Landing Pages */}
        {publishedLandings.length > 0 && (
          <section
            id="campaigns"
            className="bg-[#0B0B0C] text-white border-y border-orange-500/25 py-14 lg:py-16"
          >
            <div className="max-w-[1280px] mx-auto px-4 sm:px-8 space-y-8">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.22em] text-orange-400 font-semibold mb-2">
                    <Sparkles className="w-3.5 h-3.5" /> Exclusive Category Campaigns
                  </p>
                  <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-white">
                    Premium Look, Perfect Fit
                  </h2>
                  <p className="text-sm text-stone-400 mt-1.5 max-w-xl">
                    Explore dedicated landing pages for Blazer, Panjabi, Suit, Premium Fashion &amp;
                    Accessories — instant Bag checkout &amp; wholesale tiers enabled.
                  </p>
                </div>
                <span className="text-xs font-mono text-orange-400 tabular-nums">
                  {publishedLandings.length} Active Campaigns
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {publishedLandings.map((lp) => {
                  const linkedProduct =
                    state.products.find((p) => p.id === lp.productId) || state.products[0];
                  const heroSrc = lp.bannerImage || linkedProduct?.image;
                  return (
                    <div
                      key={lp.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => onOpenLandingPage(lp)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onOpenLandingPage(lp);
                        }
                      }}
                      className="group text-left rounded-2xl overflow-hidden bg-[#141416] border border-white/10 hover:border-[#F97316] transition-all flex flex-col cursor-pointer"
                    >
                      <div className="relative h-48 bg-black overflow-hidden">
                        {heroSrc && (
                          <img
                            src={heroSrc}
                            alt={lp.headline}
                            className="w-full h-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-500"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0C] via-transparent to-transparent" />
                        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-[#EA580C] text-white text-[10px] font-bold uppercase tracking-wider">
                          {lp.categoryTag || 'Campaign'}
                        </span>
                        {linkedProduct && (
                          <span className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-black/80 border border-white/15 text-stone-200 text-[10px] font-semibold tabular-nums">
                            {linkedProduct.stock > 0
                              ? `${linkedProduct.stock} in stock`
                              : 'Out of Stock'}
                          </span>
                        )}
                      </div>

                      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                        <div>
                          <p className="font-mono text-[11px] text-orange-400 mb-1">
                            /lp/{lp.slug}
                          </p>
                          <h3 className="font-serif text-lg font-semibold text-white leading-snug line-clamp-2">
                            {lp.headline}
                          </h3>
                          <p className="text-xs text-stone-400 mt-1.5 line-clamp-2">
                            {lp.subheadline}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-orange-400 tabular-nums">
                            {linkedProduct
                              ? `From ৳${linkedProduct.priceBDT.toLocaleString()}`
                              : 'View Offer'}
                          </span>
                          <div className="flex items-center gap-2">
                            {onOpenAdLaunch && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onOpenAdLaunch({ type: 'landing', landingPageId: lp.id });
                                }}
                                title="Run Facebook, TikTok or YouTube Ad for this landing page"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#EA580C]/20 border border-[#EA580C]/50 text-orange-300 hover:bg-[#EA580C] hover:text-white text-[11px] font-bold cursor-pointer transition-colors"
                              >
                                <Megaphone className="w-3 h-3" /> Run Ad
                              </button>
                            )}
                            <span className="inline-flex items-center gap-1 font-semibold text-white group-hover:text-orange-400">
                              Open Offer <ArrowUpRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Website Lookbook Photos & Video Showcase */}
        {(state.websiteSettings.mediaGallery || []).length > 0 && (
          <section
            id="lookbook-media"
            className="max-w-[1280px] mx-auto px-4 sm:px-8 py-14 lg:py-16 border-t border-[#E5DDD0]"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs uppercase tracking-[0.22em] text-[#0B4F46] font-semibold mb-2">
                  Atelier Lookbook &amp; Films
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#171513]">
                  Maison Photo &amp; Video Gallery
                </h2>
              </div>
              <span className="text-xs font-medium text-[#5C554C] tabular-nums">
                {(state.websiteSettings.mediaGallery || []).length} Featured Highlights
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {(state.websiteSettings.mediaGallery || []).map((item) => (
                <div
                  key={item.id}
                  className="bg-white border border-[#E5DDD0] overflow-hidden flex flex-col shadow-xs"
                >
                  <div className="aspect-[16/10] bg-black overflow-hidden relative">
                    {item.type === 'video' ? (
                      <SmartVideoPlayer url={item.url} title={item.title} />
                    ) : (
                      <img
                        src={item.url}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-center"
                      />
                    )}
                  </div>
                  <div className="p-4">
                    <p className="font-serif text-lg font-semibold text-[#171513]">{item.title}</p>
                    {item.caption && (
                      <p className="text-xs text-[#5C554C] mt-1">{item.caption}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <AtelierStory
          mediaType={state.websiteSettings.atelierMediaType}
          imageUrl={state.websiteSettings.atelierImage}
          videoUrl={state.websiteSettings.atelierVideoUrl}
        />
      </main>

      <Footer
        currency={currency}
        onChangeCurrency={onChangeCurrency}
        onSelectCategory={handleFooterCategorySelect}
        onSelectAllProducts={() => {
          setSearchQuery('');
          handleFooterCategorySelect('All');
        }}
        onSelectNewArrivals={() => handleNavigateSection('collection', true)}
        onSelectFlashSale={handleFooterFlashSale}
        onOpenOrders={onOpenOrders}
        onOpenPortal={onBackToPortal}
        socialLinks={state.shopSettings.socialLinksList}
        policyPages={state.shopSettings.policyPages}
        publishedLandings={publishedLandings}
        onOpenLanding={onOpenLandingPage}
        supportAddress={state.shopSettings.address}
        supportPhone={state.shopSettings.supportPhone}
        supportEmail={state.shopSettings.supportEmail}
        onOpenPolicy={(pol) => {
          setPolicyLang('en');
          setActivePolicy(pol);
        }}
      />

      {/* Floating WhatsApp & Messenger Concierge */}
      {(widgets?.floatingWhatsappEnabled || widgets?.floatingMessengerEnabled) && (
        <div className="fixed bottom-5 left-5 z-30 flex flex-col gap-2">
          {widgets?.floatingWhatsappEnabled && whatsappClean && (
            <a
              href={`https://wa.me/${whatsappClean}?text=${encodeURIComponent(
                widgets.floatingWhatsappMessage || 'Hello AS LUXURY COLLECTION'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                void dispatchTrackingEvent({
                  eventName: 'Contact',
                  settings: state.trackingSettings,
                  onLog: logTrackingEvent,
                })
              }
              title="Chat on WhatsApp"
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg text-xs font-semibold transition-transform hover:scale-105"
            >
              <SocialIconGlyph platform="WhatsApp Business" className="w-4 h-4" />
              <span className="hidden sm:inline">WhatsApp</span>
            </a>
          )}
          {widgets?.floatingMessengerEnabled && widgets.floatingMessengerUrl && (
            <a
              href={widgets.floatingMessengerUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                void dispatchTrackingEvent({
                  eventName: 'Contact',
                  settings: state.trackingSettings,
                  onLog: logTrackingEvent,
                })
              }
              title="Chat on Messenger"
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg text-xs font-semibold transition-transform hover:scale-105"
            >
              <SocialIconGlyph platform="Facebook Messenger" className="w-4 h-4" />
              <span className="hidden sm:inline">Messenger</span>
            </a>
          )}
        </div>
      )}

      {/* Privacy & Cookie Consent Banner */}
      {state.trackingSettings.cookieConsentEnabled && cookieConsent === 'unset' && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[94%] max-w-2xl bg-[#1C1917] text-[#FAF8F5] border border-[#292524] px-4 py-3 shadow-2xl flex flex-wrap items-center justify-between gap-3 text-xs">
          <p className="flex-1 min-w-[200px] leading-relaxed text-[#FAF8F5]/90">
            {state.trackingSettings.cookieConsentText}
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setCookieConsentState('declined');
                setCookieConsent('declined');
              }}
              className="px-3 py-1.5 border border-[#FAF8F5]/30 text-[#FAF8F5]/80 hover:text-white cursor-pointer"
            >
              Decline
            </button>
            <button
              type="button"
              onClick={() => {
                setCookieConsentState('granted');
                setCookieConsent('granted');
                injectConfiguredPixels(state.trackingSettings);
              }}
              className="px-3.5 py-1.5 bg-[#FAF8F5] text-[#1C1917] font-semibold cursor-pointer"
            >
              Accept Cookies
            </button>
          </div>
        </div>
      )}

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-40 max-w-sm bg-[#1C1917] text-[#FAF8F5] px-4 py-3 shadow-xl border border-[#292524] flex items-center gap-4 text-xs"
        >
          <span className="leading-snug">{toastMessage}</span>
          <button
            type="button"
            onClick={() => {
              setToastMessage(null);
              handleOpenCartDrawer();
            }}
            className="font-semibold underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            View Bag
          </button>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Dismiss notification"
            className="text-[#FAF8F5]/70 hover:text-[#FAF8F5] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Storefront Bilingual Policy Reader Modal */}
      {activePolicy && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setActivePolicy(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-[#FAF8F5] text-[#1C1917] border border-[#E6E1D8] max-w-2xl w-full max-h-[88vh] overflow-y-auto shadow-2xl p-6 sm:p-8 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E6E1D8] pb-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#8A6D3B] font-medium">
                  Store Policy · Last updated {activePolicy.lastUpdatedAt}
                </p>
                <h2 className="font-serif text-2xl font-medium mt-1">
                  {policyLang === 'en' ? activePolicy.titleEn : activePolicy.titleBn}
                </h2>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <div className="inline-flex border border-[#E6E1D8] text-xs">
                  <button
                    type="button"
                    onClick={() => setPolicyLang('en')}
                    className={`px-2.5 py-1 font-medium cursor-pointer ${
                      policyLang === 'en' ? 'bg-[#1C1917] text-[#FAF8F5]' : 'text-[#57534E]'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => setPolicyLang('bn')}
                    className={`px-2.5 py-1 font-medium cursor-pointer ${
                      policyLang === 'bn' ? 'bg-[#1C1917] text-[#FAF8F5]' : 'text-[#57534E]'
                    }`}
                  >
                    বাংলা
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setActivePolicy(null)}
                  aria-label="Close policy modal"
                  className="w-9 h-9 border border-[#E6E1D8] flex items-center justify-center hover:bg-[#F2EFE9] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <PolicyContentRenderer
              content={policyLang === 'en' ? activePolicy.contentEn : activePolicy.contentBn}
            />
          </div>
        </div>
      )}

      <ProductDetailModal
        product={selectedProduct}
        currency={currency}
        isWishlisted={selectedProduct ? wishlist.includes(selectedProduct.id) : false}
        showShare={widgets?.productShareEnabled ?? true}
        onClose={() => setSelectedProduct(null)}
        onToggleWishlist={handleToggleWishlist}
        onAddToCart={handleAddToCart}
        onPromoteProduct={
          onOpenAdLaunch
            ? (prod) => {
                setSelectedProduct(null);
                onOpenAdLaunch({ type: 'product', productId: prod.id });
              }
            : undefined
        }
      />
    </div>
  );
};

const PortalShell: React.FC = () => {
  const { state, createOrder, logTrackingEvent } = usePortalStore();

  const initialUrlSlug = useMemo(() => extractLandingSlugFromUrl(), []);
  const initialLanding = useMemo(
    () =>
      initialUrlSlug
        ? state.landingPages.find((lp) => lp.slug.toLowerCase() === initialUrlSlug) || null
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [viewMode, setViewMode] = useState<ViewMode>(() =>
    initialLanding ? 'landing-live' : 'portal'
  );
  const [activePage, setActivePage] = useState<PortalPageId>('dashboard');
  const [activeLanding, setActiveLanding] = useState<LandingPage | null>(() => initialLanding);
  const [darkMode, setDarkMode] = useState(false);

  const [orderStatusPreset, setOrderStatusPreset] = useState<OrderStatus | 'all'>('all');
  const [courierStatusPreset, setCourierStatusPreset] = useState<CourierStatus | 'all'>('all');
  const [adLaunchState, setAdLaunchState] = useState<{
    open: boolean;
    target?: AdLaunchTarget;
    platform?: AdPlatformId;
  }>({ open: false });

  const openAdLaunch = (
    target?: AdLaunchTarget,
    platform: AdPlatformId = 'facebook'
  ) => {
    setAdLaunchState({ open: true, target, platform });
  };

  // Shared Storefront + Landing Page Cart, Currency & Orders
  const [currency, setCurrency] = useState<Currency>(() => {
    const saved = localStorage.getItem('as_luxury_currency');
    return saved === 'USD' ? 'USD' : 'BDT';
  });

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('as_luxury_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [storefrontOrders, setStorefrontOrders] = useState<OrderRecord[]>(() => {
    try {
      const saved = localStorage.getItem('as_luxury_orders');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem('as_luxury_currency', currency);
  }, [currency]);

  useEffect(() => {
    localStorage.setItem('as_luxury_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('as_luxury_orders', JSON.stringify(storefrontOrders));
  }, [storefrontOrders]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode && viewMode === 'portal') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode, viewMode]);

  // Listen to browser Back/Forward for unique /lp/<slug> routes
  useEffect(() => {
    const handlePopState = () => {
      const slug = extractLandingSlugFromUrl();
      if (slug) {
        const matched = state.landingPages.find((lp) => lp.slug.toLowerCase() === slug);
        if (matched) {
          setActiveLanding(matched);
          setViewMode('landing-live');
          return;
        }
      }
      setViewMode('storefront');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [state.landingPages]);

  const navigateToLanding = (lp: LandingPage) => {
    setActiveLanding(lp);
    setViewMode('landing-live');
    if (typeof window !== 'undefined') {
      const targetUrl = `/lp/${lp.slug}`;
      if (window.location.pathname !== targetUrl) {
        window.history.pushState({ lpSlug: lp.slug }, '', targetUrl);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const navigateToMainWebsite = () => {
    setViewMode('storefront');
    if (typeof window !== 'undefined') {
      if (window.location.pathname.startsWith('/lp/')) {
        window.history.pushState({}, '', '/');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const navigateToPortal = (page?: PortalPageId) => {
    if (page) setActivePage(page);
    setViewMode('portal');
    if (typeof window !== 'undefined') {
      if (window.location.pathname.startsWith('/lp/')) {
        window.history.pushState({}, '', '/');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleAddCartItem = (newItem: CartItem) => {
    setCart((prev) => {
      const idx = prev.findIndex(
        (it) =>
          it.productId === newItem.productId &&
          it.variant === newItem.variant &&
          (it.orderType || 'retail') === (newItem.orderType || 'retail')
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          quantity: next[idx].quantity + newItem.quantity,
          priceBDT: newItem.priceBDT,
          priceUSD: newItem.priceUSD,
        };
        return next;
      }
      return [...prev, newItem];
    });
    void dispatchTrackingEvent({
      eventName: 'AddToCart',
      settings: state.trackingSettings,
      valueBDT: newItem.priceBDT * newItem.quantity,
      itemIds: [newItem.productId],
      landingSlug: newItem.landingPageSlug,
      onLog: logTrackingEvent,
    });
  };

  const handleUpdateCartQuantity = (productId: string, variant: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId && item.variant === variant
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveCartItem = (productId: string, variant: string) => {
    const target = cart.find((item) => item.productId === productId && item.variant === variant);
    setCart((prev) =>
      prev.filter((item) => !(item.productId === productId && item.variant === variant))
    );
    if (target) {
      void dispatchTrackingEvent({
        eventName: 'RemoveFromCart',
        settings: state.trackingSettings,
        valueBDT: target.priceBDT * target.quantity,
        itemIds: [productId],
        landingSlug: target.landingPageSlug,
        onLog: logTrackingEvent,
      });
    }
  };

  const handleOpenSharedCart = () => {
    setIsCartOpen(true);
    if (cart.length > 0) {
      const bagTotal = cart.reduce((sum, item) => sum + item.priceBDT * item.quantity, 0);
      void dispatchTrackingEvent({
        eventName: 'InitiateCheckout',
        settings: state.trackingSettings,
        valueBDT: bagTotal,
        itemIds: cart.map((c) => c.productId),
        onLog: logTrackingEvent,
      });
    }
  };

  const handlePlaceSharedBagOrder = (order: OrderRecord) => {
    const hasWholesale = order.items.some((it) => it.orderType === 'wholesale');
    const landingSlug = order.items.find((it) => it.landingPageSlug)?.landingPageSlug;
    const matchedLanding = landingSlug
      ? state.landingPages.find((lp) => lp.slug === landingSlug)
      : undefined;

    const enrichedOrder: OrderRecord = {
      ...order,
      orderType: hasWholesale ? 'wholesale' : 'retail',
    };

    setStorefrontOrders((prev) => [enrichedOrder, ...prev]);
    setCart([]);

    const utm = captureUtmParams();
    const created = createOrder({
      customerName: order.customer.fullName,
      customerPhone: order.customer.phone,
      address: `${order.customer.address}, ${order.customer.city} ${order.customer.postalCode}`,
      deliveryZoneName: order.customer.city.toLowerCase().includes('dhaka')
        ? 'Inside Dhaka'
        : 'Outside Dhaka',
      deliveryChargeBDT: order.shippingBDT,
      discountBDT: order.discountBDT,
      codAmountBDT: order.totalBDT,
      source: matchedLanding ? 'Landing Page' : 'Website',
      entryMode: matchedLanding ? 'landing_page' : 'website',
      orderType: hasWholesale ? 'wholesale' : 'retail',
      landingPageId: matchedLanding?.id,
      landingPageSlug: matchedLanding?.slug,
      utmSource: utm.utmSource || matchedLanding?.utmSource,
      utmMedium: utm.utmMedium || matchedLanding?.utmMedium,
      utmCampaign: utm.utmCampaign || matchedLanding?.utmCampaign,
      utmContent: utm.utmContent,
      utmTerm: utm.utmTerm,
      items: order.items.map((it) => ({
        productId: it.productId,
        productName: it.name,
        variant: it.variant,
        quantity: it.quantity,
        unitPriceBDT: it.priceBDT,
        image: it.image,
      })),
    });

    void dispatchTrackingEvent({
      eventName: 'AddPaymentInfo',
      settings: state.trackingSettings,
      valueBDT: order.totalBDT,
      orderNumber: created.orderNumber,
      phone: order.customer.phone,
      landingSlug: matchedLanding?.slug,
      onLog: logTrackingEvent,
    });
    void dispatchTrackingEvent({
      eventName: 'Purchase',
      settings: state.trackingSettings,
      valueBDT: order.totalBDT,
      orderNumber: created.orderNumber,
      phone: order.customer.phone,
      landingSlug: matchedLanding?.slug,
      itemIds: order.items.map((i) => i.productId),
      onLog: logTrackingEvent,
    });
  };

  const totalSharedBagCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const sharedDrawers = (
    <>
      <CartDrawer
        isOpen={isCartOpen}
        items={cart}
        currency={currency}
        onClose={() => setIsCartOpen(false)}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        onPlaceOrder={handlePlaceSharedBagOrder}
        onOpenOrders={() => setIsOrdersOpen(true)}
      />

      <OrdersModal
        isOpen={isOrdersOpen}
        orders={storefrontOrders}
        onClose={() => setIsOrdersOpen(false)}
      />

      <AdLaunchModal
        open={adLaunchState.open}
        initialTarget={adLaunchState.target}
        initialPlatform={adLaunchState.platform}
        onClose={() => setAdLaunchState((prev) => ({ ...prev, open: false }))}
      />
    </>
  );

  if (viewMode === 'storefront') {
    return (
      <>
        <StorefrontView
          onBackToPortal={() => navigateToPortal()}
          onOpenLandingPage={navigateToLanding}
          onOpenAdLaunch={openAdLaunch}
          currency={currency}
          onChangeCurrency={setCurrency}
          cart={cart}
          onAddCartItem={handleAddCartItem}
          onOpenCart={handleOpenSharedCart}
          onOpenOrders={() => setIsOrdersOpen(true)}
        />
        {sharedDrawers}
      </>
    );
  }

  if (viewMode === 'landing-live' && activeLanding) {
    return (
      <>
        <LiveLandingPageView
          landingPage={activeLanding}
          onBackToPortal={() => navigateToPortal('landing-page')}
          onVisitMainWebsite={navigateToMainWebsite}
          onOpenAdLaunch={(lp) => openAdLaunch({ type: 'landing', landingPageId: lp.id })}
          onAddToBag={handleAddCartItem}
          onOpenCartDrawer={handleOpenSharedCart}
          cartCount={totalSharedBagCount}
        />
        {sharedDrawers}
      </>
    );
  }

  const handleFilterOrdersFromDashboard = (status?: OrderStatus, cs?: CourierStatus) => {
    setOrderStatusPreset(status || 'all');
    setCourierStatusPreset(cs || 'all');
    setActivePage('orders');
  };

  const handleNavigate = (page: PortalPageId) => {
    if (page === 'orders') {
      setOrderStatusPreset('all');
      setCourierStatusPreset('all');
    }
    setActivePage(page);
  };

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return (
          <DashboardView
            onNavigate={handleNavigate}
            onFilterOrders={handleFilterOrdersFromDashboard}
          />
        );
      case 'inbox':
        return <InboxView onNavigate={handleNavigate} />;
      case 'create-order':
        return <CreateOrderView onNavigate={handleNavigate} />;
      case 'orders':
        return (
          <OrdersListView
            key={`${orderStatusPreset}-${courierStatusPreset}`}
            onNavigate={handleNavigate}
            initialStatusFilter={orderStatusPreset}
            initialCourierStatusFilter={courierStatusPreset}
          />
        );
      case 'pre-orders':
        return <PreOrdersView />;
      case 'return-orders':
        return <ReturnOrdersView />;
      case 'export-orders':
        return <ExportOrdersView />;
      case 'order-settings':
        return <OrderSettingsView />;
      case 'products':
        return <ProductsListView />;
      case 'analytics-overview':
        return <OverviewAnalyticsView />;
      case 'sales-trend':
        return <SalesTrendView />;
      case 'area-map':
        return <AreaMapView />;
      case 'moderator-report':
        return <ModeratorReportView />;
      case 'product-report':
        return <ProductReportView onNavigate={handleNavigate} />;
      case 'stock-report':
        return <StockReportView />;
      case 'source-campaign':
        return <SourceCampaignView />;
      case 'courier-report':
        return <CourierReportView />;
      case 'customer-report':
        return <CustomerReportView />;
      case 'customers':
        return <CustomersView />;
      case 'billing':
        return <BillingView />;
      case 'sms-credits':
        return <SmsCreditsView />;
      case 'shop-settings':
        return <ShopSettingsView />;
      case 'delivery-charge':
        return <DeliveryChargeView />;
      case 'courier-integrations':
        return <CourierIntegrationsView />;
      case 'sms-notifications':
        return <SmsNotificationsView />;
      case 'website-customization':
        return <WebsiteCustomizationView onVisitWebsite={navigateToMainWebsite} />;
      case 'landing-page':
        return (
          <LandingPageBuilderView
            onOpenLiveLanding={(lp) => navigateToLanding(lp)}
          />
        );
      case 'social-links':
        return <SocialLinksView />;
      case 'website-policy':
        return <WebsitePolicyView />;
      case 'tracking':
        return <TrackingView />;
      case 'shop-domain':
        return <ShopDomainView />;
      case 'moderators':
        return <ModeratorsView />;
      case 'help-support':
        return <HelpSupportView />;
      default:
        return <DashboardView onNavigate={handleNavigate} />;
    }
  };

  return (
    <PortalLayout
      activePage={activePage}
      onNavigate={handleNavigate}
      onVisitWebsite={navigateToMainWebsite}
      darkMode={darkMode}
      onToggleDarkMode={() => setDarkMode((d) => !d)}
    >
      {renderPage()}
    </PortalLayout>
  );
};

export default function App() {
  return (
    <PortalProvider>
      <PortalShell />
    </PortalProvider>
  );
}
