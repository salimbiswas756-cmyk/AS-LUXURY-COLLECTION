import React, { useEffect } from 'react';
import { Package, X } from 'lucide-react';
import { OrderRecord } from '../types';
import { formatPrice } from '../data/products';

interface OrdersModalProps {
  isOpen: boolean;
  orders: OrderRecord[];
  onClose: () => void;
}

export const OrdersModal: React.FC<OrdersModalProps> = ({ isOpen, orders, onClose }) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="orders-modal-title"
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] bg-[#FAF8F5] border border-[#E6E1D8] shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-[#E6E1D8] flex items-center justify-between">
          <div>
            <h2 id="orders-modal-title" className="font-serif text-2xl font-medium text-[#1C1917]">
              Your Orders & Dispatch Status
            </h2>
            <p className="text-xs text-[#6B655E] mt-0.5">
              Recent orders placed from this browser
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close orders dialog"
            className="w-9 h-9 flex items-center justify-center border border-[#E6E1D8] text-[#1C1917] hover:bg-[#F2EFE9] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {orders.length === 0 ? (
            <div className="py-12 text-center">
              <Package className="w-9 h-9 text-[#8A6D3B] mx-auto mb-3 opacity-80" />
              <p className="font-serif text-xl text-[#1C1917]">No orders placed yet</p>
              <p className="text-sm text-[#6B655E] mt-1.5">
                Completed purchases and Cash on Delivery confirmations will appear here with tracking numbers.
              </p>
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.orderNumber}
                className="border border-[#E6E1D8] bg-[#FAF8F5] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E6E1D8]">
                  <div>
                    <p className="font-mono text-sm font-medium text-[#1C1917]">
                      Order #{order.orderNumber}
                    </p>
                    <p className="text-xs text-[#6B655E] mt-0.5">
                      {new Date(order.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}{' '}
                      · {order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Card / MFS'}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#0B4F46]">
                    {order.status}
                  </span>
                </div>

                <div className="space-y-2">
                  {order.items.map((item) => (
                    <div
                      key={`${item.productId}-${item.variant}`}
                      className="flex justify-between text-xs text-[#1C1917]"
                    >
                      <span>
                        {item.name} ({item.variant}) × {item.quantity}
                      </span>
                      <span className="tabular-nums font-medium">
                        {formatPrice(
                          item.priceBDT * item.quantity,
                          item.priceUSD * item.quantity,
                          order.currency
                        )}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-[#E6E1D8] flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E]">
                  <span>
                    Deliver to: {order.customer.fullName}, {order.customer.city}
                  </span>
                  <span className="text-sm font-semibold text-[#1C1917] tabular-nums">
                    Total: {formatPrice(order.totalBDT, order.totalUSD, order.currency)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
