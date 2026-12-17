import React from 'react';
import { Flame, Heart, Pencil, Play, ShoppingCart } from 'lucide-react';
import { Currency, Product } from '../types';
import { formatPrice } from '../data/products';
import { ProductVisual } from './ProductVisual';
import { getColorHex } from '../utils/colors';

export type CardProduct = Product & {
  compareAtPriceBDT?: number;
  sold30d?: number;
  brand?: string;
};

interface ProductCardProps {
  product: CardProduct;
  currency: Currency;
  isWishlisted: boolean;
  layout?: 'compact' | 'horizontal';
  onToggleWishlist: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onBuyNow?: (product: Product) => void;
  onEditProduct?: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  currency,
  isWishlisted,
  layout = 'compact',
  onToggleWishlist,
  onSelectProduct,
  onQuickAdd,
  onBuyNow,
  onEditProduct,
}) => {
  const hasCompareAt =
    typeof product.compareAtPriceBDT === 'number' &&
    product.compareAtPriceBDT > product.priceBDT;

  const compareAtUSD = hasCompareAt
    ? Math.round(
        (product.priceUSD * (product.compareAtPriceBDT || product.priceBDT)) /
          Math.max(1, product.priceBDT)
      )
    : 0;

  const saveBDT = hasCompareAt
    ? (product.compareAtPriceBDT || 0) - product.priceBDT
    : 0;

  const savePct = hasCompareAt
    ? Math.round((saveBDT / Math.max(1, product.compareAtPriceBDT || 1)) * 100)
    : 0;

  const hasVideo = Boolean(product.videoUrl?.trim());
  const isBestSeller = (product.sold30d || 0) >= 5 || product.isNewArrival;
  const sizeText =
    product.variants && product.variants.length > 0
      ? product.variants.slice(0, 4).join(', ') +
        (product.variants.length > 4 ? ` +${product.variants.length - 4}` : '')
      : 'Standard';
  const yearsText = product.years?.trim() || 'All Ages';

  const handleBuyNow = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onBuyNow) {
      onBuyNow(product);
    } else {
      onQuickAdd(product);
    }
  };

  if (layout === 'horizontal') {
    return (
      <article className="group relative bg-white rounded-xl border border-slate-200 hover:border-[#F97316]/70 p-3.5 sm:p-4 flex items-center gap-4 sm:gap-5 shadow-2xs hover:shadow-md transition-all">
        {isBestSeller && (
          <span className="absolute top-0 right-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-bl-xl rounded-tr-xl bg-[#EF4444] text-white text-[10px] font-bold">
            <Flame className="w-3 h-3" /> Best Selling
          </span>
        )}

        {/* Left Thumbnail */}
        <div className="relative w-28 h-28 sm:w-36 sm:h-36 rounded-xl overflow-hidden bg-slate-50 border border-slate-100 shrink-0">
          <button
            type="button"
            onClick={() => onSelectProduct(product)}
            aria-label={`View ${product.name}`}
            className="w-full h-full block cursor-pointer"
          >
            <ProductVisual
              src={product.image}
              artworkType={product.artworkType}
              alt={product.name}
              category={product.category}
              className="group-hover:scale-105 transition-transform duration-300"
            />
          </button>

          {hasCompareAt && (
            <div className="absolute top-1.5 right-1.5 w-11 h-11 rounded-full bg-[#DC2626] text-white flex flex-col items-center justify-center leading-none shadow-sm pointer-events-none">
              <span className="text-[11px] font-extrabold tabular-nums">
                {currency === 'BDT' ? `${saveBDT}৳` : `${savePct}%`}
              </span>
              <span className="text-[7px] font-bold uppercase tracking-tight mt-0.5">
                DISCOUNT
              </span>
            </div>
          )}

          {hasVideo && (
            <button
              type="button"
              onClick={() => onSelectProduct(product)}
              title="Watch product video"
              className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/75 text-white text-[10px] font-semibold cursor-pointer"
            >
              <Play className="w-2.5 h-2.5 fill-white" /> Video
            </button>
          )}
        </div>

        {/* Right Details */}
        <div className="flex-1 min-w-0 pt-2 sm:pt-0 space-y-2">
          <div>
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              {product.category}
            </p>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-snug line-clamp-2 mt-0.5">
              <button
                type="button"
                onClick={() => onSelectProduct(product)}
                className="text-left hover:text-[#EA580C] transition-colors cursor-pointer"
              >
                {product.name}
              </button>
            </h3>
          </div>

          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-base sm:text-lg font-extrabold text-[#F97316] tabular-nums">
              {formatPrice(product.priceBDT, product.priceUSD, currency)}
            </span>
            {hasCompareAt && (
              <span className="text-xs sm:text-sm text-slate-400 line-through tabular-nums">
                {formatPrice(product.compareAtPriceBDT!, compareAtUSD, currency)}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {hasCompareAt && currency === 'BDT' && (
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#A3E635] text-slate-900 text-[11px] font-bold tabular-nums">
                Save ৳{saveBDT.toLocaleString('en-US')}
              </span>
            )}
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-orange-50 border border-orange-200 text-orange-800 text-[11px] font-semibold">
              {product.variantLabel || 'Size'}: {sizeText}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-semibold">
              Years: {yearsText}
            </span>
            {onEditProduct && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEditProduct(product);
                }}
                title="Edit Size & Years"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-300 bg-white hover:border-[#F97316] hover:text-[#EA580C] text-slate-600 text-[10px] font-bold cursor-pointer transition-colors"
              >
                <Pencil className="w-2.5 h-2.5" /> Edit
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onQuickAdd(product);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#F97316] bg-white hover:bg-[#FFF7ED] text-[#F97316] text-xs font-bold transition-colors cursor-pointer"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Add To Cart</span>
            </button>
            <button
              type="button"
              onClick={handleBuyNow}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold shadow-2xs transition-colors cursor-pointer"
            >
              <span>Buy now</span>
            </button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group bg-white rounded-xl border border-slate-200 hover:border-[#F97316]/75 shadow-2xs hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col">
      {/* Top Product Image Frame */}
      <div className="relative aspect-[4/3] w-full bg-slate-50 overflow-hidden border-b border-slate-100">
        <button
          type="button"
          onClick={() => onSelectProduct(product)}
          className="w-full h-full block text-left cursor-pointer focus-visible:outline-none"
          aria-label={`View details for ${product.name}`}
        >
          <ProductVisual
            src={product.image}
            artworkType={product.artworkType}
            alt={product.name}
            category={product.category}
            className="transition-transform duration-300 group-hover:scale-[1.04]"
          />
        </button>

        {/* Top-Left Save Badge (GhorerBazar Emerald Tag) */}
        {hasCompareAt && (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-[#059669] text-white text-[10px] font-bold shadow-2xs tabular-nums">
            Save {savePct}%
          </span>
        )}

        {/* Top-Right Wishlist & Promo Tag */}
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
          {product.isNewArrival && (
            <span className="px-2 py-0.5 rounded-md bg-[#F97316] text-white text-[10px] font-bold shadow-2xs">
              New
            </span>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(product.id);
            }}
            aria-label={
              isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name}`
            }
            className={`w-8 h-8 rounded-full flex items-center justify-center bg-white/95 border border-slate-200 shadow-2xs transition-colors cursor-pointer ${
              isWishlisted ? 'text-[#DC2626]' : 'text-slate-500 hover:text-[#DC2626]'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-[#DC2626]' : ''}`} />
          </button>
        </div>

        {/* Bottom-Left Video Badge if product has video */}
        {hasVideo && (
          <button
            type="button"
            onClick={() => onSelectProduct(product)}
            className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-black/75 text-white text-[10px] font-semibold cursor-pointer"
          >
            <Play className="w-3 h-3 fill-white" />
            <span>Watch Video</span>
          </button>
        )}
      </div>

      {/* Product Body */}
      <div className="p-3.5 sm:p-4 flex flex-col flex-1 justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-0.5">
            {product.category}
          </p>
          <h3 className="text-sm font-bold text-slate-900 leading-snug line-clamp-2">
            <button
              type="button"
              onClick={() => onSelectProduct(product)}
              className="text-left hover:text-[#EA580C] transition-colors cursor-pointer"
            >
              {product.name}
            </button>
          </h3>

          {product.colors && product.colors.length > 0 && (
            <div className="flex items-center gap-1.5 mt-2">
              {product.colors.slice(0, 5).map((color) => (
                <span key={color} title={color} className="inline-flex items-center">
                  <svg className="w-3 h-3 shrink-0" viewBox="0 0 14 14">
                    <circle
                      cx="7"
                      cy="7"
                      r="5.5"
                      fill={getColorHex(color)}
                      stroke="rgba(15,23,42,0.25)"
                      strokeWidth="1"
                    />
                  </svg>
                </span>
              ))}
              {product.colors.length > 5 && (
                <span className="text-[10px] text-slate-500">+{product.colors.length - 5}</span>
              )}
            </div>
          )}

          {/* Size & Years Summary */}
          <div className="mt-2 flex flex-wrap items-center gap-1">
            <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-orange-50 border border-orange-200/80 text-orange-800 text-[10px] font-semibold">
              {product.variantLabel || 'Size'}: {sizeText}
            </span>
            <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-700 text-[10px] font-semibold">
              Years: {yearsText}
            </span>
            {onEditProduct && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEditProduct(product);
                }}
                title="Edit Size & Years"
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-slate-200 hover:border-[#F97316] text-slate-600 hover:text-[#EA580C] text-[10px] font-bold cursor-pointer transition-colors"
              >
                <Pencil className="w-2.5 h-2.5" /> Edit
              </button>
            )}
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-baseline gap-2">
            <span className="text-base sm:text-lg font-extrabold text-[#F97316] tabular-nums">
              {formatPrice(product.priceBDT, product.priceUSD, currency)}
            </span>
            {hasCompareAt && (
              <span className="text-xs text-slate-400 line-through tabular-nums">
                {formatPrice(product.compareAtPriceBDT!, compareAtUSD, currency)}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onQuickAdd(product);
              }}
              className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-lg border border-[#F97316] bg-white hover:bg-[#FFF7ED] text-[#F97316] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
              <span>Add To Cart</span>
            </button>
            <button
              type="button"
              onClick={handleBuyNow}
              className="inline-flex items-center justify-center py-2 px-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              Buy now
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
