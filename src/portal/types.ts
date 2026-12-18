import { Product } from '../types';

export type PortalPageId =
  | 'dashboard'
  | 'admin-panel'
  | 'admin-permissions'
  | 'admin-staff'
  | 'admin-excel'
  | 'admin-system'
  | 'admin-recycle-bin'
  | 'inbox'
  | 'create-order'
  | 'orders'
  | 'pre-orders'
  | 'return-orders'
  | 'recycle-bin'
  | 'export-orders'
  | 'order-settings'
  | 'products'
  | 'supply'
  | 'analytics-overview'
  | 'sales-report'
  | 'sales-trend'
  | 'area-map'
  | 'moderator-report'
  | 'product-report'
  | 'stock-report'
  | 'source-campaign'
  | 'courier-report'
  | 'customer-report'
  | 'customers'
  | 'billing'
  | 'sms-credits'
  | 'shop-settings'
  | 'delivery-charge'
  | 'courier-integrations'
  | 'sms-notifications'
  | 'website-customization'
  | 'landing-page'
  | 'social-links'
  | 'website-policy'
  | 'tracking'
  | 'shop-domain'
  | 'moderators'
  | 'help-support';

export type ViewMode = 'portal' | 'storefront' | 'landing-live';

export type OrderStatus =
  | 'placed'
  | 'confirmed'
  | 'hold'
  | 'waiting'
  | 'sent'
  | 'received'
  | 'return'
  | 'cancelled'
  | 'incomplete';

export type CourierStatus =
  | 'not_booked'
  | 'in_review'
  | 'pending'
  | 'delivered'
  | 'partial_delivered'
  | 'cancelled';

export type CourierName = 'Steadfast' | 'CarryBee' | 'Pathao' | 'REDX' | 'Paperfly';

export type OrderSource =
  | 'Messenger'
  | 'Facebook'
  | 'Instagram'
  | 'TikTok'
  | 'Phone call'
  | 'Website'
  | 'Landing Page';

export type EntryMode = 'manual' | 'ai' | 'website' | 'landing_page';

export type OrderChannelType = 'retail' | 'wholesale';

export type BangladeshDivision =
  | 'Dhaka'
  | 'Chattogram'
  | 'Rajshahi'
  | 'Sylhet'
  | 'Khulna'
  | 'Barishal'
  | 'Rangpur'
  | 'Mymensingh';

export interface PortalProduct extends Product {
  sku: string;
  stock: number;
  costPriceBDT: number;
  compareAtPriceBDT?: number;
  productTypeId: string;
  brand: string;
  sold30d?: number;
}

export interface OrderItem {
  productId: string;
  productName: string;
  variant: string;
  quantity: number;
  unitPriceBDT: number;
  image?: string;
}

export interface PortalOrder {
  id: string;
  orderNumber: string;
  createdAt: string; // ISO string
  confirmedAt?: string;
  sentAt?: string;
  cancelledAt?: string;
  entryMode: EntryMode;
  orderType?: OrderChannelType;
  companyName?: string;
  source: OrderSource;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  landingPageId?: string;
  landingPageSlug?: string;
  customerName: string;
  customerPhone: string;
  address: string;
  division: BangladeshDivision;
  district: string;
  thana: string;
  deliveryZoneName: string;
  deliveryChargeBDT: number;
  discountBDT: number;
  subtotalBDT: number;
  codAmountBDT: number;
  status: OrderStatus;
  courierStatus: CourierStatus;
  courier?: CourierName;
  trackingCode?: string;
  consignmentId?: string;
  moderatorId: string;
  courierNote?: string;
  cancelOrReturnReason?: string;
  returnAccepted?: boolean;
  returnRemark?: string;
  returnAcceptedAt?: string;
  stockDeducted?: boolean;
  items: OrderItem[];
  customerSuccessRate: number; // 0-100
  customerPriorOrders: number;
  riskLevel: 'low' | 'medium' | 'high';
  customerGrade?: 'A' | 'B' | 'C';
  holdReason?: string;
  riskSignal?: string;
  riskVerified?: boolean;
  verifiedAt?: string;
  verifiedBy?: string;
}

export type StockMovementType = 'in' | 'out';
export type StockMovementReason = 'invoice' | 'return' | 'manual_in' | 'manual_out';

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  type: StockMovementType;
  reason: StockMovementReason;
  quantity: number;
  previousStock: number;
  newStock: number;
  orderNumber?: string;
  remark: string;
  createdAt: string;
}

export interface PreOrder {
  id: string;
  customerName: string;
  customerPhone: string;
  address?: string;
  productTitle: string;
  linkedProductId?: string;
  quantity: number;
  priceToldBDT?: number;
  followUpDate: string;
  note?: string;
  status: 'pending' | 'sourcing' | 'ready' | 'converted';
  createdAt: string;
  convertedOrderNumber?: string;
}

