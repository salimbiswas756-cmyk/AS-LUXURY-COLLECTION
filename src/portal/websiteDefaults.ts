import {
  CustomDomainRecord,
  LandingCategory,
  LandingPage,
  LandingSectionKey,
  PortalState,
  PolicyPageItem,
  SocialLinkItem,
  SocialWidgetsConfig,
  TrackingEventLog,
  TrackingEventName,
  TrackingSettings,
  VisitorSessionRecord,
} from './types';

export const DEFAULT_LANDING_SECTIONS_ORDER: LandingSectionKey[] = [
  'hero_banner',
  'promo_headline',
  'product_gallery',
  'product_video',
  'product_details',
  'product_features',
  'variant_selection',
  'special_discount',
  'countdown_timer',
  'customer_reviews',
  'faq',
  'delivery_info',
  'order_form',
  'whatsapp_button',
  'related_products',
  'footer',
];

export const LANDING_SECTION_META: Record<
  LandingSectionKey,
  { label: string; description: string }
> = {
  hero_banner: { label: 'Hero Banner', description: 'Primary product visual, headline & CTA' },
  promo_headline: { label: 'Promotional Headline', description: 'Top campaign banner & privilege bar' },
  product_gallery: { label: 'Product Gallery', description: 'Multi-angle zoomable showcase thumbnails' },
  product_video: { label: 'Product Video', description: 'Embedded lookbook or craftsmanship reel' },
  product_details: { label: 'Product Details', description: 'Materials, provenance & pricing overview' },
  product_features: { label: 'Product Features', description: 'Key quality highlights & benefits checklist' },
  variant_selection: { label: 'Size & Color Selection', description: 'Interactive size, variant & finish picker' },
  special_discount: { label: 'Special Discount', description: 'Campaign savings & privilege offer card' },
  countdown_timer: { label: 'Countdown Timer', description: 'Live deadline timer for seasonal pricing' },
  customer_reviews: { label: 'Customer Reviews', description: 'Verified client ratings & testimonials' },
  faq: { label: 'FAQ', description: 'Expandable delivery & authenticity answers' },
  delivery_info: { label: 'Delivery Information', description: 'Dhaka & nationwide courier SLAs and seal rules' },
  order_form: { label: 'Order Form', description: 'Instant COD checkout synced to Portal Orders' },
  whatsapp_button: { label: 'WhatsApp Button', description: 'Direct WhatsApp concierge assistance CTA' },
  related_products: { label: 'Related Products', description: 'Recommended complementary atelier pieces' },
  footer: { label: 'Footer', description: 'Policies, social links & trust guarantee' },
};

export const DEFAULT_ENABLED_LANDING_SECTIONS: Record<LandingSectionKey, boolean> = {
  hero_banner: true,
  promo_headline: true,
  product_gallery: true,
  product_video: false,
  product_details: true,
  product_features: true,
  variant_selection: true,
  special_discount: true,
  countdown_timer: true,
  customer_reviews: true,
  faq: true,
  delivery_info: true,
  order_form: true,
  whatsapp_button: true,
  related_products: true,
  footer: true,
};

export const DEFAULT_SOCIAL_LINKS: SocialLinkItem[] = [
  {
    id: 'soc-fb',
    platform: 'Facebook Page',
    label: 'Facebook Page',
    url: 'https://facebook.com/asluxurycollection',
    customIcon: 'facebook',
    enabled: true,
    displayOrder: 1,
    showInHeader: true,
    showInFooter: true,
    showOnLanding: true,
  },
  {
    id: 'soc-msg',
    platform: 'Facebook Messenger',
    label: 'Messenger Concierge',
    url: 'https://m.me/asluxurycollection',
    customIcon: 'messenger',
    enabled: true,
    displayOrder: 2,
    showInHeader: false,
    showInFooter: true,
    showOnLanding: true,
  },
  {
    id: 'soc-ig',
    platform: 'Instagram',
    label: 'Instagram',
    url: 'https://instagram.com/asluxurycollection',
    customIcon: 'instagram',
    enabled: true,
    displayOrder: 3,
    showInHeader: true,
    showInFooter: true,
    showOnLanding: true,
  },
  {
    id: 'soc-wa',
    platform: 'WhatsApp Business',
    label: 'WhatsApp Concierge',
    url: 'https://wa.me/8801741110872',
    customIcon: 'whatsapp',
    enabled: true,
    displayOrder: 4,
    showInHeader: true,
    showInFooter: true,
    showOnLanding: true,
  },
  {
    id: 'soc-tt',
    platform: 'TikTok',
    label: 'TikTok',
    url: 'https://tiktok.com/@asluxurycollection',
    customIcon: 'tiktok',
    enabled: true,
    displayOrder: 5,
    showInHeader: false,
    showInFooter: true,
    showOnLanding: true,
  },
  {
    id: 'soc-yt',
    platform: 'YouTube',
    label: 'YouTube Atelier',
    url: 'https://youtube.com/@asluxurycollection',
    customIcon: 'youtube',
    enabled: true,
    displayOrder: 6,
    showInHeader: false,
    showInFooter: true,
    showOnLanding: false,
  },
  {
    id: 'soc-li',
    platform: 'LinkedIn',
    label: 'LinkedIn',
    url: 'https://linkedin.com/company/asluxurycollection',
    customIcon: 'linkedin',
    enabled: false,
    displayOrder: 7,
    showInHeader: false,
    showInFooter: true,
    showOnLanding: false,
  },
  {
    id: 'soc-pin',
    platform: 'Pinterest',
    label: 'Pinterest Lookbook',
    url: 'https://pinterest.com/asluxurycollection',
    customIcon: 'pinterest',
    enabled: false,
    displayOrder: 8,
    showInHeader: false,
    showInFooter: true,
    showOnLanding: false,
  },
  {
    id: 'soc-tg',
    platform: 'Telegram',
    label: 'Telegram Channel',
    url: 'https://t.me/asluxurycollection',
    customIcon: 'telegram',
    enabled: false,
    displayOrder: 9,
    showInHeader: false,
    showInFooter: true,
    showOnLanding: false,
  },
  {
    id: 'soc-x',
    platform: 'X (Twitter)',
    label: 'X (Twitter)',
    url: 'https://x.com/asluxurybd',
    customIcon: 'x',
    enabled: false,
    displayOrder: 10,
    showInHeader: false,
    showInFooter: true,
    showOnLanding: false,
  },
];

export const DEFAULT_SOCIAL_WIDGETS: SocialWidgetsConfig = {
  floatingWhatsappEnabled: true,
  floatingWhatsappNumber: '+8801741110872',
  floatingWhatsappMessage: 'Assalamu alaikum, I would like styling or order assistance from AS LUXURY COLLECTION.',
  floatingMessengerEnabled: true,
  floatingMessengerUrl: 'https://m.me/asluxurycollection',
  productShareEnabled: true,
};

const TODAY_DATE = new Date().toISOString().slice(0, 10);

