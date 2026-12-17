import { Currency, Product } from '../types';

export const HERO_CAMPAIGN_IMAGE =
  '/src/assets/images/hero_royal_atelier_1797242969896.jpg';

export const PRODUCTS: Product[] = [
  {
    id: 'blazer',
    name: 'ব্লেজার (Blazer)',
    category: 'Blazer',
    kicker: 'Tailored Collection',
    priceBDT: 4500,
    priceUSD: 42,
    image: '/src/assets/images/product_silk_blazer_1797063882280.jpg',
    shortDescription:
      'Structured tailored blazer crafted with breathable suiting fabric, crisp lapels, and precision stitch.',
    description:
      'Cut for a sharp modern silhouette, our signature Blazer balances structured shoulders with all-day comfort. Finished with premium interior lining, fine horn-style buttons, and tailored pockets.',
    materials: 'Premium Blended Wool-Viscose Suiting, Breathable Satin Lining',
    origin: 'Tailored by AS LUXURY COLLECTION Atelier',
    variantLabel: 'Size',
    variants: ['38 (S)', '40 (M)', '42 (L)', '44 (XL)'],
    years: '18-45 Years',
    colors: ['Black', 'Navy', 'Charcoal'],
    isNewArrival: true,
    inStock: true,
  },
  {
    id: 'panjabi-set',
    name: 'পাঞ্জাবি সেট (Panjabi Set)',
    category: 'Panjabi Set',
    kicker: 'Signature Ethnic',
    priceBDT: 3200,
    priceUSD: 30,
    image: '/src/assets/images/product_panjabi_set_1797242972843.jpg',
    shortDescription:
      'Refined Panjabi paired with matching tailored pajama crafted from soft high-count cotton-silk.',
    description:
      'Designed for festive gatherings and formal occasions, this Panjabi Set combines an intricately finished placket and mandarin collar with comfortable tailored pajama trousers.',
    materials: 'High-Count Cotton Silk, Soft Mercerized Weave',
    origin: 'Crafted by AS LUXURY COLLECTION Atelier',
    variantLabel: 'Size',
    variants: ['38 (S)', '40 (M)', '42 (L)', '44 (XL)'],
    years: '18-45 Years',
    colors: ['Ivory', 'Black', 'Maroon', 'Bottle Green'],
    isNewArrival: true,
    inStock: true,
  },
  {
    id: 'prince-coat',
    name: 'প্রিন্স কোট (Prince Coat)',
    category: 'Prince Coat',
    kicker: 'Royal Formal',
    priceBDT: 5800,
    priceUSD: 54,
    image: '/src/assets/images/product_prince_coat_1797242971202.jpg',
    shortDescription:
      'Regal band-collar Prince Coat tailored for wedding receptions, festive wear, and evening formal events.',
    description:
      'Tailored with a crisp bandhgala collar, metallic crest buttons, and structured canvas chest piece. Ideal over a crisp Panjabi or formal trouser ensemble.',
    materials: 'Luxury Jacquard & Suiting Blend, Cupro Lining',
    origin: 'Tailored by AS LUXURY COLLECTION Atelier',
    variantLabel: 'Size',
    variants: ['38 (S)', '40 (M)', '42 (L)', '44 (XL)'],
    years: '18-45 Years',
    colors: ['Black', 'Navy', 'Maroon'],
    isNewArrival: true,
    inStock: true,
  },
];

export function formatPrice(amountBDT: number, amountUSD: number, currency: Currency): string {
  if (currency === 'BDT') {
    return `৳${amountBDT.toLocaleString('en-US')}`;
  }
  return `$${amountUSD.toLocaleString('en-US')}`;
}
