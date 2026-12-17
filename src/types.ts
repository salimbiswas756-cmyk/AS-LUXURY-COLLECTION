export type Currency = 'BDT' | 'USD';

export type ProductCategory =
  | 'All'
  | 'Blazer'
  | 'Panjabi Set'
  | 'Prince Coat'
  | (string & {});

export interface Product {
  id: string;
  name: string;
  category: string;
  kicker?: string;
  priceBDT: number;
  priceUSD: number;
  image?: string;
  galleryImages?: string[];
  videoUrl?: string;
  artworkType?: 'silk_foulard';
  shortDescription: string;
  description: string;
  materials: string;
  origin: string;
  variants: string[];
  variantLabel: string;
  years?: string;
  colors?: string[];
  isNewArrival?: boolean;
  inStock: boolean;
}

export type OrderType = 'retail' | 'wholesale';

export interface CartItem {
  productId: string;
  name: string;
  category: string;
  priceBDT: number;
  priceUSD: number;
  variant: string;
  quantity: number;
  image?: string;
  artworkType?: 'silk_foulard';
  orderType?: OrderType;
  landingPageSlug?: string;
}

export type PaymentMethod = 'COD' | 'CARD_MFS';

export interface OrderRecord {
  orderNumber: string;
  createdAt: string;
  currency: Currency;
  orderType?: OrderType;
  companyName?: string;
  items: CartItem[];
  subtotalBDT: number;
  subtotalUSD: number;
  discountBDT: number;
  discountUSD: number;
  shippingBDT: number;
  shippingUSD: number;
  totalBDT: number;
  totalUSD: number;
  paymentMethod: PaymentMethod;
  customer: {
    fullName: string;
    phone: string;
    address: string;
    city: string;
    postalCode: string;
  };
  status: 'Confirmed — Preparing Shipment';
}
