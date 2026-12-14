import React, { useState } from 'react';
import { LayoutDashboard, Megaphone, Menu, ShoppingBag, X } from 'lucide-react';
import { SocialLinkItem } from '../portal/types';
import { SocialIconGlyph } from './portal/SocialIconGlyph';

interface NavbarProps {
  cartCount: number;
  onOpenCart: () => void;
  onOpenOrders: () => void;
  onNavigateSection: (sectionId: string, filterNewOnly?: boolean) => void;
  onOpenPortal?: () => void;
  onOpenAdLaunch?: () => void;
  announcementText?: string;
  socialLinks?: SocialLinkItem[];
}

export const Navbar: React.FC<NavbarProps> = ({
  cartCount,
  onOpenCart,
  onOpenOrders,
  onNavigateSection,
  onOpenPortal,
  onOpenAdLaunch,
  announcementText,
  socialLinks = [],
}) => {
  const [bannerVisible, setBannerVisible] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const headerSocials = socialLinks
    .filter((s) => s.enabled && s.showInHeader)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const handleNavClick = (sectionId: string, filterNewOnly = false) => {
    setMobileMenuOpen(false);
    onNavigateSection(sectionId, filterNewOnly);
  };

  return (
    <div className="sticky top-0 z-40 bg-[#FCF9F4]/95 backdrop-blur-md border-b border-[#E5DDD0]">
      {bannerVisible && (
        <div className="bg-gradient-to-r from-[#0B4F46] via-[#1B3A6B] to-[#7A1833] text-[#FAF8F5] h-9 px-4 flex items-center justify-between text-xs tracking-wide border-b border-[#D4AF37]/35">
          <div className="flex items-center gap-1.5 shrink-0">
            {onOpenPortal && (
              <button
                type="button"
                onClick={onOpenPortal}
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#D4AF37] hover:bg-[#E3C15A] text-[#0B0B0C] text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <LayoutDashboard className="w-3 h-3" />
                <span>Dashboard</span>
              </button>
            )}
            {onOpenAdLaunch && (
              <button
                type="button"
                onClick={onOpenAdLaunch}
                title="Promote directly on Facebook, TikTok & YouTube"
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#EA580C] hover:bg-[#F97316] text-white text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Megaphone className="w-3 h-3" />
                <span className="hidden sm:inline">Run Ads</span>
              </button>
            )}
            {!onOpenPortal && !onOpenAdLaunch && (
              <span className="w-6 shrink-0" aria-hidden="true" />
            )}
          </div>
          <p className="truncate text-center font-medium px-2">
            {announcementText ||
              'Complimentary insured delivery over ৳15,000 ($150) · Cash on Delivery available nationwide'}
          </p>
          <button
            type="button"
            onClick={() => setBannerVisible(false)}
            aria-label="Dismiss announcement"
            className="w-6 h-6 flex items-center justify-center text-[#FAF8F5]/80 hover:text-white transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4AF37]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <header className="max-w-[1280px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="font-serif text-lg sm:text-xl font-semibold tracking-[0.14em] uppercase text-[#171513] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4F46] rounded-sm"
        >
          AS LUXURY COLLECTION
        </a>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4A453E]">
          <button
            type="button"
            onClick={() => handleNavClick('collection', false)}
            className="hover:text-[#0B4F46] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#C68B2C] cursor-pointer"
          >
            Collection
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('collection', true)}
            className="hover:text-[#0B4F46] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#C68B2C] cursor-pointer"
          >
            New Arrivals
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('atelier')}
            className="hover:text-[#0B4F46] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#C68B2C] cursor-pointer"
          >
            Atelier
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('campaigns')}
            className="hover:text-[#0B4F46] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#EA580C] cursor-pointer"
          >
            Campaigns
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenOrders();
            }}
            className="hover:text-[#0B4F46] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#C68B2C] cursor-pointer"
          >
            Orders
          </button>
        </nav>

        {/* Zone 3: Header Social Icons + Primary Bag Action */}
        <div className="flex items-center gap-2.5 shrink-0">
          {headerSocials.length > 0 && (
            <div className="hidden lg:flex items-center gap-1 pr-2.5 border-r border-[#E5DDD0]">
              {headerSocials.slice(0, 4).map((soc) => (
                <a
                  key={soc.id}
                  href={soc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={soc.label}
                  aria-label={soc.label}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#57534E] hover:text-[#0B4F46] hover:bg-[#EDF5F2] transition-colors"
                >
                  <SocialIconGlyph platform={soc.platform} customIcon={soc.customIcon} className="w-3.5 h-3.5" />
                </a>
              ))}
            </div>
          )}

          {onOpenAdLaunch && (
            <button
              type="button"
              onClick={onOpenAdLaunch}
              title="Run Facebook, TikTok & YouTube Ads directly"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-[#EA580C] bg-[#FFF4EC] text-[#C2410C] hover:bg-[#EA580C] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              <Megaphone className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Run Ads</span>
            </button>
          )}

          {onOpenPortal && (
            <button
              type="button"
              onClick={onOpenPortal}
              title="Go to Merchant Dashboard"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold border border-[#C68B2C] bg-[#FDF6E7] text-[#171513] hover:bg-[#D4AF37] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              <LayoutDashboard className="w-4 h-4 text-[#0B4F46]" aria-hidden="true" />
              <span className="hidden sm:inline">Dashboard</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium bg-[#0B4F46] text-white hover:bg-[#083D36] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C68B2C]"
          >
            <ShoppingBag className="w-4 h-4 text-[#F3D179]" aria-hidden="true" />
            <span className="tabular-nums">Bag ({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 border border-[#E5DDD0] text-[#171513] hover:bg-[#F3EEE6] transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#E5DDD0] bg-[#FCF9F4] px-4 py-3 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => handleNavClick('collection', false)}
            className="text-left px-2 py-2.5 text-sm font-medium text-[#171513] hover:bg-[#EDF5F2] hover:text-[#0B4F46]"
          >
            Collection
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('collection', true)}
            className="text-left px-2 py-2.5 text-sm font-medium text-[#171513] hover:bg-[#EDF5F2] hover:text-[#0B4F46]"
          >
            New Arrivals
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('atelier')}
            className="text-left px-2 py-2.5 text-sm font-medium text-[#171513] hover:bg-[#EDF5F2] hover:text-[#0B4F46]"
          >
            Atelier
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('campaigns')}
            className="text-left px-2 py-2.5 text-sm font-medium text-[#171513] hover:bg-[#EDF5F2] hover:text-[#0B4F46]"
          >
            Campaigns
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenOrders();
            }}
            className="text-left px-2 py-2.5 text-sm font-medium text-[#171513] hover:bg-[#EDF5F2] hover:text-[#0B4F46]"
          >
            Orders
          </button>
          {onOpenAdLaunch && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAdLaunch();
              }}
              className="mt-1 inline-flex items-center gap-2 px-3 py-2.5 text-sm font-semibold bg-[#EA580C] text-white"
            >
              <Megaphone className="w-4 h-4" />
              <span>Run Ads (Facebook · TikTok · YouTube)</span>
            </button>
          )}
          {onOpenPortal && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenPortal();
              }}
              className="mt-1 inline-flex items-center gap-2 px-3 py-2.5 text-sm font-semibold bg-[#0B4F46] text-white"
            >
              <LayoutDashboard className="w-4 h-4 text-[#F3D179]" />
              <span>Dashboard (Admin Portal)</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
