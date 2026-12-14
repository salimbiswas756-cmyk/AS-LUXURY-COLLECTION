import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  MessageCircle,
  MessageSquare,
  Plus,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { usePortalStore } from '../../portal/usePortalStore';
import { SocialLinkItem, SocialPlatform, SocialWidgetsConfig } from '../../portal/types';
import { DEFAULT_SOCIAL_LINKS, DEFAULT_SOCIAL_WIDGETS } from '../../portal/websiteDefaults';
import { SocialIconGlyph } from './SocialIconGlyph';
import {
  GlobalSettingsToolbar,
  PermissionGuardBanner,
  useWebsitePermission,
} from './WebsiteModuleShared';

const SUPPORTED_PLATFORMS: SocialPlatform[] = [
  'Facebook Page',
  'Facebook Messenger',
  'Instagram',
  'WhatsApp Business',
  'TikTok',
  'YouTube',
  'LinkedIn',
  'Pinterest',
  'Telegram',
  'X (Twitter)',
];

const CUSTOM_ICONS = [
  'facebook',
  'messenger',
  'instagram',
  'whatsapp',
  'tiktok',
  'youtube',
  'linkedin',
  'pinterest',
  'telegram',
  'x',
  'globe',
  'share',
];

function isValidSocialHref(url: string): boolean {
  try {
    const u = new URL(url.trim());
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export const SocialLinksManagerView: React.FC = () => {
  const { state, updateShopSettings } = usePortalStore();
  const { hasPermission } = useWebsitePermission('website');

  const initialList: SocialLinkItem[] = (
    state.shopSettings.socialLinksList || DEFAULT_SOCIAL_LINKS
  )
    .slice()
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const initialWidgets: SocialWidgetsConfig = {
    ...DEFAULT_SOCIAL_WIDGETS,
    ...(state.shopSettings.socialWidgets || {}),
  };

  const [links, setLinks] = useState<SocialLinkItem[]>(initialList);
  const [widgets, setWidgets] = useState<SocialWidgetsConfig>(initialWidgets);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [platform, setPlatform] = useState<SocialPlatform>('Facebook Page');
  const [label, setLabel] = useState('');
  const [url, setUrl] = useState('');
  const [customIcon, setCustomIcon] = useState('facebook');

  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isDirty =
    JSON.stringify(links) !== JSON.stringify(initialList) ||
    JSON.stringify(widgets) !== JSON.stringify(initialWidgets);

  const openAdd = () => {
    setEditingId(null);
    setPlatform('Facebook Page');
    setLabel('Facebook Page');
    setUrl('https://facebook.com/');
    setCustomIcon('facebook');
    setShowForm(true);
  };

  const openEdit = (item: SocialLinkItem) => {
    setEditingId(item.id);
    setPlatform(item.platform);
    setLabel(item.label);
    setUrl(item.url);
    setCustomIcon(item.customIcon);
    setShowForm(true);
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidSocialHref(url)) {
      setErrorMsg('Enter a valid URL starting with https:// or http://');
      return;
    }
    setErrorMsg(null);
    if (editingId) {
      setLinks((prev) =>
        prev.map((item) =>
          item.id === editingId
            ? { ...item, platform, label: label.trim() || platform, url: url.trim(), customIcon }
            : item
        )
      );
    } else {
      const nextOrder = links.length ? Math.max(...links.map((l) => l.displayOrder)) + 1 : 1;
      setLinks((prev) => [
        ...prev,
        {
          id: `soc-${Date.now()}`,
          platform,
          label: label.trim() || platform,
          url: url.trim(),
          customIcon,
          enabled: true,
          displayOrder: nextOrder,
          showInHeader: true,
          showInFooter: true,
          showOnLanding: true,
        },
      ]);
    }
    setShowForm(false);
  };

  const moveRow = (index: number, dir: -1 | 1) => {
    const nextIdx = index + dir;
    if (nextIdx < 0 || nextIdx >= links.length) return;
    const copy = [...links];
    [copy[index], copy[nextIdx]] = [copy[nextIdx], copy[index]];
    setLinks(copy.map((item, idx) => ({ ...item, displayOrder: idx + 1 })));
  };

  const commitAll = (publishLabel?: string) => {
    if (!hasPermission) {
      setErrorMsg('Website management permission is required to modify social links.');
      return;
    }
    const invalid = links.find((l) => l.enabled && !isValidSocialHref(l.url));
    if (invalid) {
      setErrorMsg(`Invalid URL on enabled link "${invalid.label}". Use https:// or http://.`);
      return;
    }
    setErrorMsg(null);
    updateShopSettings({
      ...state.shopSettings,
      socialLinksList: links,
      socialWidgets: widgets,
    });
    setSuccessMsg(
      publishLabel || 'Social links, header/footer placements, and floating chat buttons saved.'
    );
  };

  const handleReset = () => {
    setLinks(DEFAULT_SOCIAL_LINKS);
    setWidgets(DEFAULT_SOCIAL_WIDGETS);
    setSuccessMsg('Restored default 10 platforms (click Save Changes to persist).');
    setErrorMsg(null);
  };

  const headerPreviewLinks = links.filter((l) => l.enabled && l.showInHeader);
  const footerPreviewLinks = links.filter((l) => l.enabled && l.showInFooter);

  return (
    <div className="space-y-5">
      <PermissionGuardBanner permissionKey="website" moduleTitle="Social Links Manager" />

      <GlobalSettingsToolbar
        title="Social Media & Floating Chat Management"
        subtitle="Manage all 10 channels, display order, header/footer/landing visibility, WhatsApp/Messenger buttons, and product sharing"
        dirty={isDirty}
        canEdit={hasPermission}
        successMessage={successMsg}
        errorMessage={errorMsg}
        onDismissAlert={() => {
          setSuccessMsg(null);
          setErrorMsg(null);
        }}
        onSave={() => commitAll()}
        onPublish={() => commitAll('Published social links & floating buttons to live storefront.')}
        publishLabel="Publish to Storefront"
        onPreview={() => setShowPreviewModal(true)}
        onCancel={() => {
          setLinks(initialList);
          setWidgets(initialWidgets);
          setErrorMsg(null);
        }}
        onReset={handleReset}
      />

      {/* Social Links CRUD & Order Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold">Configured Social Channels ({links.length})</h3>
            <p className="text-[11px] text-slate-500">
              Enable, reorder, and choose where each social icon renders on your storefront & landing pages
            </p>
          </div>
          <button
            type="button"
            disabled={!hasPermission}
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EA580C] text-white text-xs font-semibold cursor-pointer disabled:opacity-45"
          >
            <Plus className="w-3.5 h-3.5" /> Add Social Link
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400">
                <th className="py-3 px-4">Order</th>
                <th className="py-3 px-3">Platform</th>
                <th className="py-3 px-3">Profile URL</th>
                <th className="py-3 px-3 text-center">Header</th>
                <th className="py-3 px-3 text-center">Footer</th>
                <th className="py-3 px-3 text-center">Landing</th>
                <th className="py-3 px-3 text-center">Enabled</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {links.map((item, idx) => (
                <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4">
                    <div className="inline-flex items-center gap-1">
                      <span className="font-mono text-slate-400 w-5">{idx + 1}</span>
                      <button
                        type="button"
                        disabled={idx === 0 || !hasPermission}
                        onClick={() => moveRow(idx, -1)}
                        className="p-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === links.length - 1 || !hasPermission}
                        onClick={() => moveRow(idx, 1)}
                        className="p-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2 font-semibold">
                      <span className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 flex items-center justify-center shrink-0">
                        <SocialIconGlyph platform={item.platform} customIcon={item.customIcon} />
                      </span>
                      <div>
                        <p className="text-slate-900 dark:text-white">{item.label}</p>
                        <p className="text-[10px] text-slate-400">{item.platform}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3 max-w-[240px]">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[11px] text-indigo-600 hover:underline truncate max-w-full"
                    >
                      <span className="truncate">{item.url}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  </td>
                  {(
                    ['showInHeader', 'showInFooter', 'showOnLanding'] as const
                  ).map((placeKey) => (
                    <td key={placeKey} className="py-3 px-3 text-center">
                      <input
                        type="checkbox"
                        disabled={!hasPermission}
                        checked={item[placeKey]}
                        onChange={() =>
                          setLinks((prev) =>
                            prev.map((row) =>
                              row.id === item.id ? { ...row, [placeKey]: !row[placeKey] } : row
                            )
                          )
                        }
                        className="cursor-pointer"
                      />
                    </td>
                  ))}
                  <td className="py-3 px-3 text-center">
                    <button
                      type="button"
                      disabled={!hasPermission}
                      onClick={() =>
                        setLinks((prev) =>
                          prev.map((row) =>
                            row.id === item.id ? { ...row, enabled: !row.enabled } : row
                          )
                        )
                      }
                      className={`w-10 h-5 rounded-full p-0.5 cursor-pointer transition-colors ${
                        item.enabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <div
                        className={`w-4 h-4 rounded-full bg-white transition-transform ${
                          item.enabled ? 'translate-x-5' : ''
                        }`}
                      />
                    </button>
                  </td>
                  <td className="py-3 px-4 text-right space-x-1.5">
                    <button
                      type="button"
                      disabled={!hasPermission}
                      onClick={() => openEdit(item)}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold hover:bg-slate-100 cursor-pointer disabled:opacity-45"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={!hasPermission}
                      onClick={() => setLinks((prev) => prev.filter((x) => x.id !== item.id))}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer disabled:opacity-45"
                      title="Delete link"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Floating Chat Buttons & Product Share Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-emerald-600" /> Floating WhatsApp Button
            </span>
            <input
              type="checkbox"
              disabled={!hasPermission}
              checked={widgets.floatingWhatsappEnabled}
              onChange={(e) =>
                setWidgets({ ...widgets, floatingWhatsappEnabled: e.target.checked })
              }
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold mb-1">WhatsApp Business Number</label>
            <input
              type="text"
              value={widgets.floatingWhatsappNumber}
              onChange={(e) =>
                setWidgets({ ...widgets, floatingWhatsappNumber: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold mb-1">Pre-filled Greeting</label>
            <input
              type="text"
              value={widgets.floatingWhatsappMessage}
              onChange={(e) =>
                setWidgets({ ...widgets, floatingWhatsappMessage: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-blue-600" /> Floating Messenger Button
            </span>
            <input
              type="checkbox"
              disabled={!hasPermission}
              checked={widgets.floatingMessengerEnabled}
              onChange={(e) =>
                setWidgets({ ...widgets, floatingMessengerEnabled: e.target.checked })
              }
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold mb-1">Messenger Direct Link</label>
            <input
              type="url"
              value={widgets.floatingMessengerUrl}
              onChange={(e) =>
                setWidgets({ ...widgets, floatingMessengerUrl: e.target.value })
              }
              placeholder="https://m.me/yourpage"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
            />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold flex items-center gap-2">
              <Share2 className="w-4 h-4 text-indigo-600" /> Product Page Sharing
            </span>
            <input
              type="checkbox"
              disabled={!hasPermission}
              checked={widgets.productShareEnabled}
              onChange={(e) =>
                setWidgets({ ...widgets, productShareEnabled: e.target.checked })
              }
            />
          </div>
          <p className="text-slate-500 leading-relaxed">
            Displays WhatsApp, Facebook, X, and Copy Link buttons inside every product detail modal so shoppers can share items cleanly.
          </p>
        </div>
      </div>

      {/* Add / Edit Social Link Modal */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowForm(false)}
        >
          <form
            onSubmit={handleSaveItem}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-3.5 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">
                {editingId ? 'Edit Social Channel' : 'Add Social Channel'}
              </h3>
              <button type="button" onClick={() => setShowForm(false)} className="cursor-pointer">
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div>
              <label className="block font-semibold mb-1">Platform</label>
              <select
                value={platform}
                onChange={(e) => {
                  const p = e.target.value as SocialPlatform;
                  setPlatform(p);
                  if (!editingId) setLabel(p);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                {SUPPORTED_PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Display Label</label>
              <input
                type="text"
                required
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Profile / Chat URL *</label>
              <input
                type="url"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Icon Style</label>
              <select
                value={customIcon}
                onChange={(e) => setCustomIcon(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                {CUSTOM_ICONS.map((ic) => (
                  <option key={ic} value={ic}>
                    {ic}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#EA580C] text-white font-semibold cursor-pointer"
              >
                Apply Link
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Storefront Placement Preview Modal */}
      {showPreviewModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowPreviewModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-5 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Social Links Live Placement Preview</h3>
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="cursor-pointer"
              >
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-[#FAF8F5] text-[#1C1917] border border-[#E6E1D8] space-y-2">
              <p className="text-[11px] uppercase tracking-wider text-stone-500 font-semibold">
                Storefront Top Bar & Header ({headerPreviewLinks.length} links)
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {headerPreviewLinks.map((l) => (
                  <span
                    key={l.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1C1917] text-white text-[11px]"
                  >
                    <SocialIconGlyph platform={l.platform} customIcon={l.customIcon} className="w-3.5 h-3.5" />
                    {l.label}
                  </span>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#1C1917] text-stone-200 space-y-2">
              <p className="text-[11px] uppercase tracking-wider text-stone-400 font-semibold">
                Storefront Footer ({footerPreviewLinks.length} links)
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {footerPreviewLinks.map((l) => (
                  <span
                    key={l.id}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 text-white text-[11px]"
                  >
                    <SocialIconGlyph platform={l.platform} customIcon={l.customIcon} className="w-3.5 h-3.5" />
                    {l.label}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-slate-800">
              <span className="font-semibold">Active Floating Mobile/Desktop Widgets:</span>
              <div className="flex items-center gap-2">
                {widgets.floatingMessengerEnabled && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-blue-600 text-white font-semibold">
                    <MessageSquare className="w-3.5 h-3.5" /> Messenger
                  </span>
                )}
                {widgets.floatingWhatsappEnabled && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-emerald-600 text-white font-semibold">
                    <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