export const DEFAULT_POLICY_PAGES: PolicyPageItem[] = [
  {
    id: 'about-us',
    slug: 'about-us',
    titleEn: 'About Us',
    titleBn: 'আমাদের সম্পর্কে',
    contentEn: `## AS LUXURY COLLECTION — Craft, Provenance & Quiet Distinction

AS LUXURY COLLECTION curates heirloom leather goods, Swiss-regulated mechanical timepieces, botanical extraits, tailored mulberry silk garments, and 18K gold-vermeil jewelry from our Dhaka office at ইসলাম পুর কুমার টলি, Jarif Manjil, Khalekujjaman Commissioner Road, Dholpur, Jatrabari.

- **Authentic Sourcing:** Every leather tote, timepiece, and fragrance flacon is individually inspected and accompanied by a numbered atelier authenticity card.
- **Direct Concierge Fulfillment:** Orders placed across all 64 districts of Bangladesh are packed with tamper-evident atelier seals and dispatched via insured courier partners.
- **Office & Contact:** ইসলাম পুর কুমার টলি, Jarif Manjil, Khalekujjaman Commissioner Road, Dholpur, Jatrabari · Mobile: 01741110872, 01761459093.`,
    contentBn: `## AS LUXURY COLLECTION — আমাদের ঐতিহ্য ও কারুকার্য

এএস লাক্সারি কালেকশন ঢাকার যাত্রাবাড়ী অফিস (ইসলাম পুর কুমার টলি, Jarif Manjil, Khalekujjaman Commissioner Road, Dholpur, Jatrabari) থেকে প্রিমিয়াম লেদার ব্যাগ, ঘড়ি, পারফিউম, অ্যাপারেল এবং জুয়েলারি সরবরাহ করে।

- **শতভাগ অরিজিনাল নিশ্চয়তা:** প্রতিটি পণ্যের সাথে নম্বরযুক্ত অ্যাটিলিয়ার অথেন্টিসিটি কার্ড প্রদান করা হয়।
- **সারা বাংলাদেশে ইনসিওর্ড ডেলিভারি:** প্রতিটি পার্সেল সিলড প্যাকেজিংয়ে নিরাপদ কুরিয়ারের মাধ্যমে পাঠানো হয়।
- **অফিস ঠিকানা:** ইসলাম পুর কুমার টলি, Jarif Manjil, Khalekujjaman Commissioner Road, Dholpur, Jatrabari · মোবাইল: 01741110872, 01761459093।`,
    seoTitle: 'About Us | AS LUXURY COLLECTION',
    metaDescription: 'Learn about AS LUXURY COLLECTION craftsmanship, authenticity verification, and our Jatrabari, Dhaka office.',
    status: 'published',
    showInFooter: true,
    lastUpdatedAt: TODAY_DATE,
  },
  {
    id: 'contact-us',
    slug: 'contact-us',
    titleEn: 'Contact Us',
    titleBn: 'যোগাযোগ করুন',
    contentEn: `## Client Concierge & Office Support

Reach our dedicated support team seven days a week for sizing guidance, order confirmation, corporate gifting, or live courier tracking.

- **Mobile & WhatsApp:** 01741110872, 01761459093 (10:00 AM – 10:00 PM BST)
- **Email Support:** concierge@asluxurycollection.com
- **Office Address:** ইসলাম পুর কুমার টলি, Jarif Manjil, Khalekujjaman Commissioner Road, Dholpur, Jatrabari
- **Response Commitment:** WhatsApp and phone inquiries are answered promptly during business hours.`,
    contentBn: `## কাস্টমার কনসিয়ার্জ ও অফিস ঠিকানা

সাইজ নির্বাচন, অর্ডার কনফার্মেশন বা ডেলিভারি ট্র্যাকিংয়ের জন্য সপ্তাহের ৭ দিন আমাদের সাথে যোগাযোগ করুন।

- **মোবাইল ও হোয়াটসঅ্যাপ:** 01741110872, 01761459093 (সকাল ১০টা – রাত ১০টা)
- **ইমেইল:** concierge@asluxurycollection.com
- **অফিস ঠিকানা:** ইসলাম পুর কুমার টলি, Jarif Manjil, Khalekujjaman Commissioner Road, Dholpur, Jatrabari`,
    seoTitle: 'Contact Us | AS LUXURY COLLECTION',
    metaDescription: 'Contact AS LUXURY COLLECTION on 01741110872 or 01761459093, or visit our office at Islampur Kumartoli, Jarif Manjil, Dholpur, Jatrabari.',
    status: 'published',
    showInFooter: true,
    lastUpdatedAt: TODAY_DATE,
  },
  {
    id: 'privacy-policy',
    slug: 'privacy-policy',
    titleEn: 'Privacy Policy',
    titleBn: 'গোপনীয়তা নীতি (Privacy Policy)',
    contentEn: `## How We Protect Client Information

AS LUXURY COLLECTION collects only the contact, delivery address, and order details necessary to confirm, insure, and deliver your purchase and notify you via SMS or courier updates.

- **Data Purpose:** Name, phone number, district, and street address are used exclusively for order fulfillment, courier dispatch, and return verification.
- **No Unsolicited Data Sale:** Client records are never sold or rented to third-party brokers.
- **Analytics & Consent:** Site measurement pixels operate only in accordance with your active cookie consent preferences.
- **Data Deletion Requests:** Contact concierge@asluxurycollection.com with your order phone number to update or erase stored profile records.`,
    contentBn: `## গ্রাহকের তথ্যের গোপনীয়তা ও নিরাপত্তা

AS LUXURY COLLECTION শুধুমাত্র আপনার অর্ডার নিশ্চিতকরণ, কুরিয়ার ডেলিভারি এবং এসএমএস আপডেটের জন্য প্রয়োজনীয় তথ্য সংগ্রহ করে।

- **তথ্যের ব্যবহার:** নাম, মোবাইল নম্বর এবং ঠিকানা শুধুমাত্র পার্সেল ডেলিভারি ও রিটার্ন ভেরিফিকেশনের কাজে ব্যবহৃত হয়।
- **তথ্য সুরক্ষা:** গ্রাহকের ব্যক্তিগত তথ্য কোনো তৃতীয় পক্ষের কাছে বিক্রি বা হস্তান্তর করা হয় না।
- **তথ্য সংশোধন বা মুছে ফেলা:** প্রয়োজন হলে concierge@asluxurycollection.com ঠিকানায় ইমেইল করে তথ্য আপডেট বা মুছে ফেলার অনুরোধ করতে পারবেন।`,
    seoTitle: 'Privacy Policy | AS LUXURY COLLECTION',
    metaDescription: 'Read how AS LUXURY COLLECTION handles personal delivery details, cookies, and order records.',
    status: 'published',
    showInFooter: true,
    lastUpdatedAt: TODAY_DATE,
  },
  {
    id: 'terms-and-conditions',
    slug: 'terms-and-conditions',
    titleEn: 'Terms and Conditions',
    titleBn: 'শর্তাবলী (Terms & Conditions)',
    contentEn: `## Terms of Service & Purchase

By placing an order with AS LUXURY COLLECTION through our website, landing pages, or verified concierge channels, you agree to the terms outlined below.

- **Pricing & Currency:** Prices displayed in BDT (৳) and USD ($) are inclusive of atelier packaging. Applicable delivery charges are displayed transparently before confirmation.
- **Order Verification:** Cash on Delivery orders undergo phone or automated confirmation prior to dispatch to protect both client and courier schedules.
- **Authenticity Guarantee:** Every item ships with its original dust bag, box, or sealed vial and serial/atelier verification tag.`,
    contentBn: `## ব্যবহার ও ক্রয়ের শর্তাবলী

আমাদের ওয়েবসাইট, ল্যান্ডিং পেজ বা কনসিয়ার্জের মাধ্যমে অর্ডার করার ক্ষেত্রে নিচের শর্তগুলো প্রযোজ্য হবে।

- **মূল্য ও ডেলিভারি চার্জ:** পণ্যের মূল্য এবং ডেলিভারি চার্জ অর্ডার কনফার্ম করার পূর্বেই স্পষ্টভাবে দেখানো হয়।
- **অর্ডার ভেরিফিকেশন:** ক্যাশ অন ডেলিভারি অর্ডার ডিসপ্যাচের আগে ফোন বা কনফার্মেশন মেসেজের মাধ্যমে যাচাই করা হতে পারে।
- **প্যাকেজিং:** প্রতিটি পণ্য অরিজিনাল বক্স, ডাস্ট ব্যাগ ও অথেন্টিসিটি কার্ডসহ পাঠানো হয়।`,
    seoTitle: 'Terms and Conditions | AS LUXURY COLLECTION',
    metaDescription: 'Terms governing orders, pricing, courier inspection, and authenticity at AS LUXURY COLLECTION.',
    status: 'published',
    showInFooter: true,
    lastUpdatedAt: TODAY_DATE,
  },
  {
    id: 'return-and-refund-policy',
    slug: 'return-and-refund-policy',
    titleEn: 'Return and Refund Policy',
    titleBn: 'রিটার্ন ও রিফান্ড নীতি',
    contentEn: `## 7-Day Return & Refund Guarantee

Clients may return eligible unworn, unwashed items with intact atelier security seals, tags, and original packaging within **7 days** of delivery.

- **Instant Doorstep Inspection:** With Cash on Delivery, verify outer box condition and item match in the presence of the rider. For sealed fragrances, inspect outer cellophane prior to unsealing.
- **Refund Processing:** Approved refunds for prepaid orders are settled within **3–5 working days** to the original bKash, Nagad, or bank card account.
- **Non-Returnable Items:** Unsealed fragrance flacons, altered tailoring, or items showing wear or perfume marks cannot be accepted back unless a verified transit defect is present.`,
    contentBn: `## ৭ দিনের রিটার্ন ও রিফান্ড নীতি

ডেলিভারি পাওয়ার **৭ দিনের** মধ্যে অব্যবহৃত পণ্য, অক্ষত ট্যাগ, অ্যাটেলিয়ার সিল এবং অরিজিনাল বক্সসহ রিটার্ন করা যাবে।

- **পার্সেল চেক:** কুরিয়ার রাইডারের সামনে পণ্যের বক্স ও ধরন মিলিয়ে নিতে পারবেন।
- **রিফান্ড সময়সীমা:** অগ্রিম পেমেন্টের ক্ষেত্রে রিটার্ন যাচাইয়ের পর **৩ থেকে ৫ কর্মদিবসের** মধ্যে বিকাশ, নগদ বা কার্ডে টাকা ফেরত দেওয়া হয়।
- **ব্যতিক্রম:** সিল খোলা পারফিউম বা ব্যবহৃত/অল্টার করা পোশাক কেবল উৎপাদনগত ত্রুটি ছাড়া রিটার্নযোগ্য নয়।`,
    seoTitle: 'Return and Refund Policy | AS LUXURY COLLECTION',
    metaDescription: '7-day return eligibility, courier inspection steps, and refund timelines for AS LUXURY COLLECTION.',
    status: 'published',
    showInFooter: true,
    lastUpdatedAt: TODAY_DATE,
  },
  {
    id: 'exchange-policy',
    slug: 'exchange-policy',
    titleEn: 'Exchange Policy',
    titleBn: 'এক্সচেঞ্জ (বদল) নীতি',
    contentEn: `## Complimentary Size & Finish Exchange

If a tailored garment size or metal finish requires adjustment, our concierge arranges a hassle-free exchange within **7 days** of receipt.

- **Condition:** Garments and leather accessories must remain unworn with original tags and protective films intact.
- **How to Request:** Message +880 1711-009988 on WhatsApp with your Order Number and desired replacement size or finish.
- **Courier Pick-Up:** Within Dhaka, our courier exchanges the parcel in a single rider visit (48 hours).`,
    contentBn: `## সাইজ ও কালার এক্সচেঞ্জ নীতি

পোশাকের সাইজ বা কালার পরিবর্তনের প্রয়োজন হলে পণ্য হাতে পাওয়ার **৭ দিনের** মধ্যে সহজে এক্সচেঞ্জ করতে পারবেন।

- **শর্ত:** পণ্যটি সম্পূর্ণ অব্যবহৃত থাকতে হবে এবং অরিজিনাল ট্যাগ ও প্যাকেজিং অক্ষত থাকতে হবে।
- **আবেদন প্রক্রিয়া:** আপনার অর্ডার নম্বরসহ +880 1711-009988 নম্বরে হোয়াটসঅ্যাপ করুন।`,
    seoTitle: 'Exchange Policy | AS LUXURY COLLECTION',
    metaDescription: 'Exchange sizes or finishes seamlessly within 7 days of delivery at AS LUXURY COLLECTION.',
    status: 'published',
    showInFooter: true,
    lastUpdatedAt: TODAY_DATE,
  },
  {
    id: 'shipping-and-delivery-policy',
    slug: 'shipping-and-delivery-policy',
    titleEn: 'Shipping & Delivery Policy',
    titleBn: 'শিপিং ও ডেলিভারি নীতি',
    contentEn: `## Nationwide Insured Dispatch & Delivery Timelines

Orders are quality-checked, seal-packed, and handed over to verified courier partners (Steadfast, Pathao, CarryBee).

- **Inside Dhaka Metro:** Standard fee ৳65–৳80 · Estimated delivery **24–48 hours**.
- **Outside Dhaka (All 64 Districts):** Standard fee ৳115–৳130 · Estimated delivery **48–72 hours**.
- **Complimentary Express Tier:** Website orders above **৳15,000** qualify automatically for complimentary insured delivery across Bangladesh.`,
    contentBn: `## সারা বাংলাদেশে ইনসিওর্ড ডেলিভারি

আমাদের প্রতিটি অর্ডার কোয়ালিটি চেক ও সিলড প্যাকেজিং শেষে নির্ভরযোগ্য কুরিয়ারের (Steadfast, Pathao, CarryBee) মাধ্যমে পাঠানো হয়।

- **ঢাকার ভিতরে:** ডেলিভারি চার্জ ৳৬৫–৳৮০ · সময় **২৪–৪৮ ঘণ্টা**।
- **ঢাকার বাইরে (৬৪ জেলা):** ডেলিভারি চার্জ ৳১১৫–৳১৩০ · সময় **৪৮–৭২ ঘণ্টা**।
- **ফ্রি ডেলিভারি:** ওয়েবসাইটে ৳১৫,০০০-এর বেশি অর্ডারে সম্পূর্ণ ফ্রি ইনসিওর্ড ডেলিভারি।`,
    seoTitle: 'Shipping & Delivery Policy | AS LUXURY COLLECTION',
    metaDescription: 'Delivery charges, 24–72h nationwide timelines, and free delivery threshold across Bangladesh.',
    status: 'published',
    showInFooter: true,
    lastUpdatedAt: TODAY_DATE,
  },
  {
    id: 'payment-policy',
    slug: 'payment-policy',
    titleEn: 'Payment Policy',
    titleBn: 'পেমেন্ট নীতি',
    contentEn: `## Flexible & Verified Settlement Options

We support secure settlement options tailored for clients in Bangladesh and abroad:

- **Cash on Delivery (COD):** Pay in BDT directly to the courier rider after verifying your sealed parcel.
- **Mobile Financial Services:** Verified bKash Merchant and Nagad settlement upon concierge link confirmation.
- **Cards & Bank Transfer:** Visa, Mastercard, and local bank transfers accepted for bespoke or advance orders.`,
    contentBn: `## পেমেন্ট পদ্ধতি ও নীতিমালা

গ্রাহকদের সুবিধার্থে আমরা নিরাপদ ও সহজ পেমেন্ট ব্যবস্থা রেখেছি:

- **ক্যাশ অন ডেলিভারি (COD):** পার্সেল হাতে পেয়ে ডেলিভারি ম্যানের কাছে নগদ টাকা পরিশোধ করুন।
- **মোবাইল ব্যাংকিং:** বিকাশ (bKash) এবং নগদ (Nagad) এর মাধ্যমে পেমেন্ট সুবিধা।
- **কার্ড পেমেন্ট:** ভিসা ও মাস্টারকার্ড গ্রহণযোগ্য।`,
    seoTitle: 'Payment Policy | AS LUXURY COLLECTION',
    metaDescription: 'Learn about Cash on Delivery, bKash, Nagad, and card payment options at AS LUXURY COLLECTION.',
    status: 'published',
    showInFooter: true,
    lastUpdatedAt: TODAY_DATE,
  },
  {
    id: 'cancellation-policy',
    slug: 'cancellation-policy',
    titleEn: 'Cancellation Policy',
    titleBn: 'অর্ডার বাতিল (Cancellation) নীতি',
    contentEn: `## Order Modification & Cancellation

We strive to process confirmed dispatches rapidly while allowing flexible changes prior to courier handoff.

- **Before Dispatch:** You may cancel or modify variant, quantity, or address free of charge by contacting concierge or replying during confirmation.
- **After Courier Handover:** Once a consignment ID is issued and picked up by Steadfast, Pathao, or CarryBee, cancellation requests are routed as courier returns.`,
    contentBn: `## অর্ডার পরিবর্তন ও বাতিল নীতি

পার্সেল কুরিয়ারে হ্যান্ডওভার করার পূর্বে আপনি যেকোনো সময় অর্ডার বাতিল বা ঠিকানা/সাইজ পরিবর্তন করতে পারবেন।

- **ডিসপ্যাচের আগে:** আমাদের কনফার্মেশন কল বা হোয়াটসঅ্যাপে জানালে কোনো চার্জ ছাড়াই অর্ডার বাতিল করা হবে।
- **কুরিয়ারে পাঠানোর পর:** পার্সেল রাইডারের কাছে চলে গেলে তা কুরিয়ার রিটার্ন হিসেবে প্রক্রিয়া করা হবে।`,
    seoTitle: 'Cancellation Policy | AS LUXURY COLLECTION',
    metaDescription: 'How to modify or cancel an order prior to courier dispatch at AS LUXURY COLLECTION.',
    status: 'published',
    showInFooter: true,
    lastUpdatedAt: TODAY_DATE,
  },
  {
    id: 'faq',
    slug: 'faq',
    titleEn: 'Frequently Asked Questions',
    titleBn: 'সচরাচর জিজ্ঞাসিত প্রশ্ন (FAQ)',
    contentEn: `## Frequently Asked Questions

- **How do I confirm product authenticity?** Each piece includes a serialized AS LUXURY COLLECTION authenticity certificate and can be verified against your invoice number.
- **Can I open the parcel before paying?** Yes — outer packaging inspection and item verification with the rider is available on Cash on Delivery orders (except breaking inner fragrance cellophane seals).
- **How long does delivery take outside Dhaka?** Express nationwide parcels arrive within 48–72 hours via Steadfast, Pathao, or CarryBee.`,
    contentBn: `## সাধারণ জিজ্ঞাসা ও উত্তর

- **পণ্য অরিজিনাল কি না কীভাবে বুঝব?** প্রতিটি পণ্যের সাথে সিরিয়াল নম্বরযুক্ত অথেন্টিসিটি কার্ড ও ইনভয়েস প্রদান করা হয়।
- **টাকা দেওয়ার আগে পার্সেল দেখা যাবে?** হ্যাঁ, ডেলিভারি ম্যানের সামনে পণ্যের বাহ্যিক অবস্থা ও মডেল যাচাই করে পেমেন্ট করতে পারবেন।
- **ঢাকার বাইরে ডেলিভারি পেতে কত দিন লাগে?** সাধারণত ৪৮ থেকে ৭২ ঘণ্টার মধ্যে দেশের যেকোনো জেলায় পৌঁছে যায়।`,
    seoTitle: 'FAQ | AS LUXURY COLLECTION',
    metaDescription: 'Answers to common questions about authenticity, delivery, returns, and COD checkout.',
    status: 'published',
    showInFooter: true,
    lastUpdatedAt: TODAY_DATE,
  },
  {
    id: 'size-guide',
    slug: 'size-guide',
    titleEn: 'Size Guide',
    titleBn: 'সাইজ গাইড',
    contentEn: `## Atelier Sizing & Fit Guide

Use the reference measurements below for tailored blazers, watches, leather totes, and rings:

- **Apparel Blazers (EU / BD):** S (36) · Chest 38" | M (38) · Chest 40" | L (40) · Chest 42" | XL (42) · Chest 44".
- **Aurelia Timepieces:** 38mm Classic Suit Case · 40mm Atelier Dress Case (lug-to-lug 46mm).
- **Vermeil Cuff & Signet Rings:** Small (Ring 52 / Wrist 15–16cm), Medium (Ring 56 / Wrist 16.5–17.5cm), Large (Ring 60 / Wrist 18–19cm).`,
    contentBn: `## অ্যাটেলিয়ার সাইজ গাইড

সঠিক সাইজ নির্বাচনের জন্য নিচের পরিমাপ অনুসরণ করুন:

- **ব্লেজার সাইজ:** S (৩৬) · বুক ৩৮" | M (৩৮) · বুক ৪০" | L (৪০) · বুক ৪২" | XL (৪২) · বুক ৪৪"।
- **ঘড়ি ডায়াল:** ৩৮মিমি (ক্লাসিক) এবং ৪০মিমি (অ্যাটেলিয়ার ড্রেস কেস)।
- **জুয়েলারি ও রিং:** Small (রিং ৫২), Medium (রিং ৫৬), Large (রিং ৬০)।`,
    seoTitle: 'Size Guide | AS LUXURY COLLECTION',
    metaDescription: 'Detailed sizing reference for tailored blazers, dress watches, leather bags, and rings.',
    status: 'published',
    showInFooter: true,
    lastUpdatedAt: TODAY_DATE,
  },
  {
    id: 'warranty-policy',
    slug: 'warranty-policy',
    titleEn: 'Warranty Policy',
    titleBn: 'ওয়ারেন্টি নীতি',
    contentEn: `## 2-Year Atelier Craftsmanship Warranty

AS LUXURY COLLECTION provides a **2-Year Limited Atelier Warranty** covering mechanical movements on Aurelia timepieces, hardware clasps on full-grain calfskin bags, and structural stitching.

- **Covered Defects:** Movement calibration issues, zipper/clasp hardware failure, and seam separation under normal use.
- **Exclusions:** Accidental impact, water immersion beyond rated ATM, chemical perfume exposure on leather/vermeil plating, or normal wear patina.
- **Claim Process:** Present your Invoice Number (#) at our Jatrabari office (ইসলাম পুর কুমার টলি, Jarif Manjil, Khalekujjaman Commissioner Road, Dholpur, Jatrabari) or call 01741110872 / 01761459093 for insured service pickup.`,
    contentBn: `## ২ বছরের অ্যাটেলিয়ার ওয়ারেন্টি নীতি

AS LUXURY COLLECTION-এর ঘড়ি, লেদার ব্যাগ এবং হ্যান্ডক্রাফটেড অ্যাকসেসরিজের জন্য **২ বছরের লিমিটেড ওয়ারেন্টি** প্রযোজ্য।

- **ওয়ারেন্টি কাভারেজ:** ঘড়ির মুভমেন্ট ত্রুটি, ব্যাগের লক/চেইন সমস্যা ও সেলাই সংক্রান্ত ত্রুটি ফ্রি সার্ভিসিং করা হবে।
- **যেসব ক্ষেত্রে প্রযোজ্য নয়:** দুর্ঘটনাজনিত আঘাত, পানি বা কেমিক্যাল/পারফিউমের কারণে ক্ষতি বা স্বাভাবিক ব্যবহারজনিত ক্ষয়।`,
    seoTitle: 'Warranty Policy | AS LUXURY COLLECTION',
    metaDescription: 'Two-year craftsmanship warranty details for AS LUXURY COLLECTION watches, bags, and accessories.',
    status: 'published',
    showInFooter: true,
    lastUpdatedAt: TODAY_DATE,
  },
];

