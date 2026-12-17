import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Heart, Megaphone, Minus, Play, Plus, Share2, ShieldCheck, Truck, X } from 'lucide-react';
import { Currency, Product } from '../types';
import { formatPrice } from '../data/products';
import { ProductVisual } from './ProductVisual';
import { SmartVideoPlayer } from './SmartVideoPlayer';
import { formatVariantWithColor, getColorHex } from '../utils/colors';

interface ProductDetailModalProps {
  product: Product | null;
  currency: Currency;
  isWishlisted: boolean;
  showShare?: boolean;
  onClose: () => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, variant: string, quantity: number) => void;
  onBuyNow?: (product: Product, variant: string, quantity: number) => void;
  onPromoteProduct?: (product: Product) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  currency,
  isWishlisted,
  showShare = true,
  onClose,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onPromoteProduct,
}) => {
  const [selectedVariant, setSelectedVariant] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [copiedShare, setCopiedShare] = useState(false);
  const [activeMedia, setActiveMedia] = useState<'video' | number>(0);

  const galleryPhotos = useMemo(() => {
    if (!product) return [];
    return Array.from(
      new Set([product.image, ...(product.galleryImages || [])].filter((s): s is string => Boolean(s)))
    );
  }, [product]);

  const yearOptions = useMemo(() => {
    if (!product?.years) return [];
    return product.years
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }, [product]);

  useEffect(() => {
    if (product) {
      setSelectedVariant(product.variants[0] ?? '');
      const opts = (product.years || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      setSelectedYear(opts.length > 1 ? opts[0] : '');
      setSelectedColor(product.colors?.[0] ?? '');
      setQuantity(1);
      setActiveMedia(0);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, onClose]);

  if (!product) return null;

  const currentPhotoSrc =
    typeof activeMedia === 'number'
      ? galleryPhotos[activeMedia] || product.image
      : product.image;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-0 sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
    >
      <div
        className="relative w-full max-w-4xl max-h-[100dvh] sm:max-h-[90vh] overflow-y-auto bg-[#FAF8F5] border border-[#E6E1D8] shadow-2xl grid grid-cols-1 md:grid-cols-12"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute top-4 right-4 z-10 w-10 h-10 flex items-center justify-center bg-[#FAF8F5] border border-[#E6E1D8] text-[#1C1917] hover:bg-[#F2EFE9] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Left: Sticky Studio Gallery & Video */}
        <div className="md:col-span-6 bg-[#F2EFE9] border-b md:border-b-0 md:border-r border-[#E6E1D8] flex flex-col justify-between">
          <div>
            <div className="aspect-[4/3] w-full overflow-hidden bg-black/5">
              {activeMedia === 'video' && product.videoUrl?.trim() ? (
                <SmartVideoPlayer
                  url={product.videoUrl}
                  title={`${product.name} product video`}
                  poster={product.image}
                />
              ) : (
                <ProductVisual
                  src={currentPhotoSrc}
                  artworkType={product.artworkType}
                  alt={product.name}
                  category={product.category}
                />
              )}
            </div>

            {(galleryPhotos.length > 1 || Boolean(product.videoUrl?.trim())) && (
              <div className="p-3 border-t border-[#E6E1D8] flex items-center gap-2 overflow-x-auto bg-[#FAF8F5]">
                {galleryPhotos.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl.slice(0, 40)}-${idx}`}
                    type="button"
                    onClick={() => setActiveMedia(idx)}
                    className={`w-14 h-12 shrink-0 overflow-hidden border-2 cursor-pointer transition-all ${
                      activeMedia === idx
                        ? 'border-[#0B4F46] opacity-100'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={imgUrl} alt={`View ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
                {product.videoUrl?.trim() && (
                  <button
                    type="button"
                    onClick={() => setActiveMedia('video')}
                    className={`h-12 px-3 shrink-0 inline-flex items-center gap-1.5 border-2 text-xs font-semibold cursor-pointer transition-all ${
                      activeMedia === 'video'
                        ? 'border-[#0B4F46] bg-[#0B4F46] text-white'
                        : 'border-[#DED4C5] bg-white text-[#1C1917] hover:border-[#0B4F46]'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5" /> Video
                  </button>
                )}
              </div>
            )}
          </div>
          <div className="p-6 border-t border-[#E6E1D8] space-y-2.5 text-xs text-[#57534E]">
            <div className="flex justify-between gap-4">
              <span className="uppercase tracking-wider text-[#6B655E]">Materials</span>
              <span className="text-right text-[#1C1917] font-medium">{product.materials}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="uppercase tracking-wider text-[#6B655E]">Provenance</span>
              <span className="text-right text-[#1C1917]">{product.origin}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="uppercase tracking-wider text-[#6B655E]">Age / Years</span>
              <span className="text-right text-[#1C1917] font-medium">
                {product.years?.trim() || 'All Ages'}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#6B655E] mb-2">
              <span>{product.category}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#8A6D3B]">{product.inStock ? 'In Stock — Ready to Ship' : 'Waitlist'}</span>
            </div>

            <h2
              id="pdp-title"
              className="font-serif text-2xl sm:text-3xl font-medium text-[#1C1917] leading-tight pr-8"
            >
              {product.name}
            </h2>

            <p className="text-xl font-medium text-[#1C1917] tabular-nums mt-3">
              {formatPrice(product.priceBDT, product.priceUSD, currency)}
            </p>

            <p className="text-sm text-[#57534E] leading-relaxed mt-4">
              {product.description}
            </p>

            {/* Variant Selection */}
            <div className="mt-6">
              <label className="block text-xs uppercase tracking-[0.14em] text-[#6B655E] mb-2.5">
                {product.variantLabel}
              </label>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((variant) => {
                  const active = selectedVariant === variant;
                  return (
                    <button
                      key={variant}
                      type="button"
                      onClick={() => setSelectedVariant(variant)}
                      className={`px-4 py-2 text-xs font-medium border transition-colors cursor-pointer min-h-[40px] whitespace-nowrap ${
                        active
                          ? 'bg-[#0B4F46] text-white border-[#0B4F46]'
                          : 'bg-[#FCF9F4] text-[#171513] border-[#DED4C5] hover:border-[#0B4F46]'
                      }`}
                    >
                      {variant}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Years / Age Display or Selection */}
            <div className="mt-4">
              <label className="block text-xs uppercase tracking-[0.14em] text-[#6B655E] mb-2">
                Years / Age Group
              </label>
              {yearOptions.length > 1 ? (
                <div className="flex flex-wrap gap-2">
                  {yearOptions.map((yr) => {
                    const active = selectedYear === yr;
                    return (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => setSelectedYear(yr)}
                        className={`px-3.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#0B4F46] text-white border-[#0B4F46]'
                            : 'bg-[#FCF9F4] text-[#171513] border-[#DED4C5] hover:border-[#0B4F46]'
                        }`}
                      >
                        {yr}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <span className="inline-flex items-center px-3 py-1.5 text-xs font-semibold bg-[#F2EFE9] border border-[#DED4C5] text-[#1C1917]">
                  {product.years?.trim() || 'All Ages (Adult)'}
                </span>
              )}
            </div>

            {/* Color Selection */}
            {product.colors && product.colors.length > 0 && (
              <div className="mt-5">
                <label className="block text-xs uppercase tracking-[0.14em] text-[#6B655E] mb-2.5">
                  Color: <span className="text-[#0B4F46] font-semibold">{selectedColor}</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((color) => {
                    const active = selectedColor === color;
                    return (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setSelectedColor(color)}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium border transition-colors cursor-pointer min-h-[40px] whitespace-nowrap ${
                          active
                            ? 'bg-[#0B4F46] text-white border-[#0B4F46]'
                            : 'bg-[#FCF9F4] text-[#171513] border-[#DED4C5] hover:border-[#0B4F46]'
                        }`}
                      >
                        <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 14 14">
                          <circle
                            cx="7"
                            cy="7"
                            r="6"
                            fill={getColorHex(color)}
                            stroke={active ? 'rgba(250,248,245,0.65)' : 'rgba(28,25,23,0.25)'}
                            strokeWidth="1"
                          />
                        </svg>
                        <span>{color}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity Stepper */}
            <div className="mt-6">
              <label className="block text-xs uppercase tracking-[0.14em] text-[#6B655E] mb-2.5">
                Quantity
              </label>
              <div className="inline-flex items-center border border-[#E6E1D8] bg-[#FAF8F5]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-10 h-10 flex items-center justify-center text-[#1C1917] hover:bg-[#F2EFE9] cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-12 text-center text-sm font-medium tabular-nums text-[#1C1917]">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                  aria-label="Increase quantity"
                  className="w-10 h-10 flex items-center justify-center text-[#1C1917] hover:bg-[#F2EFE9] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-[#E6E1D8] space-y-3">
            <div className="flex flex-wrap sm:flex-nowrap gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const baseVariant = selectedYear
                    ? `${selectedVariant} (${selectedYear})`
                    : selectedVariant;
                  onAddToCart(
                    product,
                    formatVariantWithColor(baseVariant, selectedColor),
                    quantity
                  );
                  onClose();
                }}
                className="flex-1 py-3 px-4 border-2 border-[#F97316] bg-white hover:bg-[#FFF7ED] text-[#EA580C] text-sm font-bold rounded-lg transition-colors cursor-pointer min-h-[44px]"
              >
                Add To Cart
              </button>
              <button
                type="button"
                onClick={() => {
                  const baseVariant = selectedYear
                    ? `${selectedVariant} (${selectedYear})`
                    : selectedVariant;
                  const formattedVar = formatVariantWithColor(baseVariant, selectedColor);
                  if (onBuyNow) {
                    onBuyNow(product, formattedVar, quantity);
                  } else {
                    onAddToCart(product, formattedVar, quantity);
                  }
                  onClose();
                }}
                className="flex-1 py-3 px-4 bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-bold rounded-lg transition-colors cursor-pointer min-h-[44px]"
              >
                Buy now
              </button>
              <button
                type="button"
                onClick={() => onToggleWishlist(product.id)}
                aria-label={isWishlisted ? 'Remove from saved items' : 'Save to wishlist'}
                className={`w-12 flex items-center justify-center rounded-lg border transition-colors cursor-pointer min-h-[44px] ${
                  isWishlisted
                    ? 'border-[#881337] text-[#881337] bg-[#FBF0F2]'
                    : 'border-[#DED4C5] text-[#57534E] hover:text-[#881337]'
                }`}
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-[#881337]' : ''}`} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 text-xs text-[#6B655E]">
              <div className="flex items-center gap-2">
                <Truck className="w-3.5 h-3.5 text-[#8A6D3B] shrink-0" aria-hidden="true" />
                <span>48h Insured Dispatch</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-[#8A6D3B] shrink-0" aria-hidden="true" />
                <span>2-Year Atelier Guarantee</span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#6B655E]">
              <Check className="w-3.5 h-3.5 text-[#8A6D3B] shrink-0" aria-hidden="true" />
              <span>Cash on Delivery & Card Checkout accepted</span>
            </div>

            {showShare && (
              <div className="pt-3 border-t border-[#E6E1D8] flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#6B655E]">
                  <Share2 className="w-3.5 h-3.5" /> Share piece:
                </span>
                <div className="flex items-center gap-1.5">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `${product.name} — AS LUXURY COLLECTION (${window.location.origin})`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 border border-[#E6E1D8] text-[#1C1917] hover:bg-[#F2EFE9]"
                  >
                    WhatsApp
                  </a>
                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                      window.location.href
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 border border-[#E6E1D8] text-[#1C1917] hover:bg-[#F2EFE9]"
                  >
                    Facebook
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(
                        `${product.name} — ${window.location.href}`
                      );
                      setCopiedShare(true);
                      window.setTimeout(() => setCopiedShare(false), 2000);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#E6E1D8] text-[#1C1917] hover:bg-[#F2EFE9] cursor-pointer"
                  >
                    <Copy className="w-3 h-3" /> {copiedShare ? 'Copied' : 'Copy Link'}
                  </button>
                </div>
              </div>
            )}

            {onPromoteProduct && (
              <button
                type="button"
                onClick={() => onPromoteProduct(product)}
                className="w-full py-2.5 px-4 border border-[#EA580C]/40 bg-[#FFF4EC] hover:bg-[#EA580C] text-[#C2410C] hover:text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Megaphone className="w-3.5 h-3.5" />
                <span>Promote on Facebook · TikTok · YouTube Ads</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
