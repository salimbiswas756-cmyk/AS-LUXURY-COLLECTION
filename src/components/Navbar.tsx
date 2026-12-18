import React, { useState } from 'react';
import {
  Camera,
  Heart,
  LayoutDashboard,
  Megaphone,
  Menu,
  Search,
  ShoppingCart,
  Tag,
  Truck,
  X,
} from 'lucide-react';
import { Currency, ProductCategory } from '../types';
import { SocialLinkItem } from '../portal/types';
import { SocialIconGlyph } from './portal/SocialIconGlyph';
import { PWAInstallButton } from './PWAInstallBanner';

interface NavbarProps {
  cartCount: number;
  wishlistCount: number;
  currency: Currency;
  onChangeCurrency: (c: Currency) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit: () => void;
  categories: ProductCategory[];
  activeCategory: ProductCategory;
  offerZoneActive: boolean;
  newArrivalsActive: boolean;
  savedActive: boolean;
  onSelectHome: () => void;
  onSelectCategory: (cat: ProductCategory) => void;
  onSelectOfferZone: () => void;
  onSelectNewArrivals: () => void;
  onToggleSaved: () => void;
  onNavigateSection: (sectionId: string) => void;
  onOpenCart: () => void;
  onOpenOrders: () => void;
  onOpenPortal?: () => void;
  onOpenMediaManager?: () => void;
  onOpenAdLaunch?: () => void;
  announcementText?: string;
  socialLinks?: SocialLinkItem[];
}

