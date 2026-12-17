import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  Copy,
  CopyPlus,
  Edit3,
  ExternalLink,
  Film,
  GripVertical,
  ImagePlus,
  Megaphone,
  Monitor,
  Plus,
  Search,
  Smartphone,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  compressImageFile,
  isUploadedVideoRef,
  readVideoFileAsDataUrl,
} from '../../utils/mediaUtils';
import { AdLaunchModal, AdLaunchTarget } from './AdLaunchModal';
import { usePortalStore } from '../../portal/usePortalStore';
import {
  LandingCategory,
  LandingFaqItem,
  LandingPage,
  LandingReviewItem,
  LandingSectionKey,
  LandingTemplateId,
} from '../../portal/types';
import {
  DEFAULT_ENABLED_LANDING_SECTIONS,
  DEFAULT_LANDING_SECTIONS_ORDER,
  LANDING_CATEGORIES,
  LANDING_SECTION_META,
  normalizeLandingPage,
} from '../../portal/websiteDefaults';
import { LiveLandingPageView } from './LiveLandingPageView';
import {
  GlobalSettingsToolbar,
  PermissionGuardBanner,
  useWebsitePermission,
} from './WebsiteModuleShared';

const TEMPLATE_PRESETS: {
  id: LandingTemplateId;
  accent: string;
  tagline: string;
  badge: string;
}[] = [
  { id: 'AS Luxury Black & Orange', accent: '#EA580C', tagline: 'Brand signature black + orange luxury conversion layout', badge: 'AS Luxury Black & Orange' },
  { id: 'Quick Shop', accent: '#EA580C', tagline: 'Fast mobile COD conversion layout', badge: 'Quick Shop' },
  { id: 'Luxury Atelier', accent: '#F97316', tagline: 'Editorial storytelling & high-ticket showcase', badge: 'Luxury Atelier' },
  { id: 'Flash Deal', accent: '#DC2626', tagline: 'Countdown urgency + highlight discount', badge: 'Flash Offer' },
  { id: 'Minimal Editorial', accent: '#1C1917', tagline: 'Clean gallery-first single product spotlight', badge: 'Editorial' },
];

