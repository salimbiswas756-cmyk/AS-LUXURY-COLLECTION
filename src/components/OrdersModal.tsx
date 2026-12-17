import React, { useEffect, useMemo, useState } from 'react';
import { MapPin, Package, Search, Truck, X } from 'lucide-react';
import { OrderRecord } from '../types';
import { PortalOrder } from '../portal/types';
import { formatPrice } from '../data/products';

interface OrdersModalProps {
  isOpen: boolean;
  orders: OrderRecord[];
  portalOrders?: PortalOrder[];
  onClose: () => void;
}

function getStageLabel(pOrder?: PortalOrder, fallbackStatus?: string) {
  if (!pOrder) {
    return {
      step: 1,
      label: fallbackStatus || 'Order Placed',
      location: 'Processing at AS Luxury Collection Warehouse',
    };
  }
  const dest = [pOrder.thana, pOrder.district, pOrder.division].filter(Boolean).join(', ');
  if (pOrder.status === 'cancelled') {
    return { step: 0, label: 'Cancelled', location: pOrder.cancelOrReturnReason || 'Order cancelled' };
  }
  if (pOrder.status === 'return' || pOrder.courierStatus === 'cancelled') {
    return { step: 0, label: 'Returned', location: `Return transit · ${dest || pOrder.division}` };
  }
  if (pOrder.status === 'received' || pOrder.courierStatus === 'delivered') {
    return { step: 4, label: 'Delivered', location: `Delivered · ${dest || pOrder.address}` };
  }
  if (pOrder.courierStatus === 'pending') {
    return {
      step: 3,
      label: 'Out for Delivery',
      location: `${pOrder.courier || 'Courier'} Rider · ${dest || pOrder.division}`,
    };
  }
  if (pOrder.status === 'sent' || pOrder.courierStatus === 'in_review') {
    return {
      step: 3,
      label: `In Transit (${pOrder.courier || 'Courier'})`,
      location: `${pOrder.courier || 'Courier'} Hub (Dhaka) → ${pOrder.district || pOrder.division}`,
    };
  }
  if (pOrder.status === 'confirmed') {
    return { step: 2, label: 'Confirmed & Packed', location: 'Ready for Courier Pickup · Dhaka' };
  }
  if (pOrder.status === 'hold') {
    return { step: 1, label: 'Verification Hold', location: 'Awaiting phone confirmation' };
  }
  return { step: 1, label: 'Order Placed', location: 'Order Desk · Dhaka' };
}

