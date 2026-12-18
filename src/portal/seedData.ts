import { PRODUCTS } from '../data/products';
import {
  PortalProduct,
  PortalState,
  PortalOrder,
  BangladeshDivision,
  SupplyRecord,
  SupplyPaymentRecord,
} from './types';
import {
  BANGLADESH_DISTRICTS,
  detectLocationFromBdCatalog,
} from './bdLocations';
import {
  DEFAULT_CATEGORY_LANDING_PAGES,
  DEFAULT_CUSTOM_DOMAINS,
  DEFAULT_POLICY_PAGES,
  DEFAULT_SOCIAL_LINKS,
  DEFAULT_SOCIAL_WIDGETS,
  DEFAULT_TRACKING_LOGS,
  DEFAULT_TRACKING_SETTINGS,
  DEFAULT_VISITOR_SESSIONS,
} from './websiteDefaults';

export const DEFAULT_SUPPLY_RECORDS: SupplyRecord[] = [];

export const DEFAULT_SUPPLY_PAYMENTS: SupplyPaymentRecord[] = [];

export const INITIAL_PRODUCTS: PortalProduct[] = [
  {
    ...PRODUCTS[0],
    sku: 'AS-BLZ-001',
    stock: 0,
    inStock: false,
    costPriceBDT: 2800,
    compareAtPriceBDT: 5400,
    productTypeId: 'pt-clothing',
    brand: 'AS Tailoring',
  },
  {
    ...PRODUCTS[1],
    sku: 'AS-PNJ-002',
    stock: 0,
    inStock: false,
    costPriceBDT: 1950,
    compareAtPriceBDT: 3900,
    productTypeId: 'pt-clothing',
    brand: 'AS Atelier',
  },
  {
    ...PRODUCTS[2],
    sku: 'AS-PRC-003',
    stock: 0,
    inStock: false,
    costPriceBDT: 3600,
    compareAtPriceBDT: 6800,
    productTypeId: 'pt-clothing',
    brand: 'AS Tailoring',
  },
];

export const INITIAL_ORDERS: PortalOrder[] = [];