export const DEFAULT_ENABLED_TRACKING_EVENTS: Record<TrackingEventName, boolean> = {
  PageView: true,
  ViewContent: true,
  Search: true,
  AddToCart: true,
  RemoveFromCart: true,
  InitiateCheckout: true,
  AddPaymentInfo: true,
  Purchase: true,
  Lead: true,
  Contact: true,
  CompleteRegistration: true,
};

export const DEFAULT_TRACKING_SETTINGS: TrackingSettings = {
  metaPixelId: '109482716253901',
  metaEnabled: true,
  metaCapiEnabled: true,
  metaTestEventCode: '',
  metaDeduplicationEnabled: true,
  metaBrowserTracking: true,
  metaServerTracking: true,
  ga4MeasurementId: '',
  ga4Enabled: false,
  gtmId: 'GTM-ASLUX01',
  gtmEnabled: false,
  googleAdsConversionId: '',
  googleAdsConversionLabel: '',
  googleAdsEnabled: false,
  googleSearchConsoleVerification: '',
  tiktokPixelId: 'CS918273645TT',
  tiktokEnabled: false,
  tiktokEventsApi: false,
  clarityId: 'oq82m9x12v',
  clarityEnabled: true,
  enabledEvents: { ...DEFAULT_ENABLED_TRACKING_EVENTS },
  cookieConsentEnabled: true,
  cookieConsentText:
    'We use essential cookies and privacy-safe measurement pixels to improve shopping recommendations and verify order conversions.',
  anonymizeIp: true,
  adSpendByCampaign: {},
};

