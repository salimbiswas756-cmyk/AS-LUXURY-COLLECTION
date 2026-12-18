import React, { useState } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  Package,
  X,
  Upload,
  Image as ImageIcon,
  ArrowDownLeft,
  ArrowUpRight,
  History,
  Film,
  Megaphone,
} from 'lucide-react';
import { usePortalStore } from '../../portal/usePortalStore';
import { PortalProduct, StockMovementType } from '../../portal/types';
import { ProductCategory } from '../../types';
import { COLOR_PRESETS, getColorHex } from '../../utils/colors';
import {
  compressImageFile,
  isUploadedVideoRef,
  readVideoFileAsDataUrl,
} from '../../utils/mediaUtils';
import { SmartVideoPlayer } from '../SmartVideoPlayer';
import { StockInOutModal } from './StockInOutModal';
import { AdLaunchModal, AdLaunchTarget } from './AdLaunchModal';
import {
  StockLedgerDateFilter,
  StockLedgerDateFilterValue,
  matchesStockLedgerDateFilter,
} from './StockLedgerDateFilter';

function readAndCompressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(String(reader.result));
      img.onload = () => {
        const maxDim = 900;
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

const LOCAL_PRODUCT_IMAGES = [
  { label: 'Royal Atelier Hero', url: '/src/assets/images/hero_royal_atelier_1797242969896.jpg' },
  { label: 'Panjabi Set', url: '/src/assets/images/product_panjabi_set_1797242972843.jpg' },
  { label: 'Prince Coat', url: '/src/assets/images/product_prince_coat_1797242971202.jpg' },
  { label: 'Tailored Blazer', url: '/src/assets/images/product_silk_blazer_1797063882280.jpg' },
  { label: 'Atelier Campaign', url: '/src/assets/images/hero_luxury_campaign_1797063883209.jpg' },
];

// ==================== 1. PRODUCTS LIST VIEW ====================
export const ProductsListView: React.FC = () => {
  const { state, addProduct, updateProduct, deleteProduct, clearAllProducts, showToast } =
    usePortalStore();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [activeTab, setActiveTab] = useState<'catalog' | 'ledger'>('catalog');
  const [ledgerFilter, setLedgerFilter] = useState<'all' | 'in' | 'out'>('all');
  const [ledgerDateFilter, setLedgerDateFilter] = useState<StockLedgerDateFilterValue>({
    preset: 'all',
    startDate: '',
    endDate: '',
  });
  const [editing, setEditing] = useState<PortalProduct | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [confirmClearCatalog, setConfirmClearCatalog] = useState(false);
  const [stockModal, setStockModal] = useState<{
    open: boolean;
    productId?: string;
    type: StockMovementType;
  }>({ open: false, type: 'in' });
  const [adLaunchTarget, setAdLaunchTarget] = useState<AdLaunchTarget | null>(null);
  const activeOperator =
    state.moderators.find((m) => m.id === state.activeOperatorId) || state.moderators[0];
  const isAdmin = activeOperator?.role === 'Lead Moderator';

  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState<Exclude<ProductCategory, 'All'>>('Blazer');
  const [brand, setBrand] = useState('AS Atelier');
  const [productTypeId, setProductTypeId] = useState('pt-general');
  const [priceBDT, setPriceBDT] = useState('25000');
  const [compareAtPriceBDT, setCompareAtPriceBDT] = useState('29000');
  const [costPriceBDT, setCostPriceBDT] = useState('15000');
  const [stock, setStock] = useState('50');
  const [variantLabel, setVariantLabel] = useState('Size');
  const [variantsStr, setVariantsStr] = useState('S, M, L, XL');
  const [yearsStr, setYearsStr] = useState('18-45 Years');
  const [newSizeInput, setNewSizeInput] = useState('');
  const [colorsStr, setColorsStr] = useState('');
  const [newColorInput, setNewColorInput] = useState('');
  const [image, setImage] = useState(LOCAL_PRODUCT_IMAGES[0].url);
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [videoUrl, setVideoUrl] = useState('');
  const [shortDesc, setShortDesc] = useState('Curated luxury edition piece crafted by AS Atelier.');

  const openEdit = (p: PortalProduct) => {
    setEditing(p);
    setName(p.name);
    setSku(p.sku);
    setCategory(p.category);
    setBrand(p.brand);
    setProductTypeId(p.productTypeId);
    setPriceBDT(String(p.priceBDT));
    setCompareAtPriceBDT(String(p.compareAtPriceBDT || p.priceBDT));
    setCostPriceBDT(String(p.costPriceBDT));
    setStock(String(p.stock));
    setVariantLabel(p.variantLabel || 'Size');
    setVariantsStr(p.variants.join(', '));
    setYearsStr(p.years || '18-45 Years');
    setNewSizeInput('');
    setColorsStr((p.colors || []).join(', '));
    setNewColorInput('');
    setImage(p.image || LOCAL_PRODUCT_IMAGES[0].url);
    setGalleryImages(p.galleryImages || []);
    setVideoUrl(p.videoUrl || '');
    setShortDesc(p.shortDescription);
    setShowAdd(true);
  };

  const openNew = () => {
    setEditing(null);
    setName('');
    setSku(`AS-NEW-${Math.floor(100 + Math.random() * 899)}`);
    setCategory('Apparel');
    setBrand(state.brands[0]?.name || 'AS Atelier');
    setProductTypeId('pt-clothing');
    setPriceBDT('1750');
    setCompareAtPriceBDT('2200');
    setCostPriceBDT('1200');
    setStock('40');
    setVariantLabel('Size');
    setVariantsStr('S, M, L, XL');
    setYearsStr('18-45 Years');
    setNewSizeInput('');
    setColorsStr('Black, Navy');
    setNewColorInput('');
    setImage(LOCAL_PRODUCT_IMAGES[0].url);
    setGalleryImages([]);
    setVideoUrl('');
    setShortDesc('Handcrafted luxury piece from AS LUXURY COLLECTION.');
    setShowAdd(true);
  };

  const parsedVariants = variantsStr
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const parsedColors = colorsStr
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const addSizeToken = (token: string) => {
    const clean = token.trim();
    if (!clean) return;
    if (parsedVariants.includes(clean)) return;
    setVariantsStr([...parsedVariants, clean].join(', '));
  };

  const removeSizeToken = (token: string) => {
    const next = parsedVariants.filter((v) => v !== token);
    setVariantsStr(next.join(', '));
  };

  const toggleColorToken = (color: string) => {
    const clean = color.trim();
    if (!clean) return;
    const exists = parsedColors.some((c) => c.toLowerCase() === clean.toLowerCase());
    if (exists) {
      setColorsStr(parsedColors.filter((c) => c.toLowerCase() !== clean.toLowerCase()).join(', '));
    } else {
      setColorsStr([...parsedColors, clean].join(', '));
    }
  };

  const addColorToken = (color: string) => {
    const clean = color.trim();
    if (!clean) return;
    if (parsedColors.some((c) => c.toLowerCase() === clean.toLowerCase())) return;
    setColorsStr([...parsedColors, clean].join(', '));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const numPrice = Number(priceBDT) || 0;
    const numStock = Math.max(0, Number(stock) || 0);
    const variants = variantsStr
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const colors = colorsStr
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (editing) {
      updateProduct({
        ...editing,
        name: name.trim(),
        sku: sku.trim(),
        category,
        brand,
        productTypeId,
        priceBDT: numPrice,
        priceUSD: Math.round(numPrice / 110),
        compareAtPriceBDT: Number(compareAtPriceBDT) || undefined,
        costPriceBDT: Number(costPriceBDT) || 0,
        stock: numStock,
        inStock: numStock > 0,
        variantLabel: variantLabel.trim() || 'Size',
        variants: variants.length ? variants : ['Standard'],
        years: yearsStr.trim() || 'All Ages',
        colors: colors.length ? colors : undefined,
        image,
        galleryImages: galleryImages.length ? galleryImages : undefined,
        videoUrl: videoUrl.trim() || undefined,
        shortDescription: shortDesc,
      });
    } else {
      addProduct({
        name: name.trim(),
        sku: sku.trim(),
        category,
        brand,
        productTypeId,
        kicker: 'New Release',
        priceBDT: numPrice,
        priceUSD: Math.round(numPrice / 110),
        compareAtPriceBDT: Number(compareAtPriceBDT) || undefined,
        costPriceBDT: Number(costPriceBDT) || 0,
        stock: numStock,
        inStock: numStock > 0,
        variants: variants.length ? variants : ['Standard'],
        variantLabel: variantLabel.trim() || 'Size',
        years: yearsStr.trim() || 'All Ages',
        colors: colors.length ? colors : undefined,
        image,
        galleryImages: galleryImages.length ? galleryImages : undefined,
        videoUrl: videoUrl.trim() || undefined,
        shortDescription: shortDesc,
        description: shortDesc,
        materials: 'Atelier Select Materials',
        origin: 'AS LUXURY COLLECTION Atelier',
        isNewArrival: true,
      });
    }
    setShowAdd(false);
  };

  const filtered = state.products.filter((p) => {
    if (catFilter !== 'All' && p.category !== catFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
    }
    return true;
  });

  const movements = (state.stockMovements || []).filter((m) => {
    if (!matchesStockLedgerDateFilter(m.createdAt, ledgerDateFilter)) return false;
    if (ledgerFilter !== 'all' && m.type !== ledgerFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        m.productName.toLowerCase().includes(q) ||
        m.sku.toLowerCase().includes(q) ||
        m.remark.toLowerCase().includes(q) ||
        (m.orderNumber || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('catalog')}
              className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                activeTab === 'catalog'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              Catalog ({state.products.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ledger')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                activeTab === 'ledger'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              <History className="w-3.5 h-3.5" /> Stock In / Out ({(state.stockMovements || []).length})
            </button>
          </div>

          <div className="relative min-w-[200px] flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                activeTab === 'catalog'
                  ? 'Search products or SKU...'
                  : 'Search SKU, invoice #, remark...'
              }
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
          </div>
          {activeTab === 'catalog' ? (
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium"
            >
              <option value="All">All Categories</option>
              {state.categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <StockLedgerDateFilter
                value={ledgerDateFilter}
                onChange={setLedgerDateFilter}
              />
              <select
                value={ledgerFilter}
                onChange={(e) => setLedgerFilter(e.target.value as 'all' | 'in' | 'out')}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium"
              >
                <option value="all">All Movements</option>
                <option value="in">Stock In Only (+)</option>
                <option value="out">Stock Out Only (−)</option>
              </select>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isAdmin && state.products.length > 0 && activeTab === 'catalog' && (
            !confirmClearCatalog ? (
              <button
                type="button"
                onClick={() => setConfirmClearCatalog(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-300 text-xs font-semibold hover:bg-rose-100 cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clear Demo Catalog
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800">
                <span className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                  সব প্রোডাক্ট ডিলিট?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    clearAllProducts();
                    setConfirmClearCatalog(false);
                  }}
                  className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                >
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearCatalog(false)}
                  className="px-2 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold cursor-pointer"
                >
                  No
                </button>
              </div>
            )
          )}
          <button
            type="button"
            onClick={() => setStockModal({ open: true, type: 'in' })}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-100 cursor-pointer whitespace-nowrap"
          >
            <ArrowDownLeft className="w-3.5 h-3.5" /> Stock In / Out
          </button>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EA580C] text-white text-xs font-semibold hover:bg-indigo-700 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" /> Add Product
          </button>
        </div>
      </div>

      {activeTab === 'ledger' ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px] text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-4">Date & Time</th>
                <th className="py-3 px-3">Product & SKU</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3">Source / Invoice</th>
                <th className="py-3 px-3 text-right">Qty</th>
                <th className="py-3 px-3 text-right">Stock Balance</th>
                <th className="py-3 px-4">Remark</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {movements.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    No stock movements recorded yet.
                  </td>
                </tr>
              ) : (
                movements.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap tabular-nums">
                      {new Date(m.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-bold text-slate-900 dark:text-white">{m.productName}</p>
                      <p className="text-[11px] font-mono text-slate-400">{m.sku}</p>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 font-bold ${
                          m.type === 'in' ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {m.type === 'in' ? (
                          <ArrowDownLeft className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        )}
                        {m.type === 'in' ? 'STOCK IN' : 'STOCK OUT'}
                      </span>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap text-slate-600 dark:text-slate-300">
                      {m.reason === 'invoice'
                        ? `Invoice #${m.orderNumber || ''}`
                        : m.reason === 'return'
                        ? `Return #${m.orderNumber || ''}`
                        : m.orderNumber
                        ? `Manual (${m.orderNumber})`
                        : 'Manual Entry'}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-extrabold tabular-nums whitespace-nowrap ${
                        m.type === 'in' ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {m.type === 'in' ? `+${m.quantity}` : `−${m.quantity}`} pcs
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums whitespace-nowrap">
                      <span className="text-slate-400">{m.previousStock}</span> →{' '}
                      <strong className="text-slate-900 dark:text-white">{m.newStock} pcs</strong>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 max-w-xs">
                      {m.remark}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[780px]">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              <th className="py-3 px-4">Product</th>
              <th className="py-3 px-3">Category & Type</th>
              <th className="py-3 px-3">Price</th>
              <th className="py-3 px-3">Cost / Profit</th>
              <th className="py-3 px-3">Stock</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-slate-400">
                  <p className="font-semibold text-slate-600 dark:text-slate-300">
                    কোনো প্রোডাক্ট পাওয়া যায়নি।
                  </p>
                  <p className="text-[11px] mt-1">
                    উপরে &ldquo;+ Add Product&rdquo; বাটনে ক্লিক করে আপনার আসল প্রোডাক্ট এন্ট্রি করুন।
                  </p>
                </td>
              </tr>
            ) : (
              filtered.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    {p.image ? (
                      <img
                        src={p.image}
                        alt={p.name}
                        className="w-11 h-11 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                        <Package className="w-5 h-5 text-slate-400" />
                      </div>
                    )}
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">{p.name}</p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <span className="text-[11px] font-mono text-slate-400">{p.sku}</span>
                        <span className="px-1.5 py-0.5 rounded bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 text-[10px] font-semibold">
                          {p.variantLabel || 'Size'}: {p.variants.join(', ')}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-semibold">
                          Years: {p.years?.trim() || 'All Ages'}
                        </span>
                        {p.colors && p.colors.length > 0 && (
                          <span className="inline-flex items-center gap-1">
                            {p.colors.slice(0, 5).map((col) => (
                              <span
                                key={col}
                                title={col}
                                className="inline-flex items-center"
                              >
                                <svg className="w-2.5 h-2.5 shrink-0" viewBox="0 0 12 12">
                                  <circle
                                    cx="6"
                                    cy="6"
                                    r="5"
                                    fill={getColorHex(col)}
                                    stroke="rgba(100,116,139,0.45)"
                                    strokeWidth="1"
                                  />
                                </svg>
                              </span>
                            ))}
                            {p.colors.length > 5 && (
                              <span className="text-[10px] text-slate-400">
                                +{p.colors.length - 5}
                              </span>
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-3">
                  <p className="font-semibold text-slate-700 dark:text-slate-200">{p.category}</p>
                  <p className="text-[11px] text-slate-400">{p.brand}</p>
                </td>
                <td className="py-3.5 px-3 tabular-nums">
                  <p className="font-bold text-slate-900 dark:text-white">
                    ৳{p.priceBDT.toLocaleString()}
                  </p>
                  {p.compareAtPriceBDT && (
                    <p className="text-[11px] line-through text-slate-400">
                      ৳{p.compareAtPriceBDT.toLocaleString()}
                    </p>
                  )}
                </td>
                <td className="py-3.5 px-3 tabular-nums">
                  <p className="text-slate-600 dark:text-slate-300">
                    Cost: ৳{p.costPriceBDT.toLocaleString()}
                  </p>
                  <p className="text-[11px] font-semibold text-emerald-600">
                    +৳{(p.priceBDT - p.costPriceBDT).toLocaleString()} margin
                  </p>
                </td>
                <td className="py-3.5 px-3 tabular-nums">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      p.stock > 20
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : p.stock > 0
                        ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                        : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                    }`}
                  >
                    {p.stock} in stock
                  </span>
                </td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setStockModal({ open: true, productId: p.id, type: 'in' })}
                      title="Manual Stock In (+)"
                      className="px-2 py-1 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold hover:bg-emerald-100 cursor-pointer"
                    >
                      +In
                    </button>
                    <button
                      type="button"
                      onClick={() => setStockModal({ open: true, productId: p.id, type: 'out' })}
                      title="Manual Stock Out (−)"
                      className="px-2 py-1 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 text-[11px] font-bold hover:bg-rose-100 cursor-pointer"
                    >
                      −Out
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdLaunchTarget({ type: 'product', productId: p.id })}
                      title="Promote this product on Facebook, TikTok & YouTube Ads"
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-orange-300 bg-[#FFF4EC] text-[#C2410C] hover:bg-[#EA580C] hover:text-white text-[11px] font-bold cursor-pointer transition-colors"
                    >
                      <Megaphone className="w-3 h-3" /> Ad
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteProduct(p.id)}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-500 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))
            )}
          </tbody>
        </table>
      </div>
      )}

      <StockInOutModal
        open={stockModal.open}
        initialProductId={stockModal.productId}
        initialType={stockModal.type}
        onClose={() => setStockModal((prev) => ({ ...prev, open: false }))}
      />

      <AdLaunchModal
        open={Boolean(adLaunchTarget)}
        initialTarget={adLaunchTarget || undefined}
        onClose={() => setAdLaunchTarget(null)}
      />

      {/* Add / Edit Modal */}
      {showAdd && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowAdd(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-3.5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">
                {editing ? 'Edit Product' : 'Add New Product'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Product Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">SKU</label>
                <input
                  type="text"
                  required
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as Exclude<ProductCategory, 'All'>)
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                >
                  {Array.from(
                    new Set([
                      'Blazer',
                      'Panjabi Set',
                      'Prince Coat',
                      'Apparel',
                      ...state.categories.map((c) => c.name),
                    ])
                  ).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Sell Price (৳)</label>
                <input
                  type="number"
                  required
                  value={priceBDT}
                  onChange={(e) => setPriceBDT(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Cost Price (৳)</label>
                <input
                  type="number"
                  required
                  value={costPriceBDT}
                  onChange={(e) => setCostPriceBDT(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Stock Qty</label>
                <input
                  type="number"
                  required
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>
            </div>

            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold">
                  Sizes / Variants (একই প্রোডাক্টের বিভিন্ন সাইজ)
                </label>
                <select
                  value={variantLabel}
                  onChange={(e) => setVariantLabel(e.target.value)}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold"
                >
                  <option value="Size">Label: Size</option>
                  <option value="Kids Size">Label: Kids Size</option>
                  <option value="Color">Label: Color</option>
                  <option value="Volume">Label: Volume</option>
                  <option value="Finish">Label: Finish</option>
                </select>
              </div>

              {/* Quick Preset Buttons */}
              <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                <span className="text-slate-400 font-semibold">Quick presets:</span>
                <button
                  type="button"
                  onClick={() => setVariantsStr('S, M, L, XL, XXL')}
                  className="px-2 py-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold hover:border-indigo-400 cursor-pointer"
                >
                  S, M, L, XL, XXL
                </button>
                <button
                  type="button"
                  onClick={() => setVariantsStr('2-3 Years, 4-5 Years, 6-7 Years, 8-9 Years, 10-12 Years')}
                  className="px-2 py-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold hover:border-indigo-400 cursor-pointer"
                >
                  Kids (2-3Y – 10-12Y)
                </button>
                <button
                  type="button"
                  onClick={() => setVariantsStr('36, 38, 40, 42, 44')}
                  className="px-2 py-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold hover:border-indigo-400 cursor-pointer"
                >
                  36 – 44
                </button>
              </div>

              {/* Active Size Chips */}
              {parsedVariants.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {parsedVariants.map((sz) => (
                    <span
                      key={sz}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EA580C] text-white text-[11px] font-semibold"
                    >
                      <span>{sz}</span>
                      <button
                        type="button"
                        onClick={() => removeSizeToken(sz)}
                        aria-label={`Remove ${sz}`}
                        className="hover:text-rose-200 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* Add single custom size */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newSizeInput}
                  onChange={(e) => setNewSizeInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addSizeToken(newSizeInput);
                      setNewSizeInput('');
                    }
                  }}
                  placeholder="Add size (e.g. 24, 26 or M - Black)..."
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    addSizeToken(newSizeInput);
                    setNewSizeInput('');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold cursor-pointer"
                >
                  + Add Size
                </button>
              </div>

              <input
                type="text"
                value={variantsStr}
                onChange={(e) => setVariantsStr(e.target.value)}
                placeholder="Or edit comma-separated: S, M, L, XL"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] text-slate-500"
              />
            </div>

            {/* Years / Age Section */}
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold">
                  Years / Age Group (কত বছর / বয়সের জন্য)
                </label>
                <span className="text-[11px] font-semibold text-orange-600 dark:text-orange-400">
                  Shown on every product card
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                {[
                  '18-45 Years',
                  'All Ages',
                  '2-3Y, 4-5Y, 6-7Y, 8-10Y',
                  '5-12 Years',
                  '12-18 Years',
                  '2026 Edition',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setYearsStr(preset)}
                    className={`px-2 py-1 rounded-md border font-semibold cursor-pointer ${
                      yearsStr === preset
                        ? 'bg-[#EA580C] text-white border-[#EA580C]'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-orange-400'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={yearsStr}
                onChange={(e) => setYearsStr(e.target.value)}
                placeholder="e.g. 18-45 Years or 2-3Y, 4-5Y, 6-7Y"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
            </div>

            {/* Colors Section */}
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold">
                  Colors (প্রোডাক্টের কালার অপশন যোগ করুন)
                </label>
                {parsedColors.length > 0 && (
                  <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                    {parsedColors.length} selected
                  </span>
                )}
              </div>

              {/* Quick Color Swatch Presets */}
              <div className="flex flex-wrap gap-1.5">
                {COLOR_PRESETS.map((preset) => {
                  const selected = parsedColors.some(
                    (c) => c.toLowerCase() === preset.toLowerCase()
                  );
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => toggleColorToken(preset)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#EA580C] text-white border-[#EA580C]'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                      }`}
                    >
                      <svg className="w-3 h-3 shrink-0" viewBox="0 0 12 12">
                        <circle
                          cx="6"
                          cy="6"
                          r="5"
                          fill={getColorHex(preset)}
                          stroke="rgba(148,163,184,0.65)"
                          strokeWidth="1"
                        />
                      </svg>
                      <span>{preset}</span>
                    </button>
                  );
                })}
              </div>

              {/* Active Color Chips */}
              {parsedColors.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {parsedColors.map((col) => (
                    <span
                      key={col}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-[11px] font-semibold"
                    >
                      <svg className="w-2.5 h-2.5 shrink-0" viewBox="0 0 12 12">
                        <circle
                          cx="6"
                          cy="6"
                          r="5"
                          fill={getColorHex(col)}
                          stroke="rgba(255,255,255,0.45)"
                          strokeWidth="1"
                        />
                      </svg>
                      <span>{col}</span>
                      <button
                        type="button"
                        onClick={() => toggleColorToken(col)}
                        aria-label={`Remove color ${col}`}
                        className="hover:text-rose-300 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* Add Custom Color */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newColorInput}
                  onChange={(e) => setNewColorInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addColorToken(newColorInput);
                      setNewColorInput('');
                    }
                  }}
                  placeholder="Custom color (e.g. Bottle Green, Ash, Maroon)..."
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    addColorToken(newColorInput);
                    setNewColorInput('');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold cursor-pointer"
                >
                  + Add Color
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold">
                  Product Photography (Original Upload or Preset)
                </label>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold hover:bg-indigo-100 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Original Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const dataUrl = await readAndCompressImage(file);
                        setImage(dataUrl);
                        showToast(`Uploaded original photo: ${file.name}`);
                      } catch {
                        showToast('Could not process selected image file.');
                      }
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>

              {/* Active Image Preview + Direct Image URL */}
              <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 flex items-center gap-3">
                <div className="w-16 h-16 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shrink-0 flex items-center justify-center">
                  {image ? (
                    <img src={image} alt="Selected product" className="w-full h-full object-cover" />
                  ) : (
                    <ImageIcon className="w-5 h-5 text-slate-400" />
                  )}
                </div>
                <div className="flex-1 min-w-0 space-y-1.5">
                  <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                    {image?.startsWith('data:image')
                      ? '✓ Custom Original Photo Uploaded'
                      : 'Active Photo Preview'}
                  </p>
                  <input
                    type="text"
                    value={image.startsWith('data:image') ? '' : image}
                    onChange={(e) => setImage(e.target.value)}
                    placeholder={
                      image.startsWith('data:image')
                        ? 'Uploaded from device (or paste URL here to replace)'
                        : 'Paste direct image URL or pick below...'
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {LOCAL_PRODUCT_IMAGES.map((img) => (
                  <button
                    key={img.url}
                    type="button"
                    onClick={() => setImage(img.url)}
                    className={`p-1.5 rounded-xl border text-left cursor-pointer ${
                      image === img.url
                        ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <img
                      src={img.url}
                      alt={img.label}
                      className="w-full h-14 object-cover rounded-lg mb-1"
                    />
                    <p className="text-[10px] font-semibold truncate">{img.label}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Extra Product Gallery Photos & Video */}
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold">
                  Extra Gallery Photos ({galleryImages.length})
                </label>
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold cursor-pointer">
                  <Upload className="w-3 h-3" />
                  <span>Add Gallery Photos</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={async (e) => {
                      const files = e.target.files;
                      if (!files || files.length === 0) return;
                      const uploaded: string[] = [];
                      for (let i = 0; i < files.length; i += 1) {
                        try {
                          uploaded.push(await compressImageFile(files[i]));
                        } catch {
                          // skip unreadable file
                        }
                      }
                      if (uploaded.length > 0) {
                        setGalleryImages((prev) => [...prev, ...uploaded]);
                        showToast(`${uploaded.length}টি অতিরিক্ত ছবি যোগ হয়েছে।`);
                      }
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
              {galleryImages.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {galleryImages.map((gUrl, idx) => (
                    <div
                      key={`${gUrl.slice(0, 24)}-${idx}`}
                      className="relative w-14 h-14 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-white"
                    >
                      <img src={gUrl} alt={`Gallery ${idx + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() =>
                          setGalleryImages((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/75 text-white flex items-center justify-center text-[10px] cursor-pointer"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold flex items-center gap-1.5">
                    <Film className="w-3.5 h-3.5 text-orange-500" /> Product Video (YouTube / MP4)
                  </label>
                  <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 text-[11px] font-bold cursor-pointer">
                    <Upload className="w-3 h-3" />
                    <span>Upload Video</span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const dataUrl = await readVideoFileAsDataUrl(file);
                          setVideoUrl(dataUrl);
                          showToast(`Product video uploaded: ${file.name}`);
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
                  value={isUploadedVideoRef(videoUrl) ? '' : videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder={
                    isUploadedVideoRef(videoUrl)
                      ? '✓ Uploaded video saved from device (paste YouTube/MP4 URL to replace)'
                      : 'Paste YouTube, Facebook Video, or .mp4 URL...'
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]"
                />
                {videoUrl && (
                  <div className="space-y-2 pt-1">
                    <div className="aspect-[16/9] max-h-44 rounded-lg overflow-hidden bg-black border border-slate-200 dark:border-slate-700">
                      <SmartVideoPlayer url={videoUrl} title="Product video preview" />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-emerald-600 font-semibold">
                      <span>✓ Product video attached</span>
                      <button
                        type="button"
                        onClick={() => setVideoUrl('')}
                        className="text-rose-500 hover:underline cursor-pointer"
                      >
                        Remove Video
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-semibold hover:bg-indigo-100 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Update Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const dataUrl = await readAndCompressImage(file);
                      setImage(dataUrl);
                      showToast(`Photo updated: ${file.name}`);
                    } catch {
                      showToast('Could not process selected image file.');
                    }
                    e.target.value = '';
                  }}
                />
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#EA580C] text-white text-xs font-semibold cursor-pointer"
                >
                  {editing ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
