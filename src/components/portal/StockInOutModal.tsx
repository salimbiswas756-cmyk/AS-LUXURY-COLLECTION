import React, { useState, useEffect } from 'react';
import { ArrowDownLeft, ArrowUpRight, X } from 'lucide-react';
import { usePortalStore } from '../../portal/usePortalStore';
import { StockMovementType } from '../../portal/types';

interface StockInOutModalProps {
  open: boolean;
  initialProductId?: string;
  initialType?: StockMovementType;
  onClose: () => void;
}

const STOCK_IN_REMARKS = [
  'New supplier batch purchase',
  'Showroom stock transfer in',
  'Inventory audit adjustment (+)',
  'Exchange parcel returned',
];

const STOCK_OUT_REMARKS = [
  'Walk-in / direct showroom sale',
  'Damaged or defective item',
  'PR / promotional gift sample',
  'Inventory audit adjustment (-)',
];

export const StockInOutModal: React.FC<StockInOutModalProps> = ({
  open,
  initialProductId,
  initialType = 'in',
  onClose,
}) => {
  const { state, recordStockMovement } = usePortalStore();
  const [productId, setProductId] = useState(
    initialProductId || state.products[0]?.id || ''
  );
  const [type, setType] = useState<StockMovementType>(initialType);
  const [quantity, setQuantity] = useState('1');
  const [orderNumber, setOrderNumber] = useState('');
  const [remark, setRemark] = useState('');

  useEffect(() => {
    if (!open) return;
    setProductId(initialProductId || state.products[0]?.id || '');
    setType(initialType);
    setQuantity('1');
    setOrderNumber('');
    setRemark('');
  }, [open, initialProductId, initialType, state.products]);

  if (!open) return null;

  const selectedProduct = state.products.find((p) => p.id === productId);
  const qtyNum = Math.max(0, Math.floor(Number(quantity) || 0));
  const currentStock = selectedProduct?.stock ?? 0;
  const projectedStock =
    type === 'in' ? currentStock + qtyNum : currentStock - qtyNum;
  const invalidOut = type === 'out' && qtyNum > currentStock;
  const quickRemarks = type === 'in' ? STOCK_IN_REMARKS : STOCK_OUT_REMARKS;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || qtyNum <= 0 || invalidOut) return;
    const ok = recordStockMovement({
      productId: selectedProduct.id,
      type,
      quantity: qtyNum,
      orderNumber: orderNumber.trim() || undefined,
      remark: remark.trim() || (type === 'in' ? 'Manual Stock In' : 'Manual Stock Out'),
    });
    if (ok) onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Manual Stock In / Out Entry
            </h3>
            <p className="text-[11px] text-slate-500">
              Adjust exact inventory with permanent audit remark
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* In / Out Toggle */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setType('in')}
            className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
              type === 'in'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <ArrowDownLeft className="w-3.5 h-3.5" /> Stock In (+ Add)
          </button>
          <button
            type="button"
            onClick={() => setType('out')}
            className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
              type === 'out'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <ArrowUpRight className="w-3.5 h-3.5" /> Stock Out (− Deduct)
          </button>
        </div>

        {/* Product Selector */}
        <div>
          <label className="block text-xs font-semibold mb-1">Product *</label>
          <select
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            required
            disabled={state.products.length === 0}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium disabled:opacity-60"
          >
            {state.products.length === 0 ? (
              <option value="">No products yet — add a product first</option>
            ) : (
              state.products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku}) — {p.stock} pcs in stock
                </option>
              ))
            )}
          </select>
        </div>

        {/* Quantity + Ref */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Quantity (pcs) *</label>
            <input
              type="number"
              min={1}
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Invoice / Ref # <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="e.g. PO-204"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
            />
          </div>
        </div>

        {/* Exact Balance Preview */}
        {selectedProduct && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
              invalidOut
                ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700'
            }`}
          >
            <span>
              Current Stock: <strong className="tabular-nums">{currentStock} pcs</strong>
            </span>
            <span>
              {invalidOut ? (
                <strong>Exceeds stock!</strong>
              ) : (
                <>
                  New Balance:{' '}
                  <strong
                    className={`tabular-nums ${
                      type === 'in' ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {projectedStock} pcs
                  </strong>
                </>
              )}
            </span>
          </div>
        )}

        {/* Remark */}
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold">Remark / Reason *</label>
          <input
            type="text"
            required
            value={remark}
            onChange={(e) => setRemark(e.target.value)}
            placeholder={
              type === 'in'
                ? 'e.g. Received 20 pcs from Gulshan supplier'
                : 'e.g. Damaged piece removed from warehouse'
            }
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          />
          <div className="flex flex-wrap gap-1.5">
            {quickRemarks.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRemark(r)}
                className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-[10px] font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!selectedProduct || qtyNum <= 0 || invalidOut}
            className={`px-4 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer disabled:opacity-50 ${
              type === 'in'
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-rose-600 hover:bg-rose-700'
            }`}
          >
            {type === 'in' ? 'Save Stock In (+)' : 'Save Stock Out (−)'}
          </button>
        </div>
      </form>
    </div>
  );
};