export const DEFAULT_CUSTOM_DOMAINS: CustomDomainRecord[] = [
  {
    id: 'dom-primary',
    domain: 'asluxury.royaltextilebd.com',
    isPrimary: true,
    wwwMode: 'non-www',
    canonicalDomain: 'https://asluxury.royaltextilebd.com',
    connectionStatus: 'connected',
    dnsStatus: 'verified',
    sslStatus: 'active',
    httpsEnabled: true,
    verificationStatus: 'verified',
    verificationToken: 'asluxury-site-verification=8f3c91a4d2e07b',
    lastCheckedAt: null,
    lastCheckMessage: 'Live subdomain connected via Render & Cloudflare HTTPS.',
  },
];

export const DEFAULT_TRACKING_LOGS: TrackingEventLog[] = [
  {
    id: 'trk-seed-1',
    eventName: 'PageView',
    eventId: 'evt_seed_pv_101',
    platform: 'Browser Pixel',
    status: 'logged',
    utmSource: 'facebook',
    utmMedium: 'paid_social',
    utmCampaign: 'tote_quickshop_bd',
    landingSlug: 'blazer',
    createdAt: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
  },
  {
    id: 'trk-seed-2',
    eventName: 'ViewContent',
    eventId: 'evt_seed_vc_102',
    platform: 'Browser Pixel',
    status: 'logged',
    valueBDT: 4500,
    currency: 'BDT',
    utmSource: 'instagram',
    utmMedium: 'paid_social',
    utmCampaign: 'luxury_winter_2026',
    createdAt: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
  },
  {
    id: 'trk-seed-3',
    eventName: 'AddToCart',
    eventId: 'evt_seed_atc_103',
    platform: 'Browser Pixel',
    status: 'logged',
    valueBDT: 5800,
    currency: 'BDT',
    utmSource: 'google',
    utmMedium: 'cpc',
    utmCampaign: 'atelier_launch_2026',
    createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
  },
  {
    id: 'trk-seed-4',
    eventName: 'Purchase',
    eventId: 'evt_seed_pur_104',
    platform: 'Meta Pixel + CAPI',
    status: 'logged',
    valueBDT: 3200,
    currency: 'BDT',
    orderNumber: '403583',
    landingSlug: 'panjabi-set',
    utmSource: 'facebook',
    utmMedium: 'paid_social',
    utmCampaign: 'tote_quickshop_bd',
    createdAt: new Date(Date.now() - 90 * 60 * 1000).toISOString(),
  },
];

