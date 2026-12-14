import React, { useState } from 'react';
import { ChevronDown, Mail, MapPin, Phone } from 'lucide-react';
import { Currency, ProductCategory } from '../types';
import { LandingPage, PolicyPageItem, SocialLinkItem } from '../portal/types';
import { SocialIconGlyph } from './portal/SocialIconGlyph';

interface FooterProps {
  currency: Currency;
  onChangeCurrency: (currency: Currency) => void;
  onSelectCategory: (category: ProductCategory) => void;
  onSelectAllProducts?: () => void;
  onSelectNewArrivals?: () => void;
  onSelectFlashSale?: () => void;
  onOpenOrders: () => void;
  onOpenPortal?: () => void;
  socialLinks?: SocialLinkItem[];
  policyPages?: PolicyPageItem[];
  onOpenPolicy?: (policy: PolicyPageItem) => void;
  publishedLandings?: LandingPage[];
  onOpenLanding?: (lp: LandingPage) => void;
  supportAddress?: string;
  supportPhone?: string;
  supportEmail?: string;
}

const PRIMARY_SUPPORT_IDS = [
  'about-us',
  'contact-us',
  'privacy-policy',
  'terms-and-conditions',
] as const;

export const Footer: React.FC<FooterProps> = ({
  currency,
  onChangeCurrency,
  onSelectCategory,
  onSelectAllProducts,
  onSelectNewArrivals,
  onSelectFlashSale,
  onOpenOrders,
  onOpenPortal,
  socialLinks = [],
  policyPages = [],
  onOpenPolicy,
  publishedLandings = [],
  onOpenLanding,
  supportAddress = 'ইসলাম পুর কুমার টলি, Jarif Manjil, Khalekujjaman Commissioner Road, Dholpur, Jatrabari',
  supportPhone = '01741110872, 01761459093',
  supportEmail = 'concierge@asluxurycollection.com',
}) => {
  const [showAllPolicies, setShowAllPolicies] = useState(false);

  const footerSocials = socialLinks
    .filter((s) => s.enabled && s.showInFooter)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const publishedPolicies = policyPages.filter((p) => p.status === 'published' && p.showInFooter);

  const primaryPolicies = PRIMARY_SUPPORT_IDS.map((id) =>
    publishedPolicies.find((p) => p.id === id)
  ).filter((p): p is PolicyPageItem => Boolean(p));

  const extraPolicies = publishedPolicies.filter(
    (p) => !PRIMARY_SUPPORT_IDS.includes(p.id as (typeof PRIMARY_SUPPORT_IDS)[number])
  );

  const parsedPhones = supportPhone
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  const whatsappPhone = parsedPhones[0] || '01741110872';
  const secondaryPhone = parsedPhones[1] || '01761459093';
  const whatsappDigits = whatsappPhone.replace(/\D/g, '');
  const waHref = whatsappDigits.startsWith('88')
    ? `https://wa.me/${whatsappDigits}`
    : `https://wa.me/88${whatsappDigits}`;

  return (
    <footer className="bg-[#0B0B0C] text-[#D6D3CE] border-t border-white/10">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
        {/* Column 1: Brand Identity */}
        <div className="md:col-span-4 space-y-5">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-lg border border-[#C9A23F] flex items-center justify-center shrink-0">
              <span className="font-serif text-base font-semibold tracking-wider text-[#D4AF37]">
                AS
              </span>
            </div>
            <div>
              <p className="font-serif text-xl font-semibold text-white leading-tight">
                AS Luxury
              </p>
              <p className="text-[10px] tracking-[0.28em] text-stone-400 uppercase mt-0.5">
                COLLECTION
              </p>
            </div>
          </div>

          <p className="text-sm text-stone-400 leading-relaxed max-w-xs">
            Bespoke menswear atelier — tailored blazers, cotton-silk Panjabi sets &amp; royal Prince Coats. Crafted for the modern Bangladeshi gentleman.
          </p>
        </div>

        {/* Column 2: SHOP */}
        <div className="md:col-span-2 space-y-3 text-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D4AF37] mb-4">
            SHOP
          </p>
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => (onSelectAllProducts ? onSelectAllProducts() : onSelectCategory('All'))}
              className="block text-left text-stone-300 hover:text-white transition-colors cursor-pointer"
            >
              All Products
            </button>
            <button
              type="button"
              onClick={() => onSelectCategory('All')}
              className="block text-left text-stone-300 hover:text-white transition-colors cursor-pointer"
            >
              Categories
            </button>
            <button
              type="button"
              onClick={() => (onSelectNewArrivals ? onSelectNewArrivals() : onSelectCategory('All'))}
              className="block text-left text-stone-300 hover:text-white transition-colors cursor-pointer"
            >
              New Arrivals
            </button>
            <button
              type="button"
              onClick={() => (onSelectFlashSale ? onSelectFlashSale() : onSelectCategory('All'))}
              className="block text-left text-stone-300 hover:text-white transition-colors cursor-pointer"
            >
              Flash Sale
            </button>
            {publishedLandings.slice(0, 5).map((lp) => (
              <button
                key={lp.id}
                type="button"
                onClick={() => onOpenLanding?.(lp)}
                className="block text-left text-stone-400 hover:text-[#F97316] text-xs transition-colors cursor-pointer truncate max-w-full"
              >
                {lp.categoryTag || 'Campaign'}: /lp/{lp.slug}
              </button>
            ))}
          </div>
        </div>

        {/* Column 3: SUPPORT */}
        <div className="md:col-span-3 space-y-3 text-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D4AF37] mb-4">
            SUPPORT
          </p>
          <div className="space-y-2.5">
            {primaryPolicies.map((pol) => (
              <button
                key={pol.id}
                type="button"
                onClick={() => onOpenPolicy?.(pol)}
                className="block text-left text-stone-300 hover:text-white transition-colors cursor-pointer"
              >
                {pol.id === 'contact-us'
                  ? 'Contact'
                  : pol.id === 'terms-and-conditions'
                    ? 'Terms & Conditions'
                    : pol.titleEn}
              </button>
            ))}

            {extraPolicies.length > 0 && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowAllPolicies((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-xs text-stone-400 hover:text-[#D4AF37] transition-colors cursor-pointer"
                >
                  <span>{showAllPolicies ? 'Hide More Policies' : 'More Policies'}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${showAllPolicies ? 'rotate-180' : ''}`}
                  />
                </button>

                {showAllPolicies && (
                  <div className="mt-2.5 pl-2.5 border-l border-white/10 grid grid-cols-1 gap-1.5 text-xs">
                    {extraPolicies.map((pol) => (
                      <button
                        key={pol.id}
                        type="button"
                        onClick={() => onOpenPolicy?.(pol)}
                        className="text-left text-stone-400 hover:text-white transition-colors cursor-pointer py-0.5"
                      >
                        {pol.titleEn}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Column 4: CONTACT */}
        <div className="md:col-span-3 space-y-3 text-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D4AF37] mb-4">
            CONTACT
          </p>
          <div className="space-y-3 text-stone-300">
            <a
              href={`tel:${secondaryPhone.replace(/\s+/g, '')}`}
              className="flex items-center gap-2.5 hover:text-white transition-colors"
            >
              <Phone className="w-4 h-4 text-[#D4AF37] shrink-0" aria-hidden="true" />
              <span className="tabular-nums">{secondaryPhone}</span>
            </a>

            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 hover:text-white transition-colors"
            >
              <Phone className="w-4 h-4 text-[#D4AF37] shrink-0" aria-hidden="true" />
              <span className="tabular-nums">{whatsappPhone} (WhatsApp)</span>
            </a>

            <a
              href={`mailto:${supportEmail}`}
              className="flex items-center gap-2.5 hover:text-white transition-colors"
            >
              <Mail className="w-4 h-4 text-[#D4AF37] shrink-0" aria-hidden="true" />
              <span className="truncate">{supportEmail}</span>
            </a>

            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" aria-hidden="true" />
              <span className="text-xs leading-relaxed text-stone-300">{supportAddress}</span>
            </div>
          </div>

          {footerSocials.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-2">
              {footerSocials.map((soc) => (
                <a
                  key={soc.id}
                  href={soc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={soc.label}
                  aria-label={soc.label}
                  className="w-9 h-9 rounded-lg border border-white/15 bg-white/[0.03] text-stone-300 hover:border-[#D4AF37] hover:text-[#D4AF37] flex items-center justify-center transition-colors"
                >
                  <SocialIconGlyph
                    platform={soc.platform}
                    customIcon={soc.customIcon}
                    className="w-4 h-4"
                  />
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Copyright & Utility Strip */}
      <div className="border-t border-white/10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-400">
          <span>© {new Date().getFullYear()} AS LUXURY COLLECTION. All rights reserved.</span>

          <div className="flex items-center gap-4">
            {onOpenPortal && (
              <button
                type="button"
                onClick={onOpenPortal}
                className="text-xs font-semibold text-[#D4AF37] hover:text-white border-b border-[#D4AF37]/50 hover:border-white py-0.5 transition-colors cursor-pointer"
              >
                Dashboard
              </button>
            )}
            <button
              type="button"
              onClick={onOpenOrders}
              className="text-xs font-medium text-stone-300 hover:text-[#D4AF37] border-b border-white/25 hover:border-[#D4AF37] py-0.5 transition-colors cursor-pointer"
            >
              Order Lookup
            </button>

            <div className="inline-flex items-center border border-white/15 rounded-md overflow-hidden text-xs">
              <button
                type="button"
                onClick={() => onChangeCurrency('BDT')}
                className={`px-2.5 py-1 cursor-pointer transition-colors ${
                  currency === 'BDT'
                    ? 'bg-[#D4AF37] text-[#0B0B0C] font-semibold'
                    : 'text-stone-400 hover:text-white'
                }`}
              >
                BDT ৳
              </button>
              <button
                type="button"
                onClick={() => onChangeCurrency('USD')}
                className={`px-2.5 py-1 cursor-pointer transition-colors ${
                  currency === 'USD'
                    ? 'bg-[#D4AF37] text-[#0B0B0C] font-semibold'
                    : 'text-stone-400 hover:text-white'
                }`}
              >
                USD $
              </button>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