export const LandingPageBuilderView: React.FC<{
  onOpenLiveLanding: (lp: LandingPage) => void;
}> = ({ onOpenLiveLanding }) => {
  const {
    state,
    addLandingPage,
    updateLandingPage,
    duplicateLandingPage,
    deleteLandingPage,
    showToast,
  } = usePortalStore();

  const { hasPermission } = useWebsitePermission('website');

  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'all' | 'published' | 'draft' | 'scheduled'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'All' | LandingCategory>('All');
  const [editingDraft, setEditingDraft] = useState<LandingPage | null>(null);
  const [originalSnapshot, setOriginalSnapshot] = useState<LandingPage | null>(null);
  const [isNewMode, setIsNewMode] = useState(false);

  const [editorTab, setEditorTab] = useState<'content' | 'sections' | 'offer' | 'seo'>('content');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('mobile');
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<LandingPage | null>(null);
  const [dragSection, setDragSection] = useState<LandingSectionKey | null>(null);
  const [adLaunchTarget, setAdLaunchTarget] = useState<AdLaunchTarget | null>(null);

  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const openNewPage = (
    presetTemplate: LandingTemplateId = 'AS Luxury Black & Orange',
    presetCategory: LandingCategory = 'Blazer'
  ) => {
    if (!hasPermission) {
      showToast('Website management permission is disabled for active operator.');
      return;
    }
    const matchingProduct =
      state.products.find((prod) =>
        prod.category.toLowerCase().includes(presetCategory.toLowerCase().split(' ')[0])
      ) || state.products[0];
    const preset = TEMPLATE_PRESETS.find((t) => t.id === presetTemplate) || TEMPLATE_PRESETS[0];
    const slugBase = presetCategory.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const cleanSlug = `${slugBase}-${Math.floor(10 + Math.random() * 89)}`;

    const fresh = normalizeLandingPage({
      id: `lp-${Date.now()}`,
      slug: cleanSlug,
      categoryTag: presetCategory,
      productId: matchingProduct?.id || '',
      headline: matchingProduct
        ? `${presetCategory} — ${matchingProduct.name}`
        : `${presetCategory} Luxury Edition`,
      subheadline:
        matchingProduct?.shortDescription ||
        'AS Luxury Collection — Premium Look, Perfect Fit. Dispatched nationwide with seal inspection.',
      promoHeadline:
        'AS Luxury Collection · Premium Look, Perfect Fit · Retail & Wholesale Dispatch',
      badgeText: preset.badge,
      benefits: [
        '100% Authentic Craftsmanship by AS Luxury Collection',
        'Cash on Delivery with Parcel Seal Inspection',
        'Retail Instant Dispatch & Wholesale Boutique Pricing',
      ],
      features: [
        'Live Synced Showroom Stock & Quality Verified',
        'Inspect Parcel Before Payment — Cash on Delivery',
        '7-Day Hassle-Free Size & Finish Exchange',
      ],
      accentColor: preset.accent,
      status: 'draft',
      template: preset.id,
      bannerImage: matchingProduct?.image || '',
      galleryImages: matchingProduct?.image ? [matchingProduct.image] : [],
      discountPercent: presetTemplate === 'Flash Deal' ? 12 : 10,
      discountAmountBDT: 0,
      wholesaleEnabled: true,
      wholesaleMinQty: 5,
      wholesaleDiscountPercent: 20,
      utmSource: 'facebook',
      utmMedium: 'paid_social',
      utmCampaign: cleanSlug.replace(/-/g, '_'),
      updatedAt: 'Unsaved draft',
      views: 0,
      ordersCount: 0,
    });

    setIsNewMode(true);
    setOriginalSnapshot(fresh);
    setEditingDraft(fresh);
    setEditorTab('content');
    setSuccessMsg(null);
    setErrorMsg(null);
  };

  const openEditPage = (lp: LandingPage) => {
    const normalized = normalizeLandingPage(lp);
    setIsNewMode(false);
    setOriginalSnapshot(normalized);
    setEditingDraft(JSON.parse(JSON.stringify(normalized)) as LandingPage);
    setEditorTab('content');
    setSuccessMsg(null);
    setErrorMsg(null);
  };

  const isDirty =
    Boolean(editingDraft && originalSnapshot) &&
    JSON.stringify(editingDraft) !== JSON.stringify(originalSnapshot);

  const persistDraft = (nextStatus?: LandingPage['status']) => {
    if (!editingDraft) return;
    if (!hasPermission) {
      setErrorMsg('You do not have Website Management permission.');
      return;
    }
    if (!editingDraft.headline.trim()) {
      setErrorMsg('Landing page headline is required.');
      return;
    }
    const cleanSlug = editingDraft.slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    if (!cleanSlug) {
      setErrorMsg('Enter a valid custom URL slug.');
      return;
    }

    const slugCollision = state.landingPages.some(
      (lp) => lp.slug === cleanSlug && (isNewMode || lp.id !== editingDraft.id)
    );
    if (slugCollision) {
      setErrorMsg(`URL slug "/${cleanSlug}" is already in use by another landing page.`);
      return;
    }

    if (
      (nextStatus || editingDraft.status) === 'scheduled' &&
      !editingDraft.scheduledAt
    ) {
      setErrorMsg('Choose a scheduled publish date and time.');
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    const payload: LandingPage = {
      ...editingDraft,
      slug: cleanSlug,
      status: nextStatus || editingDraft.status,
      updatedAt: 'Updated just now',
    };

    window.setTimeout(() => {
      if (isNewMode) {
        const created = addLandingPage({
          slug: payload.slug,
          categoryTag: payload.categoryTag,
          productId: payload.productId,
          headline: payload.headline,
          subheadline: payload.subheadline,
          promoHeadline: payload.promoHeadline,
          badgeText: payload.badgeText,
          benefits: payload.benefits,
          features: payload.features,
          accentColor: payload.accentColor,
          status: payload.status,
          scheduledAt: payload.scheduledAt,
          template: payload.template,
          seoTitle: payload.seoTitle,
          metaDescription: payload.metaDescription,
          bannerImage: payload.bannerImage,
          galleryImages: payload.galleryImages,
          videoUrl: payload.videoUrl,
          discountPercent: payload.discountPercent,
          discountAmountBDT: payload.discountAmountBDT,
          wholesaleEnabled: payload.wholesaleEnabled,
          wholesaleMinQty: payload.wholesaleMinQty,
          wholesaleDiscountPercent: payload.wholesaleDiscountPercent,
          wholesalePriceBDT: payload.wholesalePriceBDT,
          countdownEndsAt: payload.countdownEndsAt,
          reviews: payload.reviews,
          faqs: payload.faqs,
          deliveryInfo: payload.deliveryInfo,
          whatsappNumber: payload.whatsappNumber,
          utmSource: payload.utmSource,
          utmMedium: payload.utmMedium,
          utmCampaign: payload.utmCampaign,
          fbPixelIdOverride: payload.fbPixelIdOverride,
          googleAdsIdOverride: payload.googleAdsIdOverride,
          googleAdsLabelOverride: payload.googleAdsLabelOverride,
          relatedProductIds: payload.relatedProductIds,
          sectionsOrder: payload.sectionsOrder,
          enabledSections: payload.enabledSections,
        });
        setIsNewMode(false);
        setEditingDraft(created);
        setOriginalSnapshot(created);
      } else {
        updateLandingPage(payload);
        setEditingDraft(payload);
        setOriginalSnapshot(payload);
      }
      setSaving(false);
      setSuccessMsg(
        payload.status === 'published'
          ? `Landing page "/${payload.slug}" published live.`
          : payload.status === 'scheduled'
            ? `Landing page "/${payload.slug}" scheduled.`
            : `Landing page "/${payload.slug}" saved as draft.`
      );
    }, 150);
  };

  const handleResetSections = () => {
    if (!editingDraft) return;
    setEditingDraft({
      ...editingDraft,
      sectionsOrder: [...DEFAULT_LANDING_SECTIONS_ORDER],
      enabledSections: { ...DEFAULT_ENABLED_LANDING_SECTIONS },
    });
    setSuccessMsg('Section layout reset to default order (click Save Changes to apply).');
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingDraft) return;
    try {
      const dataUrl = await compressImageFile(file, 1200);
      setEditingDraft({ ...editingDraft, bannerImage: dataUrl });
      showToast(`Banner image uploaded: ${file.name}`);
    } catch {
      setErrorMsg('Could not process selected banner image.');
    }
    e.target.value = '';
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !editingDraft) return;
    const added: string[] = [];
    for (let i = 0; i < files.length; i += 1) {
      try {
        added.push(await compressImageFile(files[i], 1000));
      } catch {
        // skip
      }
    }
    if (added.length > 0) {
      setEditingDraft({
        ...editingDraft,
        galleryImages: [...(editingDraft.galleryImages || []), ...added],
      });
      showToast(`${added.length}টি গ্যালারি ছবি যোগ হয়েছে।`);
    }
    e.target.value = '';
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingDraft) return;
    try {
      const dataUrl = await readVideoFileAsDataUrl(file);
      setEditingDraft({ ...editingDraft, videoUrl: dataUrl });
      showToast(`Landing video uploaded: ${file.name}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Video upload failed.');
    }
    e.target.value = '';
  };

  const moveSection = (key: LandingSectionKey, dir: -1 | 1) => {
    if (!editingDraft) return;
    const order = [...(editingDraft.sectionsOrder || DEFAULT_LANDING_SECTIONS_ORDER)];
    const idx = order.indexOf(key);
    const nextIdx = idx + dir;
    if (idx < 0 || nextIdx < 0 || nextIdx >= order.length) return;
    [order[idx], order[nextIdx]] = [order[nextIdx], order[idx]];
    setEditingDraft({ ...editingDraft, sectionsOrder: order });
  };

  const reorderByDrop = (targetKey: LandingSectionKey) => {
    if (!editingDraft || !dragSection || dragSection === targetKey) return;
    const order = [...(editingDraft.sectionsOrder || DEFAULT_LANDING_SECTIONS_ORDER)];
    const fromIdx = order.indexOf(dragSection);
    const toIdx = order.indexOf(targetKey);
    if (fromIdx < 0 || toIdx < 0) return;
    const [removed] = order.splice(fromIdx, 1);
    order.splice(toIdx, 0, removed);
    setEditingDraft({ ...editingDraft, sectionsOrder: order });
    setDragSection(null);
  };

  const livePages = state.landingPages.filter((p) => p.status === 'published');
  const draftPages = state.landingPages.filter((p) => p.status === 'draft');
  const scheduledPages = state.landingPages.filter((p) => p.status === 'scheduled');

  const filtered = state.landingPages.filter((lp) => {
    if (tab !== 'all' && lp.status !== tab) return false;
    if (categoryFilter !== 'All' && lp.categoryTag !== categoryFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        lp.headline.toLowerCase().includes(q) ||
        lp.slug.toLowerCase().includes(q) ||
        lp.template.toLowerCase().includes(q) ||
        (lp.categoryTag || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  // ==================== BUILDER STUDIO MODE ====================
  if (editingDraft) {
    const sectionsOrder = editingDraft.sectionsOrder || DEFAULT_LANDING_SECTIONS_ORDER;
    const enabledMap = {
      ...DEFAULT_ENABLED_LANDING_SECTIONS,
      ...(editingDraft.enabledSections || {}),
    };
    const featuresList = editingDraft.features || editingDraft.benefits || [];
    const reviewsList: LandingReviewItem[] = editingDraft.reviews || [];
    const faqsList: LandingFaqItem[] = editingDraft.faqs || [];

    return (
      <div className="space-y-4">
        <PermissionGuardBanner permissionKey="website" moduleTitle="Landing Page Builder" />

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setEditingDraft(null);
              setOriginalSnapshot(null);
            }}
            className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
          >
            ← Back to All Landing Pages ({state.landingPages.length})
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setAdLaunchTarget({ type: 'landing', landingPageId: editingDraft.id })
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-950 text-orange-400 border border-orange-500/40 hover:bg-[#EA580C] hover:text-white text-xs font-bold cursor-pointer transition-colors"
            >
              <Megaphone className="w-3.5 h-3.5" /> Run Ad (FB · TikTok · YT)
            </button>

            <div className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setPreviewDevice('desktop')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                  previewDevice === 'desktop'
                    ? 'bg-[#EA580C] text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" /> Desktop
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                  previewDevice === 'mobile'
                    ? 'bg-[#EA580C] text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" /> Mobile
              </button>
            </div>
          </div>
        </div>

        <GlobalSettingsToolbar
          title={isNewMode ? 'New Landing Page Builder' : `Editing: /${editingDraft.slug}`}
          subtitle="Configure sections, drag-and-drop ordering, discount, SEO metadata, and live preview"
          dirty={isDirty}
          saving={saving}
          canEdit={hasPermission}
          successMessage={successMsg}
          errorMessage={errorMsg}
          onDismissAlert={() => {
            setSuccessMsg(null);
            setErrorMsg(null);
          }}
          onSave={() => persistDraft()}
          onCancel={() => {
            if (originalSnapshot) {
              setEditingDraft(JSON.parse(JSON.stringify(originalSnapshot)) as LandingPage);
              setErrorMsg(null);
              setSuccessMsg('Reverted unsaved edits.');
            }
          }}
          onPreview={() => setShowPreviewModal(true)}
          onPublish={() =>
            persistDraft(editingDraft.status === 'published' ? 'draft' : 'published')
          }
          publishLabel={editingDraft.status === 'published' ? 'Unpublish' : 'Publish Live'}
          onReset={handleResetSections}
        />

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left Configuration Panel */}
          <div className="xl:col-span-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
            <div className="flex flex-wrap gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-3">
              {(
                [
                  ['content', 'Product & Media'],
                  ['sections', '16 Sections (Drag Order)'],
                  ['offer', 'Pricing, Wholesale & FAQ'],
                  ['seo', 'URL, SEO & Ads Tracking'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setEditorTab(id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                    editorTab === id
                      ? 'bg-[#EA580C] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {editorTab === 'content' && (() => {
              const syncedProduct = state.products.find((p) => p.id === editingDraft.productId);
              const syncedDiscountPct =
                syncedProduct?.compareAtPriceBDT && syncedProduct.compareAtPriceBDT > syncedProduct.priceBDT
                  ? Math.round(
                      ((syncedProduct.compareAtPriceBDT - syncedProduct.priceBDT) /
                        syncedProduct.compareAtPriceBDT) *
                        100
                    )
                  : 0;
              return (
              <div className="space-y-3.5 text-xs">
                {/* Live Synced Product Database Summary */}
                {syncedProduct && (
                  <div className="p-3 rounded-xl bg-slate-950 text-white flex items-center justify-between gap-3 border border-orange-500/30">
                    <div className="flex items-center gap-3 min-w-0">
                      {syncedProduct.image && (
                        <img
                          src={syncedProduct.image}
                          alt={syncedProduct.name}
                          className="w-11 h-11 rounded-lg object-cover border border-orange-500/40 shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase tracking-wider text-orange-400 font-bold">
                          Auto-Synced Catalog Record · {syncedProduct.sku}
                        </p>
                        <p className="font-bold truncate">{syncedProduct.name}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 shrink-0 tabular-nums text-right">
                      <div>
                        <p className="text-[10px] text-stone-400">Live Price</p>
                        <p className="font-extrabold text-orange-400">
                          ৳{syncedProduct.priceBDT.toLocaleString()}
                          {syncedDiscountPct > 0 && (
                            <span className="ml-1 text-[10px] text-emerald-400">
                              (-{syncedDiscountPct}%)
                            </span>
                          )}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-stone-400">Live Stock</p>
                        <p
                          className={`font-extrabold ${
                            syncedProduct.stock > 5 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {syncedProduct.stock} pcs
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Category</label>
                    <select
                      value={editingDraft.categoryTag || 'Blazer'}
                      onChange={(e) =>
                        setEditingDraft({
                          ...editingDraft,
                          categoryTag: e.target.value as LandingCategory,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    >
                      {LANDING_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">Primary Product (DB Sync)</label>
                    <select
                      value={editingDraft.productId}
                      onChange={(e) => {
                        const p = state.products.find((x) => x.id === e.target.value);
                        setEditingDraft({
                          ...editingDraft,
                          productId: e.target.value,
                          bannerImage: p?.image || editingDraft.bannerImage || '',
                        });
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    >
                      {state.products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} (৳{p.priceBDT.toLocaleString()} · {p.stock} pcs)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">Page Template</label>
                    <select
                      value={editingDraft.template}
                      onChange={(e) => {
                        const tpl = e.target.value as LandingTemplateId;
                        const preset = TEMPLATE_PRESETS.find((t) => t.id === tpl);
                        setEditingDraft({
                          ...editingDraft,
                          template: tpl,
                          badgeText: preset?.badge || tpl,
                          accentColor: preset?.accent || editingDraft.accentColor,
                        });
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    >
                      {TEMPLATE_PRESETS.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.id}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Promotional Top Bar Headline</label>
                  <input
                    type="text"
                    value={editingDraft.promoHeadline || ''}
                    onChange={(e) =>
                      setEditingDraft({ ...editingDraft, promoHeadline: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Main Hero Headline *</label>
                  <input
                    type="text"
                    value={editingDraft.headline}
                    onChange={(e) =>
                      setEditingDraft({ ...editingDraft, headline: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Hero Subheadline</label>
                  <textarea
                    rows={2}
                    value={editingDraft.subheadline}
                    onChange={(e) =>
                      setEditingDraft({ ...editingDraft, subheadline: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Custom Banner Image URL</label>
                    <input
                      type="text"
                      value={editingDraft.bannerImage || ''}
                      onChange={(e) =>
                        setEditingDraft({ ...editingDraft, bannerImage: e.target.value })
                      }
                      placeholder="https://... or upload below"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Upload Banner Image</label>
                    <label className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 cursor-pointer hover:border-indigo-500">
                      <ImagePlus className="w-4 h-4 text-indigo-600" />
                      <span className="font-semibold">Choose image file</span>
                      <input type="file" accept="image/*" onChange={handleBannerUpload} className="hidden" />
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Accent Color</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={editingDraft.accentColor}
                        onChange={(e) =>
                          setEditingDraft({ ...editingDraft, accentColor: e.target.value })
                        }
                        className="h-9 w-12 rounded-lg border border-slate-200 cursor-pointer"
                      />
                      <span className="font-mono text-slate-500">{editingDraft.accentColor}</span>
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="font-semibold">Product Video (URL or Upload MP4)</label>
                      <label className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 cursor-pointer hover:underline">
                        <Film className="w-3 h-3" /> Upload MP4
                        <input
                          type="file"
                          accept="video/mp4,video/webm,video/quicktime"
                          onChange={handleVideoUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      value={isUploadedVideoRef(editingDraft.videoUrl) ? '' : editingDraft.videoUrl || ''}
                      onChange={(e) =>
                        setEditingDraft({ ...editingDraft, videoUrl: e.target.value })
                      }
                      placeholder={
                        isUploadedVideoRef(editingDraft.videoUrl)
                          ? '✓ Uploaded video saved from device (paste URL to replace)'
                          : 'https://youtube.com/watch?v=... or .mp4'
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold">
                      Gallery Images (Upload Photos or Paste URLs)
                    </label>
                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold cursor-pointer">
                      <Upload className="w-3 h-3" /> Upload Gallery Photos
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleGalleryUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                  {(editingDraft.galleryImages || []).length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {(editingDraft.galleryImages || []).map((gUrl, idx) => (
                        <div
                          key={`${gUrl.slice(0, 24)}-${idx}`}
                          className="relative w-12 h-12 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700"
                        >
                          <img src={gUrl} alt={`Gallery ${idx + 1}`} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() =>
                              setEditingDraft({
                                ...editingDraft,
                                galleryImages: (editingDraft.galleryImages || []).filter(
                                  (_, i) => i !== idx
                                ),
                              })
                            }
                            className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/75 text-white flex items-center justify-center text-[9px] cursor-pointer"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <textarea
                    rows={2}
                    value={(editingDraft.galleryImages || [])
                      .filter((u) => !u.startsWith('data:image'))
                      .join('\n')}
                    onChange={(e) => {
                      const uploadedOnly = (editingDraft.galleryImages || []).filter((u) =>
                        u.startsWith('data:image')
                      );
                      const urlLines = e.target.value
                        .split('\n')
                        .map((s) => s.trim())
                        .filter(Boolean);
                      setEditingDraft({
                        ...editingDraft,
                        galleryImages: [...uploadedOnly, ...urlLines],
                      });
                    }}
                    placeholder="Paste extra image URLs (one per line) or upload above"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                </div>
              </div>
              );
            })()}

            {editorTab === 'sections' && (
              <div className="space-y-2">
                <p className="text-xs text-slate-500 mb-2">
                  Drag and drop sections or use arrows to reorder the live landing page. Toggle switches to show/hide sections.
                </p>
                {sectionsOrder.map((secKey, idx) => {
                  const meta = LANDING_SECTION_META[secKey];
                  const active = enabledMap[secKey];
                  return (
                    <div
                      key={secKey}
                      draggable
                      onDragStart={() => setDragSection(secKey)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => reorderByDrop(secKey)}
                      className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border text-xs transition-colors ${
                        dragSection === secKey
                          ? 'border-indigo-500 bg-indigo-50/60 dark:bg-indigo-950/30'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <GripVertical className="w-4 h-4 text-slate-400 shrink-0 cursor-grab" />
                        <span className="text-[11px] font-mono text-slate-400 w-5">{idx + 1}.</span>
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 dark:text-white truncate">
                            {meta.label}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">{meta.description}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveSection(secKey, -1)}
                          disabled={idx === 0}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-30 cursor-pointer"
                          title="Move up"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSection(secKey, 1)}
                          disabled={idx === sectionsOrder.length - 1}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-30 cursor-pointer"
                          title="Move down"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingDraft({
                              ...editingDraft,
                              enabledSections: { ...enabledMap, [secKey]: !active },
                            })
                          }
                          className={`w-10 h-5 rounded-full p-0.5 cursor-pointer transition-colors ${
                            active ? 'bg-[#EA580C]' : 'bg-slate-300 dark:bg-slate-700'
                          }`}
                        >
                          <div
                            className={`w-4 h-4 rounded-full bg-white transition-transform ${
                              active ? 'translate-x-5' : ''
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {editorTab === 'offer' && (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Discount (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={90}
                      value={editingDraft.discountPercent || 0}
                      onChange={(e) =>
                        setEditingDraft({
                          ...editingDraft,
                          discountPercent: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Flat Discount (৳)</label>
                    <input
                      type="number"
                      min={0}
                      value={editingDraft.discountAmountBDT || 0}
                      onChange={(e) =>
                        setEditingDraft({
                          ...editingDraft,
                          discountAmountBDT: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">WhatsApp Number</label>
                    <input
                      type="text"
                      value={editingDraft.whatsappNumber || ''}
                      onChange={(e) =>
                        setEditingDraft({ ...editingDraft, whatsappNumber: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Countdown End Date/Time</label>
                    <input
                      type="datetime-local"
                      value={editingDraft.countdownEndsAt ? editingDraft.countdownEndsAt.slice(0, 16) : ''}
                      onChange={(e) =>
                        setEditingDraft({
                          ...editingDraft,
                          countdownEndsAt: e.target.value
                            ? new Date(e.target.value).toISOString()
                            : undefined,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Delivery Info Banner</label>
                    <input
                      type="text"
                      value={editingDraft.deliveryInfo || ''}
                      onChange={(e) =>
                        setEditingDraft({ ...editingDraft, deliveryInfo: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                  </div>
                </div>

                {/* Wholesale Order Tier Configuration */}
                <div className="p-3.5 rounded-xl border border-orange-200 dark:border-orange-900/50 bg-orange-50/70 dark:bg-orange-950/20 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">
                        Wholesale &amp; Boutique Bulk Ordering
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Separate Retail and Wholesale orders automatically inside Order Management
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingDraft({
                          ...editingDraft,
                          wholesaleEnabled: !(editingDraft.wholesaleEnabled ?? true),
                        })
                      }
                      className={`w-10 h-5 rounded-full p-0.5 cursor-pointer transition-colors ${
                        (editingDraft.wholesaleEnabled ?? true)
                          ? 'bg-[#EA580C]'
                          : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <div
                        className={`w-4 h-4 rounded-full bg-white transition-transform ${
                          (editingDraft.wholesaleEnabled ?? true) ? 'translate-x-5' : ''
                        }`}
                      />
                    </button>
                  </div>

                  {(editingDraft.wholesaleEnabled ?? true) && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block font-semibold mb-1">Min Wholesale Qty</label>
                        <input
                          type="number"
                          min={2}
                          value={editingDraft.wholesaleMinQty ?? 5}
                          onChange={(e) =>
                            setEditingDraft({
                              ...editingDraft,
                              wholesaleMinQty: Math.max(2, Number(e.target.value) || 5),
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Wholesale Discount (%)</label>
                        <input
                          type="number"
                          min={0}
                          max={70}
                          value={editingDraft.wholesaleDiscountPercent ?? 18}
                          onChange={(e) =>
                            setEditingDraft({
                              ...editingDraft,
                              wholesaleDiscountPercent: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Fixed Unit Price (৳ Optional)</label>
                        <input
                          type="number"
                          min={0}
                          placeholder="Auto from %"
                          value={editingDraft.wholesalePriceBDT || ''}
                          onChange={(e) =>
                            setEditingDraft({
                              ...editingDraft,
                              wholesalePriceBDT: Number(e.target.value) || undefined,
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-semibold mb-1">Product Features (one per line)</label>
                  <textarea
                    rows={3}
                    value={featuresList.join('\n')}
                    onChange={(e) => {
                      const next = e.target.value.split('\n').filter((x) => x.trim().length > 0);
                      setEditingDraft({ ...editingDraft, features: next, benefits: next });
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>

                {/* Reviews Editor */}
                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">Customer Reviews ({reviewsList.length})</span>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingDraft({
                          ...editingDraft,
                          reviews: [
                            ...reviewsList,
                            {
                              id: `rev-${Date.now()}`,
                              author: 'New Client',
                              city: 'Dhaka',
                              rating: 5,
                              comment: 'Verified authentic craftsmanship & timely courier delivery.',
                            },
                          ],
                        })
                      }
                      className="text-indigo-600 font-semibold hover:underline cursor-pointer"
                    >
                      + Add Review
                    </button>
                  </div>
                  {reviewsList.map((rev, idx) => (
                    <div
                      key={rev.id}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-2"
                    >
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={rev.author}
                          onChange={(e) => {
                            const next = [...reviewsList];
                            next[idx] = { ...rev, author: e.target.value };
                            setEditingDraft({ ...editingDraft, reviews: next });
                          }}
                          placeholder="Author"
                          className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                        <input
                          type="text"
                          value={rev.city}
                          onChange={(e) => {
                            const next = [...reviewsList];
                            next[idx] = { ...rev, city: e.target.value };
                            setEditingDraft({ ...editingDraft, reviews: next });
                          }}
                          placeholder="City"
                          className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setEditingDraft({
                              ...editingDraft,
                              reviews: reviewsList.filter((r) => r.id !== rev.id),
                            })
                          }
                          className="p-1.5 text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={rev.comment}
                        onChange={(e) => {
                          const next = [...reviewsList];
                          next[idx] = { ...rev, comment: e.target.value };
                          setEditingDraft({ ...editingDraft, reviews: next });
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                    </div>
                  ))}
                </div>

                {/* FAQ Editor */}
                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">FAQ Items ({faqsList.length})</span>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingDraft({
                          ...editingDraft,
                          faqs: [
                            ...faqsList,
                            {
                              id: `faq-${Date.now()}`,
                              question: 'Is Cash on Delivery available nationwide?',
                              answer: 'Yes, all 64 districts are supported with parcel seal inspection.',
                            },
                          ],
                        })
                      }
                      className="text-indigo-600 font-semibold hover:underline cursor-pointer"
                    >
                      + Add FAQ
                    </button>
                  </div>
                  {faqsList.map((faq, idx) => (
                    <div
                      key={faq.id}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-2"
                    >
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={faq.question}
                          onChange={(e) => {
                            const next = [...faqsList];
                            next[idx] = { ...faq, question: e.target.value };
                            setEditingDraft({ ...editingDraft, faqs: next });
                          }}
                          className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setEditingDraft({
                              ...editingDraft,
                              faqs: faqsList.filter((f) => f.id !== faq.id),
                            })
                          }
                          className="p-1.5 text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={faq.answer}
                        onChange={(e) => {
                          const next = [...faqsList];
                          next[idx] = { ...faq, answer: e.target.value };
                          setEditingDraft({ ...editingDraft, faqs: next });
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {editorTab === 'seo' && (
              <div className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-semibold mb-1">Unique Landing Page URL *</label>
                  <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 overflow-hidden">
                    <span className="px-3 py-2 text-slate-400 font-mono border-r border-slate-200 dark:border-slate-700">
                      https://{state.shopSettings.domain}/lp/
                    </span>
                    <input
                      type="text"
                      value={editingDraft.slug}
                      onChange={(e) =>
                        setEditingDraft({
                          ...editingDraft,
                          slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-'),
                        })
                      }
                      className="flex-1 px-3 py-2 bg-transparent font-mono focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Publication Status</label>
                    <select
                      value={editingDraft.status}
                      onChange={(e) =>
                        setEditingDraft({
                          ...editingDraft,
                          status: e.target.value as LandingPage['status'],
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    >
                      <option value="published">Published (Live)</option>
                      <option value="draft">Draft (Hidden)</option>
                      <option value="scheduled">Scheduled Publication</option>
                    </select>
                  </div>

                  {editingDraft.status === 'scheduled' && (
                    <div>
                      <label className="block font-semibold mb-1">Schedule Date & Time *</label>
                      <input
                        type="datetime-local"
                        value={editingDraft.scheduledAt ? editingDraft.scheduledAt.slice(0, 16) : ''}
                        onChange={(e) =>
                          setEditingDraft({
                            ...editingDraft,
                            scheduledAt: e.target.value
                              ? new Date(e.target.value).toISOString()
                              : undefined,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block font-semibold mb-1">UTM Campaign Tag</label>
                    <input
                      type="text"
                      value={editingDraft.utmCampaign || ''}
                      onChange={(e) =>
                        setEditingDraft({ ...editingDraft, utmCampaign: e.target.value })
                      }
                      placeholder="e.g. blazer_luxury_bd"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                    />
                  </div>
                </div>

                {/* Facebook, TikTok & Google Ads Dedicated Campaign Tracking */}
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold text-slate-900 dark:text-white">
                      Facebook, TikTok &amp; Google Ads Campaign Tracking
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setAdLaunchTarget({ type: 'landing', landingPageId: editingDraft.id })
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EA580C] text-white text-[11px] font-bold hover:brightness-110 cursor-pointer"
                    >
                      <Megaphone className="w-3 h-3" /> Launch Direct Ad
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">Facebook Pixel ID Override</label>
                      <input
                        type="text"
                        value={editingDraft.fbPixelIdOverride || ''}
                        onChange={(e) =>
                          setEditingDraft({ ...editingDraft, fbPixelIdOverride: e.target.value })
                        }
                        placeholder={state.trackingSettings.metaPixelId || 'Global Meta Pixel'}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">TikTok Pixel ID Override</label>
                      <input
                        type="text"
                        value={editingDraft.tiktokPixelIdOverride || ''}
                        onChange={(e) =>
                          setEditingDraft({ ...editingDraft, tiktokPixelIdOverride: e.target.value })
                        }
                        placeholder={state.trackingSettings.tiktokPixelId || 'Global TikTok Pixel'}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Google Ads Conversion ID</label>
                      <input
                        type="text"
                        value={editingDraft.googleAdsIdOverride || ''}
                        onChange={(e) =>
                          setEditingDraft({ ...editingDraft, googleAdsIdOverride: e.target.value })
                        }
                        placeholder={state.trackingSettings.googleAdsConversionId || 'AW-XXXXXXXXX'}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Google Ads Conversion Label</label>
                      <input
                        type="text"
                        value={editingDraft.googleAdsLabelOverride || ''}
                        onChange={(e) =>
                          setEditingDraft({
                            ...editingDraft,
                            googleAdsLabelOverride: e.target.value,
                          })
                        }
                        placeholder={state.trackingSettings.googleAdsConversionLabel || 'AbCdEfGhIj'}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-semibold mb-1">Default UTM Source / Medium</label>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={editingDraft.utmSource || ''}
                          onChange={(e) =>
                            setEditingDraft({ ...editingDraft, utmSource: e.target.value })
                          }
                          placeholder="facebook"
                          className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                        />
                        <input
                          type="text"
                          value={editingDraft.utmMedium || ''}
                          onChange={(e) =>
                            setEditingDraft({ ...editingDraft, utmMedium: e.target.value })
                          }
                          placeholder="paid_social"
                          className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold mb-1">SEO Title</label>
                  <input
                    type="text"
                    value={editingDraft.seoTitle || ''}
                    onChange={(e) =>
                      setEditingDraft({ ...editingDraft, seoTitle: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Meta Description</label>
                  <textarea
                    rows={3}
                    value={editingDraft.metaDescription || ''}
                    onChange={(e) =>
                      setEditingDraft({ ...editingDraft, metaDescription: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Right Live Interactive Preview */}
          <div className="xl:col-span-6 bg-slate-100 dark:bg-slate-900/50 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700 dark:text-slate-200">
                Live Interactive Preview ({previewDevice === 'mobile' ? 'Mobile 390px' : 'Desktop'})
              </span>
              {!isNewMode && (
                <button
                  type="button"
                  onClick={() => onOpenLiveLanding(editingDraft)}
                  className="inline-flex items-center gap-1 text-indigo-600 font-semibold hover:underline cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Open Fullscreen Live Page
                </button>
              )}
            </div>
            <div className="max-h-[780px] overflow-y-auto pr-1">
              <LiveLandingPageView
                landingPage={editingDraft}
                onBackToPortal={() => {}}
                previewDevice={previewDevice}
                embeddedPreview
              />
            </div>
          </div>
        </div>

        {/* Fullscreen Preview Modal */}
        {showPreviewModal && (
          <div
            className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setShowPreviewModal(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-slate-900 rounded-2xl max-w-5xl w-full max-h-[92vh] overflow-hidden flex flex-col shadow-2xl"
            >
              <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <span className="text-xs font-bold font-mono">
                  Preview: https://{state.shopSettings.domain}/{editingDraft.slug}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('desktop')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                      previewDevice === 'desktop' ? 'bg-indigo-600 text-white' : 'bg-slate-100'
                    }`}
                  >
                    Desktop
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('mobile')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                      previewDevice === 'mobile' ? 'bg-indigo-600 text-white' : 'bg-slate-100'
                    }`}
                  >
                    Mobile
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPreviewModal(false)}
                    className="p-1.5 text-slate-400 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="p-5 overflow-y-auto bg-slate-100 dark:bg-slate-950">
                <LiveLandingPageView
                  landingPage={editingDraft}
                  onBackToPortal={() => setShowPreviewModal(false)}
                  previewDevice={previewDevice}
                  embeddedPreview
                />
              </div>
            </div>
          </div>
        )}

        <AdLaunchModal
          open={Boolean(adLaunchTarget)}
          initialTarget={adLaunchTarget || undefined}
          onClose={() => setAdLaunchTarget(null)}
        />
      </div>
    );
  }

  // ==================== LANDING PAGES DIRECTORY ====================
  return (
    <div className="space-y-5">
      <PermissionGuardBanner permissionKey="website" moduleTitle="Landing Page Builder" />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="rounded-2xl p-5 text-white bg-gradient-to-br from-[#EA580C] to-[#F97316]">
          <p className="text-xs font-semibold opacity-90">Total pages</p>
          <p className="text-3xl font-extrabold mt-1 tabular-nums">{state.landingPages.length}</p>
          <p className="text-xs opacity-80 mt-1">Unlimited campaigns</p>
        </div>
        <div className="rounded-2xl p-5 text-white bg-gradient-to-br from-[#059669] to-[#047857]">
          <p className="text-xs font-semibold opacity-90">Published live</p>
          <p className="text-3xl font-extrabold mt-1 tabular-nums">{livePages.length}</p>
          <p className="text-xs opacity-80 mt-1">Active customer checkouts</p>
        </div>
        <div className="rounded-2xl p-5 text-white bg-gradient-to-br from-[#D97706] to-[#B45309]">
          <p className="text-xs font-semibold opacity-90">Scheduled</p>
          <p className="text-3xl font-extrabold mt-1 tabular-nums">{scheduledPages.length}</p>
          <p className="text-xs opacity-80 mt-1">Timed launch campaigns</p>
        </div>
        <div className="rounded-2xl p-5 text-white bg-gradient-to-br from-[#475569] to-[#334155]">
          <p className="text-xs font-semibold opacity-90">Drafts</p>
          <p className="text-3xl font-extrabold mt-1 tabular-nums">{draftPages.length}</p>
          <p className="text-xs opacity-80 mt-1">In studio review</p>
        </div>
      </div>

      {/* Category Quick-Create & Launch Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-slate-900 dark:text-white">
            Create Dedicated Category Campaign · AS Luxury Black &amp; Orange Theme
          </p>
          <p className="text-[11px] text-slate-500">
            Live database sync, direct Bag + COD Checkout, Wholesale tiers, and FB/Google Ads tracking included
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {LANDING_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              disabled={!hasPermission}
              onClick={() => openNewPage('AS Luxury Black & Orange', cat)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-orange-200 dark:border-orange-900/60 bg-orange-50/70 dark:bg-orange-950/30 hover:border-[#EA580C] text-xs font-semibold text-slate-900 dark:text-white cursor-pointer disabled:opacity-45"
            >
              <Plus className="w-3.5 h-3.5 text-[#EA580C]" /> {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(['All', ...LANDING_CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
              categoryFilter === cat
                ? 'bg-[#0B0B0C] text-orange-400 border-[#0B0B0C]'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-orange-400'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by headline, URL slug, category or template"
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
          />
        </div>
        <div className="inline-flex p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
          {(['all', 'published', 'scheduled', 'draft'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3 py-1 rounded-lg font-semibold capitalize cursor-pointer ${
                tab === t ? 'bg-[#EA580C] text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t === 'published'
                ? `Live (${livePages.length})`
                : t === 'scheduled'
                  ? `Scheduled (${scheduledPages.length})`
                  : t === 'draft'
                    ? `Draft (${draftPages.length})`
                    : `All (${state.landingPages.length})`}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        <button
          type="button"
          disabled={!hasPermission}
          onClick={() =>
            openNewPage(
              'AS Luxury Black & Orange',
              categoryFilter === 'All' ? 'Blazer' : categoryFilter
            )
          }
          className="min-h-[320px] rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 bg-white/60 dark:bg-slate-900/40 flex flex-col items-center justify-center p-6 text-center hover:border-[#EA580C] transition-colors cursor-pointer disabled:opacity-45"
        >
          <div className="w-11 h-11 rounded-2xl bg-[#0B0B0C] text-orange-400 flex items-center justify-center shadow-md mb-3 border border-orange-500/40">
            <Plus className="w-5 h-5" />
          </div>
          <p className="text-sm font-bold text-slate-900 dark:text-white">Create Landing Page</p>
          <p className="text-xs text-slate-400 mt-1">
            Black + Orange Luxury Theme · Synced Product &amp; Wholesale Tiers
          </p>
        </button>

        {filtered.map((lp) => {
          const prod = state.products.find((p) => p.id === lp.productId) || state.products[0];
          const urlPath = `/lp/${lp.slug}`;
          const shareUrl = `${typeof window !== 'undefined' ? window.location.origin : `https://${state.shopSettings.domain}`}${urlPath}`;
          const convPct = lp.views > 0 ? ((lp.ordersCount / lp.views) * 100).toFixed(1) : '0.0';
          const pageOrders = state.orders.filter((o) => o.landingPageId === lp.id);
          const wholesaleCount = pageOrders.filter((o) => o.orderType === 'wholesale').length;
          return (
            <div
              key={lp.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden flex flex-col justify-between shadow-xs"
            >
              <div>
                <div className="px-3 py-1.5 bg-[#0B0B0C] text-[10px] text-orange-300 flex items-center justify-between gap-2">
                  <span className="truncate font-mono">{urlPath}</span>
                  <span className="font-semibold text-white shrink-0">
                    {lp.categoryTag || 'Blazer'}
                  </span>
                </div>
                <div className="relative h-40 bg-slate-950 overflow-hidden">
                  {(lp.bannerImage || prod?.image) && (
                    <img
                      src={lp.bannerImage || prod?.image}
                      alt={lp.headline}
                      className="w-full h-full object-cover"
                    />
                  )}
                  {prod && (
                    <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/80 text-white text-[10px] font-bold tabular-nums border border-orange-500/40">
                      Stock: {prod.stock} pcs
                    </span>
                  )}
                </div>
                <div className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug line-clamp-2">
                      {lp.headline}
                    </h3>
                    <button
                      type="button"
                      disabled={!hasPermission}
                      onClick={() =>
                        updateLandingPage({
                          ...lp,
                          status: lp.status === 'published' ? 'draft' : 'published',
                        })
                      }
                      className={`text-[11px] font-bold shrink-0 cursor-pointer px-2 py-0.5 rounded-md ${
                        lp.status === 'published'
                          ? 'bg-emerald-50 text-emerald-700'
                          : lp.status === 'scheduled'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {lp.status === 'published'
                        ? 'Published'
                        : lp.status === 'scheduled'
                          ? 'Scheduled'
                          : 'Draft'}
                    </button>
                  </div>

                  {lp.status === 'scheduled' && lp.scheduledAt && (
                    <p className="text-[11px] text-amber-600 flex items-center gap-1">
                      <CalendarClock className="w-3 h-3" />
                      {new Date(lp.scheduledAt).toLocaleString()}
                    </p>
                  )}

                  <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
                    <span>
                      {lp.views.toLocaleString()} views · {lp.ordersCount} orders
                      {wholesaleCount > 0 ? ` (${wholesaleCount} wholesale)` : ''} · {convPct}%
                    </span>
                    <strong className="text-slate-900 dark:text-white">
                      ৳{prod?.priceBDT.toLocaleString()}
                    </strong>
                  </div>

                  <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-[11px] font-mono text-slate-500">
                    <span className="truncate">{state.shopSettings.domain}{urlPath}</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(shareUrl);
                        showToast(`Copied landing URL: ${shareUrl}`);
                      }}
                      className="text-slate-400 hover:text-[#EA580C] cursor-pointer ml-2"
                      title="Copy Landing Page URL"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-400 truncate">{lp.updatedAt}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAdLaunchTarget({ type: 'landing', landingPageId: lp.id })}
                    title="Promote on Facebook, TikTok & YouTube Ads"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FFF4EC] border border-[#EA580C]/40 text-[#C2410C] hover:bg-[#EA580C] hover:text-white text-[11px] font-bold cursor-pointer transition-colors"
                  >
                    <Megaphone className="w-3 h-3" /> Ad
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenLiveLanding(lp)}
                    title="Open live customer landing page"
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={!hasPermission}
                    onClick={() => duplicateLandingPage(lp.id)}
                    title="Duplicate landing page"
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 cursor-pointer disabled:opacity-45"
                  >
                    <CopyPlus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={!hasPermission}
                    onClick={() => setDeleteTarget(lp)}
                    title="Delete landing page"
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-500 hover:bg-rose-50 cursor-pointer disabled:opacity-45"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditPage(lp)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#EA580C] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" /> Edit
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4"
          >
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Delete Landing Page?
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              This will permanently remove <strong>/{deleteTarget.slug}</strong> ({deleteTarget.ordersCount} historical orders remain intact in Order Management).
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteLandingPage(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <AdLaunchModal
        open={Boolean(adLaunchTarget)}
        initialTarget={adLaunchTarget || undefined}
        onClose={() => setAdLaunchTarget(null)}
      />
    </div>
  );
};