export const INITIAL_PORTAL_STATE: PortalState = {
  catalogCleanedV3: true,
  freshEntryZeroCleanedV1: true,
  products: INITIAL_PRODUCTS,
  categories: [
    { id: 'cat-blazer', name: 'Blazer', slug: 'blazer', featured: true, description: 'Structured tailored blazers for formal & smart-casual wear' },
    { id: 'cat-panjabi', name: 'Panjabi Set', slug: 'panjabi-set', featured: true, description: 'Signature cotton-silk Panjabi & matching pajama sets' },
    { id: 'cat-prince', name: 'Prince Coat', slug: 'prince-coat', featured: true, description: 'Regal band-collar Prince Coats for receptions & events' },
  ],
  productTypes: [
    {
      id: 'pt-general',
      name: 'General',
      isDefault: true,
      icon: 'package',
      fields: [],
    },
    {
      id: 'pt-clothing',
      name: 'Clothing',
      icon: 'shirt',
      fields: [
        { id: 'f1', name: 'Brand', type: 'text' },
        { id: 'f2', name: 'Fabric', type: 'text' },
        { id: 'f3', name: 'Gender', type: 'select' },
        { id: 'f4', name: 'Fit', type: 'select' },
        { id: 'f5', name: 'Care', type: 'text' },
      ],
    },
    {
      id: 'pt-electronics',
      name: 'Electronics',
      icon: 'cpu',
      fields: [
        { id: 'f6', name: 'Brand', type: 'text' },
        { id: 'f7', name: 'Model', type: 'text' },
        { id: 'f8', name: 'Connectivity', type: 'text' },
        { id: 'f9', name: 'Power', type: 'text' },
        { id: 'f10', name: 'Origin', type: 'text' },
      ],
    },
    {
      id: 'pt-beauty',
      name: 'Beauty',
      icon: 'sparkles',
      fields: [
        { id: 'f11', name: 'Brand', type: 'text' },
        { id: 'f12', name: 'Skin type', type: 'select' },
        { id: 'f13', name: 'Volume', type: 'text' },
        { id: 'f14', name: 'Ingredients', type: 'text' },
        { id: 'f15', name: 'Origin', type: 'text' },
      ],
    },
    {
      id: 'pt-food',
      name: 'Food',
      icon: 'utensils',
      fields: [
        { id: 'f16', name: 'Brand', type: 'text' },
        { id: 'f17', name: 'Net weight', type: 'text' },
        { id: 'f18', name: 'Ingredients', type: 'text' },
        { id: 'f19', name: 'Origin', type: 'text' },
        { id: 'f20', name: 'Dietary', type: 'select' },
      ],
    },
  ],
  brands: [
    { id: 'b1', name: 'AS Atelier', country: 'Bangladesh / Italy', active: true },
    { id: 'b2', name: 'Aurelia Geneve', country: 'Switzerland', active: true },
    { id: 'b3', name: 'AS Privé', country: 'France', active: true },
    { id: 'b4', name: 'AS Tailoring', country: 'Bangladesh', active: true },
    { id: 'b5', name: 'AS Vermeil', country: 'Bangladesh', active: true },
  ],
  orders: INITIAL_ORDERS,
  preOrders: [],
  moderators: [
    {
      id: 'mod-hridoy',
      name: 'Hridoy',
      email: 'arif2874@gmail.com',
      initials: 'H',
      avatarColor: '#F59E0B',
      shopName: 'AS LUXURY COLLECTION',
      online: true,
      role: 'Lead Moderator',
      permissions: {
        orders: true,
        products: true,
        analytics: true,
        customers: true,
        website: true,
        shop: true,
        inbox: true,
      },
      repliesToday: 0,
      openChats: 0,
      avgReplyMinutes: 0,
      hourlyActivity: Array(24).fill(0),
    },
    {
      id: 'mod-nowshin',
      name: 'Nowshin',
      email: 'nushin@gmail.com',
      initials: 'N',
      avatarColor: '#10B981',
      shopName: 'AS LUXURY COLLECTION',
      online: true,
      role: 'Senior Moderator',
      permissions: {
        orders: true,
        products: true,
        analytics: false,
        customers: true,
        website: true,
        shop: false,
        inbox: true,
      },
      repliesToday: 0,
      openChats: 0,
      avgReplyMinutes: 0,
      hourlyActivity: Array(24).fill(0),
    },
  ],
  couriers: [
    {
      id: 'Steadfast',
      description: 'Reliable delivery service with comprehensive tracking',
      connected: true,
      active: true,
      isDefault: true,
      apiKey: 'sf_live_9821a77e12bc',
      secretKey: 'sf_sec_••••••••••••9102',
      webhookUrl: 'https://api.asluxurycollection.com/webhooks/steadfast',
      lastWebhookAgo: '14 mins ago',
      color: '#10B981',
    },
    {
      id: 'Pathao',
      description: 'Fast and efficient delivery across Bangladesh',
      connected: true,
      active: true,
      isDefault: false,
      apiKey: 'pt_client_44910ac',
      secretKey: 'pt_sec_••••••••••••3411',
      webhookUrl: 'https://api.asluxurycollection.com/webhooks/pathao',
      lastWebhookAgo: '1 hr ago',
      color: '#EF4444',
    },
    {
      id: 'CarryBee',
      description: 'Nationwide courier by US-Bangla Airlines',
      connected: true,
      active: true,
      isDefault: false,
      apiKey: 'cb_key_7120089d',
      secretKey: 'cb_sec_••••••••••••8821',
      webhookUrl: 'https://api.asluxurycollection.com/webhooks/carrybee',
      pickupStore: 'AS LUXURY COLLECTION Flagship',
      pickupApproved: true,
      lastWebhookAgo: '3 hrs ago',
      color: '#6366F1',
    },
    {
      id: 'REDX',
      description: 'Express delivery service with real-time tracking',
      connected: false,
      active: false,
      isDefault: false,
      apiKey: '',
      secretKey: '',
      webhookUrl: 'https://api.asluxurycollection.com/webhooks/redx',
      lastWebhookAgo: 'Never',
      color: '#E11D48',
    },
    {
      id: 'Paperfly',
      description: 'Doorstep nationwide COD fulfillment network',
      connected: false,
      active: false,
      isDefault: false,
      apiKey: '',
      secretKey: '',
      webhookUrl: 'https://api.asluxurycollection.com/webhooks/paperfly',
      lastWebhookAgo: 'Never',
      color: '#2563EB',
    },
  ],
  deliveryMethods: [
    {
      id: 'dm-standard',
      name: 'Standard Delivery',
      scope: 'Product Specific',
      type: 'Paid Delivery',
      zones: [
        { id: 'z1', label: 'ঢাকার ভিতরে (Inside Dhaka)', feeBDT: 80 },
        { id: 'z2', label: 'ঢাকার বাইরে (Outside Dhaka)', feeBDT: 130 },
      ],
    },
    {
      id: 'dm-free',
      name: 'Free Delivery',
      scope: 'Product Specific',
      type: 'Free Delivery',
      zones: [
        { id: 'z3', label: 'সারা বাংলাদেশ (Nationwide Free)', feeBDT: 0 },
      ],
    },
    {
      id: 'dm-website',
      name: 'Website',
      scope: 'Global',
      type: 'Paid Delivery',
      zones: [
        { id: 'z4', label: 'Inside Dhaka', feeBDT: 65 },
        { id: 'z5', label: 'Outside Dhaka', feeBDT: 115 },
      ],
    },
  ],
  landingPages: DEFAULT_CATEGORY_LANDING_PAGES,
  smsBalance: 200,
  smsTotalBought: 200,
  smsLogs: [],
  inbox: [],
  restockListIds: [],
  stockMovements: [],
  trackingLogs: DEFAULT_TRACKING_LOGS,
  visitorSessions: DEFAULT_VISITOR_SESSIONS,
  activeOperatorId: 'mod-hridoy',
  websiteSettings: {
    theme: 'Luxury Editorial',
    announcementText:
      'Welcome To AS LUXURY COLLECTION ✨ স্টাইল নয় শুধু, এ আপনার ব্যক্তিত্বের প্রকাশ। প্রতিটি আয়োজনে আপনার স্টাইল হোক সেরা।',
    heroTitle: 'Quiet Luxury, Crafted for Distinction',
    heroSubtitle: 'Signature tailored Blazers, Panjabi Sets, and royal Prince Coats crafted for timeless distinction.',
    heroMediaType: 'image',
    heroImage: '/src/assets/images/hero_royal_atelier_1797242969896.jpg',
    heroVideoUrl: '',
    secondaryBannerMediaType: 'image',
    secondaryBannerImage: '/src/assets/images/hero_luxury_campaign_1797063883209.jpg',
    secondaryBannerVideoUrl: '',
    secondaryBannerTitle: 'এক্সক্লুসিভ ডিসকাউন্ট ও ফ্ল্যাশ অফার',
    secondaryBannerCta: 'অফার দেখুন',
    atelierMediaType: 'image',
    atelierImage: '/src/assets/images/product_panjabi_set_1797242972843.jpg',
    atelierVideoUrl: '',
    mediaGallery: [],
    primaryColor: '#1C1917',
    featuredCategories: ['Blazer', 'Panjabi Set', 'Prince Coat'],
    showNewArrivalsBadge: true,
  },
  trackingSettings: DEFAULT_TRACKING_SETTINGS,
  shopSettings: {
    shopName: 'AS LUXURY COLLECTION',
    tagline: 'Curated Atelier & Luxury Maison',
    domain: 'asluxury.royaltextilebd.com',
    domainVerified: true,
    subscriptionStatus: 'Active',
    planName: 'Growth Business Plan',
    supportPhone: '01741110872, 01761459093',
    supportEmail: 'concierge@asluxurycollection.com',
    address: 'ইসলাম পুর কুমার টলি, Jarif Manjil, Khalekujjaman Commissioner Road, Dholpur, Jatrabari',
    socialLinks: {
      facebook: 'https://facebook.com/asluxurycollection',
      instagram: 'https://instagram.com/asluxurycollection',
      tiktok: 'https://tiktok.com/@asluxurycollection',
      whatsapp: '+8801741110872',
      youtube: 'https://youtube.com/@asluxurycollection',
    },
    socialLinksList: DEFAULT_SOCIAL_LINKS,
    socialWidgets: DEFAULT_SOCIAL_WIDGETS,
    policies: {
      returnPolicy: '7-day complimentary return or exchange for unworn items with unbroken atelier seal.',
      privacyPolicy: 'Client details are encrypted and used exclusively for verified courier fulfillment.',
      termsOfService: 'All prices in BDT/USD include insured doorstep delivery verification.',
    },
    policyPages: DEFAULT_POLICY_PAGES,
    customDomains: DEFAULT_CUSTOM_DOMAINS,
    canonicalDomain: 'https://asluxury.royaltextilebd.com',
    wwwRedirectMode: 'non-www',
    orderSettings: {
      autoConfirmWebsite: false,
      autoFraudAlert: true,
      autoHoldRiskyCustomer: true,
      autoHoldBelowPct: 50,
      signalGradeB: true,
      requireConfirmBeforeDelivery: true,
      requireNoteOnHold: true,
      defaultStockAlertDays: 15,
    },
    smsNotifications: {
      onPlaced: true,
      onConfirmed: true,
      onDelivered: true,
    },
  },
  supplyRecords: DEFAULT_SUPPLY_RECORDS,
  supplyPaymentRecords: DEFAULT_SUPPLY_PAYMENTS,
  deletedOrders: [],
  productTypeLabels: {
    singular: 'Category',
    plural: 'Categories',
    previewLabel: 'Quick View',
  },
};

