import React from 'react';
import { Heart, Plus } from 'lucide-react';
import { Currency, Product } from '../types';
import { formatPrice } from '../data/products';
import { ProductVisual } from './ProductVisual';
import { getColorHex } from '../utils/colors';

type CardProduct = Product & { compareAtPriceBDT?: number };

interface ProductCardProps {
  product: CardProduct;
  currency: Currency;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

function getCategoryAccent(category: string): {
  topBar: string;
  cardBg: string;
  mediaBg: string;
  categoryText: string;
  quickAddBg: string;
} {
  const key = category.toLowerCase();
  if (key.includes('blazer')) {
    return {
      topBar: 'bg-[#1E3A8A]',
      cardBg: 'bg-[#FAFBFD] border-[#D7E0F2] hover:border-[#1E3A8A]/50',
      mediaBg: 'bg-[#EEF3FB]',
      categoryText: 'text-[#1E3A8A]',
      quickAddBg: 'bg-[#1E3A8A] hover:bg-[#172D6B]',
    };
  }
  if (key.includes('panjabi')) {
    return {
      topBar: 'bg-[#0B4F46]',
      cardBg: 'bg-[#F9FCFB] border-[#CBE3DA] hover:border-[#0B4F46]/55',
      mediaBg: 'bg-[#EDF6F3]',
      categoryText: 'text-[#0B4F46]',
      quickAddBg: 'bg-[#0B4F46] hover:bg-[#083D36]',
    };
  }
  if (key.includes('prince')) {
    return {
      topBar: 'bg-[#881337]',
      cardBg: 'bg-[#FDF9FA] border-[#EED2D9] hover:border-[#881337]/50',
      mediaBg: 'bg-[#FBF0F2]',
      categoryText: 'text-[#881337]',
      quickAddBg: 'bg-[#881337] hover:bg-[#6D0F2C]',
    };
  }
  return {
    topBar: 'bg-[#B45309]',
    cardBg: 'bg-[#FCF9F4] border-[#E6DDD0] hover:border-[#B45309]/50',
    mediaBg: 'bg-[#FDF6E7]',
    categoryText: 'text-[#92400E]',
    quickAddBg: 'bg-[#B45309] hover:bg-[#92400E]',
  };
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  currency,
  isWishlisted,
  onToggleWishlist,
  onSelectProduct,
  onQuickAdd,
}) => {
  const theme = getCategoryAccent(product.category);
  const hasCompareAt =
    typeof product.compareAtPriceBDT === 'number' &&
    product.compareAtPriceBDT > product.priceBDT;
  const compareAtUSD = hasCompareAt
    ? Math.round(
        (product.priceUSD * (product.compareAtPriceBDT || product.priceBDT)) /
          Math.max(1, product.priceBDT)
      )
    : 0;

  return (
    <article
      className={`group flex flex-col border transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_32px_-12px_rgba(11,79,70,0.18)] ${theme.cardBg}`}
    >
      {/* Crisp Jewel Top Accent Line */}
      <div className={`h-1 w-full ${theme.topBar}`} aria-hidden="true" />

      {/* Uniform 4:3 Studio Media Frame */}
      <div className={`relative aspect-[4/3] w-full overflow-hidden border-b border-[#E5DDD0] ${theme.mediaBg}`}>
        <button
          type="button"
          onClick={() => onSelectProduct(product)}
          className="w-full h-full block text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0B4F46]"
          aria-label={`View details for ${product.name}`}
        >
          <ProductVisual
            src={product.image}
            artworkType={product.artworkType}
            alt={product.name}
            category={product.category}
            className="transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </button>

        {/* Wishlist Button (40px touch target) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product.id);
          }}
          aria-label={
            isWishlisted ? `Remove ${product.name} from saved items` : `Save ${product.name}`
          }
          className={`absolute top-3 right-3 w-10 h-10 flex items-center justify-center bg-white/95 backdrop-blur-xs border border-[#E5DDD0] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#881337] ${
            isWishlisted ? 'text-[#881337] border-[#881337]/40' : 'text-[#57534E] hover:text-[#881337]'
          }`}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-[#881337]' : ''}`} />
        </button>

        {/* Quick Add Affordance */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onQuickAdd(product);
          }}
          className={`absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3.5 py-2 text-white text-xs font-medium tracking-wide opacity-95 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-200 cursor-pointer min-h-[36px] shadow-sm ${theme.quickAddBg}`}
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Quick Add</span>
        </button>
      </div>

      {/* Clean Unboxed Metadata */}
      <div className="p-5 flex flex-col flex-1 justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] mb-1.5">
            <span className={`font-semibold ${theme.categoryText}`}>{product.category}</span>
            {product.kicker && (
              <>
                <span className="text-[#9E9589]" aria-hidden="true">·</span>
                <span className="text-[#9A6B16] font-medium">{product.kicker}</span>
              </>
            )}
          </div>
          <h3 className="text-base font-semibold text-[#171513] leading-snug">
            <button
              type="button"
              onClick={() => onSelectProduct(product)}
              className="text-left hover:underline underline-offset-4 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0B4F46]"
            >
              {product.name}
            </button>
          </h3>
          <p className="text-sm text-[#57534E] mt-1.5 line-clamp-2 leading-relaxed">
            {product.shortDescription}
          </p>
          {product.colors && product.colors.length > 0 && (
            <div className="flex items-center gap-1.5 mt-3">
              {product.colors.slice(0, 6).map((color) => (
                <span
                  key={color}
                  title={color}
                  className="inline-flex items-center"
                >
                  <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 14 14">
                    <circle
                      cx="7"
                      cy="7"
                      r="5.5"
                      fill={getColorHex(color)}
                      stroke="rgba(28,25,23,0.25)"
                      strokeWidth="1"
                    />
                  </svg>
                </span>
              ))}
              {product.colors.length > 6 && (
                <span className="text-[11px] text-[#6B655E]">+{product.colors.length - 6}</span>
              )}
            </div>
          )}
        </div>

        <div className="mt-4 pt-3.5 border-t border-[#E5DDD0] flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="text-[15px] font-semibold text-[#171513] tabular-nums">
              {formatPrice(product.priceBDT, product.priceUSD, currency)}
            </span>
            {hasCompareAt && (
              <span className="text-xs text-[#8C8479] line-through tabular-nums">
                {formatPrice(product.compareAtPriceBDT!, compareAtUSD, currency)}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onSelectProduct(product)}
            className={`text-xs font-semibold hover:underline underline-offset-4 transition-colors cursor-pointer ${theme.categoryText}`}
          >
            Select Options →
          </button>
        </div>
      </div>
    </article>
  );
};
