import React, { useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Percent, Sparkles, Tag } from 'lucide-react';
import { HERO_CAMPAIGN_IMAGE } from '../data/products';
import { ProductCategory } from '../types';
import { SmartVideoPlayer } from './SmartVideoPlayer';

interface FeaturedCategoryTile {
  name: string;
  image?: string;
  categoryKey: ProductCategory;
  isOffer?: boolean;
}

interface HeroProps {
  onExplore: () => void;
  onSelectOfferZone: () => void;
  onSelectCategory: (category: ProductCategory) => void;
  heroTitle?: string;
  heroSubtitle?: string;
  heroMediaType?: 'image' | 'video';
  heroImage?: string;
  heroVideoUrl?: string;
  secondaryBannerMediaType?: 'image' | 'video';
  secondaryBannerImage?: string;
  secondaryBannerVideoUrl?: string;
  secondaryBannerTitle?: string;
  secondaryBannerCta?: string;
  featuredCategories?: FeaturedCategoryTile[];
}

const DEFAULT_SECONDARY_IMG = '/src/assets/images/hero_luxury_campaign_1797063883209.jpg';

export const Hero: React.FC<HeroProps> = ({
  onExplore,
  onSelectOfferZone,
  onSelectCategory,
  heroTitle,
  heroSubtitle,
  heroMediaType,
  heroImage,
  heroVideoUrl,
  secondaryBannerMediaType,
  secondaryBannerImage,
  secondaryBannerVideoUrl,
  secondaryBannerTitle,
  secondaryBannerCta,
  featuredCategories = [],
}) => {
  const [slideIdx, setSlideIdx] = useState(0);

  const showHeroVideo = heroMediaType === 'video' && Boolean(heroVideoUrl?.trim());
  const primaryHeroImage = heroImage?.trim() || HERO_CAMPAIGN_IMAGE;

  const slides: {
    id: string;
    mediaType: 'image' | 'video';
    imageUrl: string;
    videoUrl?: string;
    title: string;
    subtitle: string;
    ctaLabel: string;
    onCta: () => void;
  }[] = [
    {
      id: 'main-slide',
      mediaType: showHeroVideo ? 'video' : 'image',
      imageUrl: primaryHeroImage,
      videoUrl: heroVideoUrl,
      title: heroTitle || 'AS Luxury Collection — Royal Tailoring & Festive Drop',
      subtitle:
        heroSubtitle ||
        'Premium Blazers, Cotton-Silk Panjabi Sets & Prince Coats. Cash on Delivery Nationwide.',
      ctaLabel: 'Shop Collection',
      onCta: onExplore,
    },
    {
      id: 'offer-slide',
      mediaType: 'image',
      imageUrl: DEFAULT_SECONDARY_IMG,
      title: 'Signature Blazers, Panjabi & Prince Coat Offer Zone',
      subtitle: 'Save up to ৳1,000 on seasonal formal & festive tailoring with free parcel inspection.',
      ctaLabel: 'Browse Offer Zone',
      onCta: onSelectOfferZone,
    },
  ];

  const activeSlide = slides[slideIdx % slides.length];
  const showSecondaryVideo =
    secondaryBannerMediaType === 'video' && Boolean(secondaryBannerVideoUrl?.trim());
  const resolvedSecondaryImg = secondaryBannerImage?.trim() || DEFAULT_SECONDARY_IMG;

  return (
    <section id="top" className="bg-[#FAF8F5] pt-5 pb-8 border-b border-slate-200/70">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-8">
        {/* Dual Promo Banner Grid (GhorerBazar Style) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Left ~2/3 Primary Banner Slider */}
          <div className="lg:col-span-8 relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 min-h-[240px] sm:min-h-[340px] lg:min-h-[370px] shadow-xs group">
            {activeSlide.mediaType === 'video' && activeSlide.videoUrl ? (
              <SmartVideoPlayer
                url={activeSlide.videoUrl}
                title={activeSlide.title}
                poster={activeSlide.imageUrl}
                className="w-full h-full min-h-[240px] sm:min-h-[340px] lg:min-h-[370px]"
              />
            ) : (
              <>
                <img
                  src={activeSlide.imageUrl}
                  alt={activeSlide.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full min-h-[240px] sm:min-h-[340px] lg:min-h-[370px] object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent pointer-events-none" />
                <div className="absolute inset-y-0 left-0 flex flex-col justify-end sm:justify-center p-5 sm:p-8 max-w-lg text-white">
                  <span className="inline-flex items-center gap-1.5 w-fit px-2.5 py-1 rounded-md bg-[#F97316] text-white text-[11px] font-bold uppercase tracking-wider mb-3">
                    <Sparkles className="w-3 h-3" /> AS Luxury Atelier
                  </span>
                  <h1 className="text-xl sm:text-3xl font-extrabold leading-tight drop-shadow-xs">
                    {activeSlide.title}
                  </h1>
                  <p className="text-xs sm:text-sm text-zinc-200 mt-2 line-clamp-2">
                    {activeSlide.subtitle}
                  </p>
                  <button
                    type="button"
                    onClick={activeSlide.onCta}
                    className="mt-4 w-fit inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer"
                  >
                    <span>{activeSlide.ctaLabel}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </>
            )}

            {/* Left / Right Slider Arrows */}
            <button
              type="button"
              onClick={() => setSlideIdx((i) => (i - 1 + slides.length) % slides.length)}
              aria-label="Previous banner"
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg bg-white/95 hover:bg-white text-[#F97316] flex items-center justify-center shadow-md cursor-pointer transition-transform hover:scale-105"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setSlideIdx((i) => (i + 1) % slides.length)}
              aria-label="Next banner"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg bg-white/95 hover:bg-white text-[#F97316] flex items-center justify-center shadow-md cursor-pointer transition-transform hover:scale-105"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Right ~1/3 Secondary Promo / Offer Card */}
          <div className="lg:col-span-4 relative rounded-2xl overflow-hidden border border-slate-200 bg-[#0B4F46] min-h-[220px] sm:min-h-[300px] lg:min-h-[370px] shadow-xs">
            {showSecondaryVideo ? (
              <SmartVideoPlayer
                url={secondaryBannerVideoUrl}
                title={secondaryBannerTitle || 'Exclusive Offer Video'}
                poster={resolvedSecondaryImg}
                className="w-full h-full min-h-[220px] sm:min-h-[300px] lg:min-h-[370px]"
              />
            ) : (
              <div
                role="button"
                tabIndex={0}
                onClick={onSelectOfferZone}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectOfferZone();
                  }
                }}
                className="relative w-full h-full min-h-[220px] sm:min-h-[300px] lg:min-h-[370px] cursor-pointer group"
              >
                <img
                  src={resolvedSecondaryImg}
                  alt={secondaryBannerTitle || 'Offer Zone'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#062C26]/95 via-[#062C26]/45 to-black/25" />
                <div className="absolute inset-0 p-5 sm:p-6 flex flex-col justify-between text-white">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-bold">
                      <Percent className="w-3 h-3" /> Offer Zone
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-black/50 text-[11px] font-semibold">
                      48h Express COD
                    </span>
                  </div>

                  <div>
                    <h2 className="text-lg sm:text-xl font-extrabold leading-snug">
                      {secondaryBannerTitle || 'সিজনের সেরা লাক্সারি কালেকশন ও ডিসকাউন্ট'}
                    </h2>
                    <p className="text-xs text-emerald-100 mt-1">
                      সরাসরি ডিসকাউন্ট ও কুরিয়ার ভেরিফায়েড ডেলিভারি
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold shadow-sm">
                      <span>{secondaryBannerCta || 'অর্ডার করুন এখনই'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Centered Featured Categories Strip (GhorerBazar Style) */}
        {featuredCategories.length > 0 && (
          <div className="pt-2">
            <h2 className="text-center text-lg sm:text-xl font-bold text-slate-800 mb-5">
              Featured Categories
            </h2>
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5">
              {featuredCategories.map((cat) => (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => (cat.isOffer ? onSelectOfferZone() : onSelectCategory(cat.categoryKey))}
                  className="group w-[132px] sm:w-[152px] bg-white rounded-2xl border border-slate-200/90 hover:border-[#F97316] p-3 flex flex-col items-center text-center shadow-2xs hover:shadow-md transition-all cursor-pointer"
                >
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden bg-slate-50 flex items-center justify-center mb-2.5">
                    {cat.image ? (
                      <img
                        src={cat.image}
                        alt={cat.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <Tag className="w-7 h-7 text-[#F97316]" />
                    )}
                  </div>
                  <span className="text-xs sm:text-[13px] font-semibold text-slate-800 group-hover:text-[#EA580C] line-clamp-1">
                    {cat.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