const buildDivisionGeo = (
  division: BangladeshDivision,
  cx: number,
  cy: number
) => {
  const divDistricts = BANGLADESH_DISTRICTS.filter((d) => d.division === division);
  return {
    division,
    districts: divDistricts.map((d) => d.name),
    thanas: Array.from(new Set(divDistricts.flatMap((d) => d.thanas.map((t) => t.name)))),
    cx,
    cy,
  };
};

export const BANGLADESH_DIVISIONS: {
  division: BangladeshDivision;
  districts: string[];
  thanas: string[];
  cx: number;
  cy: number;
}[] = [
  buildDivisionGeo('Rangpur', 135, 78),
  buildDivisionGeo('Rajshahi', 120, 170),
  buildDivisionGeo('Mymensingh', 215, 135),
  buildDivisionGeo('Sylhet', 310, 150),
  buildDivisionGeo('Dhaka', 215, 230),
  buildDivisionGeo('Khulna', 135, 295),
  buildDivisionGeo('Barishal', 215, 325),
  buildDivisionGeo('Chattogram', 300, 295),
];

export function detectLocationFromAddress(address: string): {
  division: BangladeshDivision;
  district: string;
  thana: string;
  isInsideDhaka: boolean;
} {
  return detectLocationFromBdCatalog(address);
}
