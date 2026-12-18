import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Camera,
  Eye,
  Flame,
  Gift,
  Heart,
  Megaphone,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Tag,
  Video,
  X,
} from 'lucide-react';
import { CartItem, Currency, OrderRecord, Product, ProductCategory } from './types';
import { formatPrice } from './data/products';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { AtelierStory } from './components/AtelierStory';
import { CartDrawer } from './components/CartDrawer';
import { OrdersModal } from './components/OrdersModal';
import { Footer } from './components/Footer';
import { formatVariantWithColor } from './utils/colors';
import { getNextAsInvoiceNumber } from './utils/invoiceNumbering';
import { PolicyContentRenderer } from './components/portal/WebsitePolicyManagerView';
import { LiveLandingPageView } from './components/portal/LiveLandingPageView';
import { SocialIconGlyph } from './components/portal/SocialIconGlyph';
import { SmartVideoPlayer } from './components/SmartVideoPlayer';
import { OfflineIndicator } from './components/PWAInstallBanner';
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
  RecycleBinView,
  ReturnOrdersView,
} from './components/portal/OrdersViews';
import { ProductsListView } from './components/portal/ProductsViews';
import { SupplyView } from './components/portal/SupplyView';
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
import { SalesReportView } from './components/portal/SalesReportView';
import { AdminPanelView } from './components/portal/AdminPanelView';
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

function isAdminEntryUrl(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  const path = window.location.pathname.toLowerCase();
  return (
    params.get('admin') === '1' ||
    params.get('portal') === '1' ||
    path === '/admin' ||
    path.startsWith('/admin/')
  );
}

function isLivePublicHost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return (
    host !== 'localhost' &&
    host !== '127.0.0.1' &&
    !host.endsWith('.run.app')
  );
}