export const Navbar: React.FC<NavbarProps> = ({
  cartCount,
  wishlistCount,
  currency,
  onChangeCurrency,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  categories,
  activeCategory,
  offerZoneActive,
  newArrivalsActive,
  savedActive,
  onSelectHome,
  onSelectCategory,
  onSelectOfferZone,
  onSelectNewArrivals,
  onToggleSaved,
  onNavigateSection,
  onOpenCart,
  onOpenOrders,
  onOpenPortal,
  onOpenMediaManager,
  onOpenAdLaunch,
  announcementText,
  socialLinks = [],
}) => {
  const [bannerVisible, setBannerVisible] = useState(true);
  const [moreOpen, setMoreOpen] = useState(false);

  const headerSocials = socialLinks
    .filter((s) => s.enabled && s.showInHeader)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const navCategories = categories.filter((c) => c !== 'All');

  return (
    <div className="sticky top-0 z-40 bg-white shadow-xs">
      {/* Compact Top Announcement Strip with Digital Color & Movement */}
      {bannerVisible && (
        <div className="bg-[#0F1014] border-b border-white/10 text-white h-9 px-3 sm:px-4 flex items-center justify-between gap-2 text-[11px] sm:text-xs">
          <div className="hidden sm:flex items-center gap-2 shrink-0">
            <span className="text-[#F97316] font-extrabold tracking-wide">AS LUXURY</span>
            <span className="text-zinc-600">·</span>
            <span className="text-zinc-300 tabular-nums">01741110872</span>
          </div>
          <div
            className="digital-marquee-wrap flex-1 min-w-0 overflow-hidden mx-1 sm:mx-3"
            title={
              announcementText ||
              'Welcome To AS LUXURY COLLECTION ✨ স্টাইল নয় শুধু, এ আপনার ব্যক্তিত্বের প্রকাশ। প্রতিটি আয়োজনে আপনার স্টাইল হোক সেরা।'
            }
          >
            <div className="digital-marquee-track">
              {[0, 1].map((dup) => (
                <span
                  key={dup}
                  aria-hidden={dup === 1}
                  className="digital-color-text font-bold tracking-wide text-xs sm:text-[13px] whitespace-nowrap pr-14"
                >
                  {announcementText ||
                    'Welcome To AS LUXURY COLLECTION ✨ স্টাইল নয় শুধু, এ আপনার ব্যক্তিত্বের প্রকাশ। প্রতিটি আয়োজনে আপনার স্টাইল হোক সেরা।'}
                </span>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setBannerVisible(false)}
            aria-label="Dismiss announcement"
            className="w-6 h-6 flex items-center justify-center text-zinc-400 hover:text-white transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main White Header (GhorerBazar Style) */}
      <header className="max-w-[1320px] mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3 sm:gap-6">
        {/* Left: Clean Brand Logo */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectHome();
          }}
          className="flex items-center gap-2.5 shrink-0 focus-visible:outline-none"
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl border-2 border-[#F97316] bg-[#FFF7ED] flex items-center justify-center shrink-0">
            <span className="font-serif text-base font-bold text-[#EA580C]">AS</span>
          </div>
          <div className="leading-tight">
            <span className="block text-sm sm:text-base font-extrabold tracking-tight text-[#EA580C]">
              AS LUXURY
            </span>
            <span className="block text-[9px] sm:text-[10px] font-semibold tracking-[0.22em] text-slate-500 uppercase">
              COLLECTION
            </span>
          </div>
        </a>

        {/* Center: Wide Search Bar (Desktop & Tablet) */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSearchSubmit();
          }}
          className="hidden md:flex flex-1 max-w-xl items-center bg-[#F3F4F6] border border-slate-200 focus-within:border-[#F97316] focus-within:bg-white rounded-lg overflow-hidden transition-colors"
        >
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search in AS Luxury (Blazer, Panjabi, Prince Coat)..."
            aria-label="Search products"
            className="flex-1 bg-transparent px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Search"
            className="px-4 py-2.5 text-slate-600 hover:text-[#EA580C] cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>
        </form>

        {/* Right: Clean Action Buttons (Track Order, Dashboard, Wishlist, Cart, More) */}
        <div className="flex items-center gap-1.5 sm:gap-4 shrink-0">
          <PWAInstallButton variant="navbar" />

          <button
            type="button"
            onClick={onOpenOrders}
            className="flex flex-col items-center justify-center px-2 py-1 text-slate-700 hover:text-[#EA580C] transition-colors cursor-pointer"
          >
            <Truck className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
            <span className="text-[10px] sm:text-[11px] font-medium mt-0.5 whitespace-nowrap">
              Track Order
            </span>
          </button>

          {onOpenPortal && (
            <button
              type="button"
              onClick={onOpenPortal}
              className="flex flex-col items-center justify-center px-2 py-1 text-slate-700 hover:text-[#EA580C] transition-colors cursor-pointer"
            >
              <LayoutDashboard className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
              <span className="text-[10px] sm:text-[11px] font-medium mt-0.5 whitespace-nowrap">
                Dashboard
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleSaved}
            className={`relative flex flex-col items-center justify-center px-2 py-1 transition-colors cursor-pointer ${
              savedActive ? 'text-[#EA580C]' : 'text-slate-700 hover:text-[#EA580C]'
            }`}
          >
            <div className="relative">
              <Heart className={`w-4 h-4 sm:w-[18px] sm:h-[18px] ${savedActive ? 'fill-[#EA580C]' : ''}`} />
              {wishlistCount > 0 && (
                <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-slate-800 text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                  {wishlistCount}
                </span>
              )}
            </div>
            <span className="hidden sm:inline text-[11px] font-medium mt-0.5">Wishlist</span>
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="relative flex flex-col items-center justify-center px-2 py-1 text-slate-700 hover:text-[#EA580C] transition-colors cursor-pointer"
          >
            <div className="relative">
              <ShoppingCart className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
              <span className="absolute -top-1.5 -right-2 min-w-[17px] h-[17px] px-1 rounded-full bg-[#F97316] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {cartCount}
              </span>
            </div>
            <span className="text-[10px] sm:text-[11px] font-medium mt-0.5">Cart</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setMoreOpen((prev) => !prev)}
              aria-label="More options"
              className="flex flex-col items-center justify-center px-2 py-1 text-slate-700 hover:text-[#EA580C] transition-colors cursor-pointer"
            >
              {moreOpen ? (
                <X className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
              ) : (
                <Menu className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
              )}
              <span className="hidden sm:inline text-[11px] font-medium mt-0.5">More</span>
            </button>

            {moreOpen && (
              <div
                className="absolute right-0 mt-2 w-64 bg-white rounded-xl border border-slate-200 shadow-xl p-3 space-y-2.5 z-50"
                onMouseLeave={() => setMoreOpen(false)}
              >
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span className="text-xs font-semibold text-slate-600">Currency</span>
                  <div className="inline-flex rounded-lg border border-slate-200 overflow-hidden text-xs">
                    <button
                      type="button"
                      onClick={() => onChangeCurrency('BDT')}
                      className={`px-2.5 py-1 font-semibold cursor-pointer ${
                        currency === 'BDT' ? 'bg-[#F97316] text-white' : 'bg-white text-slate-600'
                      }`}
                    >
                      BDT ৳
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeCurrency('USD')}
                      className={`px-2.5 py-1 font-semibold cursor-pointer ${
                        currency === 'USD' ? 'bg-[#F97316] text-white' : 'bg-white text-slate-600'
                      }`}
                    >
                      USD $
                    </button>
                  </div>
                </div>

                {onOpenMediaManager && (
                  <button
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      onOpenMediaManager();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-orange-50 hover:bg-orange-100 text-[#C2410C] text-xs font-bold cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Upload Photo &amp; Video</span>
                  </button>
                )}

                {onOpenAdLaunch && (
                  <button
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      onOpenAdLaunch();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Megaphone className="w-4 h-4 text-[#F97316]" />
                    <span>Run Facebook / TikTok Ads</span>
                  </button>
                )}

                <PWAInstallButton variant="menu" />

                {headerSocials.length > 0 && (
                  <div className="pt-1 border-t border-slate-100 flex items-center gap-2">
                    {headerSocials.slice(0, 5).map((soc) => (
                      <a
                        key={soc.id}
                        href={soc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={soc.label}
                        className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-orange-50 text-slate-600 hover:text-[#EA580C] flex items-center justify-center"
                      >
                        <SocialIconGlyph
                          platform={soc.platform}
                          customIcon={soc.customIcon}
                          className="w-3.5 h-3.5"
                        />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Search Bar */}
      <div className="md:hidden px-4 pb-2.5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSearchSubmit();
          }}
          className="flex items-center bg-[#F3F4F6] border border-slate-200 rounded-lg overflow-hidden"
        >
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search in AS Luxury..."
            aria-label="Search products"
            className="flex-1 bg-transparent px-3.5 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Search"
            className="px-3 py-2 text-slate-600 hover:text-[#EA580C] cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Full-Width Dark Category Navigation Strip (GhorerBazar Style) */}
      <nav className="bg-[#0B1215] text-white border-t border-white/10">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar py-2 text-xs sm:text-[13px] font-medium">
          <button
            type="button"
            onClick={onSelectOfferZone}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              offerZoneActive
                ? 'bg-[#F97316] text-white font-semibold'
                : 'text-[#FDBA74] hover:bg-white/10'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            <span>Offer Zone</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectCategory('All')}
            className={`px-3 py-1.5 rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeCategory === 'All' && !offerZoneActive && !newArrivalsActive && !savedActive
                ? 'bg-white/15 text-white font-semibold'
                : 'text-zinc-200 hover:text-white hover:bg-white/10'
            }`}
          >
            All Products
          </button>

          <button
            type="button"
            onClick={onSelectNewArrivals}
            className={`px-3 py-1.5 rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              newArrivalsActive
                ? 'bg-[#F97316] text-white font-semibold'
                : 'text-zinc-200 hover:text-white hover:bg-white/10'
            }`}
          >
            New Arrivals
          </button>

          {navCategories.map((cat) => {
            const isActive = activeCategory === cat && !offerZoneActive && !newArrivalsActive;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onSelectCategory(cat)}
                className={`px-3 py-1.5 rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#F97316] text-white font-semibold'
                    : 'text-zinc-200 hover:text-white hover:bg-white/10'
                }`}
              >
                {cat}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => onNavigateSection('lookbook-media')}
            className="px-3 py-1.5 rounded-md whitespace-nowrap shrink-0 text-zinc-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            Photo &amp; Video
          </button>

          <button
            type="button"
            onClick={() => onNavigateSection('campaigns')}
            className="px-3 py-1.5 rounded-md whitespace-nowrap shrink-0 text-zinc-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            Campaigns
          </button>

          {onOpenMediaManager && (
            <button
              type="button"
              onClick={onOpenMediaManager}
              className="ml-auto hidden lg:inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-white/10 hover:bg-[#F97316] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Upload Photo / Video</span>
            </button>
          )}
        </div>
      </nav>
    </div>
  );
};