export const DEFAULT_VISITOR_SESSIONS: VisitorSessionRecord[] = [
  {
    id: 'vs-1',
    visitorId: 'vis_bd_9012',
    utmSource: 'facebook',
    utmMedium: 'paid_social',
    utmCampaign: 'tote_quickshop_bd',
    landingSlug: 'blazer',
    createdAt: new Date(Date.now() - 5 * 3600 * 1000).toISOString(),
  },
  {
    id: 'vs-2',
    visitorId: 'vis_bd_9015',
    utmSource: 'instagram',
    utmMedium: 'paid_social',
    utmCampaign: 'luxury_winter_2026',
    createdAt: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
  },
  {
    id: 'vs-3',
    visitorId: 'vis_bd_9019',
    utmSource: 'tiktok',
    utmMedium: 'video',
    utmCampaign: 'watch_reel_promo',
    createdAt: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
  },
  {
    id: 'vs-4',
    visitorId: 'vis_bd_9022',
    utmSource: 'google',
    utmMedium: 'cpc',
    utmCampaign: 'atelier_launch_2026',
    createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
  },
];

export const LANDING_CATEGORIES: LandingCategory[] = [
  'Blazer',
  'Panjabi',
  'Suit',
  'Premium Fashion',
  'Accessories',
];

function inferCategoryTag(lp: Partial<LandingPage>): LandingCategory {
  if (lp.categoryTag && LANDING_CATEGORIES.includes(lp.categoryTag)) {
    return lp.categoryTag;
  }
  const s = `${lp.slug || ''} ${lp.headline || ''} ${lp.productId || ''}`.toLowerCase();
  if (s.includes('panjabi')) return 'Panjabi';
  if (s.includes('suit') || s.includes('prince')) return 'Suit';
  if (s.includes('accessor') || s.includes('pocket') || s.includes('cuff')) return 'Accessories';
  if (s.includes('premium') || s.includes('fashion') || s.includes('signature')) return 'Premium Fashion';
  return 'Blazer';
}

