import React, { useRef, useState } from 'react';
import {
  Bold,
  Eye,
  FileText,
  Heading2,
  Italic,
  Link2,
  List,
  Search,
  X,
} from 'lucide-react';
import { usePortalStore } from '../../portal/usePortalStore';
import { PolicyPageItem } from '../../portal/types';
import { DEFAULT_POLICY_PAGES } from '../../portal/websiteDefaults';
import {
  GlobalSettingsToolbar,
  PermissionGuardBanner,
  useWebsitePermission,
} from './WebsiteModuleShared';

// Safe inline markdown formatter (never uses dangerouslySetInnerHTML)
function renderFormattedInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\(https?:\/\/[^)]+\))/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={idx}>{part.slice(1, -1)}</em>;
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={idx}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="underline text-indigo-600"
        >
          {linkMatch[1]}
        </a>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const PolicyContentRenderer: React.FC<{ content: string }> = ({ content }) => {
  const lines = content.split('\n');
  return (
    <div className="space-y-2.5 text-sm leading-relaxed">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;
        if (line.startsWith('## ')) {
          return (
            <h3 key={idx} className="font-serif text-lg font-semibold mt-2">
              {renderFormattedInline(line.slice(3))}
            </h3>
          );
        }
        if (line.startsWith('- ') || line.startsWith('• ')) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-2">
              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-current opacity-60 shrink-0" />
              <p>{renderFormattedInline(line.slice(2))}</p>
            </div>
          );
        }
        return <p key={idx}>{renderFormattedInline(line)}</p>;
      })}
    </div>
  );
};