export const OrdersModal: React.FC<OrdersModalProps> = ({
  isOpen,
  orders,
  portalOrders = [],
  onClose,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const matchedPortalOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return portalOrders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        (o.trackingCode || '').toLowerCase().includes(q) ||
        (o.consignmentId || '').toLowerCase().includes(q)
    );
  }, [portalOrders, query]);

  if (!isOpen) return null;

  const isSearching = query.trim().length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="orders-modal-title"
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] bg-[#FAF8F5] border border-[#E6E1D8] shadow-2xl flex flex-col rounded-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#E6E1D8] flex items-center justify-between gap-3">
          <div>
            <h2 id="orders-modal-title" className="font-serif text-xl sm:text-2xl font-medium text-[#1C1917]">
              Track Order & Parcel Status
            </h2>
            <p className="text-xs text-[#6B655E] mt-0.5">
              অর্ডার নম্বর, ফোন নম্বর অথবা ট্র্যাকিং আইডি দিয়ে লাইভ অবস্থান দেখুন
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close orders dialog"
            className="w-9 h-9 rounded-lg flex items-center justify-center border border-[#E6E1D8] text-[#1C1917] hover:bg-[#F2EFE9] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-3 bg-white border-b border-[#E6E1D8]">
          <div className="relative">
            <Search className="w-4 h-4 text-[#8A6D3B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by Order # (e.g. AS-1052), Phone, or Tracking Code..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#E6E1D8] bg-[#FAF8F5] text-xs text-[#1C1917] focus:outline-none focus:border-[#EA580C]"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {isSearching ? (
            matchedPortalOrders.length === 0 ? (
              <div className="py-10 text-center">
                <Package className="w-9 h-9 text-[#8A6D3B] mx-auto mb-2 opacity-80" />
                <p className="font-serif text-lg text-[#1C1917]">No matching parcel found</p>
                <p className="text-xs text-[#6B655E] mt-1">
                  Try another order number, phone number, or courier tracking ID.
                </p>
              </div>
            ) : (
              matchedPortalOrders.map((pOrder) => {
                const info = getStageLabel(pOrder);
                return (
                  <div
                    key={pOrder.id}
                    className="border border-[#E6E1D8] bg-white rounded-xl p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#E6E1D8]">
                      <div>
                        <p className="font-mono text-sm font-bold text-[#1C1917]">
                          Order #{pOrder.orderNumber}
                        </p>
                        <p className="text-[11px] text-[#6B655E] tabular-nums">
                          {new Date(pOrder.createdAt).toLocaleString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                            hour: 'numeric',
                            minute: '2-digit',
                            hour12: true,
                          })}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-[#0B4F46]/10 text-[#0B4F46] text-xs font-bold">
                        {info.label}
                      </span>
                    </div>

                    <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E6E1D8] flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#1C1917]">
                        <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
                        {info.location}
                      </span>
                      {pOrder.trackingCode && (
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#57534E]">
                          <Truck className="w-3.5 h-3.5" />
                          {pOrder.courier}: {pOrder.trackingCode}
                        </span>
                      )}
                    </div>

                    {info.step > 0 && (
                      <div className="grid grid-cols-4 gap-1.5 pt-1">
                        {['Placed', 'Confirmed', 'In Transit', 'Delivered'].map((lbl, idx) => (
                          <div key={lbl} className="space-y-1">
                            <div
                              className={`h-1.5 rounded-full ${
                                idx + 1 <= info.step ? 'bg-[#0B4F46]' : 'bg-[#E6E1D8]'
                              }`}
                            />
                            <p className="text-[10px] font-semibold text-[#57534E] text-center">
                              {lbl}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="space-y-1.5 pt-1">
                      {pOrder.items.map((item, idx) => (
                        <div key={idx} className="flex justify-between text-xs text-[#1C1917]">
                          <span>
                            {item.productName} ({item.variant}) × {item.quantity}
                          </span>
                          <span className="tabular-nums font-medium">
                            ৳{(item.unitPriceBDT * item.quantity).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-[#E6E1D8] flex justify-between text-xs text-[#57534E]">
                      <span>
                        {pOrder.customerName} · {pOrder.thana}, {pOrder.division}
                      </span>
                      <span className="font-bold text-[#1C1917] tabular-nums">
                        COD: ৳{pOrder.codAmountBDT.toLocaleString()}
                      </span>
                    </div>
                  </div>
                );
              })
            )
          ) : orders.length === 0 ? (
            <div className="py-12 text-center">
              <Package className="w-9 h-9 text-[#8A6D3B] mx-auto mb-3 opacity-80" />
              <p className="font-serif text-xl text-[#1C1917]">No orders placed yet</p>
              <p className="text-sm text-[#6B655E] mt-1.5">
                Use the search box above with any Order # or Phone number to track live parcel progress.
              </p>
            </div>
          ) : (
            orders.map((order) => {
              const matchedPortal = portalOrders.find(
                (p) =>
                  p.orderNumber === order.orderNumber ||
                  (p.customerPhone === order.customer.phone &&
                    Math.abs(new Date(p.createdAt).getTime() - new Date(order.createdAt).getTime()) <
                      15000)
              );
              const info = getStageLabel(matchedPortal, order.status);
              return (
                <div
                  key={order.orderNumber}
                  className="border border-[#E6E1D8] bg-white rounded-xl p-5 space-y-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E6E1D8]">
                    <div>
                      <p className="font-mono text-sm font-medium text-[#1C1917]">
                        Order #{matchedPortal?.orderNumber || order.orderNumber}
                      </p>
                      <p className="text-xs text-[#6B655E] mt-0.5 tabular-nums">
                        {new Date(order.createdAt).toLocaleString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                          hour12: true,
                        })}{' '}
                        · {order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Card / MFS'}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[#0B4F46]/10 text-xs font-semibold text-[#0B4F46]">
                      {info.label}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-lg bg-[#FAF8F5] border border-[#E6E1D8] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#1C1917]">
                      <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
                      {info.location}
                    </span>
                    {matchedPortal?.trackingCode && (
                      <span className="font-mono text-[11px] text-[#57534E]">
                        {matchedPortal.courier}: {matchedPortal.trackingCode}
                      </span>
                    )}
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
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