export interface Moderator {
  id: string;
  name: string;
  email: string;
  phone?: string;
  initials: string;
  avatarColor: string;
  avatarUrl?: string;
  shopName: string;
  online: boolean;
  role: 'Lead Moderator' | 'Senior Moderator' | 'Support Agent';
  permissions: {
    orders: boolean;
    products: boolean;
    analytics: boolean;
    customers: boolean;
    website: boolean;
    shop: boolean;
    inbox: boolean;
  };
  repliesToday: number;
  openChats: number;
  avgReplyMinutes: number;
  hourlyActivity: number[]; // 24 hours
}

export interface CourierIntegration {
  id: CourierName;
  description: string;
  connected: boolean;
  active: boolean;
  isDefault: boolean;
  apiKey: string;
  secretKey: string;
  webhookUrl: string;
  pickupStore?: string;
  pickupApproved?: boolean;
  environment?: 'sandbox' | 'live';
  storeId?: number;
  merchantEmail?: string;
  webhookSecret?: string;
  defaultDeliveryType?: 48 | 12;
  defaultItemType?: 2 | 1;
  defaultWeightKg?: number;
  defaultNote?: string;
  settingsConfirmed?: boolean;
  confirmedAt?: string;
  lastWebhookAgo: string;
  color: string;
}

export interface DeliveryZoneOption {
  id: string;
  label: string;
  feeBDT: number;
}

export interface DeliveryMethod {
  id: string;
  name: string;
  scope: 'Product Specific' | 'Global';
  type: 'Paid Delivery' | 'Free Delivery';
  zones: DeliveryZoneOption[];
}

export interface ProductTypeField {
  id: string;
  name: string;
  type: 'text' | 'select';
}

export interface ProductType {
  id: string;
  name: string;
  isDefault?: boolean;
  icon: string;
  fields: ProductTypeField[];
}

export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  featured: boolean;
  description: string;
}

export interface BrandRecord {
  id: string;
  name: string;
  country: string;
  active: boolean;
}

export type LandingSectionKey =
  | 'hero_banner'
  | 'promo_headline'
  | 'product_gallery'
  | 'product_video'
  | 'product_details'
  | 'product_features'
  | 'variant_selection'
  | 'special_discount'
  | 'countdown_timer'
  | 'customer_reviews'
  | 'faq'
  | 'delivery_info'
  | 'order_form'
  | 'whatsapp_button'
  | 'related_products'
  | 'footer';

export interface LandingReviewItem {
  id: string;
  author: string;
  city: string;
  rating: number;
  comment: string;
}

export interface LandingFaqItem {
  id: string;
  question: string;
  answer: string;
}

export type LandingCategory =
  | 'Blazer'
  | 'Panjabi'
  | 'Suit'
  | 'Premium Fashion'
  | 'Accessories';

export type LandingTemplateId =
  | 'AS Luxury Black & Orange'
  | 'Quick Shop'
  | 'Luxury Atelier'
  | 'Flash Deal'
  | 'Minimal Editorial';

export interface LandingPage {
  id: string;
  slug: string;
  categoryTag?: LandingCategory;
  productId: string;
  headline: string;
  subheadline: string;
  promoHeadline?: string;
  badgeText: string;
  benefits: string[];
  features?: string[];
  accentColor: string;
  status: 'published' | 'draft' | 'scheduled';
  scheduledAt?: string;
  template: LandingTemplateId;
  seoTitle?: string;
  metaDescription?: string;
  bannerImage?: string;
  galleryImages?: string[];
  videoUrl?: string;
  discountPercent?: number;
  discountAmountBDT?: number;
  wholesaleEnabled?: boolean;
  wholesaleMinQty?: number;
  wholesaleDiscountPercent?: number;
  wholesalePriceBDT?: number;
  countdownEndsAt?: string;
  reviews?: LandingReviewItem[];
  faqs?: LandingFaqItem[];
  deliveryInfo?: string;
  whatsappNumber?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  fbPixelIdOverride?: string;
  tiktokPixelIdOverride?: string;
  googleAdsIdOverride?: string;
  googleAdsLabelOverride?: string;
  relatedProductIds?: string[];
  sectionsOrder?: LandingSectionKey[];
  enabledSections?: Partial<Record<LandingSectionKey, boolean>>;
  updatedAt: string;
  views: number;
  ordersCount: number;
}

export type SocialPlatform =
  | 'Facebook Page'
  | 'Facebook Messenger'
  | 'Instagram'
  | 'WhatsApp Business'
  | 'TikTok'
  | 'YouTube'
  | 'LinkedIn'
  | 'Pinterest'
  | 'Telegram'
  | 'X (Twitter)';