export function normalizeLandingPage(lp: LandingPage): LandingPage {
  const categoryTag = inferCategoryTag(lp);
  return {
    ...lp,
    categoryTag,
    promoHeadline:
      lp.promoHeadline ??
      'AS Luxury Collection · Premium Look, Perfect Fit · Nationwide COD Inspection',
    features: lp.features && lp.features.length > 0 ? lp.features : lp.benefits,
    seoTitle:
      lp.seoTitle || `${lp.headline} | AS Luxury Collection — Premium Look, Perfect Fit`,
    metaDescription: lp.metaDescription || lp.subheadline,
    accentColor:
      !lp.accentColor || lp.accentColor === '#4F46E5' ? '#EA580C' : lp.accentColor,
    discountPercent: lp.discountPercent ?? 0,
    discountAmountBDT: lp.discountAmountBDT ?? 0,
    wholesaleEnabled: lp.wholesaleEnabled ?? true,
    wholesaleMinQty: lp.wholesaleMinQty && lp.wholesaleMinQty >= 2 ? lp.wholesaleMinQty : 5,
    wholesaleDiscountPercent: lp.wholesaleDiscountPercent ?? 18,
    utmSource: lp.utmSource || 'facebook',
    utmMedium: lp.utmMedium || 'paid_social',
    reviews:
      lp.reviews && lp.reviews.length > 0
        ? lp.reviews
        : [
            {
              id: 'rev-1',
              author: 'Samira Karim',
              city: 'Gulshan, Dhaka',
              rating: 5,
              comment: 'Exceptional finish and tamper-proof atelier packaging. Delivered within 24 hours.',
            },
            {
              id: 'rev-2',
              author: 'Tanvir Ahmed',
              city: 'Sylhet',
              rating: 5,
              comment: 'Inspected parcel at doorstep before COD settlement. Authentic quality throughout.',
            },
          ],
    faqs:
      lp.faqs && lp.faqs.length > 0
        ? lp.faqs
        : [
            {
              id: 'faq-1',
              question: 'Can I inspect the parcel before Cash on Delivery payment?',
              answer: 'Yes. Every AS LUXURY COLLECTION parcel supports outer seal and model verification in front of the courier rider.',
            },
            {
              id: 'faq-2',
              question: 'Do you accept wholesale / boutique bulk orders?',
              answer: 'Yes! Switch to Wholesale mode on this page to unlock bulk tier pricing starting at 5+ pieces nationwide.',
            },
          ],
    deliveryInfo:
      lp.deliveryInfo ||
      'Inside Dhaka: ৳65–৳80 (24–48h) · Outside Dhaka: ৳115–৳130 (48–72h) · Free COD inspection before settlement.',
    whatsappNumber:
      !lp.whatsappNumber || lp.whatsappNumber === '+8801711009988'
        ? '+8801741110872'
        : lp.whatsappNumber,
    sectionsOrder:
      lp.sectionsOrder && lp.sectionsOrder.length > 0
        ? lp.sectionsOrder
        : [...DEFAULT_LANDING_SECTIONS_ORDER],
    enabledSections: {
      ...DEFAULT_ENABLED_LANDING_SECTIONS,
      ...(lp.enabledSections || {}),
    },
  };
}

export const DEFAULT_CATEGORY_LANDING_PAGES: LandingPage[] = [
  normalizeLandingPage({
    id: 'lp-1',
    slug: 'blazer',
    categoryTag: 'Blazer',
    productId: 'blazer',
    headline: 'ব্লেজার (Blazer) — Signature Tailored Edition',
    subheadline: 'Sharp structured cut with breathable wool-viscose suiting fabric and crisp lapels. Premium Look, Perfect Fit.',
    promoHeadline: 'AS Luxury Collection · Premium Look, Perfect Fit · Retail & Wholesale Dispatch',
    badgeText: 'AS Luxury Black & Orange',
    benefits: [
      'Premium Blended Suiting Fabric with Breathable Satin Lining',
      'Available in Sizes 38 (S), 40 (M), 42 (L), 44 (XL)',
      'Inspect Parcel Before Payment — Cash on Delivery Nationwide',
    ],
    accentColor: '#EA580C',
    status: 'published',
    template: 'AS Luxury Black & Orange',
    bannerImage: '/src/assets/images/product_silk_blazer_1797063882280.jpg',
    discountPercent: 10,
    wholesaleEnabled: true,
    wholesaleMinQty: 5,
    wholesaleDiscountPercent: 20,
    utmCampaign: 'blazer_luxury_bd',
    updatedAt: 'Active',
    views: 0,
    ordersCount: 0,
  }),
  normalizeLandingPage({
    id: 'lp-2',
    slug: 'panjabi-set',
    categoryTag: 'Panjabi',
    productId: 'panjabi-set',
    headline: 'পাঞ্জাবি সেট (Panjabi Set) — Festive Atelier Edition',
    subheadline: 'High-count mercerized cotton-silk Panjabi paired with matching tailored pajama in timeless shades.',
    promoHeadline: 'AS Luxury Collection · Festive Cotton-Silk Drop · 64-District Express Delivery',
    badgeText: 'Luxury Panjabi',
    benefits: [
      'Soft Mercerized Cotton-Silk with Precision Stitch Placket',
      'Colors: Ivory, Black, Maroon & Bottle Green',
      'Available for Single Retail & Showroom Wholesale Orders',
    ],
    accentColor: '#EA580C',
    status: 'published',
    template: 'AS Luxury Black & Orange',
    bannerImage: '/src/assets/images/product_panjabi_set_1797242972843.jpg',
    discountPercent: 8,
    wholesaleEnabled: true,
    wholesaleMinQty: 6,
    wholesaleDiscountPercent: 18,
    utmCampaign: 'panjabi_festive_2026',
    updatedAt: 'Active',
    views: 0,
    ordersCount: 0,
  }),
  normalizeLandingPage({
    id: 'lp-3-suit',
    slug: 'royal-suit',
    categoryTag: 'Suit',
    productId: 'prince-coat',
    headline: 'রয়েল প্রিন্স কোট ও স্যুট (Suit & Prince Coat) — Black Label',
    subheadline: 'Regal band-collar tailoring & structured canvas silhouette built for receptions, boardrooms, and black-tie evenings.',
    promoHeadline: 'AS Luxury Collection · Tailored Suit & Prince Coat · Free Seal Verification',
    badgeText: 'Black Label Suit',
    benefits: [
      'Luxury Jacquard & Suiting Blend with Cupro Breathable Lining',
      'Metallic Crest Buttons & Tailored Shoulder Construction',
      'Retail Instant Dispatch + Wholesale Showroom Pricing Available',
    ],
    accentColor: '#EA580C',
    status: 'published',
    template: 'AS Luxury Black & Orange',
    bannerImage: '/src/assets/images/product_prince_coat_1797242971202.jpg',
    discountPercent: 10,
    wholesaleEnabled: true,
    wholesaleMinQty: 5,
    wholesaleDiscountPercent: 22,
    utmCampaign: 'royal_suit_2026',
    updatedAt: 'Active Campaign',
    views: 0,
    ordersCount: 0,
  }),
  normalizeLandingPage({
    id: 'lp-4-premium-fashion',
    slug: 'premium-fashion',
    categoryTag: 'Premium Fashion',
    productId: 'blazer',
    headline: 'প্রিমিয়াম ফ্যাশন এডিট (Premium Fashion) — Runway Menswear',
    subheadline: 'Curated seasonal menswear capsule uniting tailored blazers, Prince Coats, and signature Panjabi sets.',
    promoHeadline: 'AS Luxury Collection · Premium Look, Perfect Fit · Mix & Match Wholesale Ready',
    badgeText: 'Premium Fashion',
    benefits: [
      'Curated Atelier Capsule Synced Live with Showroom Stock',
      'Switch Between Retail & Boutique Wholesale Pricing Instantly',
      'Priority 24h Dhaka & 48h Nationwide Steadfast/Pathao Dispatch',
    ],
    accentColor: '#EA580C',
    status: 'published',
    template: 'AS Luxury Black & Orange',
    bannerImage: '/src/assets/images/hero_royal_atelier_1797242969896.jpg',
    discountPercent: 12,
    wholesaleEnabled: true,
    wholesaleMinQty: 5,
    wholesaleDiscountPercent: 20,
    utmCampaign: 'premium_fashion_drop',
    updatedAt: 'Active Campaign',
    views: 0,
    ordersCount: 0,
  }),
  normalizeLandingPage({
    id: 'lp-5-accessories',
    slug: 'luxury-accessories',
    categoryTag: 'Accessories',
    productId: 'prince-coat',
    headline: 'লাক্সারি অ্যাক্সেসরিজ (Luxury Accessories) — Styling Essentials',
    subheadline: 'Complete your bespoke attire with coordinated finishing essentials crafted for formal elegance.',
    promoHeadline: 'AS Luxury Collection · Finishing Touches · Direct Bag & Express COD',
    badgeText: 'Atelier Accessories',
    benefits: [
      'Hand-Inspected Luxury Finishing Essentials for Formal Menswear',
      'Direct Cart Sync & Instant Wholesale Bundle Pricing',
      'Complimentary Seal Check Before Settlement Across Bangladesh',
    ],
    accentColor: '#EA580C',
    status: 'published',
    template: 'AS Luxury Black & Orange',
    bannerImage: '/src/assets/images/hero_royal_atelier_1797242969896.jpg',
    discountPercent: 5,
    wholesaleEnabled: true,
    wholesaleMinQty: 10,
    wholesaleDiscountPercent: 25,
    utmCampaign: 'accessories_collection_bd',
    updatedAt: 'Active Campaign',
    views: 0,
    ordersCount: 0,
  }),
];

