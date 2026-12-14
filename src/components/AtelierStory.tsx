import React from 'react';
import { SmartVideoPlayer } from './SmartVideoPlayer';

const ATELIER_SHOWCASE_IMAGE =
  '/src/assets/images/product_panjabi_set_1797242972843.jpg';

interface AtelierStoryProps {
  mediaType?: 'image' | 'video';
  imageUrl?: string;
  videoUrl?: string;
}

export const AtelierStory: React.FC<AtelierStoryProps> = ({
  mediaType,
  imageUrl,
  videoUrl,
}) => {
  const showVideo = mediaType === 'video' && Boolean(videoUrl?.trim());
  const resolvedImg = imageUrl?.trim() || ATELIER_SHOWCASE_IMAGE;

  return (
    <section
      id="atelier"
      className="border-t border-[#D4AF37]/30 bg-gradient-to-br from-[#0A3B34] via-[#0E3142] to-[#3A1424] text-[#FAF8F5]"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-16 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-6">
            <div className="p-2 border border-[#D4AF37]/40 bg-black/20">
              <div className="aspect-[4/3] bg-[#162C29] overflow-hidden">
                {showVideo ? (
                  <SmartVideoPlayer
                    url={videoUrl}
                    title="Atelier craftsmanship film"
                    poster={resolvedImg}
                  />
                ) : (
                  <img
                    src={resolvedImg}
                    alt="AS LUXURY COLLECTION emerald cotton-silk Panjabi craftsmanship"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center"
                  />
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <p className="text-xs uppercase tracking-[0.22em] text-[#F3D179] font-semibold mb-3">
              The Atelier Standard
            </p>
            <h2
              className="font-serif text-3xl sm:text-4xl font-medium text-white leading-tight mb-5"
              style={{ textWrap: 'balance' }}
            >
              Small-Batch Tailoring Across Every Festive &amp; Formal Silhouette
            </h2>
            <p className="text-[15px] text-[#E6E2DC] leading-relaxed mb-8 max-w-[54ch]">
              Every garment at AS LUXURY COLLECTION is cut in numbered batches at our Dhaka tailoring atelier. From high-count cotton-silk Panjabi Sets and breathable wool-viscose Blazers to metallic-crest Prince Coats, we pair sharp Bangladeshi heritage needlework with attentive concierge exchange.
            </p>

            {/* Proof Metrics Adjacent to Claim */}
            <div className="grid grid-cols-3 gap-6 pt-6 border-t border-white/15">
              <div>
                <p className="font-serif text-2xl sm:text-3xl font-semibold text-[#F3D179] tabular-nums">
                  100%
                </p>
                <p className="text-xs text-[#D6D2CB] mt-1">
                  Hand-Inspected Stitching
                </p>
              </div>
              <div>
                <p className="font-serif text-2xl sm:text-3xl font-semibold text-[#F3D179] tabular-nums">
                  48h
                </p>
                <p className="text-xs text-[#D6D2CB] mt-1">
                  Insured Courier Dispatch
                </p>
              </div>
              <div>
                <p className="font-serif text-2xl sm:text-3xl font-semibold text-[#F3D179] tabular-nums">
                  14 Days
                </p>
                <p className="text-xs text-[#D6D2CB] mt-1">
                  Complimentary Size Exchange
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