export interface SocialLinkItem {
  id: string;
  platform: SocialPlatform;
  label: string;
  url: string;
  customIcon: string;
  enabled: boolean;
  displayOrder: number;
  showInHeader: boolean;
  showInFooter: boolean;
  showOnLanding: boolean;
}

export interface SocialWidgetsConfig {
  floatingWhatsappEnabled: boolean;
  floatingWhatsappNumber: string;
  floatingWhatsappMessage: string;
  floatingMessengerEnabled: boolean;
  floatingMessengerUrl: string;
  productShareEnabled: boolean;
}

export type PolicyPageId =
  | 'about-us'
  | 'contact-us'
  | 'privacy-policy'
  | 'terms-and-conditions'
  | 'return-and-refund-policy'
  | 'exchange-policy'
  | 'shipping-and-delivery-policy'
  | 'payment-policy'
  | 'cancellation-policy'
  | 'faq'
  | 'size-guide'
  | 'warranty-policy';

export interface PolicyPageItem {
  id: PolicyPageId;
  slug: string;
  titleEn: string;
  titleBn: string;
  contentEn: string;
  contentBn: string;
  seoTitle: string;
  metaDescription: string;
  status: 'published' | 'draft';
  showInFooter: boolean;
  lastUpdatedAt: string;
}

export type TrackingEventName =
  | 'PageView'
  | 'ViewContent'
  | 'Search'
  | 'AddToCart'
  | 'RemoveFromCart'
  | 'InitiateCheckout'
  | 'AddPaymentInfo'
  | 'Purchase'
  | 'Lead'
  | 'Contact'
  | 'CompleteRegistration';

export interface TrackingEventLog {
  id: string;
  eventName: TrackingEventName;
  eventId: string;
  platform: string;
  status: 'sent' | 'logged' | 'error';
  valueBDT?: number;
  currency?: string;
  orderNumber?: string;
  landingSlug?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  errorDetail?: string;
  createdAt: string;
}

export interface VisitorSessionRecord {
  id: string;
  visitorId: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  landingSlug?: string;
  createdAt: string;
}

export interface CustomDomainRecord {
  id: string;
  domain: string;
  isPrimary: boolean;
  wwwMode: 'both' | 'www' | 'non-www';
  canonicalDomain: string;
  connectionStatus: 'connected' | 'pending' | 'failed' | 'unchecked';
  dnsStatus: 'verified' | 'mismatch' | 'missing' | 'unchecked';
  sslStatus: 'active' | 'inactive' | 'pending' | 'unchecked';
  httpsEnabled: boolean;
  verificationStatus: 'verified' | 'pending' | 'failed';
  verificationToken: string;
  lastCheckedAt: string | null;
  lastCheckMessage?: string;
  aRecordFound?: string[];
  cnameFound?: string[];
  txtFound?: string[];
  sslIssuer?: string;
  sslExpiresAt?: string;
}

export interface SmsLog {
  id: string;
  phone: string;
  event: 'Order Placed' | 'Order Confirmed' | 'Delivered';
  message: string;
  creditsUsed: number;
  status: 'sent' | 'failed';
  createdAt: string;
}

export interface InboxConversation {
  id: string;
  customerName: string;
  customerPhone?: string;
  platform: 'Messenger' | 'Instagram' | 'WhatsApp';
  unread: boolean;
  assignedModeratorId: string;
  messages: {
    id: string;
    sender: 'customer' | 'agent';
    text: string;
    time: string;
  }[];
}

export interface WebsiteMediaItem {
  id: string;
  type: 'image' | 'video';
  url: string;
  title: string;
  caption?: string;
}

export interface WebsiteSettings {
  theme: 'Luxury Editorial' | 'Classic Catalog';
  announcementText: string;
  heroTitle: string;
  heroSubtitle: string;
  heroMediaType?: 'image' | 'video';
  heroImage?: string;
  heroVideoUrl?: string;
  secondaryBannerMediaType?: 'image' | 'video';
  secondaryBannerImage?: string;
  secondaryBannerVideoUrl?: string;
  secondaryBannerTitle?: string;
  secondaryBannerCta?: string;
  atelierMediaType?: 'image' | 'video';
  atelierImage?: string;
  atelierVideoUrl?: string;
  mediaGallery?: WebsiteMediaItem[];
  primaryColor: string;
  featuredCategories: string[];
  showNewArrivalsBadge: boolean;
}