export function normalizePortalState(
  raw: Partial<PortalState>,
  fallback: PortalState
): PortalState {
  const mergedTracking: TrackingSettings = {
    ...DEFAULT_TRACKING_SETTINGS,
    ...(fallback.trackingSettings || {}),
    ...(raw.trackingSettings || {}),
    enabledEvents: {
      ...DEFAULT_ENABLED_TRACKING_EVENTS,
      ...(raw.trackingSettings?.enabledEvents || {}),
    },
    adSpendByCampaign: {
      ...DEFAULT_TRACKING_SETTINGS.adSpendByCampaign,
      ...(raw.trackingSettings?.adSpendByCampaign || {}),
    },
  };

  const socialList =
    raw.shopSettings?.socialLinksList && raw.shopSettings.socialLinksList.length > 0
      ? raw.shopSettings.socialLinksList.map((item) =>
          item.url === 'https://wa.me/8801711009988'
            ? { ...item, url: 'https://wa.me/8801741110872' }
            : item
        )
      : DEFAULT_SOCIAL_LINKS;

  const existingPolicyMap = new Map(
    (raw.shopSettings?.policyPages || []).map((p) => [p.id, p])
  );
  const policyPages: PolicyPageItem[] = DEFAULT_POLICY_PAGES.map((def) => {
    const existing = existingPolicyMap.get(def.id);
    if (!existing) return def;
    if (
      existing.contentEn.includes('Gulshan 2') ||
      existing.contentEn.includes('+880 1711-009988')
    ) {
      return def;
    }
    return existing;
  });

  const customDomains =
    raw.shopSettings?.customDomains && raw.shopSettings.customDomains.length > 0
      ? raw.shopSettings.customDomains
      : DEFAULT_CUSTOM_DOMAINS.map((d) => ({
          ...d,
          domain: raw.shopSettings?.domain || d.domain,
          canonicalDomain: `https://${raw.shopSettings?.domain || d.domain}`,
        }));

  const rawShop = raw.shopSettings;
  const resolvedPhone =
    !rawShop?.supportPhone || rawShop.supportPhone === '+880 1711-009988'
      ? fallback.shopSettings.supportPhone
      : rawShop.supportPhone;
  const resolvedAddress =
    !rawShop?.address || rawShop.address === 'House 14, Road 71, Gulshan 2, Dhaka 1212'
      ? fallback.shopSettings.address
      : rawShop.address;
  const resolvedWaWidget =
    !rawShop?.socialWidgets?.floatingWhatsappNumber ||
    rawShop.socialWidgets.floatingWhatsappNumber === '+8801711009988'
      ? DEFAULT_SOCIAL_WIDGETS.floatingWhatsappNumber
      : rawShop.socialWidgets.floatingWhatsappNumber;

  const needsCatalogReset = !raw.catalogCleanedV3;
  const legacyProductIds = new Set([
    'noir-atelier-tote',
    'aurelia-dress-watch',
    'ambre-noir-extrait',
    'ivory-silk-blazer',
    'vermeil-sculpted-cuff',
    'heritage-silk-foulard',
  ]);

  const rawProducts = needsCatalogReset
    ? fallback.products
    : Array.isArray(raw.products)
    ? raw.products
    : fallback.products;

  const resolvedProducts = rawProducts.map((p) => {
    const withYears = p.years !== undefined ? p : { ...p, years: '18-45 Years' };
    if (
      withYears.id === 'panjabi-set' &&
      (!withYears.image || withYears.image === '/src/assets/images/hero_luxury_campaign_1797063883209.jpg')
    ) {
      return { ...withYears, image: '/src/assets/images/product_panjabi_set_1797242972843.jpg' };
    }
    if (
      withYears.id === 'prince-coat' &&
      (!withYears.image || withYears.image === '/src/assets/images/product_silk_blazer_1797063882280.jpg')
    ) {
      return { ...withYears, image: '/src/assets/images/product_prince_coat_1797242971202.jpg' };
    }
    return withYears;
  });

  const removedLegacyCategoryNames = new Set([
    'Leather Goods',
    'Timepieces',
    'Fragrance',
    'Jewelry',
  ]);
  const rawCats = needsCatalogReset
    ? fallback.categories
    : Array.isArray(raw.categories) && raw.categories.length > 0
    ? raw.categories.filter((c) => !removedLegacyCategoryNames.has(c.name))
    : fallback.categories;
  const resolvedCategories = rawCats.length > 0 ? rawCats : fallback.categories;

  const baseLandingPages = needsCatalogReset
    ? fallback.landingPages.map(normalizeLandingPage)
    : Array.isArray(raw.landingPages)
    ? raw.landingPages.map(normalizeLandingPage)
    : fallback.landingPages.map(normalizeLandingPage);

  // Additive non-destructive seeding for the 5 category landing pages
  const resolvedLandingPages = [...baseLandingPages];
  for (const defLp of DEFAULT_CATEGORY_LANDING_PAGES) {
    const exists = resolvedLandingPages.some(
      (existing) =>
        existing.id === defLp.id ||
        existing.slug === defLp.slug ||
        existing.categoryTag === defLp.categoryTag
    );
    if (!exists) {
      resolvedLandingPages.push(defLp);
    }
  }

  const resolvedStockMovements = needsCatalogReset
    ? fallback.stockMovements || []
    : Array.isArray(raw.stockMovements)
    ? raw.stockMovements.filter((m) => !legacyProductIds.has(m.productId))
    : fallback.stockMovements || [];

  const resolvedOrders = needsCatalogReset
    ? (Array.isArray(raw.orders) ? raw.orders : fallback.orders).map((ord) => {
        const hasLegacy = ord.items?.some((it) => legacyProductIds.has(it.productId));
        if (!hasLegacy) return ord;
        const matchingFallback = fallback.orders.find((fo) => fo.id === ord.id);
        return matchingFallback || ord;
      })
    : Array.isArray(raw.orders)
    ? raw.orders
    : fallback.orders;

  const needsFreshZeroCleanup = !raw.freshEntryZeroCleanedV1;
  const zeroedProducts = needsFreshZeroCleanup
    ? resolvedProducts.map((p) => ({ ...p, stock: 0, inStock: false }))
    : resolvedProducts;
  const finalLandingPages = needsFreshZeroCleanup
    ? resolvedLandingPages.map((lp) => ({ ...lp, views: 0, ordersCount: 0 }))
    : resolvedLandingPages;
  const baseModerators = Array.isArray(raw.moderators) && raw.moderators.length > 0
    ? raw.moderators
    : fallback.moderators;
  const finalModerators = needsFreshZeroCleanup
    ? baseModerators.map((m) => ({
        ...m,
        repliesToday: 0,
        openChats: 0,
        avgReplyMinutes: 0,
        hourlyActivity: Array(24).fill(0),
      }))
    : baseModerators;

  return {
    ...fallback,
    ...raw,
    catalogCleanedV3: true,
    freshEntryZeroCleanedV1: true,
    products: zeroedProducts,
    categories: resolvedCategories,
    orders: needsFreshZeroCleanup ? [] : resolvedOrders,
    deletedOrders: needsFreshZeroCleanup
      ? []
      : Array.isArray(raw.deletedOrders)
      ? raw.deletedOrders
      : fallback.deletedOrders || [],
    preOrders: needsFreshZeroCleanup
      ? []
      : Array.isArray(raw.preOrders)
      ? raw.preOrders
      : fallback.preOrders,
    restockListIds: needsFreshZeroCleanup
      ? []
      : Array.isArray(raw.restockListIds)
      ? raw.restockListIds
      : fallback.restockListIds,
    stockMovements: needsFreshZeroCleanup ? [] : resolvedStockMovements,
    moderators: finalModerators,
    websiteSettings: {
      ...fallback.websiteSettings,
      ...(raw.websiteSettings || {}),
      announcementText:
        !raw.websiteSettings?.announcementText ||
        raw.websiteSettings.announcementText.startsWith('Complimentary insured delivery over')
          ? fallback.websiteSettings.announcementText
          : raw.websiteSettings.announcementText,
      heroMediaType: raw.websiteSettings?.heroMediaType || fallback.websiteSettings.heroMediaType || 'image',
      heroImage: raw.websiteSettings?.heroImage || fallback.websiteSettings.heroImage,
      heroVideoUrl: raw.websiteSettings?.heroVideoUrl || fallback.websiteSettings.heroVideoUrl || '',
      secondaryBannerMediaType:
        raw.websiteSettings?.secondaryBannerMediaType ||
        fallback.websiteSettings.secondaryBannerMediaType ||
        'image',
      secondaryBannerImage:
        raw.websiteSettings?.secondaryBannerImage || fallback.websiteSettings.secondaryBannerImage,
      secondaryBannerVideoUrl:
        raw.websiteSettings?.secondaryBannerVideoUrl ||
        fallback.websiteSettings.secondaryBannerVideoUrl ||
        '',
      secondaryBannerTitle:
        raw.websiteSettings?.secondaryBannerTitle || fallback.websiteSettings.secondaryBannerTitle,
      secondaryBannerCta:
        raw.websiteSettings?.secondaryBannerCta || fallback.websiteSettings.secondaryBannerCta,
      atelierMediaType:
        raw.websiteSettings?.atelierMediaType || fallback.websiteSettings.atelierMediaType || 'image',
      atelierImage: raw.websiteSettings?.atelierImage || fallback.websiteSettings.atelierImage,
      atelierVideoUrl:
        raw.websiteSettings?.atelierVideoUrl || fallback.websiteSettings.atelierVideoUrl || '',
      mediaGallery: Array.isArray(raw.websiteSettings?.mediaGallery)
        ? raw.websiteSettings.mediaGallery
        : fallback.websiteSettings.mediaGallery || [],
      featuredCategories: needsCatalogReset
        ? fallback.websiteSettings.featuredCategories
        : raw.websiteSettings?.featuredCategories || fallback.websiteSettings.featuredCategories,
      heroSubtitle:
        needsCatalogReset ||
        raw.websiteSettings?.heroSubtitle?.includes('Italian leather, mechanical horology')
          ? fallback.websiteSettings.heroSubtitle
          : raw.websiteSettings?.heroSubtitle || fallback.websiteSettings.heroSubtitle,
    },
    activeOperatorId: raw.activeOperatorId || fallback.moderators[0]?.id || 'mod-hridoy',
    supplyRecords: needsFreshZeroCleanup
      ? []
      : Array.isArray(raw.supplyRecords)
      ? raw.supplyRecords
      : fallback.supplyRecords || [],
    supplyPaymentRecords: needsFreshZeroCleanup
      ? []
      : Array.isArray(raw.supplyPaymentRecords)
      ? raw.supplyPaymentRecords
      : fallback.supplyPaymentRecords || [],
    inbox: needsFreshZeroCleanup
      ? []
      : Array.isArray(raw.inbox)
      ? raw.inbox
      : fallback.inbox,
    smsLogs: needsFreshZeroCleanup
      ? []
      : Array.isArray(raw.smsLogs)
      ? raw.smsLogs
      : fallback.smsLogs,
    landingPages: finalLandingPages,
    trackingLogs: needsFreshZeroCleanup
      ? []
      : Array.isArray(raw.trackingLogs)
      ? raw.trackingLogs
      : fallback.trackingLogs || [],
    visitorSessions: needsFreshZeroCleanup
      ? []
      : Array.isArray(raw.visitorSessions)
      ? raw.visitorSessions
      : fallback.visitorSessions || [],
    trackingSettings: needsFreshZeroCleanup
      ? { ...mergedTracking, adSpendByCampaign: {} }
      : mergedTracking,
    shopSettings: {
      ...fallback.shopSettings,
      ...(raw.shopSettings || {}),
      supportPhone: resolvedPhone,
      address: resolvedAddress,
      socialLinks: {
        ...fallback.shopSettings.socialLinks,
        ...(rawShop?.socialLinks || {}),
        whatsapp:
          !rawShop?.socialLinks?.whatsapp || rawShop.socialLinks.whatsapp === '+8801711009988'
            ? fallback.shopSettings.socialLinks.whatsapp
            : rawShop.socialLinks.whatsapp,
      },
      socialLinksList: socialList,
      socialWidgets: {
        ...DEFAULT_SOCIAL_WIDGETS,
        ...(raw.shopSettings?.socialWidgets || {}),
        floatingWhatsappNumber: resolvedWaWidget,
      },
      orderSettings: {
        ...fallback.shopSettings.orderSettings,
        ...(raw.shopSettings?.orderSettings || {}),
        autoHoldRiskyCustomer:
          raw.shopSettings?.orderSettings?.autoHoldRiskyCustomer ?? true,
        autoHoldBelowPct: raw.shopSettings?.orderSettings?.autoHoldBelowPct ?? 50,
        signalGradeB: raw.shopSettings?.orderSettings?.signalGradeB ?? true,
        requireConfirmBeforeDelivery:
          raw.shopSettings?.orderSettings?.requireConfirmBeforeDelivery ?? true,
      },
      policyPages,
      customDomains,
      canonicalDomain:
        raw.shopSettings?.canonicalDomain ||
        `https://${raw.shopSettings?.domain || fallback.shopSettings.domain}`,
      wwwRedirectMode: raw.shopSettings?.wwwRedirectMode || 'both',
    },
  };
}
