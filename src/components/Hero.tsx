import React from 'react';
import { ArrowRight } from 'lucide-react';
import { HERO_CAMPAIGN_IMAGE } from '../data/products';
import { ProductCategory } from '../types';
import { SmartVideoPlayer } from './SmartVideoPlayer';

interface HeroProps {
  onExplore: () => void;
  onReadCraft: () => void;
  onSelectCategory?: (category: ProductCategory) => void;
  heroTitle?: string;
  heroSubtitle?: string;
  heroMediaType?: 'image' | 'video';
  heroImage?: string;
  heroVideoUrl?: string;
  productCount?: number;
}

export const Hero: React.FC<HeroProps> = ({
  onExplore,
  onReadCraft,
  onSelectCategory,
  heroTitle,
  heroSubtitle,
  heroMediaType,
  heroImage,
  heroVideoUrl,
  productCount,
}) => {
  const showVideo = heroMediaType === 'video' && Boolean(heroVideoUrl?.trim());
  const resolvedImage = heroImage?.trim() || HERO_CAMPAIGN_IMAGE;

  return (
    <section
      id="top"
      className="border-b border-[#E5DDD0] bg-gradient-to-br from-[#FCF9F4] via-[#F0F7F4] to-[#FDF2F4]"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Editorial Left Column */}
          <div className="lg:col-span-5 flex flex-col justify-between py-2">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-[#0B4F46] font-semibold mb-4">
                Dhaka Flagship Atelier · Festive &amp; Formal Capsule
              </p>
              <h1
                className="font-serif text-[#171513] font-semibold leading-[1.06] tracking-[-0.015em] mb-6"
                style={{
                  fontSize: 'clamp(2.5rem, 4.2vw, 3.85rem)',
                  textWrap: 'balance',
                }}
              >
                {heroTitle || 'Royal Tailoring. Crafted in Vibrant Heritage.'}
              </h1>
              <p className="text-[15px] sm:text-base leading-relaxed text-[#4A453E] max-w-[44ch] mb-8">
                {heroSubtitle ||
                  'AS LUXURY COLLECTION brings together structured Blazers, embroidered cotton-silk Panjabi Sets, and regal Prince Coats tailored in Dhaka.'}
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onExplore}
                  className="inline-flex items-center gap-3 px-7 py-3.5 bg-[#0B4F46] text-white text-sm font-medium tracking-wide hover:bg-[#083D36] transition-colors cursor-pointer min-h-[44px] shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C68B2C]"
                >
                  <span>Explore Collection</span>
                  <ArrowRight className="w-4 h-4 text-[#F3D179]" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onReadCraft}
                  className="px-5 py-3.5 text-sm font-medium text-[#7A1833] border border-[#7A1833]/35 bg-white/75 hover:bg-[#7A1833] hover:text-white transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
                >
                  Atelier Craftsmanship
                </button>
              </div>
            </div>

            <div className="mt-10 pt-6 border-t border-[#DED4C5] flex items-center justify-between text-xs text-[#5C554C]">
              <span>Dhaka Flagship &amp; Nationwide Dispatch</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-medium text-[#0B4F46]">
                {productCount ?? 3} Signature Pieces
              </span>
            </div>
          </div>

          {/* Campaign Media Right Column */}
          <div className="lg:col-span-7">
            <div className="h-full p-2 bg-gradient-to-br from-[#D4AF37]/30 via-[#0B4F46]/15 to-[#881337]/25 border border-[#C68B2C]/45">
              <div className="relative h-full min-h-[280px] sm:min-h-[380px] lg:min-h-[460px] bg-[#EFE9DF] overflow-hidden">
                {showVideo ? (
                  <SmartVideoPlayer
                    url={heroVideoUrl}
                    title="AS LUXURY COLLECTION campaign film"
                    poster={resolvedImage}
                    className="absolute inset-0 w-full h-full"
                  />
                ) : (
                  <>
                    <img
                      src={resolvedImage}
                      alt="AS LUXURY COLLECTION showcase featuring tailored navy blazer, emerald cotton-silk Panjabi, and burgundy velvet Prince Coat"
                      referrerPolicy="no-referrer"
                      className="w-full h-full lg:h-full object-cover object-center"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/75 via-black/30 to-transparent pointer-events-none" />
                    <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#FAF8F5]">
                      <span className="tracking-wide font-medium">Maison Lookbook · Dhaka Edition</span>
                      <span className="text-[#F3D179]">Blazers · Panjabi Sets · Prince Coats</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Colorful Jewel-Tone Strip Below Hero Split */}
        <div className="mt-10 pt-8 border-t border-[#DED4C5] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => (onSelectCategory ? onSelectCategory('Blazer') : onExplore())}
            className="text-left p-4 bg-[#EEF3FB] border border-[#C7D7F2] border-t-2 border-t-[#1E3A8A] hover:shadow-sm transition-all cursor-pointer"
          >
            <p className="text-sm font-semibold text-[#1E3A8A]">Tailored Blazers</p>
            <p className="text-xs text-[#475569] mt-1 leading-relaxed">
              Structured lapels, breathable suiting &amp; crisp evening cuts.
            </p>
          </button>

          <button
            type="button"
            onClick={() => (onSelectCategory ? onSelectCategory('Panjabi Set') : onExplore())}
            className="text-left p-4 bg-[#EDF6F3] border border-[#BFE0D4] border-t-2 border-t-[#0B4F46] hover:shadow-sm transition-all cursor-pointer"
          >
            <p className="text-sm font-semibold text-[#0B4F46]">Cotton-Silk Panjabi Sets</p>
            <p className="text-xs text-[#3F5751] mt-1 leading-relaxed">
              Intricate collar embroidery paired with tailored matching pajama.
            </p>
          </button>

          <button
            type="button"
            onClick={() => (onSelectCategory ? onSelectCategory('Prince Coat') : onExplore())}
            className="text-left p-4 bg-[#FBF0F2] border border-[#EDC9D1] border-t-2 border-t-[#881337] hover:shadow-sm transition-all cursor-pointer"
          >
            <p className="text-sm font-semibold text-[#881337]">Royal Prince Coats</p>
            <p className="text-xs text-[#5E3A43] mt-1 leading-relaxed">
              Regal bandhgala collars with brass crest buttons for receptions.
            </p>
          </button>

          <button
            type="button"
            onClick={onExplore}
            className="text-left p-4 bg-[#FDF6E7] border border-[#EED9AC] border-t-2 border-t-[#B45309] hover:shadow-sm transition-all cursor-pointer"
          >
            <p className="text-sm font-semibold text-[#92400E]">48h Express COD</p>
            <p className="text-xs text-[#6B4E2E] mt-1 leading-relaxed">
              Nationwide Cash on Delivery &amp; 14-day complimentary size exchange.
            </p>
          </button>
        </div>
      </div>
    </section>
  );
};