export interface TrackingSettings {
  metaPixelId: string;
  metaEnabled: boolean;
  metaCapiEnabled: boolean;
  metaTestEventCode: string;
  metaDeduplicationEnabled: boolean;
  metaBrowserTracking: boolean;
  metaServerTracking: boolean;
  ga4MeasurementId: string;
  ga4Enabled: boolean;
  gtmId: string;
  gtmEnabled: boolean;
  googleAdsConversionId: string;
  googleAdsConversionLabel: string;
  googleAdsEnabled: boolean;
  googleSearchConsoleVerification: string;
  tiktokPixelId: string;
  tiktokEnabled: boolean;
  tiktokEventsApi: boolean;
  clarityId: string;
  clarityEnabled: boolean;
  enabledEvents: Record<TrackingEventName, boolean>;
  cookieConsentEnabled: boolean;
  cookieConsentText: string;
  anonymizeIp: boolean;
  adSpendByCampaign: Record<string, number>;
}

export interface ShopSettings {
  shopName: string;
  tagline: string;
  domain: string;
  domainVerified: boolean;
  subscriptionStatus: 'Active' | 'Trial';
  planName: string;
  supportPhone: string;
  supportEmail: string;
  address: string;
  socialLinks: {
    facebook: string;
    instagram: string;
    tiktok: string;
    whatsapp: string;
    youtube: string;
  };
  socialLinksList?: SocialLinkItem[];
  socialWidgets?: SocialWidgetsConfig;
  policies: {
    returnPolicy: string;
    privacyPolicy: string;
    termsOfService: string;
  };
  policyPages?: PolicyPageItem[];
  customDomains?: CustomDomainRecord[];
  canonicalDomain?: string;
  wwwRedirectMode?: 'both' | 'www' | 'non-www';
  orderSettings: {
    autoConfirmWebsite: boolean;
    autoFraudAlert: boolean;
    autoHoldRiskyCustomer?: boolean;
    autoHoldBelowPct?: number;
    signalGradeB?: boolean;
    requireConfirmBeforeDelivery?: boolean;
    requireNoteOnHold: boolean;
    defaultStockAlertDays: number;
  };
  smsNotifications: {
    onPlaced: boolean;
    onConfirmed: boolean;
    onDelivered: boolean;
  };
}

export interface SupplyPaymentEntry {
  id: string;
  date: string;
  amountBDT: number;
  receivedPiecesAdded?: number;
  note?: string;
}

export interface SupplyRecord {
  id: string;
  issueDate: string;
  supplierName: string;
  supplierPhone?: string;
  fabricName?: string;
  dressName?: string;
  fabricYards: number;
  yardsPerPiece: number;
  expectedPieces: number;
  size: string;
  color: string;
  note: string;
  paymentDate: string;
  receivedPieces: number;
  ratePerPieceBDT: number;
  totalBillBDT: number;
  paidAmountBDT: number;
  paymentLogs?: SupplyPaymentEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface SupplyPaymentRecord {
  id: string;
  paymentDate: string;
  supplierName: string;
  supplierPhone?: string;
  dressName?: string;
  receivedPieces: number;
  ratePerPieceBDT: number;
  totalBillBDT: number;
  paidAmountBDT: number;
  note: string;
  linkedSupplyId?: string;
  paymentLogs?: SupplyPaymentEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface DeletedOrderRecord {
  id: string;
  order: PortalOrder;
  deletedAt: string;
  deletedBy: string;
  deletedByRole: string;
  deleteReason?: string;
}

export interface BillingInvoiceRecord {
  id: string;
  date: string;
  period: string;
  amountBDT: number;
  status: string;
  paymentMethod: string;
  invoiceType?: 'order' | 'subscription';
  orderId?: string;
  orderNumber?: string;
  customerName?: string;
  customerPhone?: string;
  customerAddress?: string;
  itemsSummary?: string;
  deliveryChargeBDT?: number;
  discountBDT?: number;
  source?: string;
}

export interface PortalState {
  catalogCleanedV3?: boolean;
  freshEntryZeroCleanedV1?: boolean;
  billingCleanedV1?: boolean;
  products: PortalProduct[];
  categories: CategoryRecord[];
  productTypes: ProductType[];
  brands: BrandRecord[];
  orders: PortalOrder[];
  deletedOrders?: DeletedOrderRecord[];
  billingInvoices?: BillingInvoiceRecord[];
  preOrders: PreOrder[];
  supplyRecords?: SupplyRecord[];
  supplyPaymentRecords?: SupplyPaymentRecord[];
  moderators: Moderator[];
  activeOperatorId?: string;
  couriers: CourierIntegration[];
  deliveryMethods: DeliveryMethod[];
  landingPages: LandingPage[];
  smsBalance: number;
  smsTotalBought: number;
  smsLogs: SmsLog[];
  inbox: InboxConversation[];
  restockListIds: string[];
  stockMovements?: StockMovement[];
  trackingLogs?: TrackingEventLog[];
  visitorSessions?: VisitorSessionRecord[];
  websiteSettings: WebsiteSettings;
  trackingSettings: TrackingSettings;
  shopSettings: ShopSettings;
  productTypeLabels: {
    singular: string;
    plural: string;
    previewLabel: string;
  };
}