function isPublicCustomerQuery(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  if (params.get('view') === 'customer') return true;
  // Live custom / Render domains always open the clean customer storefront unless ?admin=1 or /admin is used
  return isLivePublicHost() && !isAdminEntryUrl();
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
type ShowFilterMode = 'all' | 'top_selling' | 'offers' | 'new_arrivals';

interface StorefrontViewProps {
  onBackToPortal: () => void;
  onOpenMediaManager?: () => void;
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
  onOpenMediaManager,
  onOpenLandingPage,
  onOpenAdLaunch,
  currency,
  onChangeCurrency,
  cart,
  onAddCartItem,
  onOpenCart,
  onOpenOrders,
}) => {
  const { state, updateProduct, logTrackingEvent, recordVisitorSession } = usePortalStore();
  const isDirectCustomerLink = useMemo(() => isPublicCustomerQuery(), []);
  const [isCustomerView, setIsCustomerView] = useState<boolean>(true);
  const showAdminControls = !isDirectCustomerLink && !isCustomerView;

  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('as_luxury_wishlist');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [activeCategory, setActiveCategory] = useState<ProductCategory>('All');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [showMode, setShowMode] = useState<ShowFilterMode>('all');
  const [newArrivalsOnly, setNewArrivalsOnly] = useState(false);
  const [flashSaleOnly, setFlashSaleOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [flagBestSelling, setFlagBestSelling] = useState(false);
  const [flagInStock, setFlagInStock] = useState(false);
  const [flagHasVideo, setFlagHasVideo] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [maxPriceFilter, setMaxPriceFilter] = useState<number>(25000);
  const [showBackToTop, setShowBackToTop] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [quickEditProductId, setQuickEditProductId] = useState<string | null>(null);
  const [qeVariantLabel, setQeVariantLabel] = useState('Size');
  const [qeVariantsStr, setQeVariantsStr] = useState('');
  const [qeNewSize, setQeNewSize] = useState('');
  const [qeYearsStr, setQeYearsStr] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [activePolicy, setActivePolicy] = useState<PolicyPageItem | null>(null);
  const [policyLang, setPolicyLang] = useState<'en' | 'bn'>('en');
  const [cookieConsent, setCookieConsent] = useState<'granted' | 'declined' | 'unset'>(() =>
    getCookieConsentState()
  );

  const quickEditTarget = useMemo(
    () =>
      quickEditProductId
        ? state.products.find((p) => p.id === quickEditProductId) || null
        : null,
    [state.products, quickEditProductId]
  );

  const handleOpenQuickEditProduct = (product: Product) => {
    setQuickEditProductId(product.id);
    setQeVariantLabel(product.variantLabel || 'Size');
    setQeVariantsStr((product.variants || []).join(', '));
    setQeNewSize('');
    setQeYearsStr(product.years || '18-45 Years');
  };

  const handleSaveQuickEditProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickEditTarget) return;
    const nextVariants = qeVariantsStr
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    updateProduct({
      ...quickEditTarget,
      variantLabel: qeVariantLabel.trim() || 'Size',
      variants: nextVariants.length > 0 ? nextVariants : ['Standard'],
      years: qeYearsStr.trim() || 'All Ages',
    });
    setToastMessage(`Updated Size & Years for ${quickEditTarget.name}`);
    setQuickEditProductId(null);
  };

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

  const catalogMaxPriceBDT = useMemo(() => {
    const highest = state.products.reduce((max, p) => Math.max(max, p.priceBDT), 5000);
    return Math.ceil(highest / 500) * 500;
  }, [state.products]);

  useEffect(() => {
    setMaxPriceFilter(catalogMaxPriceBDT);
  }, [catalogMaxPriceBDT]);

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const totalBagCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartSubtotalBDT = useMemo(
    () => cart.reduce((sum, item) => sum + item.priceBDT * item.quantity, 0),
    [cart]
  );

  const cartSubtotalUSD = useMemo(
    () => cart.reduce((sum, item) => sum + item.priceUSD * item.quantity, 0),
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

  const featuredCategoryTiles = useMemo(() => {
    const cats = storefrontCategories.filter((c) => c !== 'All');
    const catTiles = cats.map((cat) => {
      const sample = state.products.find((p) => p.category === cat);
      return {
        name: cat,
        image: sample?.image,
        categoryKey: cat,
        isOffer: false,
      };
    });
    const offerSample = state.products.find(
      (p) => p.compareAtPriceBDT && p.compareAtPriceBDT > p.priceBDT
    );
    return [
      {
        name: 'All Products',
        image: state.products[0]?.image,
        categoryKey: 'All' as ProductCategory,
        isOffer: false,
      },
      ...catTiles,
      {
        name: 'Offer Zone',
        image: offerSample?.image || state.products[1]?.image,
        categoryKey: 'All' as ProductCategory,
        isOffer: true,
      },
    ];
  }, [storefrontCategories, state.products]);

  const topSellingProducts = useMemo(() => {
    return [...state.products]
      .sort((a, b) => (b.sold30d || 0) - (a.sold30d || 0))
      .slice(0, 4);
  }, [state.products]);

  const exclusiveOfferProducts = useMemo(() => {
    const discounted = state.products.filter(
      (p) => p.compareAtPriceBDT && p.compareAtPriceBDT > p.priceBDT
    );
    return (discounted.length > 0 ? discounted : state.products).slice(0, 5);
  }, [state.products]);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = state.products.filter((product) => {
      if (selectedCategories.length > 0) {
        if (!selectedCategories.includes(product.category)) return false;
      } else if (activeCategory !== 'All' && product.category !== activeCategory) {
        return false;
      }

      if (showMode === 'new_arrivals' || newArrivalsOnly) {
        if (!product.isNewArrival) return false;
      }
      if (showMode === 'offers' || flashSaleOnly) {
        if (!(product.compareAtPriceBDT && product.compareAtPriceBDT > product.priceBDT)) {
          return false;
        }
      }
      if (showMode === 'top_selling' || flagBestSelling) {
        if ((product.sold30d || 0) < 1 && !product.isNewArrival) return false;
      }

      if (flagInStock && !product.inStock) return false;
      if (flagHasVideo && !product.videoUrl?.trim()) return false;
      if (product.priceBDT > maxPriceFilter) return false;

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
  }, [
    state.products,
    activeCategory,
    selectedCategories,
    showMode,
    newArrivalsOnly,
    flashSaleOnly,
    savedOnly,
    flagBestSelling,
    flagInStock,
    flagHasVideo,
    maxPriceFilter,
    searchQuery,
    sortBy,
    wishlist,
  ]);

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleResetFilters = () => {
    setActiveCategory('All');
    setSelectedCategories([]);
    setShowMode('all');
    setNewArrivalsOnly(false);
    setFlashSaleOnly(false);
    setSavedOnly(false);
    setFlagBestSelling(false);
    setFlagInStock(false);
    setFlagHasVideo(false);
    setSearchQuery('');
    setMaxPriceFilter(catalogMaxPriceBDT);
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

  const handleBuyNowQuick = (product: Product) => {
    const defaultVariant = product.variants[0] ?? 'Standard';
    const defaultColor = product.colors?.[0];
    handleAddToCart(product, formatVariantWithColor(defaultVariant, defaultColor), 1);
    onOpenCart();
  };

  const handleBuyNowFromModal = (product: Product, variant: string, quantity: number) => {
    handleAddToCart(product, variant, quantity);
    onOpenCart();
  };

  const publishedLandings = useMemo(
    () => state.landingPages.filter((lp) => lp.status === 'published'),
    [state.landingPages]
  );

  const handleCategorySelect = (category: ProductCategory) => {
    setActiveCategory(category);
    setSelectedCategories(category === 'All' ? [] : [category]);
    setShowMode('all');
    setNewArrivalsOnly(false);
    setFlashSaleOnly(false);
    setSavedOnly(false);
    scrollToSection('collection');
  };

  const handleOfferZoneSelect = () => {
    setActiveCategory('All');
    setSelectedCategories([]);
    setShowMode('offers');
    setNewArrivalsOnly(false);
    setSavedOnly(false);
    setFlashSaleOnly(true);
    scrollToSection('collection');
  };

  const handleNewArrivalsSelect = () => {
    setActiveCategory('All');
    setSelectedCategories([]);
    setShowMode('new_arrivals');
    setFlashSaleOnly(false);
    setSavedOnly(false);
    setNewArrivalsOnly(true);
    scrollToSection('collection');
  };

  const widgets = state.shopSettings.socialWidgets;
  const whatsappClean = (widgets?.floatingWhatsappNumber || '').replace(/[^\d]/g, '');

  const activeHeading = flashSaleOnly || showMode === 'offers'
    ? 'Offer Zone'
    : savedOnly
    ? 'Saved Wishlist'
    : newArrivalsOnly || showMode === 'new_arrivals'
    ? 'New Arrivals'
    : selectedCategories.length === 1
    ? selectedCategories[0]
    : activeCategory !== 'All'
    ? activeCategory
    : 'All Products';

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-slate-900">
      {/* Slim Admin vs Customer Preview Switcher (hidden on public ?view=customer links) */}
      {!isDirectCustomerLink && (
        <div className="bg-slate-900 text-white px-4 py-2 border-b border-slate-800">
          <div className="max-w-[1320px] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                  isCustomerView
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-orange-500/20 text-orange-300 border border-orange-500/30'
                }`}
              >
                {isCustomerView ? (
                  <>
                    <Eye className="w-3 h-3" /> Customer View
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3 h-3" /> Admin Edit View
                  </>
                )}
              </span>
              <span className="text-slate-300 hidden sm:inline">
                {isCustomerView
                  ? 'কাস্টমার ঠিক এমন দেখবেন (Edit ও Dashboard বাটন লুকানো আছে)'
                  : 'অ্যাডমিন মোড: প্রতিটি প্রোডাক্ট কার্ডে Edit Size/Years, Upload ও Dashboard দেখা যাচ্ছে'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-lg bg-slate-800 p-0.5 border border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsCustomerView(true)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                    isCustomerView
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Customer View
                </button>
                <button
                  type="button"
                  onClick={() => setIsCustomerView(false)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                    !isCustomerView
                      ? 'bg-[#EA580C] text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Admin View (Edit)
                </button>
              </div>
              <button
                type="button"
                onClick={onBackToPortal}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold cursor-pointer"
              >
                <ArrowLeft className="w-3 h-3" /> Admin Panel
              </button>
            </div>
          </div>
        </div>
      )}

      <Navbar
        cartCount={totalBagCount}
        wishlistCount={wishlist.length}
        currency={currency}
        onChangeCurrency={onChangeCurrency}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={() => scrollToSection('collection')}
        categories={storefrontCategories}
        activeCategory={activeCategory}
        offerZoneActive={flashSaleOnly || showMode === 'offers'}
        newArrivalsActive={newArrivalsOnly || showMode === 'new_arrivals'}
        savedActive={savedOnly}
        onSelectHome={() => {
          handleResetFilters();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSelectCategory={handleCategorySelect}
        onSelectOfferZone={handleOfferZoneSelect}
        onSelectNewArrivals={handleNewArrivalsSelect}
        onToggleSaved={() => {
          setSavedOnly((prev) => !prev);
          scrollToSection('collection');
        }}
        onNavigateSection={scrollToSection}
        onOpenCart={handleOpenCartDrawer}
        onOpenOrders={onOpenOrders}
        onOpenPortal={showAdminControls ? onBackToPortal : undefined}
        onOpenMediaManager={showAdminControls ? onOpenMediaManager : undefined}
        onOpenAdLaunch={
          showAdminControls && onOpenAdLaunch
            ? () => onOpenAdLaunch({ type: 'website' })
            : undefined
        }
        announcementText={state.websiteSettings.announcementText}
        socialLinks={state.shopSettings.socialLinksList}
      />

      <main className="flex-1">
        <Hero
          onExplore={() => scrollToSection('collection')}
          onSelectOfferZone={handleOfferZoneSelect}
          onSelectCategory={handleCategorySelect}
          heroTitle={state.websiteSettings.heroTitle}
          heroSubtitle={state.websiteSettings.heroSubtitle}
          heroMediaType={state.websiteSettings.heroMediaType}
          heroImage={state.websiteSettings.heroImage}
          heroVideoUrl={state.websiteSettings.heroVideoUrl}
          secondaryBannerMediaType={state.websiteSettings.secondaryBannerMediaType}
          secondaryBannerImage={state.websiteSettings.secondaryBannerImage}
          secondaryBannerVideoUrl={state.websiteSettings.secondaryBannerVideoUrl}
          secondaryBannerTitle={state.websiteSettings.secondaryBannerTitle}
          secondaryBannerCta={state.websiteSettings.secondaryBannerCta}
          featuredCategories={featuredCategoryTiles}
        />

        {/* Top Selling Products (Horizontal GhorerBazar Cards) */}
        {topSellingProducts.length > 0 && (
          <section className="max-w-[1320px] mx-auto px-4 sm:px-6 pt-10 pb-8">
            <h2 className="text-center text-xl sm:text-2xl font-extrabold text-slate-900 mb-6">
              Top Selling Products
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
              {topSellingProducts.map((product) => (
                <ProductCard
                  key={`top-${product.id}`}
                  product={product}
                  currency={currency}
                  layout="horizontal"
                  isWishlisted={wishlist.includes(product.id)}
                  onToggleWishlist={handleToggleWishlist}
                  onSelectProduct={handleSelectProduct}
                  onQuickAdd={handleQuickAdd}
                  onBuyNow={handleBuyNowQuick}
                  onEditProduct={showAdminControls ? handleOpenQuickEditProduct : undefined}
                />
              ))}
            </div>
          </section>
        )}

        {/* Exclusive Offer Deals Warm Band (GhorerBazar Combo / Offer Band) */}
        {exclusiveOfferProducts.length > 0 && (
          <section className="max-w-[1320px] mx-auto px-4 sm:px-6 py-6">
            <div className="bg-[#FDF6EE] border border-[#F5E6D3] rounded-2xl p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#F97316] text-white flex items-center justify-center shadow-2xs">
                    <Gift className="w-4 h-4" />
                  </div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                    Exclusive Offer Deals
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleOfferZoneSelect}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold shadow-2xs cursor-pointer transition-colors"
                >
                  <span>View All Offers</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {exclusiveOfferProducts.slice(0, 4).map((product) => (
                  <ProductCard
                    key={`offer-${product.id}`}
                    product={product}
                    currency={currency}
                    layout="compact"
                    isWishlisted={wishlist.includes(product.id)}
                    onToggleWishlist={handleToggleWishlist}
                    onSelectProduct={handleSelectProduct}
                    onQuickAdd={handleQuickAdd}
                    onBuyNow={handleBuyNowQuick}
                    onEditProduct={showAdminControls ? handleOpenQuickEditProduct : undefined}
                  />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Filterable Catalog & Offer Zone Section (Left Filter Sidebar + 3/4 Col Grid) */}
        <section id="collection" className="max-w-[1320px] mx-auto px-4 sm:px-6 py-10">
          {/* Header & Breadcrumb Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-6 border-b border-slate-200">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                {activeHeading}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                Showing {filteredProducts.length} of {state.products.length} curated items
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <button
                type="button"
                onClick={handleResetFilters}
                className="hover:text-[#F97316] cursor-pointer"
              >
                Home
              </button>
              <span>›</span>
              <span className="font-semibold text-slate-800">{activeHeading}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Filter Sidebar (GhorerBazar Style) */}
            <aside className="lg:col-span-3 space-y-4 lg:sticky lg:top-32">
              {/* SHOW Box */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-800 border-b border-[#F97316] pb-1.5 w-fit">
                  SHOW
                </p>
                <div className="space-y-2 text-xs font-medium text-slate-700">
                  {[
                    { id: 'all' as ShowFilterMode, label: 'All Products' },
                    { id: 'top_selling' as ShowFilterMode, label: 'Top Selling' },
                    { id: 'offers' as ShowFilterMode, label: 'Offer Zone (Discount)' },
                    { id: 'new_arrivals' as ShowFilterMode, label: 'New Arrivals' },
                  ].map((opt) => (
                    <label
                      key={opt.id}
                      className="flex items-center gap-2.5 cursor-pointer hover:text-[#EA580C]"
                    >
                      <input
                        type="radio"
                        name="showFilter"
                        checked={showMode === opt.id && !flashSaleOnly && !newArrivalsOnly}
                        onChange={() => {
                          setShowMode(opt.id);
                          setFlashSaleOnly(opt.id === 'offers');
                          setNewArrivalsOnly(opt.id === 'new_arrivals');
                        }}
                        className="accent-[#F97316] w-3.5 h-3.5 cursor-pointer"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* PRICE RANGE Box */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-800 border-b border-[#F97316] pb-1.5 w-fit">
                  PRICE RANGE
                </p>
                <div className="flex items-center justify-between text-xs font-bold text-slate-700 tabular-nums">
                  <span>৳0</span>
                  <span className="text-[#F97316]">৳{maxPriceFilter.toLocaleString('en-US')}</span>
                </div>
                <input
                  type="range"
                  min={500}
                  max={catalogMaxPriceBDT}
                  step={100}
                  value={maxPriceFilter}
                  onChange={(e) => setMaxPriceFilter(Number(e.target.value))}
                  aria-label="Filter by maximum price"
                  className="w-full accent-[#F97316] cursor-pointer"
                />
              </div>

              {/* CATEGORIES Box */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-800 border-b border-[#F97316] pb-1.5 w-fit">
                  CATEGORIES
                </p>
                <div className="space-y-2 text-xs font-medium text-slate-700">
                  {storefrontCategories
                    .filter((c) => c !== 'All')
                    .map((cat) => {
                      const checked = selectedCategories.includes(cat);
                      return (
                        <label
                          key={cat}
                          className="flex items-center gap-2.5 cursor-pointer hover:text-[#EA580C]"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              setActiveCategory('All');
                              setSelectedCategories((prev) =>
                                prev.includes(cat) ? prev.filter((x) => x !== cat) : [...prev, cat]
                              );
                            }}
                            className="accent-[#F97316] w-3.5 h-3.5 rounded cursor-pointer"
                          />
                          <span>{cat}</span>
                        </label>
                      );
                    })}
                </div>
              </div>

              {/* PRODUCT FLAG Box */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-800 border-b border-[#F97316] pb-1.5 w-fit">
                  PRODUCT FLAG
                </p>
                <div className="space-y-2 text-xs font-medium text-slate-700">
                  <label className="flex items-center gap-2.5 cursor-pointer hover:text-[#EA580C]">
                    <input
                      type="checkbox"
                      checked={flagBestSelling}
                      onChange={(e) => setFlagBestSelling(e.target.checked)}
                      className="accent-[#F97316] w-3.5 h-3.5 cursor-pointer"
                    />
                    <span className="inline-flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5 text-[#EF4444]" /> Best Selling
                    </span>
                  </label>
                  <label className="flex items-center gap-2.5 cursor-pointer hover:text-[#EA580C]">
                    <input
                      type="checkbox"
                      checked={flagInStock}
                      onChange={(e) => setFlagInStock(e.target.checked)}
                      className="accent-[#F97316] w-3.5 h-3.5 cursor-pointer"
                    />
                    <span>In Stock Only</span>
                  </label>
                  <label className="flex items-center gap-2.5 cursor-pointer hover:text-[#EA580C]">
                    <input
                      type="checkbox"
                      checked={flagHasVideo}
                      onChange={(e) => setFlagHasVideo(e.target.checked)}
                      className="accent-[#F97316] w-3.5 h-3.5 cursor-pointer"
                    />
                    <span className="inline-flex items-center gap-1">
                      <Video className="w-3.5 h-3.5 text-[#F97316]" /> With Product Video
                    </span>
                  </label>
                </div>

                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="w-full py-2 rounded-lg border border-slate-200 hover:border-[#F97316] text-xs font-bold text-slate-600 hover:text-[#EA580C] cursor-pointer transition-colors"
                >
                  Clear All Filters
                </button>
              </div>
            </aside>

            {/* Right Catalog Area */}
            <div className="lg:col-span-9 space-y-4">
              {/* Top Sort & Search Bar */}
              <div className="bg-white rounded-xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-500">Sort By :</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    aria-label="Sort products"
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#F97316] cursor-pointer"
                  >
                    <option value="featured">Default Sorting</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative w-44 sm:w-56">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter items..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-[#F97316]"
                    />
                  </div>

                  <div className="inline-flex rounded-lg border border-slate-200 overflow-hidden text-xs">
                    <button
                      type="button"
                      onClick={() => onChangeCurrency('BDT')}
                      className={`px-2.5 py-1.5 font-bold cursor-pointer ${
                        currency === 'BDT' ? 'bg-[#F97316] text-white' : 'bg-white text-slate-600'
                      }`}
                    >
                      ৳ BDT
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeCurrency('USD')}
                      className={`px-2.5 py-1.5 font-bold cursor-pointer ${
                        currency === 'USD' ? 'bg-[#F97316] text-white' : 'bg-white text-slate-600'
                      }`}
                    >
                      $ USD
                    </button>
                  </div>
                </div>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 py-14 px-6 text-center">
                  <Tag className="w-8 h-8 text-[#F97316] mx-auto mb-2" />
                  <p className="text-lg font-bold text-slate-900">No matching products found</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Try clearing your search or adjusting the price &amp; category filters.
                  </p>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="mt-4 px-5 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      currency={currency}
                      layout="compact"
                      isWishlisted={wishlist.includes(product.id)}
                      onToggleWishlist={handleToggleWishlist}
                      onSelectProduct={handleSelectProduct}
                      onQuickAdd={handleQuickAdd}
                      onBuyNow={handleBuyNowQuick}
                      onEditProduct={showAdminControls ? handleOpenQuickEditProduct : undefined}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Photo & Video Lookbook Showcase (Always accessible + direct Upload CTA) */}
        <section
          id="lookbook-media"
          className="max-w-[1320px] mx-auto px-4 sm:px-6 py-10 border-t border-slate-200"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <p className="text-xs uppercase tracking-widest text-[#F97316] font-bold">
                Photo &amp; Video Showcase
              </p>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-0.5">
                ছবি ও ভিডিও গ্যালারি (Lookbook Gallery)
              </h2>
            </div>
            <div className="flex items-center gap-2">
              {showAdminControls && onOpenMediaManager && (
                <button
                  type="button"
                  onClick={onOpenMediaManager}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold shadow-2xs cursor-pointer transition-colors"
                >
                  <Camera className="w-4 h-4" />
                  <span>+ ছবি / ভিডিও আপলোড করুন</span>
                </button>
              )}
            </div>
          </div>

          {(state.websiteSettings.mediaGallery || []).length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center">
              <Video className="w-8 h-8 text-[#F97316] mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-800">
                আপনার ওয়েবসাইটের ছবি ও ভিডিও এখানে প্রদর্শন হবে
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                প্রোডাক্ট রিভিউ ভিডিও, আনবক্সিং রিল বা নতুন কালেকশনের ছবি সরাসরি ড্যাশবোর্ড থেকে আপলোড করুন।
              </p>
              {showAdminControls && onOpenMediaManager && (
                <button
                  type="button"
                  onClick={onOpenMediaManager}
                  className="mt-4 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-[#F97316] text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  <Camera className="w-4 h-4" />
                  <span>Upload Photos &amp; Videos Now</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {(state.websiteSettings.mediaGallery || []).map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col shadow-2xs hover:shadow-md transition-shadow"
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
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-black/75 text-white text-[10px] font-bold uppercase">
                      {item.type === 'video' ? 'Video' : 'Photo'}
                    </span>
                  </div>
                  <div className="p-3.5">
                    <p className="text-sm font-bold text-slate-900">{item.title}</p>
                    {item.caption && (
                      <p className="text-xs text-slate-500 mt-0.5">{item.caption}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Exclusive Campaigns & Category Landing Pages */}
        {publishedLandings.length > 0 && (
          <section
            id="campaigns"
            className="bg-[#0B0B0C] text-white border-y border-orange-500/25 py-12 lg:py-14"
          >
            <div className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-6">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.22em] text-orange-400 font-semibold mb-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> Exclusive Category Campaigns
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                    Premium Look, Perfect Fit
                  </h2>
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
                      <div className="relative h-44 bg-black overflow-hidden">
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

                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div>
                          <p className="font-mono text-[11px] text-orange-400 mb-1">
                            /lp/{lp.slug}
                          </p>
                          <h3 className="text-base font-bold text-white leading-snug line-clamp-2">
                            {lp.headline}
                          </h3>
                          <p className="text-xs text-stone-400 mt-1 line-clamp-2">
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
                            {showAdminControls && onOpenAdLaunch && (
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

        <AtelierStory
          mediaType={state.websiteSettings.atelierMediaType}
          imageUrl={state.websiteSettings.atelierImage}
          videoUrl={state.websiteSettings.atelierVideoUrl}
        />
      </main>

      <Footer
        currency={currency}
        onChangeCurrency={onChangeCurrency}
        onSelectCategory={handleCategorySelect}
        onSelectAllProducts={() => {
          handleResetFilters();
          scrollToSection('collection');
        }}
        onSelectNewArrivals={handleNewArrivalsSelect}
        onSelectFlashSale={handleOfferZoneSelect}
        onOpenOrders={onOpenOrders}
        onOpenPortal={showAdminControls ? onBackToPortal : undefined}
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

      {/* Right-Edge Sticky Mini-Cart Floating Tab (GhorerBazar Style) */}
      <button
        type="button"
        onClick={handleOpenCartDrawer}
        aria-label="Open shopping cart"
        className="fixed right-0 top-1/2 -translate-y-1/2 z-30 bg-[#F97316] hover:bg-[#EA580C] text-white rounded-l-xl shadow-lg border border-r-0 border-orange-400 overflow-hidden cursor-pointer transition-transform hover:-translate-x-0.5"
      >
        <div className="px-3 py-2 flex flex-col items-center gap-0.5">
          <ShoppingBag className="w-4 h-4" />
          <span className="text-[11px] font-bold tabular-nums">{totalBagCount} Items</span>
        </div>
        <div className="bg-white text-[#EA580C] px-2.5 py-1 text-[11px] font-extrabold tabular-nums">
          {formatPrice(cartSubtotalBDT, cartSubtotalUSD, currency)}
        </div>
      </button>

      {/* Bottom-Right Back to Top Button */}
      {showBackToTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          className="fixed bottom-5 right-5 z-30 w-10 h-10 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white shadow-lg flex items-center justify-center cursor-pointer transition-transform hover:scale-105"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      )}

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
        onBuyNow={handleBuyNowFromModal}
        onPromoteProduct={
          showAdminControls && onOpenAdLaunch
            ? (prod) => {
                setSelectedProduct(null);
                onOpenAdLaunch({ type: 'product', productId: prod.id });
              }
            : undefined
        }
      />

      {/* Quick Edit Product Size & Years Modal */}
      {quickEditTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setQuickEditProductId(null)}
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveQuickEditProduct}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-5 shadow-2xl space-y-4 text-xs text-slate-900"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#EA580C]">
                  Edit Size &amp; Years
                </p>
                <h3 className="text-sm font-extrabold text-slate-900 mt-0.5">
                  {quickEditTarget.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setQuickEditProductId(null)}
                aria-label="Close edit dialog"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Sizes Editor */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="font-bold text-slate-800">Sizes (সাইজ সমূহ)</label>
                <select
                  value={qeVariantLabel}
                  onChange={(e) => setQeVariantLabel(e.target.value)}
                  className="px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-semibold"
                >
                  <option value="Size">Label: Size</option>
                  <option value="Kids Size">Label: Kids Size</option>
                  <option value="Edition">Label: Edition</option>
                </select>
              </div>

              <div className="flex flex-wrap gap-1.5 text-[10px]">
                {[
                  { label: 'S, M, L, XL', val: 'S, M, L, XL' },
                  { label: '38 (S) – 44 (XL)', val: '38 (S), 40 (M), 42 (L), 44 (XL)' },
                  { label: '2-3Y – 10-12Y', val: '2-3Y, 4-5Y, 6-7Y, 8-10Y, 10-12Y' },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setQeVariantsStr(preset.val)}
                    className="px-2 py-1 rounded-md border border-slate-200 bg-slate-50 hover:border-[#F97316] font-semibold cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {qeVariantsStr
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .map((sz) => (
                    <span
                      key={sz}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#EA580C] text-white text-[11px] font-semibold"
                    >
                      <span>{sz}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setQeVariantsStr(
                            qeVariantsStr
                              .split(',')
                              .map((s) => s.trim())
                              .filter((v) => v && v !== sz)
                              .join(', ')
                          )
                        }
                        className="hover:text-rose-200 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={qeNewSize}
                  onChange={(e) => setQeNewSize(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const clean = qeNewSize.trim();
                      if (!clean) return;
                      const list = qeVariantsStr
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean);
                      if (!list.includes(clean)) {
                        setQeVariantsStr([...list, clean].join(', '));
                      }
                      setQeNewSize('');
                    }
                  }}
                  placeholder="Add size (e.g. XXL or 46)..."
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    const clean = qeNewSize.trim();
                    if (!clean) return;
                    const list = qeVariantsStr
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean);
                    if (!list.includes(clean)) {
                      setQeVariantsStr([...list, clean].join(', '));
                    }
                    setQeNewSize('');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold cursor-pointer"
                >
                  + Add
                </button>
              </div>

              <input
                type="text"
                value={qeVariantsStr}
                onChange={(e) => setQeVariantsStr(e.target.value)}
                placeholder="Comma separated sizes: 38 (S), 40 (M), 42 (L)"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-[11px] text-slate-600"
              />
            </div>

            {/* Years Editor */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <label className="block font-bold text-slate-800">
                Years / Age Group (কত বছর / বয়সের জন্য)
              </label>
              <div className="flex flex-wrap gap-1.5 text-[10px]">
                {[
                  '18-45 Years',
                  'All Ages',
                  '2-3Y, 4-5Y, 6-7Y, 8-10Y',
                  '5-12 Years',
                  '12-18 Years',
                  '2026 Edition',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setQeYearsStr(preset)}
                    className={`px-2 py-1 rounded-md border font-semibold cursor-pointer ${
                      qeYearsStr === preset
                        ? 'bg-[#EA580C] text-white border-[#EA580C]'
                        : 'bg-slate-50 border-slate-200 hover:border-[#F97316]'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={qeYearsStr}
                onChange={(e) => setQeYearsStr(e.target.value)}
                placeholder="e.g. 18-45 Years or 2-3Y, 4-5Y, 6-7Y"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setQuickEditProductId(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white font-bold cursor-pointer"
              >
                Save Size &amp; Years
              </button>
            </div>
          </form>
        </div>
      )}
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
    initialLanding
      ? 'landing-live'
      : isAdminEntryUrl()
        ? 'portal'
        : isPublicCustomerQuery()
          ? 'storefront'
          : 'portal'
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

  // Listen to browser Back/Forward for unique /lp/<slug> and /admin routes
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
      if (isAdminEntryUrl()) {
        setViewMode('portal');
        return;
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

    setStorefrontOrders((prev) =>
      prev.map((so) =>
        so === enrichedOrder ? { ...so, orderNumber: created.orderNumber } : so
      )
    );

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

  const nextStorefrontOrderNumber = useMemo(
    () =>
      getNextAsInvoiceNumber([
        ...state.orders.map((o) => o.orderNumber),
        ...(state.deletedOrders || []).map((d) => d.order.orderNumber),
        ...(state.billingInvoices || []).map((inv) => inv.id),
      ]),
    [state.orders, state.deletedOrders, state.billingInvoices]
  );

  const sharedDrawers = (
    <>
      <CartDrawer
        isOpen={isCartOpen}
        items={cart}
        currency={currency}
        nextOrderNumber={nextStorefrontOrderNumber}
        onClose={() => setIsCartOpen(false)}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        onPlaceOrder={handlePlaceSharedBagOrder}
        onOpenOrders={() => setIsOrdersOpen(true)}
      />

      <OrdersModal
        isOpen={isOrdersOpen}
        orders={storefrontOrders}
        portalOrders={state.orders}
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
          onOpenMediaManager={() => navigateToPortal('website-customization')}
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
          isPublicCustomerView={isPublicCustomerQuery()}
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
      case 'admin-panel':
        return (
          <AdminPanelView
            initialTab="admin"
            onNavigate={handleNavigate}
            onVisitWebsite={navigateToMainWebsite}
          />
        );
      case 'admin-permissions':
        return (
          <AdminPanelView
            initialTab="permissions"
            onNavigate={handleNavigate}
            onVisitWebsite={navigateToMainWebsite}
          />
        );
      case 'admin-staff':
        return (
          <AdminPanelView
            initialTab="staff"
            onNavigate={handleNavigate}
            onVisitWebsite={navigateToMainWebsite}
          />
        );
      case 'admin-excel':
        return (
          <AdminPanelView
            initialTab="excel"
            onNavigate={handleNavigate}
            onVisitWebsite={navigateToMainWebsite}
          />
        );
      case 'admin-system':
        return (
          <AdminPanelView
            initialTab="system"
            onNavigate={handleNavigate}
            onVisitWebsite={navigateToMainWebsite}
          />
        );
      case 'admin-recycle-bin':
        return (
          <AdminPanelView
            initialTab="recycle-bin"
            onNavigate={handleNavigate}
            onVisitWebsite={navigateToMainWebsite}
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
      case 'recycle-bin':
        return <RecycleBinView onNavigate={handleNavigate} />;
      case 'export-orders':
        return <ExportOrdersView />;
      case 'order-settings':
        return <OrderSettingsView />;
      case 'products':
        return <ProductsListView />;
      case 'supply':
        return <SupplyView />;
      case 'analytics-overview':
        return <OverviewAnalyticsView />;
      case 'sales-report':
        return <SalesReportView />;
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
      <OfflineIndicator />
    </PortalProvider>
  );
}
