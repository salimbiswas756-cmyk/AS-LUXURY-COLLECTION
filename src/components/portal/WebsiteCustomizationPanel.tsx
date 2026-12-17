import React, { useState } from 'react';
import {
  ExternalLink,
  Film,
  Image as ImageIcon,
  Palette,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import { usePortalStore } from '../../portal/usePortalStore';
import { WebsiteMediaItem, WebsiteSettings } from '../../portal/types';
import {
  compressImageFile,
  isUploadedVideoRef,
  readVideoFileAsDataUrl,
} from '../../utils/mediaUtils';
import { SmartVideoPlayer } from '../SmartVideoPlayer';

const PRESET_IMAGES = [
  { label: 'Royal Atelier Hero', url: '/src/assets/images/hero_royal_atelier_1797242969896.jpg' },
  { label: 'Luxury Campaign', url: '/src/assets/images/hero_luxury_campaign_1797063883209.jpg' },
  { label: 'Panjabi Set', url: '/src/assets/images/product_panjabi_set_1797242972843.jpg' },
  { label: 'Tailored Blazer', url: '/src/assets/images/product_silk_blazer_1797063882280.jpg' },
  { label: 'Prince Coat', url: '/src/assets/images/product_prince_coat_1797242971202.jpg' },
];

export const WebsiteCustomizationPanel: React.FC<{ onVisitWebsite: () => void }> = ({
  onVisitWebsite,
}) => {
  const { state, updateWebsiteSettings, showToast } = usePortalStore();
  const [ws, setWs] = useState<WebsiteSettings>(() => ({
    ...state.websiteSettings,
    heroMediaType: state.websiteSettings.heroMediaType || 'image',
    heroImage:
      state.websiteSettings.heroImage || '/src/assets/images/hero_royal_atelier_1797242969896.jpg',
    heroVideoUrl: state.websiteSettings.heroVideoUrl || '',
    secondaryBannerMediaType: state.websiteSettings.secondaryBannerMediaType || 'image',
    secondaryBannerImage:
      state.websiteSettings.secondaryBannerImage ||
      '/src/assets/images/hero_luxury_campaign_1797063883209.jpg',
    secondaryBannerVideoUrl: state.websiteSettings.secondaryBannerVideoUrl || '',
    secondaryBannerTitle:
      state.websiteSettings.secondaryBannerTitle || 'এক্সক্লুসিভ ডিসকাউন্ট ও ফ্ল্যাশ অফার',
    secondaryBannerCta: state.websiteSettings.secondaryBannerCta || 'অফার দেখুন',
    atelierMediaType: state.websiteSettings.atelierMediaType || 'image',
    atelierImage:
      state.websiteSettings.atelierImage || '/src/assets/images/product_panjabi_set_1797242972843.jpg',
    atelierVideoUrl: state.websiteSettings.atelierVideoUrl || '',
    mediaGallery: state.websiteSettings.mediaGallery || [],
  }));

  const [newMediaType, setNewMediaType] = useState<'image' | 'video'>('image');
  const [newMediaUrl, setNewMediaUrl] = useState('');
  const [newMediaTitle, setNewMediaTitle] = useState('');
  const [newMediaCaption, setNewMediaCaption] = useState('');

  const handleSave = () => {
    updateWebsiteSettings(ws);
  };

  const handleAddGalleryItemByUrl = () => {
    const cleanUrl = newMediaUrl.trim();
    if (!cleanUrl) {
      showToast('প্রথমে ছবি বা ভিডিওর লিংক দিন অথবা নিচে থেকে ফাইল আপলোড করুন।');
      return;
    }
    const item: WebsiteMediaItem = {
      id: `wm-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      type: newMediaType,
      url: cleanUrl,
      title: newMediaTitle.trim() || (newMediaType === 'video' ? 'Collection Film' : 'Atelier Look'),
      caption: newMediaCaption.trim() || undefined,
    };
    const nextWs = {
      ...ws,
      mediaGallery: [...(ws.mediaGallery || []), item],
    };
    setWs(nextWs);
    updateWebsiteSettings(nextWs);
    setNewMediaUrl('');
    setNewMediaTitle('');
    setNewMediaCaption('');
  };

  const handleUploadGalleryImages = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const added: WebsiteMediaItem[] = [];
    for (let i = 0; i < files.length; i += 1) {
      try {
        const dataUrl = await compressImageFile(files[i]);
        added.push({
          id: `wm-${Date.now()}-${i}`,
          type: 'image',
          url: dataUrl,
          title: newMediaTitle.trim() || files[i].name.replace(/\.[^.]+$/, ''),
          caption: newMediaCaption.trim() || undefined,
        });
      } catch {
        // skip unreadable file
      }
    }
    if (added.length > 0) {
      const nextWs = {
        ...ws,
        mediaGallery: [...(ws.mediaGallery || []), ...added],
      };
      setWs(nextWs);
      updateWebsiteSettings(nextWs);
      setNewMediaTitle('');
      setNewMediaCaption('');
      showToast(`${added.length}টি ছবি ওয়েবসাইট গ্যালারিতে যুক্ত হয়েছে।`);
    }
  };

  const handleUploadGalleryVideo = async (file: File | undefined) => {
    if (!file) return;
    try {
      const dataUrl = await readVideoFileAsDataUrl(file);
      const item: WebsiteMediaItem = {
        id: `wm-${Date.now()}`,
        type: 'video',
        url: dataUrl,
        title: newMediaTitle.trim() || file.name.replace(/\.[^.]+$/, ''),
        caption: newMediaCaption.trim() || undefined,
      };
      const nextWs = {
        ...ws,
        mediaGallery: [...(ws.mediaGallery || []), item],
      };
      setWs(nextWs);
      updateWebsiteSettings(nextWs);
      setNewMediaTitle('');
      setNewMediaCaption('');
      showToast('ভিডিওটি ওয়েবসাইট গ্যালারিতে যুক্ত হয়েছে।');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'ভিডিও আপলোড করা যায়নি।');
    }
  };

  const removeGalleryItem = (id: string) => {
    const nextWs = {
      ...ws,
      mediaGallery: (ws.mediaGallery || []).filter((item) => item.id !== id),
    };
    setWs(nextWs);
    updateWebsiteSettings(nextWs);
  };

  return (
    <div className="max-w-5xl space-y-6">
      {/* Top Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Palette className="w-4 h-4 text-indigo-600" />
              <h2 className="text-base font-bold">Website Customization &amp; Photo/Video Manager</h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              এখান থেকে মূল ওয়েবসাইটের Hero Banner, Atelier Showcase এবং Lookbook Gallery-তে সরাসরি ছবি বা ভিডিও আপলোড বা লিংক যোগ করুন।
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onVisitWebsite}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-xs font-semibold cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Preview Live Website
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2 rounded-xl bg-[#EA580C] text-white text-xs font-semibold cursor-pointer hover:bg-indigo-700"
            >
              Publish Changes
            </button>
          </div>
        </div>

        {/* Theme & Text */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(['Luxury Editorial', 'Classic Catalog'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setWs({ ...ws, theme: t })}
              className={`p-4 rounded-xl border text-left cursor-pointer ${
                ws.theme === t
                  ? 'border-[#EA580C] bg-indigo-50/50 dark:bg-indigo-950/30'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              <p className="text-xs font-bold">{t}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {t === 'Luxury Editorial'
                  ? 'Warm alabaster & obsidian couture showcase'
                  : 'Compact multi-category grid storefront'}
              </p>
            </button>
          ))}
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Top Announcement Bar</label>
          <input
            type="text"
            value={ws.announcementText}
            onChange={(e) => setWs({ ...ws, announcementText: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Hero Headline</label>
            <input
              type="text"
              value={ws.heroTitle}
              onChange={(e) => setWs({ ...ws, heroTitle: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Hero Subtitle</label>
            <input
              type="text"
              value={ws.heroSubtitle}
              onChange={(e) => setWs({ ...ws, heroSubtitle: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Hero Banner Photo or Video */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-orange-500" /> Hero Section Media
              </h3>
              <p className="text-[11px] text-slate-500">
                ওয়েবসাইটের একদম উপরের বড় ব্যানারে ছবি বা ভিডিও সেট করুন।
              </p>
            </div>
            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px]">
              <button
                type="button"
                onClick={() => setWs({ ...ws, heroMediaType: 'image' })}
                className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                  ws.heroMediaType !== 'video'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                Photo
              </button>
              <button
                type="button"
                onClick={() => setWs({ ...ws, heroMediaType: 'video' })}
                className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                  ws.heroMediaType === 'video'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                Video
              </button>
            </div>
          </div>

          <div className="aspect-[16/10] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
            {ws.heroMediaType === 'video' && ws.heroVideoUrl ? (
              <SmartVideoPlayer url={ws.heroVideoUrl} title="Hero video preview" />
            ) : ws.heroImage ? (
              <img src={ws.heroImage} alt="Hero banner preview" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                No media selected
              </div>
            )}
          </div>

          {ws.heroMediaType === 'video' ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold">Hero Video (YouTube / Facebook / MP4)</label>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 text-[11px] font-bold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload MP4 Video</span>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const dataUrl = await readVideoFileAsDataUrl(file);
                        setWs({ ...ws, heroMediaType: 'video', heroVideoUrl: dataUrl });
                        showToast(`Hero video uploaded: ${file.name}`);
                      } catch (err) {
                        showToast(err instanceof Error ? err.message : 'Video upload failed.');
                      }
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
              <input
                type="text"
                value={isUploadedVideoRef(ws.heroVideoUrl) ? '' : ws.heroVideoUrl || ''}
                onChange={(e) => setWs({ ...ws, heroVideoUrl: e.target.value })}
                placeholder={
                  isUploadedVideoRef(ws.heroVideoUrl)
                    ? '✓ Uploaded video saved from device (or paste YouTube/MP4 link to replace)'
                    : 'Paste YouTube, Facebook Video, or .mp4 URL...'
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold">Hero Banner Photo</label>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const dataUrl = await compressImageFile(file, 1200);
                        setWs({ ...ws, heroMediaType: 'image', heroImage: dataUrl });
                        showToast(`Hero photo uploaded: ${file.name}`);
                      } catch {
                        showToast('Could not read selected image.');
                      }
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
              <input
                type="text"
                value={ws.heroImage?.startsWith('data:image') ? '' : ws.heroImage || ''}
                onChange={(e) => setWs({ ...ws, heroImage: e.target.value })}
                placeholder={
                  ws.heroImage?.startsWith('data:image')
                    ? 'Custom photo uploaded from device (or paste URL to replace)'
                    : 'Paste direct image URL...'
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
              <div className="flex flex-wrap gap-1.5">
                {PRESET_IMAGES.map((img) => (
                  <button
                    key={img.url}
                    type="button"
                    onClick={() => setWs({ ...ws, heroMediaType: 'image', heroImage: img.url })}
                    className={`w-12 h-9 rounded-lg overflow-hidden border-2 cursor-pointer ${
                      ws.heroImage === img.url ? 'border-indigo-600' : 'border-transparent opacity-75'
                    }`}
                    title={img.label}
                  >
                    <img src={img.url} alt={img.label} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Atelier Section Media */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Film className="w-4 h-4 text-emerald-600" /> Atelier Showcase Media
              </h3>
              <p className="text-[11px] text-slate-500">
                নিচের "The Atelier Standard" সেকশনে আপনার ব্র্যান্ডের ছবি বা ভিডিও দিন।
              </p>
            </div>
            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px]">
              <button
                type="button"
                onClick={() => setWs({ ...ws, atelierMediaType: 'image' })}
                className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                  ws.atelierMediaType !== 'video'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                Photo
              </button>
              <button
                type="button"
                onClick={() => setWs({ ...ws, atelierMediaType: 'video' })}
                className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                  ws.atelierMediaType === 'video'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                Video
              </button>
            </div>
          </div>

          <div className="aspect-[16/10] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
            {ws.atelierMediaType === 'video' && ws.atelierVideoUrl ? (
              <SmartVideoPlayer url={ws.atelierVideoUrl} title="Atelier video preview" />
            ) : ws.atelierImage ? (
              <img
                src={ws.atelierImage}
                alt="Atelier section preview"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                No media selected
              </div>
            )}
          </div>

          {ws.atelierMediaType === 'video' ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold">Atelier Video (YouTube / MP4)</label>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 text-[11px] font-bold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload MP4 Video</span>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const dataUrl = await readVideoFileAsDataUrl(file);
                        setWs({ ...ws, atelierMediaType: 'video', atelierVideoUrl: dataUrl });
                        showToast(`Atelier video uploaded: ${file.name}`);
                      } catch (err) {
                        showToast(err instanceof Error ? err.message : 'Video upload failed.');
                      }
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
              <input
                type="text"
                value={isUploadedVideoRef(ws.atelierVideoUrl) ? '' : ws.atelierVideoUrl || ''}
                onChange={(e) => setWs({ ...ws, atelierVideoUrl: e.target.value })}
                placeholder={
                  isUploadedVideoRef(ws.atelierVideoUrl)
                    ? '✓ Uploaded video saved from device (or paste URL to replace)'
                    : 'Paste YouTube, Facebook Video, or .mp4 URL...'
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold">Atelier Photo</label>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const dataUrl = await compressImageFile(file, 1200);
                        setWs({ ...ws, atelierMediaType: 'image', atelierImage: dataUrl });
                        showToast(`Atelier photo uploaded: ${file.name}`);
                      } catch {
                        showToast('Could not read selected image.');
                      }
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
              <input
                type="text"
                value={ws.atelierImage?.startsWith('data:image') ? '' : ws.atelierImage || ''}
                onChange={(e) => setWs({ ...ws, atelierImage: e.target.value })}
                placeholder={
                  ws.atelierImage?.startsWith('data:image')
                    ? 'Custom photo uploaded from device (or paste URL to replace)'
                    : 'Paste direct image URL...'
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
              <div className="flex flex-wrap gap-1.5">
                {PRESET_IMAGES.map((img) => (
                  <button
                    key={img.url}
                    type="button"
                    onClick={() => setWs({ ...ws, atelierMediaType: 'image', atelierImage: img.url })}
                    className={`w-12 h-9 rounded-lg overflow-hidden border-2 cursor-pointer ${
                      ws.atelierImage === img.url ? 'border-emerald-600' : 'border-transparent opacity-75'
                    }`}
                    title={img.label}
                  >
                    <img src={img.url} alt={img.label} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right-Side Secondary Promo / Offer Banner Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#F97316]" /> Side Promo / Offer Card (ডান পাশের ব্যানার)
            </h3>
            <p className="text-[11px] text-slate-500">
              হোম পেজের উপরের ডান পাশের অফার কার্ডে ছবি বা ভিডিও এবং লেখা সেট করুন।
            </p>
          </div>
          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px]">
            <button
              type="button"
              onClick={() => setWs({ ...ws, secondaryBannerMediaType: 'image' })}
              className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                ws.secondaryBannerMediaType !== 'video'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              Photo
            </button>
            <button
              type="button"
              onClick={() => setWs({ ...ws, secondaryBannerMediaType: 'video' })}
              className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                ws.secondaryBannerMediaType === 'video'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              Video
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          <div className="md:col-span-5 aspect-[16/10] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
            {ws.secondaryBannerMediaType === 'video' && ws.secondaryBannerVideoUrl ? (
              <SmartVideoPlayer url={ws.secondaryBannerVideoUrl} title="Secondary promo video" />
            ) : ws.secondaryBannerImage ? (
              <img
                src={ws.secondaryBannerImage}
                alt="Secondary promo preview"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                No media selected
              </div>
            )}
          </div>

          <div className="md:col-span-7 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold mb-1">Offer Card Headline</label>
                <input
                  type="text"
                  value={ws.secondaryBannerTitle || ''}
                  onChange={(e) => setWs({ ...ws, secondaryBannerTitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">Button Label</label>
                <input
                  type="text"
                  value={ws.secondaryBannerCta || ''}
                  onChange={(e) => setWs({ ...ws, secondaryBannerCta: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>
            </div>

            {ws.secondaryBannerMediaType === 'video' ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold">Promo Card Video (MP4 / YouTube)</label>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 text-[11px] font-bold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Video</span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const vidRef = await readVideoFileAsDataUrl(file);
                          setWs({
                            ...ws,
                            secondaryBannerMediaType: 'video',
                            secondaryBannerVideoUrl: vidRef,
                          });
                          showToast(`Promo video uploaded: ${file.name}`);
                        } catch (err) {
                          showToast(err instanceof Error ? err.message : 'Video upload failed.');
                        }
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={
                    isUploadedVideoRef(ws.secondaryBannerVideoUrl)
                      ? ''
                      : ws.secondaryBannerVideoUrl || ''
                  }
                  onChange={(e) => setWs({ ...ws, secondaryBannerVideoUrl: e.target.value })}
                  placeholder={
                    isUploadedVideoRef(ws.secondaryBannerVideoUrl)
                      ? '✓ Uploaded video saved from device (or paste link to replace)'
                      : 'Paste YouTube / Facebook / .mp4 URL...'
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold">Promo Card Photo</label>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const dataUrl = await compressImageFile(file, 1200);
                          setWs({
                            ...ws,
                            secondaryBannerMediaType: 'image',
                            secondaryBannerImage: dataUrl,
                          });
                          showToast(`Promo photo uploaded: ${file.name}`);
                        } catch {
                          showToast('Could not read selected image.');
                        }
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={
                    ws.secondaryBannerImage?.startsWith('data:image')
                      ? ''
                      : ws.secondaryBannerImage || ''
                  }
                  onChange={(e) => setWs({ ...ws, secondaryBannerImage: e.target.value })}
                  placeholder={
                    ws.secondaryBannerImage?.startsWith('data:image')
                      ? '✓ Custom photo uploaded (or paste URL to replace)'
                      : 'Paste direct image URL...'
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Lookbook Photo & Video Gallery */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Video className="w-4 h-4 text-indigo-600" />
              Website Lookbook &amp; Video Gallery ({(ws.mediaGallery || []).length})
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              এখানে যতগুলো ছবি বা ভিডিও যোগ করবেন, সেগুলো মূল ওয়েবসাইটের Lookbook &amp; Video Showcase সেকশনে সাথে সাথে দেখাবে।
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-xs font-bold cursor-pointer hover:bg-indigo-100">
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Upload Photos (Multiple)</span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  void handleUploadGalleryImages(e.target.files);
                  e.target.value = '';
                }}
              />
            </label>
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 text-xs font-bold cursor-pointer hover:bg-orange-100">
              <Film className="w-3.5 h-3.5" />
              <span>Upload Video (MP4)</span>
              <input
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                className="hidden"
                onChange={(e) => {
                  void handleUploadGalleryVideo(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        </div>

        {/* Add by URL */}
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
          <div className="md:col-span-2">
            <label className="block text-[11px] font-semibold mb-1">Type</label>
            <select
              value={newMediaType}
              onChange={(e) => setNewMediaType(e.target.value as 'image' | 'video')}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
            >
              <option value="image">Photo</option>
              <option value="video">Video</option>
            </select>
          </div>
          <div className="md:col-span-4">
            <label className="block text-[11px] font-semibold mb-1">
              {newMediaType === 'video' ? 'YouTube / Facebook / MP4 URL' : 'Image URL'}
            </label>
            <input
              type="text"
              value={newMediaUrl}
              onChange={(e) => setNewMediaUrl(e.target.value)}
              placeholder={
                newMediaType === 'video'
                  ? 'https://youtube.com/watch?v=... or .mp4'
                  : 'https://.../photo.jpg'
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11px] font-semibold mb-1">Title</label>
            <input
              type="text"
              value={newMediaTitle}
              onChange={(e) => setNewMediaTitle(e.target.value)}
              placeholder="Eid Blazer Look"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11px] font-semibold mb-1">Caption (Optional)</label>
            <input
              type="text"
              value={newMediaCaption}
              onChange={(e) => setNewMediaCaption(e.target.value)}
              placeholder="Dhaka Atelier"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="button"
              onClick={handleAddGalleryItemByUrl}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 dark:bg-[#EA580C] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Media
            </button>
          </div>
        </div>

        {(ws.mediaGallery || []).length === 0 ? (
          <div className="py-10 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-400">
            এখনো কোনো Lookbook ছবি বা ভিডিও যোগ করা হয়নি — উপরের বাটন থেকে ছবি বা ভিডিও আপলোড করুন।
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {(ws.mediaGallery || []).map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50/50 dark:bg-slate-800/30 flex flex-col"
              >
                <div className="aspect-[16/10] bg-black relative overflow-hidden">
                  {item.type === 'video' ? (
                    <SmartVideoPlayer url={item.url} title={item.title} />
                  ) : (
                    <img src={item.url} alt={item.title} className="w-full h-full object-cover" />
                  )}
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/75 text-white text-[10px] font-bold uppercase">
                    {item.type === 'video' ? 'Video' : 'Photo'}
                  </span>
                </div>
                <div className="p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{item.title}</p>
                    {item.caption && (
                      <p className="text-[11px] text-slate-500 truncate">{item.caption}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeGalleryItem(item.id)}
                    aria-label={`Remove ${item.title}`}
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900/50 text-xs text-indigo-900 dark:text-indigo-200 flex flex-wrap items-center justify-between gap-2">
          <span>
            প্রোডাক্ট কার্ডে আলাদা ছবি/ভিডিও যোগ করতে <strong>Products → Edit</strong> এবং অফার পেজের জন্য{' '}
            <strong>Landing Page Builder</strong> ব্যবহার করুন।
          </span>
          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-1.5 rounded-lg bg-[#EA580C] text-white text-xs font-semibold cursor-pointer"
          >
            Save All Website Media
          </button>
        </div>
      </div>
    </div>
  );
};