export const WebsitePolicyManagerView: React.FC = () => {
  const { state, updateShopSettings } = usePortalStore();
  const { hasPermission } = useWebsitePermission('website');

  const initialPages: PolicyPageItem[] =
    state.shopSettings.policyPages && state.shopSettings.policyPages.length > 0
      ? state.shopSettings.policyPages
      : DEFAULT_POLICY_PAGES;

  const [pages, setPages] = useState<PolicyPageItem[]>(initialPages);
  const [selectedId, setSelectedId] = useState<PolicyPageItem['id']>(initialPages[0].id);
  const [langTab, setLangTab] = useState<'en' | 'bn'>('en');
  const [search, setSearch] = useState('');
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const activePage = pages.find((p) => p.id === selectedId) || pages[0];
  const isDirty = JSON.stringify(pages) !== JSON.stringify(initialPages);

  const updateActivePage = (patch: Partial<PolicyPageItem>) => {
    const today = new Date().toISOString().slice(0, 10);
    setPages((prev) =>
      prev.map((p) =>
        p.id === activePage.id ? { ...p, ...patch, lastUpdatedAt: today } : p
      )
    );
  };

  const applyFormat = (wrapLeft: string, wrapRight = '') => {
    const el = textareaRef.current;
    const field = langTab === 'en' ? 'contentEn' : 'contentBn';
    const current = activePage[field];
    if (!el) return;
    const start = el.selectionStart || 0;
    const end = el.selectionEnd || 0;
    const selected = current.slice(start, end) || 'Text';
    const nextValue =
      current.slice(0, start) + wrapLeft + selected + wrapRight + current.slice(end);
    updateActivePage({ [field]: nextValue });
  };

  const handlePersist = (publishCurrent?: boolean) => {
    if (!hasPermission) {
      setErrorMsg('Website management permission is required to edit policies.');
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const nextPages = publishCurrent
      ? pages.map((p) =>
          p.id === activePage.id
            ? { ...p, status: 'published' as const, lastUpdatedAt: today }
            : p
        )
      : pages;
    if (publishCurrent) setPages(nextPages);

    const findBody = (id: PolicyPageItem['id'], fb: string) =>
      nextPages.find((p) => p.id === id)?.contentEn.slice(0, 180) || fb;

    updateShopSettings({
      ...state.shopSettings,
      policyPages: nextPages,
      policies: {
        returnPolicy: findBody('return-and-refund-policy', state.shopSettings.policies.returnPolicy),
        privacyPolicy: findBody('privacy-policy', state.shopSettings.policies.privacyPolicy),
        termsOfService: findBody('terms-and-conditions', state.shopSettings.policies.termsOfService),
      },
    });
    setErrorMsg(null);
    setSuccessMsg(
      publishCurrent
        ? `Published "${activePage.titleEn}" to live storefront footer.`
        : 'All 12 website policy pages saved successfully.'
    );
  };

  const filteredPages = pages.filter((p) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      p.titleEn.toLowerCase().includes(q) ||
      p.titleBn.toLowerCase().includes(q) ||
      p.slug.toLowerCase().includes(q)
    );
  });

  const publishedCount = pages.filter((p) => p.status === 'published').length;

  return (
    <div className="space-y-5">
      <PermissionGuardBanner permissionKey="website" moduleTitle="Website Policy Center" />

      <GlobalSettingsToolbar
        title="Complete Website Policy Management"
        subtitle={`${publishedCount}/${pages.length} required pages published · Bilingual English & বাংলা support · Synced to storefront footer`}
        dirty={isDirty}
        canEdit={hasPermission}
        successMessage={successMsg}
        errorMessage={errorMsg}
        onDismissAlert={() => {
          setSuccessMsg(null);
          setErrorMsg(null);
        }}
        onSave={() => handlePersist(false)}
        onPublish={() => handlePersist(true)}
        publishLabel="Publish Active Policy"
        onPreview={() => setShowPreviewModal(true)}
        onCancel={() => {
          setPages(initialPages);
          setErrorMsg(null);
        }}
        onReset={() => {
          setPages(DEFAULT_POLICY_PAGES);
          setSuccessMsg('Restored default AS LUXURY COLLECTION policy templates (click Save Changes).');
        }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: 12 Required Policy Pages Selector */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search 12 policy pages..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
            />
          </div>

          <div className="space-y-1.5 max-h-[600px] overflow-y-auto pr-1">
            {filteredPages.map((p, idx) => {
              const active = p.id === activePage.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  className={`w-full text-left p-3 rounded-xl border text-xs transition-colors cursor-pointer ${
                    active
                      ? 'border-[#EA580C] bg-indigo-50/60 dark:bg-indigo-950/40'
                      : 'border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 dark:text-white truncate">
                      {idx + 1}. {p.titleEn}
                    </span>
                    <span
                      className={`text-[10px] font-bold shrink-0 ${
                        p.status === 'published' ? 'text-emerald-600' : 'text-amber-600'
                      }`}
                    >
                      {p.status === 'published' ? 'Published' : 'Draft'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                    {p.titleBn} · /policy/{p.slug}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Bilingual Rich Text & SEO Editor */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-600" />
              <div>
                <h3 className="text-sm font-bold">{activePage.titleEn}</h3>
                <p className="text-[11px] text-slate-400">
                  Last updated: {activePage.lastUpdatedAt}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                disabled={!hasPermission}
                value={activePage.status}
                onChange={(e) =>
                  updateActivePage({ status: e.target.value as 'published' | 'draft' })
                }
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold"
              >
                <option value="published">Status: Published</option>
                <option value="draft">Status: Draft</option>
              </select>

              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!hasPermission}
                  checked={activePage.showInFooter}
                  onChange={(e) => updateActivePage({ showInFooter: e.target.checked })}
                />
                <span>Footer Link</span>
              </label>

              <button
                type="button"
                onClick={() => setShowPreviewModal(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 font-semibold cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" /> Preview
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold mb-1">English Title</label>
              <input
                type="text"
                value={activePage.titleEn}
                onChange={(e) => updateActivePage({ titleEn: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Bengali Title (বাংলা)</label>
              <input
                type="text"
                value={activePage.titleBn}
                onChange={(e) => updateActivePage({ titleBn: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Custom URL Slug</label>
              <input
                type="text"
                value={activePage.slug}
                onChange={(e) =>
                  updateActivePage({
                    slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-'),
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
              />
            </div>
          </div>

          {/* Language & Rich Formatting Toolbar */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setLangTab('en')}
                  className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                    langTab === 'en' ? 'bg-white dark:bg-slate-900 shadow-xs text-indigo-600' : ''
                  }`}
                >
                  English Content
                </button>
                <button
                  type="button"
                  onClick={() => setLangTab('bn')}
                  className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                    langTab === 'bn' ? 'bg-white dark:bg-slate-900 shadow-xs text-indigo-600' : ''
                  }`}
                >
                  বাংলা Content
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => applyFormat('## ', '')}
                  title="Section Heading"
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <Heading2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => applyFormat('**', '**')}
                  title="Bold"
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <Bold className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => applyFormat('*', '*')}
                  title="Italic"
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <Italic className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => applyFormat('\n- ', '')}
                  title="Bullet Point"
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <List className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => applyFormat('[', '](https://asluxurycollection.com)')}
                  title="Insert Link"
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <Link2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <textarea
              ref={textareaRef}
              rows={9}
              disabled={!hasPermission}
              value={langTab === 'en' ? activePage.contentEn : activePage.contentBn}
              onChange={(e) =>
                updateActivePage(
                  langTab === 'en' ? { contentEn: e.target.value } : { contentBn: e.target.value }
                )
              }
              className="w-full px-3.5 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 leading-relaxed"
            />
          </div>

          {/* Policy SEO Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <label className="block font-semibold mb-1">SEO Title</label>
              <input
                type="text"
                value={activePage.seoTitle}
                onChange={(e) => updateActivePage({ seoTitle: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">SEO Meta Description</label>
              <input
                type="text"
                value={activePage.metaDescription}
                onChange={(e) => updateActivePage({ metaDescription: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Policy Formatted Preview Modal */}
      {showPreviewModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowPreviewModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FAF8F5] text-[#1C1917] rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E6E1D8] pb-4">
              <div>
                <p className="text-[11px] uppercase tracking-widest text-[#8A6D3B] font-semibold">
                  {state.shopSettings.domain}/policy/{activePage.slug} · Updated {activePage.lastUpdatedAt}
                </p>
                <h2 className="font-serif text-2xl font-semibold mt-1">
                  {langTab === 'en' ? activePage.titleEn : activePage.titleBn}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setLangTab(langTab === 'en' ? 'bn' : 'en')}
                  className="px-3 py-1.5 rounded-lg border border-[#E6E1D8] bg-white text-xs font-semibold cursor-pointer"
                >
                  {langTab === 'en' ? 'বাংলা দেখুন' : 'View English'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowPreviewModal(false)}
                  className="p-1.5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <PolicyContentRenderer
              content={langTab === 'en' ? activePage.contentEn : activePage.contentBn}
            />
          </div>
        </div>
      )}
    </div>
  );
};
