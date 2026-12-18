import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { CartItem, Currency, OrderRecord, PaymentMethod } from '../types';
import { formatPrice } from '../data/products';
import { getNextAsInvoiceNumber } from '../utils/invoiceNumbering';
import { ProductVisual } from './ProductVisual';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  currency: Currency;
  nextOrderNumber?: string;
  onClose: () => void;
  onUpdateQuantity: (productId: string, variant: string, delta: number) => void;
  onRemoveItem: (productId: string, variant: string) => void;
  onPlaceOrder: (order: OrderRecord) => void;
  onOpenOrders: () => void;
}

type DrawerStep = 'bag' | 'checkout' | 'confirmed';

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  items,
  currency,
  nextOrderNumber,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onPlaceOrder,
  onOpenOrders,
}) => {
  const [step, setStep] = useState<DrawerStep>('bag');
  const [promoInput, setPromoInput] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);
  const [promoMessage, setPromoMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (items.length > 0 && step === 'confirmed') {
      setStep('bag');
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, items.length, step, onClose]);

  if (!isOpen) return null;

  const subtotalBDT = items.reduce((sum, item) => sum + item.priceBDT * item.quantity, 0);
  const subtotalUSD = items.reduce((sum, item) => sum + item.priceUSD * item.quantity, 0);

  const discountBDT = promoApplied ? Math.round(subtotalBDT * 0.1) : 0;
  const discountUSD = promoApplied ? Math.round(subtotalUSD * 0.1) : 0;

  const afterDiscountBDT = subtotalBDT - discountBDT;
  const afterDiscountUSD = subtotalUSD - discountUSD;

  const qualifiesFreeDelivery = subtotalBDT >= 15000;
  const shippingBDT = items.length === 0 || qualifiesFreeDelivery ? 0 : 250;
  const shippingUSD = items.length === 0 || qualifiesFreeDelivery ? 0 : 12;

  const totalBDT = afterDiscountBDT + shippingBDT;
  const totalUSD = afterDiscountUSD + shippingUSD;

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = promoInput.trim().toUpperCase();
    if (normalized === 'ASLUXURY10') {
      setPromoApplied(true);
      setPromoMessage({ type: 'success', text: '10% Atelier Privilege applied.' });
    } else if (!normalized) {
      setPromoMessage({ type: 'error', text: 'Enter code ASLUXURY10 to apply privilege.' });
    } else {
      setPromoApplied(false);
      setPromoMessage({ type: 'error', text: 'Code not recognized. Try ASLUXURY10.' });
    }
  };

  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim() || !address.trim() || !city.trim() || !postalCode.trim()) {
      setFormError('Please complete your name, phone number, street address, city, and postal code.');
      return;
    }
    setFormError(null);

    const newOrder: OrderRecord = {
      orderNumber: nextOrderNumber || getNextAsInvoiceNumber([]),
      createdAt: new Date().toISOString(),
      currency,
      items: [...items],
      subtotalBDT,
      subtotalUSD,
      discountBDT,
      discountUSD,
      shippingBDT,
      shippingUSD,
      totalBDT,
      totalUSD,
      paymentMethod,
      customer: {
        fullName: fullName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        city: city.trim(),
        postalCode: postalCode.trim(),
      },
      status: 'Confirmed — Preparing Shipment',
    };

    setConfirmedOrder(newOrder);
    onPlaceOrder(newOrder);
    setStep('confirmed');
    setPromoApplied(false);
    setPromoInput('');
    setPromoMessage(null);
  };

  const handleCloseDrawer = () => {
    if (step === 'confirmed') {
      setStep('bag');
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
      onClick={handleCloseDrawer}
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag and Checkout"
    >
      <div
        className="w-full max-w-lg h-full bg-[#FAF8F5] border-l border-[#E6E1D8] shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-6 py-5 border-b border-[#E6E1D8] flex items-center justify-between">
          <div className="flex items-center gap-3">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => setStep('bag')}
                aria-label="Return to shopping bag"
                className="w-8 h-8 flex items-center justify-center border border-[#E6E1D8] text-[#1C1917] hover:bg-[#F2EFE9] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="font-serif text-xl font-medium text-[#1C1917]">
              {step === 'bag' && `Shopping Bag (${items.reduce((s, i) => s + i.quantity, 0)})`}
              {step === 'checkout' && 'Client Delivery & Settlement'}
              {step === 'confirmed' && 'Order Confirmed'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleCloseDrawer}
            aria-label="Close drawer"
            className="w-9 h-9 flex items-center justify-center border border-[#E6E1D8] text-[#1C1917] hover:bg-[#F2EFE9] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step 1: Bag View */}
        {step === 'bag' && (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {items.length === 0 ? (
                <div className="py-20 text-center">
                  <ShoppingBag className="w-10 h-10 text-[#0B4F46] mx-auto mb-3 opacity-85" />
                  <p className="font-serif text-xl text-[#171513]">Your shopping bag is empty</p>
                  <p className="text-sm text-[#6B655E] mt-2 max-w-xs mx-auto">
                    Explore our tailored Blazers, cotton-silk Panjabi Sets, and royal Prince Coats.
                  </p>
                  <button
                    type="button"
                    onClick={handleCloseDrawer}
                    className="mt-6 px-6 py-3 bg-[#0B4F46] hover:bg-[#083D36] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer transition-colors"
                  >
                    Browse Collection
                  </button>
                </div>
              ) : (
                <>
                  {/* Free Shipping Meter */}
                  <div className="p-3.5 bg-[#F2EFE9] border border-[#E6E1D8] text-xs text-[#1C1917]">
                    {qualifiesFreeDelivery ? (
                      <div className="flex items-center gap-2">
                        <Truck className="w-4 h-4 text-[#8A6D3B] shrink-0" />
                        <span>Your order qualifies for complimentary insured express delivery.</span>
                      </div>
                    ) : (
                      <span>
                        Add{' '}
                        <strong className="tabular-nums">
                          {formatPrice(15000 - subtotalBDT, Math.max(1, 150 - subtotalUSD), currency)}
                        </strong>{' '}
                        more for complimentary insured express delivery.
                      </span>
                    )}
                  </div>

                  {/* Line Items */}
                  <div className="divide-y divide-[#E6E1D8]">
                    {items.map((item) => (
                      <div key={`${item.productId}-${item.variant}`} className="py-4 flex gap-4">
                        <div className="w-24 h-20 bg-[#F2EFE9] border border-[#E6E1D8] shrink-0 overflow-hidden">
                          <ProductVisual
                            src={item.image}
                            artworkType={item.artworkType}
                            alt={item.name}
                            category={item.category}
                          />
                        </div>
                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-semibold text-[#1C1917] leading-snug">
                                {item.name}
                              </p>
                              <p className="text-xs text-[#6B655E] mt-0.5">{item.variant}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.productId, item.variant)}
                              aria-label={`Remove ${item.name}`}
                              className="text-[#6B655E] hover:text-[#1C1917] p-1 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="flex items-center justify-between mt-3">
                            <div className="inline-flex items-center border border-[#E6E1D8]">
                              <button
                                type="button"
                                onClick={() => onUpdateQuantity(item.productId, item.variant, -1)}
                                aria-label="Decrease quantity"
                                className="w-7 h-7 flex items-center justify-center hover:bg-[#F2EFE9] cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="w-8 text-center text-xs font-medium tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => onUpdateQuantity(item.productId, item.variant, 1)}
                                aria-label="Increase quantity"
                                className="w-7 h-7 flex items-center justify-center hover:bg-[#F2EFE9] cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>

                            <span className="text-sm font-medium text-[#1C1917] tabular-nums">
                              {formatPrice(
                                item.priceBDT * item.quantity,
                                item.priceUSD * item.quantity,
                                currency
                              )}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Promo Code */}
                  <form onSubmit={handleApplyPromo} className="pt-2">
                    <label htmlFor="promo-code" className="block text-xs text-[#6B655E] mb-1.5">
                      Privilege Code (use <span className="font-mono text-[#1C1917]">ASLUXURY10</span> for 10% off)
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="promo-code"
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value)}
                        placeholder="Enter privilege code"
                        className="flex-1 px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E6E1D8] focus:outline-none focus:border-[#1C1917]"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 text-xs font-medium border border-[#1C1917] text-[#1C1917] hover:bg-[#1C1917] hover:text-[#FAF8F5] transition-colors cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                    {promoMessage && (
                      <p
                        className={`text-xs mt-1.5 ${
                          promoMessage.type === 'success' ? 'text-[#8A6D3B]' : 'text-red-700'
                        }`}
                      >
                        {promoMessage.text}
                      </p>
                    )}
                  </form>
                </>
              )}
            </div>

            {items.length > 0 && (
              <div className="p-6 border-t border-[#E6E1D8] bg-[#F2EFE9]/50 space-y-2.5">
                <div className="flex justify-between text-sm text-[#57534E]">
                  <span>Subtotal</span>
                  <span className="tabular-nums">
                    {formatPrice(subtotalBDT, subtotalUSD, currency)}
                  </span>
                </div>
                {promoApplied && (
                  <div className="flex justify-between text-sm text-[#8A6D3B]">
                    <span>Atelier Privilege (10%)</span>
                    <span className="tabular-nums">
                      -{formatPrice(discountBDT, discountUSD, currency)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-sm text-[#57534E]">
                  <span>Insured Delivery</span>
                  <span className="tabular-nums">
                    {shippingBDT === 0
                      ? 'Complimentary'
                      : formatPrice(shippingBDT, shippingUSD, currency)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-semibold text-[#1C1917] pt-2.5 border-t border-[#E6E1D8]">
                  <span>Estimated Total</span>
                  <span className="tabular-nums">{formatPrice(totalBDT, totalUSD, currency)}</span>
                </div>

                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="w-full mt-3 py-3.5 bg-[#0B4F46] text-white text-sm font-medium tracking-wide hover:bg-[#083D36] transition-colors cursor-pointer min-h-[44px]"
                >
                  Proceed to Checkout
                </button>
              </div>
            )}
          </>
        )}

        {/* Step 2: Checkout View */}
        {step === 'checkout' && (
          <form onSubmit={handleSubmitOrder} className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-[#6B655E] mb-3">
                  1. Payment Method
                </p>
                <div className="grid grid-cols-1 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('COD')}
                    className={`p-3.5 text-left border flex items-start gap-3 cursor-pointer transition-colors ${
                      paymentMethod === 'COD'
                        ? 'border-[#1C1917] bg-[#F2EFE9]'
                        : 'border-[#E6E1D8] bg-[#FAF8F5]'
                    }`}
                  >
                    <Truck className="w-4 h-4 text-[#8A6D3B] mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-[#1C1917]">Cash on Delivery (COD)</p>
                      <p className="text-xs text-[#6B655E] mt-0.5">
                        Inspect seal on arrival and pay courier in cash.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('CARD_MFS')}
                    className={`p-3.5 text-left border flex items-start gap-3 cursor-pointer transition-colors ${
                      paymentMethod === 'CARD_MFS'
                        ? 'border-[#1C1917] bg-[#F2EFE9]'
                        : 'border-[#E6E1D8] bg-[#FAF8F5]'
                    }`}
                  >
                    <CreditCard className="w-4 h-4 text-[#8A6D3B] mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-[#1C1917]">
                        Card / Mobile Banking (Visa, bKash, Nagad)
                      </p>
                      <p className="text-xs text-[#6B655E] mt-0.5">
                        Instant concierge verification link sent upon order placement.
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              <div className="space-y-3.5">
                <p className="text-xs uppercase tracking-[0.14em] text-[#6B655E]">
                  2. Recipient Verification & Address
                </p>

                <div>
                  <label htmlFor="chk-name" className="block text-xs font-medium text-[#1C1917] mb-1">
                    Full Name *
                  </label>
                  <input
                    id="chk-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Ayesha Siddiqua"
                    className="w-full px-3 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6E1D8] focus:outline-none focus:border-[#1C1917]"
                  />
                </div>

                <div>
                  <label htmlFor="chk-phone" className="block text-xs font-medium text-[#1C1917] mb-1">
                    Phone Number *
                  </label>
                  <input
                    id="chk-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. +880 1711-000000"
                    className="w-full px-3 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6E1D8] focus:outline-none focus:border-[#1C1917]"
                  />
                </div>

                <div>
                  <label htmlFor="chk-address" className="block text-xs font-medium text-[#1C1917] mb-1">
                    Street Address / House & Road *
                  </label>
                  <input
                    id="chk-address"
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House 14, Road 71, Gulshan 2"
                    className="w-full px-3 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6E1D8] focus:outline-none focus:border-[#1C1917]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="chk-city" className="block text-xs font-medium text-[#1C1917] mb-1">
                      City *
                    </label>
                    <input
                      id="chk-city"
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Dhaka"
                      className="w-full px-3 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6E1D8] focus:outline-none focus:border-[#1C1917]"
                    />
                  </div>
                  <div>
                    <label htmlFor="chk-postal" className="block text-xs font-medium text-[#1C1917] mb-1">
                      Postal Code *
                    </label>
                    <input
                      id="chk-postal"
                      type="text"
                      required
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="1212"
                      className="w-full px-3 py-2.5 text-sm bg-[#FAF8F5] border border-[#E6E1D8] focus:outline-none focus:border-[#1C1917]"
                    />
                  </div>
                </div>
              </div>

              {formError && (
                <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
                  {formError}
                </div>
              )}
            </div>

            <div className="p-6 border-t border-[#E6E1D8] bg-[#F2EFE9]/50">
              <div className="flex justify-between text-sm font-semibold text-[#1C1917] mb-3">
                <span>Payable Total ({paymentMethod === 'COD' ? 'Cash on Delivery' : 'Card / MFS'})</span>
                <span className="tabular-nums">{formatPrice(totalBDT, totalUSD, currency)}</span>
              </div>
              <button
                type="submit"
                className="w-full py-3.5 bg-[#0B4F46] text-white text-sm font-medium tracking-wide hover:bg-[#083D36] transition-colors cursor-pointer min-h-[44px]"
              >
                Confirm & Place Order
              </button>
            </div>
          </form>
        )}

        {/* Step 3: Order Confirmed Receipt */}
        {step === 'confirmed' && confirmedOrder && (
          <div className="flex-1 overflow-y-auto px-6 py-8 flex flex-col justify-between">
            <div>
              <CheckCircle2 className="w-10 h-10 text-[#8A6D3B] mb-4" />
              <p className="text-xs uppercase tracking-[0.16em] text-[#8A6D3B] font-medium">
                {confirmedOrder.status}
              </p>
              <h3 className="font-serif text-2xl font-medium text-[#1C1917] mt-1">
                Order #{confirmedOrder.orderNumber}
              </h3>
              <p className="text-sm text-[#57534E] mt-2 leading-relaxed">
                Thank you, {confirmedOrder.customer.fullName}. Our atelier dispatch team is preparing your items with a numbered authenticity card.
              </p>

              <div className="mt-6 p-4 bg-[#F2EFE9] border border-[#E6E1D8] space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#6B655E]">Recipient</span>
                  <span className="text-[#1C1917] font-medium">{confirmedOrder.customer.fullName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B655E]">Contact</span>
                  <span className="text-[#1C1917] tabular-nums">{confirmedOrder.customer.phone}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#6B655E] shrink-0">Destination</span>
                  <span className="text-right text-[#1C1917]">
                    {confirmedOrder.customer.address}, {confirmedOrder.customer.city} {confirmedOrder.customer.postalCode}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B655E]">Settlement</span>
                  <span className="text-[#1C1917]">
                    {confirmedOrder.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Card / Mobile Banking'}
                  </span>
                </div>
              </div>

              <div className="mt-6 divide-y divide-[#E6E1D8] border-t border-b border-[#E6E1D8]">
                {confirmedOrder.items.map((item) => (
                  <div
                    key={`${item.productId}-${item.variant}`}
                    className="py-3 flex justify-between text-xs"
                  >
                    <div>
                      <p className="font-medium text-[#1C1917]">
                        {item.name} × {item.quantity}
                      </p>
                      <p className="text-[#6B655E]">{item.variant}</p>
                    </div>
                    <span className="tabular-nums text-[#1C1917] font-medium">
                      {formatPrice(
                        item.priceBDT * item.quantity,
                        item.priceUSD * item.quantity,
                        confirmedOrder.currency
                      )}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex justify-between text-sm font-semibold text-[#1C1917]">
                <span>Total</span>
                <span className="tabular-nums">
                  {formatPrice(
                    confirmedOrder.totalBDT,
                    confirmedOrder.totalUSD,
                    confirmedOrder.currency
                  )}
                </span>
              </div>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setStep('bag');
                  onClose();
                  onOpenOrders();
                }}
                className="py-3 px-4 border border-[#1C1917] text-[#1C1917] text-xs font-medium uppercase tracking-wider hover:bg-[#F2EFE9] cursor-pointer"
              >
                Track Orders
              </button>
              <button
                type="button"
                onClick={handleCloseDrawer}
                className="py-3 px-4 bg-[#1C1917] text-[#FAF8F5] text-xs font-medium uppercase tracking-wider hover:bg-[#292524] cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
