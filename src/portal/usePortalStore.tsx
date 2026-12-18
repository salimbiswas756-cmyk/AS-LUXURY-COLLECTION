import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import {
  BillingInvoiceRecord,
  BrandRecord,
  CategoryRecord,
  CourierIntegration,
  CourierName,
  CourierStatus,
  DeletedOrderRecord,
  DeliveryMethod,
  LandingPage,
  Moderator,
  OrderItem,
  OrderSource,
  OrderStatus,
  PortalOrder,
  PortalProduct,
  PortalState,
  PreOrder,
  ProductType,
  ShopSettings,
  StockMovement,
  StockMovementType,
  SupplyPaymentRecord,
  SupplyRecord,
  TrackingEventLog,
  TrackingSettings,
  VisitorSessionRecord,
  WebsiteSettings,
  EntryMode,
  OrderChannelType,
} from './types';
import { detectLocationFromAddress, INITIAL_PORTAL_STATE } from './seedData';
import { normalizeLandingPage, normalizePortalState } from './websiteDefaults';
import {
  evaluateCustomerTrustFromOrders,
  isOrderDeliveryBlocked,
} from '../utils/customerRisk';
import {
  getNextAsInvoiceNumber,
  removeOrdersFromBillingInvoices,
  syncManyOrdersIntoBillingInvoices,
  syncOrderIntoBillingInvoices,
} from '../utils/invoiceNumbering';

const STORAGE_KEY = 'as_luxury_portal_state_v2';

interface CreateOrderPayload {
  customerName: string;
  customerPhone: string;
  address: string;
  district?: string;
  thana?: string;
  deliveryZoneName: string;
  deliveryChargeBDT: number;
  discountBDT?: number;
  codAmountBDT?: number;
  source: OrderSource;
  entryMode: EntryMode;
  orderType?: OrderChannelType;
  companyName?: string;
  courierNote?: string;
  moderatorId?: string;
  items: OrderItem[];
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  landingPageId?: string;
  landingPageSlug?: string;
  autoConfirm?: boolean;
  customerSuccessRateOverride?: number;
}

interface PortalContextValue {
  state: PortalState;
  toast: string | null;
  clearToast: () => void;
  showToast: (msg: string) => void;
  // Orders
  createOrder: (payload: CreateOrderPayload) => PortalOrder;
  updateOrderStatus: (orderId: string, status: OrderStatus, reason?: string) => void;
  verifyAndConfirmOrder: (orderId: string, verificationNote?: string) => void;
  bulkConfirmOrders: (orderIds: string[]) => void;
  sendOrdersToCourier: (orderIds: string[], courierName?: CourierName) => void;
  updateCourierStatus: (orderId: string, courierStatus: CourierStatus) => void;
  updateOrderTrackingDetails: (
    orderId: string,
    payload: {
      courier?: CourierName;
      trackingCode?: string;
      consignmentId?: string;
      courierStatus?: CourierStatus;
      courierNote?: string;
    }
  ) => void;
  acceptReturnOrder: (orderId: string, remark?: string) => void;
  markOrderReturnedWithRemark: (
    orderId: string,
    remark: string,
    addToStockNow?: boolean
  ) => void;
  softDeleteOrders: (orderIds: string[], reason?: string) => boolean;
  restoreDeletedOrders: (deletedIds: string[]) => boolean;
  permanentlyDeleteFromRecycleBin: (deletedIds: string[]) => boolean;
  // Pre-orders
  addPreOrder: (preOrder: Omit<PreOrder, 'id' | 'createdAt' | 'status'>) => void;
  updatePreOrderStatus: (id: string, status: PreOrder['status']) => void;
  convertPreOrderToOrder: (id: string) => void;
  // Products / Catalog & Stock In/Out
  addProduct: (product: Omit<PortalProduct, 'id'>) => void;
  updateProduct: (product: PortalProduct) => void;
  deleteProduct: (id: string) => void;
  clearAllProducts: () => boolean;
  zeroStockAndClearEntries: (clearProductsToo?: boolean) => boolean;
  updateProductProfitCost: (productId: string, costPriceBDT: number) => void;
  toggleRestockList: (productId: string) => void;
  recordStockMovement: (payload: {
    productId: string;
    type: StockMovementType;
    quantity: number;
    remark: string;
    orderNumber?: string;
  }) => boolean;
  addCategory: (cat: Omit<CategoryRecord, 'id'>) => void;
  deleteCategory: (id: string) => void;
  addProductType: (pt: Omit<ProductType, 'id'>) => void;
  updateProductType: (pt: ProductType) => void;
  updateProductTypeLabels: (labels: PortalState['productTypeLabels']) => void;
  addBrand: (brand: Omit<BrandRecord, 'id'>) => void;
  // Couriers & Delivery
  updateCourier: (courier: CourierIntegration) => void;
  setDefaultCourier: (courierId: CourierName) => void;
  addOrUpdateDeliveryMethod: (method: DeliveryMethod) => void;
  deleteDeliveryMethod: (id: string) => void;
  // Moderators & Operator Permission
  addModerator: (mod: Omit<Moderator, 'id' | 'repliesToday' | 'openChats' | 'avgReplyMinutes' | 'hourlyActivity'>) => void;
  updateModerator: (mod: Moderator) => void;
  deleteModerator: (modId: string) => void;
  setActiveOperator: (modId: string) => void;
  // SMS
  buySmsCredits: (credits: number, priceLabel: string, paymentDetail?: string) => void;
  // Landing Pages
  addLandingPage: (page: Omit<LandingPage, 'id' | 'updatedAt' | 'views' | 'ordersCount'>) => LandingPage;
  updateLandingPage: (page: LandingPage) => void;
  duplicateLandingPage: (id: string) => LandingPage | null;
  deleteLandingPage: (id: string) => void;
  incrementLandingPageView: (id: string) => void;
  // Settings, Tracking Logs & Inbox
  updateWebsiteSettings: (settings: WebsiteSettings) => void;
  updateTrackingSettings: (settings: TrackingSettings) => void;
  updateShopSettings: (settings: ShopSettings, silent?: boolean) => void;
  logTrackingEvent: (log: Omit<TrackingEventLog, 'id' | 'createdAt'>) => void;
  clearTrackingLogs: () => void;
  recordVisitorSession: (session: Omit<VisitorSessionRecord, 'id' | 'createdAt'>) => void;
  sendInboxReply: (convId: string, text: string) => void;
  // Supply & Fabric Ledger
  addSupplyRecord: (record: Omit<SupplyRecord, 'id' | 'createdAt' | 'updatedAt'>) => SupplyRecord;
  updateSupplyRecord: (record: SupplyRecord) => void;
  deleteSupplyRecord: (id: string) => void;
  // Supply Payment Ledger
  addSupplyPaymentRecord: (
    record: Omit<SupplyPaymentRecord, 'id' | 'createdAt' | 'updatedAt'>
  ) => SupplyPaymentRecord;
  updateSupplyPaymentRecord: (record: SupplyPaymentRecord) => void;
  deleteSupplyPaymentRecord: (id: string) => void;
  // Billing & Invoices
  addBillingInvoice: (
    payload: Omit<BillingInvoiceRecord, 'id'> & { id?: string }
  ) => BillingInvoiceRecord;
  deleteBillingInvoice: (id: string) => boolean;
  clearAllBillingInvoices: () => boolean;
  resetDemoData: () => void;
}

const PortalContext = createContext<PortalContextValue | null>(null);

export const PortalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PortalState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PortalState>;
        if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.orders)) {
          return normalizePortalState(parsed, INITIAL_PORTAL_STATE);
        }
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_PORTAL_STATE;
  });

  const [toast, setToast] = useState<string | null>(null);
  const stateRef = useRef<PortalState>(state);
  stateRef.current = state;

  useEffect(() => {
    try {
      const sanitizedState: PortalState = {
        ...state,
        couriers: state.couriers.map((c) => ({
          ...c,
          secretKey: c.secretKey ? '••••••••••••' : '',
        })),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitizedState));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  const clearToast = useCallback(() => setToast(null), []);

  const createOrder = useCallback((payload: CreateOrderPayload): PortalOrder => {
    const subtotalBDT = payload.items.reduce((s, i) => s + i.unitPriceBDT * i.quantity, 0);
    const discountBDT = payload.discountBDT ?? 0;
    const codAmountBDT =
      payload.codAmountBDT !== undefined
        ? payload.codAmountBDT
        : Math.max(0, subtotalBDT - discountBDT + payload.deliveryChargeBDT);
    const loc = detectLocationFromAddress(payload.address);

    const currentSnap = stateRef.current;
    const orderNumber = getNextAsInvoiceNumber([
      ...currentSnap.orders.map((o) => o.orderNumber),
      ...(currentSnap.deletedOrders || []).map((d) => d.order.orderNumber),
      ...(currentSnap.billingInvoices || []).map((inv) => inv.id),
    ]);

    const orderCfg = currentSnap.shopSettings.orderSettings;
    const autoHoldEnabled =
      orderCfg.autoFraudAlert && (orderCfg.autoHoldRiskyCustomer ?? true);
    const autoHoldBelowPct = orderCfg.autoHoldBelowPct ?? 50;
    const signalGradeB = orderCfg.signalGradeB ?? true;

    const trust = evaluateCustomerTrustFromOrders(currentSnap.orders, payload.customerPhone, {
      explicitRateOverride: payload.customerSuccessRateOverride,
      autoHoldBelowPct,
      autoHoldEnabled,
      signalGradeB,
    });

    const isGradeCRisk = trust.gradeInfo.grade === 'C';
    const isGradeBModerate = trust.gradeInfo.grade === 'B';
    const autoHeld = isGradeCRisk && autoHoldEnabled;

    const shouldConfirm =
      !autoHeld &&
      !isGradeCRisk &&
      !isGradeBModerate &&
      (payload.autoConfirm || orderCfg.autoConfirmWebsite);
    const nowIso = new Date().toISOString();

    const resolvedStatus: OrderStatus = autoHeld
      ? 'hold'
      : shouldConfirm
      ? 'confirmed'
      : 'placed';

    const createdOrder: PortalOrder = {
      id: `ord-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      orderNumber,
      createdAt: nowIso,
      confirmedAt: shouldConfirm ? nowIso : undefined,
      entryMode: payload.entryMode,
      orderType: payload.orderType || 'retail',
      companyName: payload.companyName?.trim() || undefined,
      source: payload.source,
      utmSource: payload.utmSource,
      utmMedium: payload.utmMedium,
      utmCampaign: payload.utmCampaign,
      utmContent: payload.utmContent,
      utmTerm: payload.utmTerm,
      landingPageId: payload.landingPageId,
      landingPageSlug: payload.landingPageSlug,
      customerName: payload.customerName.trim() || 'Guest Customer',
      customerPhone: payload.customerPhone.trim(),
      address: payload.address.trim(),
      division: loc.division,
      district: payload.district?.trim() || loc.district,
      thana: payload.thana?.trim() || loc.thana,
      deliveryZoneName: payload.deliveryZoneName,
      deliveryChargeBDT: payload.deliveryChargeBDT,
      discountBDT,
      subtotalBDT,
      codAmountBDT,
      status: resolvedStatus,
      courierStatus: 'not_booked',
      moderatorId: payload.moderatorId || currentSnap.moderators[0]?.id || 'mod-hridoy',
      courierNote: payload.courierNote,
      items: payload.items,
      stockDeducted: true,
      customerSuccessRate: trust.successRate,
      customerPriorOrders: trust.priorOrdersCount,
      riskLevel: trust.gradeInfo.riskLevel,
      customerGrade: trust.gradeInfo.grade,
      holdReason: autoHeld
        ? `Auto-Hold (Grade C · Risk/Fraud): ডেলিভারি রেশিও ${trust.successRate}% (≤ ${autoHoldBelowPct}%)`
        : undefined,
      riskSignal: autoHeld
        ? `Grade C · Risk/Fraud (${trust.successRate}%) — কনফার্ম না করে ডেলিভারি দেওয়া যাবে না`
        : isGradeCRisk
        ? `Grade C · Risk/Fraud (${trust.successRate}%) — কুরিয়ারের আগে কল করে কনফার্ম করুন`
        : isGradeBModerate && signalGradeB
        ? `Signal (Grade B): ডেলিভারি রেশিও ${trust.successRate}% — কল করে কনফার্ম করুন`
        : undefined,
      riskVerified: trust.gradeInfo.grade === 'A',
    };

    stateRef.current = {
      ...currentSnap,
      orders: [createdOrder, ...currentSnap.orders],
    };

    setState((prev) => {
      // Order payload prepared synchronously above; update stock, SMS & landing stats against latest state
      const orderForState = createdOrder;

      // Decrement product stocks & record exact auto stock-out movement per SKU
      const invoiceMovements: StockMovement[] = [];
      const nextProducts = prev.products.map((p) => {
        const orderedQty = payload.items
          .filter((item) => item.productId === p.id)
          .reduce((s, i) => s + i.quantity, 0);
        if (orderedQty > 0) {
          const previousStock = p.stock;
          const nextStock = Math.max(0, previousStock - orderedQty);
          invoiceMovements.push({
            id: `sm-inv-${Date.now()}-${p.id}-${Math.floor(Math.random() * 1000)}`,
            productId: p.id,
            productName: p.name,
            sku: p.sku,
            type: 'out',
            reason: 'invoice',
            quantity: orderedQty,
            previousStock,
            newStock: nextStock,
            orderNumber: orderForState.orderNumber,
            remark: `Auto stock-out · Invoice #${orderForState.orderNumber} (${orderForState.customerName})`,
            createdAt: nowIso,
          });
          return { ...p, stock: nextStock, inStock: nextStock > 0 };
        }
        return p;
      });

      // Optionally deduct 1 SMS credit if onPlaced is enabled
      let nextSmsBalance = prev.smsBalance;
      let nextSmsLogs = prev.smsLogs;
      if (prev.shopSettings.smsNotifications.onPlaced && prev.smsBalance > 0) {
        nextSmsBalance = prev.smsBalance - 1;
        nextSmsLogs = [
          {
            id: `sms-${Date.now()}`,
            phone: orderForState.customerPhone,
            event: 'Order Placed',
            message: `Dear ${orderForState.customerName}, thank you for your AS LUXURY COLLECTION order #${orderForState.orderNumber} (COD ৳${orderForState.codAmountBDT.toLocaleString()}).`,
            creditsUsed: 1,
            status: 'sent',
            createdAt: nowIso,
          },
          ...prev.smsLogs,
        ];
      }

      // Increment landing page order count if coming from landing page
      const nextLandingPages =
        payload.entryMode === 'landing_page'
          ? prev.landingPages.map((lp) => {
              const matched = payload.landingPageId
                ? lp.id === payload.landingPageId
                : payload.items.some((it) => it.productId === lp.productId);
              return matched ? { ...lp, ordersCount: lp.ordersCount + 1 } : lp;
            })
          : prev.landingPages;

      return {
        ...prev,
        orders: [orderForState, ...prev.orders],
        billingInvoices: syncOrderIntoBillingInvoices(
          prev.billingInvoices || [],
          orderForState
        ),
        products: nextProducts,
        stockMovements: [...invoiceMovements, ...(prev.stockMovements || [])],
        smsBalance: nextSmsBalance,
        smsLogs: nextSmsLogs,
        landingPages: nextLandingPages,
      };
    });

    if (createdOrder?.status === 'hold') {
      showToast(
        `⚠️ Order #${orderNumber} Auto-Held (Grade C · ${createdOrder.customerSuccessRate}% Risk/Fraud). Verify & Confirm before delivery!`
      );
    } else if (createdOrder?.customerGrade === 'B') {
      showToast(
        `🔔 Order #${orderNumber} flagged (Grade B · ${createdOrder.customerSuccessRate}%). Call & confirm before courier dispatch.`
      );
    } else {
      showToast(`Invoice #${orderNumber} created & stock deducted automatically.`);
    }
    return createdOrder;
  }, [showToast]);

  const updateOrderStatus = useCallback((orderId: string, status: OrderStatus, reason?: string) => {
    let blockedReason = '';
    setState((prev) => {
      const nowIso = new Date().toISOString();
      const operatorName =
        prev.moderators.find((m) => m.id === prev.activeOperatorId)?.name ||
        prev.moderators[0]?.name ||
        'Moderator';
      let smsBalance = prev.smsBalance;
      const newSmsLogs = [...prev.smsLogs];

      const orders = prev.orders.map((o) => {
        if (o.id !== orderId) return o;
        if (
          status === 'sent' &&
          isOrderDeliveryBlocked(
            o,
            prev.shopSettings.orderSettings.requireConfirmBeforeDelivery ?? true
          )
        ) {
          blockedReason = `#${o.orderNumber}`;
          return o;
        }
        if (status === 'confirmed' && o.status !== 'confirmed' && prev.shopSettings.smsNotifications.onConfirmed && smsBalance > 0) {
          smsBalance -= 1;
          newSmsLogs.unshift({
            id: `sms-${Date.now()}-${o.orderNumber}`,
            phone: o.customerPhone,
            event: 'Order Confirmed',
            message: `Dear ${o.customerName}, your AS LUXURY COLLECTION order #${o.orderNumber} is confirmed for dispatch.`,
            creditsUsed: 1,
            status: 'sent',
            createdAt: nowIso,
          });
        }
        return {
          ...o,
          status,
          confirmedAt: status === 'confirmed' ? o.confirmedAt || nowIso : o.confirmedAt,
          cancelledAt: status === 'cancelled' ? nowIso : o.cancelledAt,
          cancelOrReturnReason: reason || o.cancelOrReturnReason,
          riskVerified: status === 'confirmed' ? true : o.riskVerified,
          verifiedAt: status === 'confirmed' ? o.verifiedAt || nowIso : o.verifiedAt,
          verifiedBy: status === 'confirmed' ? o.verifiedBy || operatorName : o.verifiedBy,
          holdReason: status === 'confirmed' ? undefined : o.holdReason,
        };
      });

      return {
        ...prev,
        orders,
        billingInvoices: syncManyOrdersIntoBillingInvoices(
          prev.billingInvoices || [],
          orders
        ),
        smsBalance,
        smsLogs: newSmsLogs,
      };
    });
    if (blockedReason) {
      showToast(`⚠️ Order ${blockedReason} Hold/Risk অবস্থায় আছে! ডেলিভারির আগে Verify & Confirm করুন।`);
    } else {
      showToast(`Order status updated to ${status}.`);
    }
  }, [showToast]);

  const verifyAndConfirmOrder = useCallback(
    (orderId: string, verificationNote?: string) => {
      let confirmedOrderNo = '';
      setState((prev) => {
        const nowIso = new Date().toISOString();
        const operatorName =
          prev.moderators.find((m) => m.id === prev.activeOperatorId)?.name ||
          prev.moderators[0]?.name ||
          'Moderator';
        let smsBalance = prev.smsBalance;
        const newSmsLogs = [...prev.smsLogs];

        const orders = prev.orders.map((o) => {
          if (o.id !== orderId) return o;
          confirmedOrderNo = o.orderNumber;
          if (
            o.status !== 'confirmed' &&
            prev.shopSettings.smsNotifications.onConfirmed &&
            smsBalance > 0
          ) {
            smsBalance -= 1;
            newSmsLogs.unshift({
              id: `sms-${Date.now()}-${o.orderNumber}`,
              phone: o.customerPhone,
              event: 'Order Confirmed',
              message: `Dear ${o.customerName}, your AS LUXURY COLLECTION order #${o.orderNumber} is verified & confirmed for dispatch.`,
              creditsUsed: 1,
              status: 'sent',
              createdAt: nowIso,
            });
          }
          const cleanNote = verificationNote?.trim();
          return {
            ...o,
            status: 'confirmed' as OrderStatus,
            confirmedAt: nowIso,
            riskVerified: true,
            verifiedAt: nowIso,
            verifiedBy: operatorName,
            holdReason: undefined,
            courierNote: cleanNote
              ? `${o.courierNote ? `${o.courierNote} · ` : ''}Verified: ${cleanNote}`
              : o.courierNote,
          };
        });

        return {
          ...prev,
          orders,
          billingInvoices: syncManyOrdersIntoBillingInvoices(
            prev.billingInvoices || [],
            orders
          ),
          smsBalance,
          smsLogs: newSmsLogs,
        };
      });
      if (confirmedOrderNo) {
        showToast(
          `✓ Order #${confirmedOrderNo} Verified & Confirmed — এখন Courier-এ পাঠানো যাবে।`
        );
      }
    },
    [showToast]
  );

  const bulkConfirmOrders = useCallback((orderIds: string[]) => {
    setState((prev) => {
      const nowIso = new Date().toISOString();
      const operatorName =
        prev.moderators.find((m) => m.id === prev.activeOperatorId)?.name ||
        prev.moderators[0]?.name ||
        'Moderator';
      let smsBalance = prev.smsBalance;
      const smsLogs = [...prev.smsLogs];
      const orders = prev.orders.map((o) => {
        if (!orderIds.includes(o.id)) return o;
        if (o.status !== 'confirmed' && prev.shopSettings.smsNotifications.onConfirmed && smsBalance > 0) {
          smsBalance -= 1;
          smsLogs.unshift({
            id: `sms-${Date.now()}-${o.orderNumber}`,
            phone: o.customerPhone,
            event: 'Order Confirmed',
            message: `Dear ${o.customerName}, your AS LUXURY COLLECTION order #${o.orderNumber} is confirmed.`,
            creditsUsed: 1,
            status: 'sent',
            createdAt: nowIso,
          });
        }
        return {
          ...o,
          status: 'confirmed' as OrderStatus,
          confirmedAt: o.confirmedAt || nowIso,
          riskVerified: true,
          verifiedAt: o.verifiedAt || nowIso,
          verifiedBy: o.verifiedBy || operatorName,
          holdReason: undefined,
        };
      });
      return {
        ...prev,
        orders,
        billingInvoices: syncManyOrdersIntoBillingInvoices(
          prev.billingInvoices || [],
          orders
        ),
        smsBalance,
        smsLogs,
      };
    });
    showToast(`${orderIds.length} order(s) verified & confirmed.`);
  }, [showToast]);

  const sendOrdersToCourier = useCallback((orderIds: string[], courierName?: CourierName) => {
    let resolvedCourier: CourierName = courierName || 'Steadfast';
    let targetOrders: PortalOrder[] = [];
    let blockedCount = 0;

    setState((prev) => {
      const defaultCourier =
        courierName || prev.couriers.find((c) => c.isDefault)?.id || 'Steadfast';
      resolvedCourier = defaultCourier;
      const requireConfirm =
        prev.shopSettings.orderSettings.requireConfirmBeforeDelivery ?? true;
      const nowIso = new Date().toISOString();
      const prefixMap: Record<CourierName, string> = {
        Steadfast: 'SF',
        Pathao: 'PT',
        CarryBee: 'CB',
        REDX: 'RX',
        Paperfly: 'PF',
      };
      const prefix = prefixMap[defaultCourier];
      const requested = prev.orders.filter((o) => orderIds.includes(o.id));
      targetOrders = requested.filter(
        (o) => !isOrderDeliveryBlocked(o, requireConfirm)
      );
      blockedCount = requested.length - targetOrders.length;
      if (targetOrders.length === 0) {
        return prev;
      }
      const allowedIds = new Set(targetOrders.map((o) => o.id));
      const orders = prev.orders.map((o) => {
        if (!allowedIds.has(o.id)) return o;
        const code = `${prefix}-${Math.floor(1000000 + Math.random() * 8999999)}`;
        return {
          ...o,
          status: 'sent' as OrderStatus,
          courier: defaultCourier,
          courierStatus: 'in_review' as CourierStatus,
          trackingCode: o.trackingCode || code,
          consignmentId: o.consignmentId || `${prefix}-${Math.floor(10000 + Math.random() * 89999)}`,
          sentAt: o.sentAt || nowIso,
          confirmedAt: o.confirmedAt || nowIso,
        };
      });
      return {
        ...prev,
        orders,
        billingInvoices: syncManyOrdersIntoBillingInvoices(
          prev.billingInvoices || [],
          orders
        ),
      };
    });

    if (targetOrders.length === 0 && blockedCount > 0) {
      showToast(
        `⚠️ Hold / Risk অর্ডার আগে Verify & Confirm না করে ডেলিভারিতে পাঠানো যাবে না!`
      );
      return;
    }

    if (resolvedCourier === 'Pathao' && targetOrders.length > 0) {
      const pathaoCfg = state.couriers.find((c) => c.id === 'Pathao');
      fetch('/api/couriers/pathao/status')
        .then((r) => r.json())
        .then((status: { connected?: boolean }) => {
          if (!status?.connected) {
            showToast(
              `${targetOrders.length} parcel(s) queued for Pathao (${pathaoCfg?.pickupStore || 'Default Store'} · ${pathaoCfg?.defaultDeliveryType === 12 ? 'Express 12h' : 'Normal 48h'}).`
            );
            return null;
          }
          return fetch('/api/couriers/pathao/book', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              deliveryType: pathaoCfg?.defaultDeliveryType || 48,
              itemType: pathaoCfg?.defaultItemType || 2,
              defaultWeightKg: pathaoCfg?.defaultWeightKg || 0.5,
              orders: targetOrders.map((o) => ({
                orderId: o.id,
                orderNumber: o.orderNumber,
                recipientName: o.customerName,
                recipientPhone: o.customerPhone,
                recipientAddress: o.address,
                codAmountBDT: o.codAmountBDT,
                itemQuantity: o.items.reduce((s, it) => s + it.quantity, 0),
                itemDescription: o.items.map((it) => it.productName).join(', '),
                specialInstruction: o.courierNote || pathaoCfg?.defaultNote || '',
              })),
            }),
          }).then((r) => r.json());
        })
        .then(
          (
            bookRes: {
              ok?: boolean;
              error?: string;
              results?: Array<{ orderId: string; ok: boolean; consignmentId?: string; error?: string }>;
            } | null
          ) => {
            if (!bookRes) return;
            if (bookRes.ok && Array.isArray(bookRes.results)) {
              const bookedMap = new Map<string, string>();
              bookRes.results.forEach((item) => {
                if (item.ok && item.consignmentId) {
                  bookedMap.set(item.orderId, item.consignmentId);
                }
              });
              if (bookedMap.size > 0) {
                setState((prev) => ({
                  ...prev,
                  orders: prev.orders.map((o) => {
                    const realId = bookedMap.get(o.id);
                    return realId ? { ...o, consignmentId: realId, trackingCode: realId } : o;
                  }),
                }));
                showToast(`Pathao API: Booked ${bookedMap.size} parcel(s) live!`);
              } else {
                const firstErr = bookRes.results.find((r) => r.error)?.error;
                showToast(firstErr ? `Pathao API note: ${firstErr}` : 'Pathao booking completed.');
              }
            } else if (bookRes.error) {
              showToast(`Pathao API: ${bookRes.error}`);
            }
          }
        )
        .catch(() => {
          showToast(`${orderIds.length} parcel(s) booked & sent to courier.`);
        });
      return;
    }

    if (blockedCount > 0) {
      showToast(
        `${targetOrders.length} parcel(s) booked. (${blockedCount} Hold/Risk order skipped until Verify & Confirm.)`
      );
    } else {
      showToast(`${targetOrders.length} parcel(s) booked & sent to courier.`);
    }
  }, [showToast]);

  const updateCourierStatus = useCallback((orderId: string, courierStatus: CourierStatus) => {
    setState((prev) => {
      const nowIso = new Date().toISOString();
      let smsBalance = prev.smsBalance;
      const smsLogs = [...prev.smsLogs];

      const orders = prev.orders.map((o) => {
        if (o.id !== orderId) return o;
        let nextOrderStatus: OrderStatus = o.status;
        if (courierStatus === 'delivered') {
          nextOrderStatus = 'received';
          if (prev.shopSettings.smsNotifications.onDelivered && smsBalance > 0) {
            smsBalance -= 1;
            smsLogs.unshift({
              id: `sms-${Date.now()}-${o.orderNumber}`,
              phone: o.customerPhone,
              event: 'Delivered',
              message: `Thank you ${o.customerName}! Your AS LUXURY COLLECTION order #${o.orderNumber} was delivered.`,
              creditsUsed: 1,
              status: 'sent',
              createdAt: nowIso,
            });
          }
        } else if (courierStatus === 'cancelled') {
          nextOrderStatus = 'return';
        }
        return { ...o, courierStatus, status: nextOrderStatus };
      });
      return {
        ...prev,
        orders,
        billingInvoices: syncManyOrdersIntoBillingInvoices(
          prev.billingInvoices || [],
          orders
        ),
        smsBalance,
        smsLogs,
      };
    });
    showToast(`Courier parcel status updated.`);
  }, [showToast]);

  const updateOrderTrackingDetails = useCallback(
    (
      orderId: string,
      payload: {
        courier?: CourierName;
        trackingCode?: string;
        consignmentId?: string;
        courierStatus?: CourierStatus;
        courierNote?: string;
      }
    ) => {
      setState((prev) => {
        const nowIso = new Date().toISOString();
        let smsBalance = prev.smsBalance;
        const smsLogs = [...prev.smsLogs];

        const orders = prev.orders.map((o) => {
          if (o.id !== orderId) return o;
          const nextCourierStatus = payload.courierStatus ?? o.courierStatus;
          const nextCourier = payload.courier ?? o.courier;
          const cleanTracking =
            payload.trackingCode !== undefined ? payload.trackingCode.trim() : o.trackingCode;
          const cleanConsignment =
            payload.consignmentId !== undefined ? payload.consignmentId.trim() : o.consignmentId;
          const cleanNote =
            payload.courierNote !== undefined ? payload.courierNote.trim() : o.courierNote;

          let nextOrderStatus: OrderStatus = o.status;
          let sentAt = o.sentAt;
          let confirmedAt = o.confirmedAt;

          if (nextCourierStatus === 'delivered') {
            nextOrderStatus = 'received';
            if (!sentAt) sentAt = nowIso;
            if (!confirmedAt) confirmedAt = nowIso;
            if (
              o.courierStatus !== 'delivered' &&
              prev.shopSettings.smsNotifications.onDelivered &&
              smsBalance > 0
            ) {
              smsBalance -= 1;
              smsLogs.unshift({
                id: `sms-${Date.now()}-${o.orderNumber}`,
                phone: o.customerPhone,
                event: 'Delivered',
                message: `Thank you ${o.customerName}! Your AS LUXURY COLLECTION order #${o.orderNumber} was delivered.`,
                creditsUsed: 1,
                status: 'sent',
                createdAt: nowIso,
              });
            }
          } else if (nextCourierStatus === 'cancelled') {
            nextOrderStatus = 'return';
          } else if (
            nextCourierStatus !== 'not_booked' &&
            (o.status === 'placed' || o.status === 'confirmed' || o.status === 'hold' || o.status === 'waiting')
          ) {
            nextOrderStatus = 'sent';
            if (!sentAt) sentAt = nowIso;
            if (!confirmedAt) confirmedAt = nowIso;
          }

          return {
            ...o,
            courier: nextCourier,
            trackingCode: cleanTracking || undefined,
            consignmentId: cleanConsignment || undefined,
            courierStatus: nextCourierStatus,
            courierNote: cleanNote || undefined,
            status: nextOrderStatus,
            sentAt,
            confirmedAt,
          };
        });
        return {
          ...prev,
          orders,
          billingInvoices: syncManyOrdersIntoBillingInvoices(
            prev.billingInvoices || [],
            orders
          ),
          smsBalance,
          smsLogs,
        };
      });
      showToast('Order tracking & product location details updated.');
    },
    [showToast]
  );

  const acceptReturnOrder = useCallback((orderId: string, remark?: string) => {
    let appliedOrderNo = '';
    setState((prev) => {
      const target = prev.orders.find((o) => o.id === orderId);
      if (!target || target.returnAccepted) return prev;
      appliedOrderNo = target.orderNumber;
      const nowIso = new Date().toISOString();
      const cleanRemark = (
        remark ||
        target.returnRemark ||
        target.cancelOrReturnReason ||
        'Return parcel verified & restocked'
      ).trim();

      const returnMovements: StockMovement[] = [];
      const nextProducts = prev.products.map((p) => {
        const returnedQty = target.items
          .filter((i) => i.productId === p.id)
          .reduce((s, i) => s + i.quantity, 0);
        if (returnedQty > 0) {
          const previousStock = p.stock;
          const newStock = previousStock + returnedQty;
          returnMovements.push({
            id: `sm-ret-${Date.now()}-${p.id}-${Math.floor(Math.random() * 1000)}`,
            productId: p.id,
            productName: p.name,
            sku: p.sku,
            type: 'in',
            reason: 'return',
            quantity: returnedQty,
            previousStock,
            newStock,
            orderNumber: target.orderNumber,
            remark: cleanRemark,
            createdAt: nowIso,
          });
          return { ...p, stock: newStock, inStock: true };
        }
        return p;
      });
      const nextOrders = prev.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              returnAccepted: true,
              returnRemark: cleanRemark,
              returnAcceptedAt: nowIso,
              cancelOrReturnReason: cleanRemark,
              status: 'return' as OrderStatus,
            }
          : o
      );
      return {
        ...prev,
        products: nextProducts,
        orders: nextOrders,
        billingInvoices: syncManyOrdersIntoBillingInvoices(
          prev.billingInvoices || [],
          nextOrders
        ),
        stockMovements: [...returnMovements, ...(prev.stockMovements || [])],
      };
    });
    if (appliedOrderNo) {
      showToast(`Return #${appliedOrderNo} accepted with remark & exact quantity added back to stock.`);
    }
  }, [showToast]);

  const markOrderReturnedWithRemark = useCallback(
    (orderId: string, remark: string, addToStockNow = true) => {
      const cleanRemark = remark.trim() || 'Customer return received';
      let updatedNo = '';
      setState((prev) => {
        const target = prev.orders.find((o) => o.id === orderId);
        if (!target) return prev;
        updatedNo = target.orderNumber;
        const nowIso = new Date().toISOString();
        const shouldRestock = addToStockNow && !target.returnAccepted;
        const returnMovements: StockMovement[] = [];

        const nextProducts = shouldRestock
          ? prev.products.map((p) => {
              const returnedQty = target.items
                .filter((i) => i.productId === p.id)
                .reduce((s, i) => s + i.quantity, 0);
              if (returnedQty > 0) {
                const previousStock = p.stock;
                const newStock = previousStock + returnedQty;
                returnMovements.push({
                  id: `sm-ret-${Date.now()}-${p.id}-${Math.floor(Math.random() * 1000)}`,
                  productId: p.id,
                  productName: p.name,
                  sku: p.sku,
                  type: 'in',
                  reason: 'return',
                  quantity: returnedQty,
                  previousStock,
                  newStock,
                  orderNumber: target.orderNumber,
                  remark: cleanRemark,
                  createdAt: nowIso,
                });
                return { ...p, stock: newStock, inStock: true };
              }
              return p;
            })
          : prev.products;

        const nextOrders = prev.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: 'return' as OrderStatus,
                cancelOrReturnReason: cleanRemark,
                returnRemark: cleanRemark,
                returnAccepted: o.returnAccepted || shouldRestock,
                returnAcceptedAt:
                  o.returnAcceptedAt || (shouldRestock ? nowIso : undefined),
              }
            : o
        );

        return {
          ...prev,
          products: nextProducts,
          orders: nextOrders,
          billingInvoices: syncManyOrdersIntoBillingInvoices(
            prev.billingInvoices || [],
            nextOrders
          ),
          stockMovements: [...returnMovements, ...(prev.stockMovements || [])],
        };
      });
      if (updatedNo) {
        showToast(
          addToStockNow
            ? `Order #${updatedNo} marked Return & restocked with remark.`
            : `Order #${updatedNo} queued in Return Orders awaiting restock check-in.`
        );
      }
    },
    [showToast]
  );

  const softDeleteOrders = useCallback(
    (orderIds: string[], reason?: string): boolean => {
      if (orderIds.length === 0) return false;
      let blocked = false;
      let movedCount = 0;

      setState((prev) => {
        const op =
          prev.moderators.find((m) => m.id === prev.activeOperatorId) ||
          prev.moderators[0];
        if (!op || op.role !== 'Lead Moderator') {
          blocked = true;
          return prev;
        }
        const idSet = new Set(orderIds);
        const targets = prev.orders.filter((o) => idSet.has(o.id));
        if (targets.length === 0) return prev;
        movedCount = targets.length;
        const nowIso = new Date().toISOString();
        const archived: DeletedOrderRecord[] = targets.map((order) => ({
          id: `del-${order.id}-${Date.now()}`,
          order,
          deletedAt: nowIso,
          deletedBy: op.name,
          deletedByRole: 'Admin (Lead Moderator)',
          deleteReason: reason?.trim() || 'Deleted by Admin',
        }));
        return {
          ...prev,
          orders: prev.orders.filter((o) => !idSet.has(o.id)),
          deletedOrders: [...archived, ...(prev.deletedOrders || [])],
          billingInvoices: removeOrdersFromBillingInvoices(
            prev.billingInvoices || [],
            targets
          ),
        };
      });

      if (blocked) {
        showToast('⛔ শুধুমাত্র Admin অর্ডার ডিলিট করতে পারবেন — অন্য কোনো Staff ডিলিট করতে পারবেন না।');
        return false;
      }
      if (movedCount > 0) {
        showToast(`${movedCount}টি অর্ডার ডিলিট করে Recycle Bin-এ রাখা হয়েছে।`);
      }
      return true;
    },
    [showToast]
  );

  const restoreDeletedOrders = useCallback(
    (deletedIds: string[]): boolean => {
      if (deletedIds.length === 0) return false;
      let blocked = false;
      let restoredCount = 0;

      setState((prev) => {
        const op =
          prev.moderators.find((m) => m.id === prev.activeOperatorId) ||
          prev.moderators[0];
        if (!op || op.role !== 'Lead Moderator') {
          blocked = true;
          return prev;
        }
        const delSet = new Set(deletedIds);
        const currentBin = prev.deletedOrders || [];
        const toRestore = currentBin.filter((d) => delSet.has(d.id));
        if (toRestore.length === 0) return prev;
        restoredCount = toRestore.length;
        const existingOrderIds = new Set(prev.orders.map((o) => o.id));
        const restoredOrders = toRestore
          .map((d) => d.order)
          .filter((o) => !existingOrderIds.has(o.id));
        return {
          ...prev,
          orders: [...restoredOrders, ...prev.orders],
          deletedOrders: currentBin.filter((d) => !delSet.has(d.id)),
          billingInvoices: syncManyOrdersIntoBillingInvoices(
            prev.billingInvoices || [],
            restoredOrders
          ),
        };
      });

      if (blocked) {
        showToast('⛔ শুধুমাত্র Admin Recycle Bin থেকে অর্ডার Restore করতে পারবেন।');
        return false;
      }
      if (restoredCount > 0) {
        showToast(`${restoredCount}টি অর্ডার Recycle Bin থেকে সফলভাবে Restore হয়েছে।`);
      }
      return true;
    },
    [showToast]
  );

  const permanentlyDeleteFromRecycleBin = useCallback(
    (deletedIds: string[]): boolean => {
      if (deletedIds.length === 0) return false;
      let blocked = false;
      let removedCount = 0;

      setState((prev) => {
        const op =
          prev.moderators.find((m) => m.id === prev.activeOperatorId) ||
          prev.moderators[0];
        if (!op || op.role !== 'Lead Moderator') {
          blocked = true;
          return prev;
        }
        const delSet = new Set(deletedIds);
        const currentBin = prev.deletedOrders || [];
        removedCount = currentBin.filter((d) => delSet.has(d.id)).length;
        return {
          ...prev,
          deletedOrders: currentBin.filter((d) => !delSet.has(d.id)),
        };
      });

      if (blocked) {
        showToast('⛔ শুধুমাত্র Admin Recycle Bin থেকে স্থায়ীভাবে ডিলিট করতে পারবেন।');
        return false;
      }
      if (removedCount > 0) {
        showToast(`${removedCount}টি অর্ডার Recycle Bin থেকে স্থায়ীভাবে মুছে ফেলা হয়েছে।`);
      }
      return true;
    },
    [showToast]
  );

  const recordStockMovement = useCallback(
    (payload: {
      productId: string;
      type: StockMovementType;
      quantity: number;
      remark: string;
      orderNumber?: string;
    }): boolean => {
      const qty = Math.floor(Number(payload.quantity) || 0);
      if (qty <= 0) {
        showToast('Quantity must be at least 1.');
        return false;
      }
      const product = state.products.find((p) => p.id === payload.productId);
      if (!product) {
        showToast('Selected product not found.');
        return false;
      }
      if (payload.type === 'out' && qty > product.stock) {
        showToast(`Cannot stock out ${qty} pcs — only ${product.stock} pcs available.`);
        return false;
      }

      const nowIso = new Date().toISOString();
      const previousStock = product.stock;
      const newStock =
        payload.type === 'in' ? previousStock + qty : Math.max(0, previousStock - qty);
      const cleanRemark =
        payload.remark.trim() ||
        (payload.type === 'in' ? 'Manual Stock In entry' : 'Manual Stock Out entry');

      const movement: StockMovement = {
        id: `sm-man-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        type: payload.type,
        reason: payload.type === 'in' ? 'manual_in' : 'manual_out',
        quantity: qty,
        previousStock,
        newStock,
        orderNumber: payload.orderNumber?.trim() || undefined,
        remark: cleanRemark,
        createdAt: nowIso,
      };

      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === product.id ? { ...p, stock: newStock, inStock: newStock > 0 } : p
        ),
        stockMovements: [movement, ...(prev.stockMovements || [])],
      }));

      showToast(
        `Stock ${payload.type === 'in' ? 'IN' : 'OUT'}: ${product.name} (${qty} pcs) → Balance ${newStock} pcs.`
      );
      return true;
    },
    [state.products, showToast]
  );

  const addPreOrder = useCallback((preOrder: Omit<PreOrder, 'id' | 'createdAt' | 'status'>) => {
    setState((prev) => ({
      ...prev,
      preOrders: [
        {
          ...preOrder,
          id: `pre-${Date.now()}`,
          createdAt: new Date().toISOString(),
          status: 'pending',
        },
        ...prev.preOrders,
      ],
    }));
    showToast(`Pre-order saved.`);
  }, [showToast]);

  const updatePreOrderStatus = useCallback((id: string, status: PreOrder['status']) => {
    setState((prev) => ({
      ...prev,
      preOrders: prev.preOrders.map((p) => (p.id === id ? { ...p, status } : p)),
    }));
  }, []);

  const convertPreOrderToOrder = useCallback((id: string) => {
    const pre = state.preOrders.find((p) => p.id === id);
    if (!pre || pre.status === 'converted') return;
    const matchedProduct =
      state.products.find((p) => p.id === pre.linkedProductId) || state.products[0];
    const unitPrice = pre.priceToldBDT || matchedProduct?.priceBDT || 0;
    const created = createOrder({
      customerName: pre.customerName,
      customerPhone: pre.customerPhone,
      address: pre.address || 'Dhaka, Bangladesh',
      deliveryZoneName: 'Inside Dhaka',
      deliveryChargeBDT: 80,
      source: 'Phone call',
      entryMode: 'manual',
      courierNote: pre.note,
      items: [
        {
          productId: matchedProduct?.id || pre.linkedProductId || 'custom',
          productName: pre.productTitle,
          variant: matchedProduct?.variants?.[0] || 'Standard',
          quantity: pre.quantity,
          unitPriceBDT: unitPrice,
          image: matchedProduct?.image || '',
        },
      ],
    });
    setState((prev) => ({
      ...prev,
      preOrders: prev.preOrders.map((p) =>
        p.id === id
          ? { ...p, status: 'converted', convertedOrderNumber: created.orderNumber }
          : p
      ),
    }));
    showToast(`Pre-order converted to Order #${created.orderNumber}.`);
  }, [state.preOrders, state.products, createOrder, showToast]);

  const addProduct = useCallback((product: Omit<PortalProduct, 'id'>) => {
    setState((prev) => ({
      ...prev,
      products: [
        { ...product, id: `prod-${Date.now()}` },
        ...prev.products,
      ],
    }));
    showToast(`Product "${product.name}" added to catalog.`);
  }, [showToast]);

  const updateProduct = useCallback((product: PortalProduct) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === product.id ? product : p)),
    }));
    showToast(`Product "${product.name}" updated.`);
  }, [showToast]);

  const deleteProduct = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== id),
      restockListIds: prev.restockListIds.filter((rid) => rid !== id),
    }));
    showToast(`Product removed from catalog.`);
  }, [showToast]);

  const clearAllProducts = useCallback((): boolean => {
    let blocked = false;
    setState((prev) => {
      const op =
        prev.moderators.find((m) => m.id === prev.activeOperatorId) || prev.moderators[0];
      if (!op || op.role !== 'Lead Moderator') {
        blocked = true;
        return prev;
      }
      return {
        ...prev,
        products: [],
        restockListIds: [],
      };
    });
    if (blocked) {
      showToast('⛔ শুধুমাত্র Admin সম্পূর্ণ Product Catalog ক্লিয়ার করতে পারবেন।');
      return false;
    }
    showToast('সকল ডেমো প্রোডাক্ট রিমুভ করা হয়েছে। এখন আপনার আসল প্রোডাক্ট এন্ট্রি করুন।');
    return true;
  }, [showToast]);

  const zeroStockAndClearEntries = useCallback(
    (clearProductsToo = false): boolean => {
      let blocked = false;
      setState((prev) => {
        const op =
          prev.moderators.find((m) => m.id === prev.activeOperatorId) || prev.moderators[0];
        if (!op || op.role !== 'Lead Moderator') {
          blocked = true;
          return prev;
        }
        return {
          ...prev,
          freshEntryZeroCleanedV1: true,
          billingCleanedV1: true,
          products: clearProductsToo
            ? []
            : prev.products.map((p) => ({ ...p, stock: 0, inStock: false })),
          orders: [],
          deletedOrders: [],
          billingInvoices: [],
          preOrders: [],
          restockListIds: [],
          stockMovements: [],
          supplyRecords: [],
          supplyPaymentRecords: [],
          inbox: [],
          smsLogs: [],
          trackingLogs: [],
          visitorSessions: [],
          landingPages: prev.landingPages.map((lp) => ({
            ...lp,
            views: 0,
            ordersCount: 0,
          })),
          trackingSettings: {
            ...prev.trackingSettings,
            adSpendByCampaign: {},
          },
          moderators: prev.moderators.map((m) => ({
            ...m,
            repliesToday: 0,
            openChats: 0,
            avgReplyMinutes: 0,
            hourlyActivity: Array(24).fill(0),
          })),
        };
      });
      if (blocked) {
        showToast('⛔ শুধুমাত্র Admin স্টক জিরো ও এন্ট্রি ডাটা ক্লিয়ার করতে পারবেন।');
        return false;
      }
      showToast(
        clearProductsToo
          ? 'সব প্রোডাক্ট, স্টক, লেজার ও এন্ট্রি ডাটা ক্লিয়ার করা হয়েছে।'
          : 'স্টক, Stock In/Out Ledger এবং সব এন্ট্রি ডাটা জিরো/রিমুভ করা হয়েছে।'
      );
      return true;
    },
    [showToast]
  );

  const updateProductProfitCost = useCallback((productId: string, costPriceBDT: number) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === productId ? { ...p, costPriceBDT } : p)),
    }));
    showToast(`Cost price updated to ৳${costPriceBDT.toLocaleString()}.`);
  }, [showToast]);

  const toggleRestockList = useCallback((productId: string) => {
    setState((prev) => {
      const exists = prev.restockListIds.includes(productId);
      return {
        ...prev,
        restockListIds: exists
          ? prev.restockListIds.filter((id) => id !== productId)
          : [...prev.restockListIds, productId],
      };
    });
    showToast(`Restock list updated.`);
  }, [showToast]);

  const addCategory = useCallback((cat: Omit<CategoryRecord, 'id'>) => {
    setState((prev) => ({
      ...prev,
      categories: [...prev.categories, { ...cat, id: `cat-${Date.now()}` }],
    }));
    showToast(`Category "${cat.name}" created.`);
  }, [showToast]);

  const deleteCategory = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== id),
    }));
    showToast(`Category deleted.`);
  }, [showToast]);

  const addProductType = useCallback((pt: Omit<ProductType, 'id'>) => {
    setState((prev) => ({
      ...prev,
      productTypes: [...prev.productTypes, { ...pt, id: `pt-${Date.now()}` }],
    }));
    showToast(`Product type "${pt.name}" added.`);
  }, [showToast]);

  const updateProductType = useCallback((pt: ProductType) => {
    setState((prev) => ({
      ...prev,
      productTypes: prev.productTypes.map((item) => (item.id === pt.id ? pt : item)),
    }));
    showToast(`Product type "${pt.name}" saved.`);
  }, [showToast]);

  const updateProductTypeLabels = useCallback((labels: PortalState['productTypeLabels']) => {
    setState((prev) => ({ ...prev, productTypeLabels: labels }));
    showToast(`Storefront labels updated.`);
  }, [showToast]);

  const addBrand = useCallback((brand: Omit<BrandRecord, 'id'>) => {
    setState((prev) => ({
      ...prev,
      brands: [...prev.brands, { ...brand, id: `b-${Date.now()}` }],
    }));
    showToast(`Brand "${brand.name}" added.`);
  }, [showToast]);

  const updateCourier = useCallback((courier: CourierIntegration) => {
    setState((prev) => ({
      ...prev,
      couriers: prev.couriers.map((c) => (c.id === courier.id ? courier : c)),
    }));
    showToast(`${courier.id} integration settings saved.`);
  }, [showToast]);

  const setDefaultCourier = useCallback((courierId: CourierName) => {
    setState((prev) => ({
      ...prev,
      couriers: prev.couriers.map((c) => ({ ...c, isDefault: c.id === courierId })),
    }));
    showToast(`${courierId} set as default courier.`);
  }, [showToast]);

  const addOrUpdateDeliveryMethod = useCallback((method: DeliveryMethod) => {
    setState((prev) => {
      const exists = prev.deliveryMethods.some((m) => m.id === method.id);
      return {
        ...prev,
        deliveryMethods: exists
          ? prev.deliveryMethods.map((m) => (m.id === method.id ? method : m))
          : [...prev.deliveryMethods, method],
      };
    });
    showToast(`Delivery method "${method.name}" saved.`);
  }, [showToast]);

  const deleteDeliveryMethod = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      deliveryMethods: prev.deliveryMethods.filter((m) => m.id !== id),
    }));
    showToast(`Delivery method removed.`);
  }, [showToast]);

  const addModerator = useCallback(
    (mod: Omit<Moderator, 'id' | 'repliesToday' | 'openChats' | 'avgReplyMinutes' | 'hourlyActivity'>) => {
      setState((prev) => ({
        ...prev,
        moderators: [
          ...prev.moderators,
          {
            ...mod,
            id: `mod-${Date.now()}`,
            repliesToday: 0,
            openChats: 0,
            avgReplyMinutes: 2.0,
            hourlyActivity: new Array(24).fill(0),
          },
        ],
      }));
      showToast(`Moderator ${mod.name} added to team.`);
    },
    [showToast]
  );

  const updateModerator = useCallback((mod: Moderator) => {
    setState((prev) => ({
      ...prev,
      moderators: prev.moderators.map((m) => (m.id === mod.id ? mod : m)),
    }));
    showToast(`Moderator ${mod.name} updated.`);
  }, [showToast]);

  const deleteModerator = useCallback((modId: string) => {
    setState((prev) => {
      if (prev.moderators.length <= 1) {
        return prev;
      }
      return {
        ...prev,
        moderators: prev.moderators.filter((m) => m.id !== modId),
      };
    });
    showToast(`Moderator removed from team.`);
  }, [showToast]);

  const setActiveOperator = useCallback((modId: string) => {
    setState((prev) => ({ ...prev, activeOperatorId: modId }));
  }, []);

  const buySmsCredits = useCallback(
    (credits: number, priceLabel: string, paymentDetail?: string) => {
      setState((prev) => ({
        ...prev,
        smsBalance: prev.smsBalance + credits,
        smsTotalBought: prev.smsTotalBought + credits,
      }));
      showToast(
        paymentDetail
          ? `Payment confirmed (${paymentDetail})! +${credits} SMS credits (${priceLabel}) added.`
          : `Purchased +${credits} SMS credits (${priceLabel}).`
      );
    },
    [showToast]
  );

  const addLandingPage = useCallback(
    (page: Omit<LandingPage, 'id' | 'updatedAt' | 'views' | 'ordersCount'>): LandingPage => {
      const created = normalizeLandingPage({
        ...page,
        id: `lp-${Date.now()}`,
        updatedAt: 'Updated just now',
        views: 1,
        ordersCount: 0,
      });
      setState((prev) => ({
        ...prev,
        landingPages: [created, ...prev.landingPages],
      }));
      showToast(`Landing page "/${page.slug}" created.`);
      return created;
    },
    [showToast]
  );

  const updateLandingPage = useCallback((page: LandingPage) => {
    const normalized = normalizeLandingPage({
      ...page,
      updatedAt: 'Updated just now',
    });
    setState((prev) => ({
      ...prev,
      landingPages: prev.landingPages.map((p) => (p.id === normalized.id ? normalized : p)),
    }));
    showToast(`Landing page "/${normalized.slug}" saved.`);
  }, [showToast]);

  const duplicateLandingPage = useCallback(
    (id: string): LandingPage | null => {
      const target = state.landingPages.find((p) => p.id === id);
      if (!target) return null;
      const copySlug = `${target.slug}-copy-${Math.floor(10 + Math.random() * 89)}`;
      const cloned = normalizeLandingPage({
        ...target,
        id: `lp-${Date.now()}`,
        slug: copySlug,
        headline: `${target.headline} (Copy)`,
        status: 'draft',
        views: 0,
        ordersCount: 0,
        updatedAt: 'Duplicated just now',
      });
      setState((prev) => ({
        ...prev,
        landingPages: [cloned, ...prev.landingPages],
      }));
      showToast(`Duplicated "${target.slug}" as draft "/${copySlug}".`);
      return cloned;
    },
    [state.landingPages, showToast]
  );

  const deleteLandingPage = useCallback(
    (id: string) => {
      const target = state.landingPages.find((p) => p.id === id);
      setState((prev) => ({
        ...prev,
        landingPages: prev.landingPages.filter((p) => p.id !== id),
      }));
      showToast(target ? `Landing page "/${target.slug}" deleted.` : 'Landing page deleted.');
    },
    [state.landingPages, showToast]
  );

  const incrementLandingPageView = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      landingPages: prev.landingPages.map((lp) =>
        lp.id === id ? { ...lp, views: lp.views + 1 } : lp
      ),
    }));
  }, []);

  const updateWebsiteSettings = useCallback((websiteSettings: WebsiteSettings) => {
    setState((prev) => ({ ...prev, websiteSettings }));
    showToast(`Website customization published.`);
  }, [showToast]);

  const updateTrackingSettings = useCallback((trackingSettings: TrackingSettings) => {
    setState((prev) => ({ ...prev, trackingSettings }));
    showToast(`Tracking pixels & consent configuration saved.`);
  }, [showToast]);

  const updateShopSettings = useCallback(
    (shopSettings: ShopSettings, silent = false) => {
      setState((prev) => {
        // Keep legacy summary fields synced seamlessly
        const nextSocial = { ...shopSettings.socialLinks };
        if (shopSettings.socialLinksList) {
          const findUrl = (plat: string) =>
            shopSettings.socialLinksList?.find((x) => x.platform === plat && x.enabled)?.url;
          nextSocial.facebook = findUrl('Facebook Page') || nextSocial.facebook;
          nextSocial.instagram = findUrl('Instagram') || nextSocial.instagram;
          nextSocial.tiktok = findUrl('TikTok') || nextSocial.tiktok;
          nextSocial.youtube = findUrl('YouTube') || nextSocial.youtube;
          nextSocial.whatsapp =
            shopSettings.socialWidgets?.floatingWhatsappNumber ||
            findUrl('WhatsApp Business') ||
            nextSocial.whatsapp;
        }
        const primaryDom = shopSettings.customDomains?.find((d) => d.isPrimary);
        return {
          ...prev,
          shopSettings: {
            ...shopSettings,
            socialLinks: nextSocial,
            domain: primaryDom ? primaryDom.domain : shopSettings.domain,
            domainVerified: primaryDom
              ? primaryDom.verificationStatus === 'verified' && primaryDom.sslStatus === 'active'
              : shopSettings.domainVerified,
          },
        };
      });
      if (!silent) {
        showToast(`Website & shop settings saved.`);
      }
    },
    [showToast]
  );

  const logTrackingEvent = useCallback((log: Omit<TrackingEventLog, 'id' | 'createdAt'>) => {
    const entry: TrackingEventLog = {
      ...log,
      id: `trk-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      trackingLogs: [entry, ...(prev.trackingLogs || [])].slice(0, 250),
    }));
  }, []);

  const clearTrackingLogs = useCallback(() => {
    setState((prev) => ({ ...prev, trackingLogs: [] }));
    showToast('Tracking event logs cleared.');
  }, [showToast]);

  const recordVisitorSession = useCallback(
    (session: Omit<VisitorSessionRecord, 'id' | 'createdAt'>) => {
      const entry: VisitorSessionRecord = {
        ...session,
        id: `vs-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        visitorSessions: [entry, ...(prev.visitorSessions || [])].slice(0, 500),
      }));
    },
    []
  );

  const sendInboxReply = useCallback((convId: string, text: string) => {
    if (!text.trim()) return;
    setState((prev) => ({
      ...prev,
      inbox: prev.inbox.map((conv) =>
        conv.id === convId
          ? {
              ...conv,
              unread: false,
              messages: [
                ...conv.messages,
                {
                  id: `msg-${Date.now()}`,
                  sender: 'agent',
                  text: text.trim(),
                  time: 'Just now',
                },
              ],
            }
          : conv
      ),
    }));
  }, []);

  const addSupplyRecord = useCallback(
    (payload: Omit<SupplyRecord, 'id' | 'createdAt' | 'updatedAt'>): SupplyRecord => {
      const now = new Date().toISOString();
      const created: SupplyRecord = {
        ...payload,
        id: `sup-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        supplyRecords: [created, ...(prev.supplyRecords || [])],
      }));
      showToast(`নতুন সাপ্লাই এন্ট্রি সংরক্ষণ হয়েছে (${created.supplierName})।`);
      return created;
    },
    [showToast]
  );

  const updateSupplyRecord = useCallback(
    (record: SupplyRecord) => {
      const updated: SupplyRecord = {
        ...record,
        updatedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        supplyRecords: (prev.supplyRecords || []).map((item) =>
          item.id === record.id ? updated : item
        ),
      }));
      showToast(`সাপ্লাই হিসাব আপডেট হয়েছে (${record.supplierName})।`);
    },
    [showToast]
  );

  const deleteSupplyRecord = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        supplyRecords: (prev.supplyRecords || []).filter((item) => item.id !== id),
      }));
      showToast('কাপড় সাপ্লাই এন্ট্রি ডিলিট করা হয়েছে।');
    },
    [showToast]
  );

  const addSupplyPaymentRecord = useCallback(
    (
      payload: Omit<SupplyPaymentRecord, 'id' | 'createdAt' | 'updatedAt'>
    ): SupplyPaymentRecord => {
      const now = new Date().toISOString();
      const created: SupplyPaymentRecord = {
        ...payload,
        id: `spay-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        supplyPaymentRecords: [created, ...(prev.supplyPaymentRecords || [])],
      }));
      showToast(`সাপ্লাই পেমেন্ট এন্ট্রি সেভ হয়েছে (${created.supplierName})।`);
      return created;
    },
    [showToast]
  );

  const updateSupplyPaymentRecord = useCallback(
    (record: SupplyPaymentRecord) => {
      const updated: SupplyPaymentRecord = {
        ...record,
        updatedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        supplyPaymentRecords: (prev.supplyPaymentRecords || []).map((item) =>
          item.id === record.id ? updated : item
        ),
      }));
      showToast(`সাপ্লাই পেমেন্ট হিসাব আপডেট হয়েছে (${record.supplierName})।`);
    },
    [showToast]
  );

  const deleteSupplyPaymentRecord = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        supplyPaymentRecords: (prev.supplyPaymentRecords || []).filter((item) => item.id !== id),
      }));
      showToast('সাপ্লাই পেমেন্ট এন্ট্রি ডিলিট করা হয়েছে।');
    },
    [showToast]
  );

  const addBillingInvoice = useCallback(
    (payload: Omit<BillingInvoiceRecord, 'id'> & { id?: string }): BillingInvoiceRecord => {
      const currentSnap = stateRef.current;
      const existingIds = [
        ...(currentSnap.billingInvoices || []).map((inv) => inv.id),
        ...currentSnap.orders.map((o) => o.orderNumber),
        ...(currentSnap.deletedOrders || []).map((d) => d.order.orderNumber),
      ];
      const nextId = payload.id?.trim() || getNextAsInvoiceNumber(existingIds);
      const created: BillingInvoiceRecord = {
        invoiceType: 'subscription',
        ...payload,
        id: nextId,
      };
      stateRef.current = {
        ...currentSnap,
        billingInvoices: [created, ...(currentSnap.billingInvoices || [])],
      };
      setState((prev) => ({
        ...prev,
        billingInvoices: [created, ...(prev.billingInvoices || [])],
      }));
      showToast(`Billing invoice #${created.id} created.`);
      return created;
    },
    [showToast]
  );

  const deleteBillingInvoice = useCallback(
    (id: string): boolean => {
      let blocked = false;
      setState((prev) => {
        const op =
          prev.moderators.find((m) => m.id === prev.activeOperatorId) || prev.moderators[0];
        if (!op || op.role !== 'Lead Moderator') {
          blocked = true;
          return prev;
        }
        return {
          ...prev,
          billingInvoices: (prev.billingInvoices || []).filter((inv) => inv.id !== id),
        };
      });
      if (blocked) {
        showToast('⛔ শুধুমাত্র Admin Billing Invoice ডিলিট করতে পারবেন।');
        return false;
      }
      showToast(`Billing invoice #${id} deleted.`);
      return true;
    },
    [showToast]
  );

  const clearAllBillingInvoices = useCallback((): boolean => {
    let blocked = false;
    setState((prev) => {
      const op =
        prev.moderators.find((m) => m.id === prev.activeOperatorId) || prev.moderators[0];
      if (!op || op.role !== 'Lead Moderator') {
        blocked = true;
        return prev;
      }
      return {
        ...prev,
        billingInvoices: [],
      };
    });
    if (blocked) {
      showToast('⛔ শুধুমাত্র Admin সব Billing Invoice ডিলিট করতে পারবেন।');
      return false;
    }
    showToast('সব Billing Invoice ডিলিট করা হয়েছে। নতুন নম্বর AS-001 থেকে শুরু হবে।');
    return true;
  }, [showToast]);

  const resetDemoData = useCallback(() => {
    setState(INITIAL_PORTAL_STATE);
    localStorage.removeItem(STORAGE_KEY);
    showToast(`Demo workspace reset to initial AS LUXURY COLLECTION dataset.`);
  }, [showToast]);

  return (
    <PortalContext.Provider
      value={{
        state,
        toast,
        clearToast,
        showToast,
        createOrder,
        updateOrderStatus,
        verifyAndConfirmOrder,
        bulkConfirmOrders,
        sendOrdersToCourier,
        updateCourierStatus,
        updateOrderTrackingDetails,
        acceptReturnOrder,
        markOrderReturnedWithRemark,
        softDeleteOrders,
        restoreDeletedOrders,
        permanentlyDeleteFromRecycleBin,
        addPreOrder,
        updatePreOrderStatus,
        convertPreOrderToOrder,
        addProduct,
        updateProduct,
        deleteProduct,
        clearAllProducts,
        zeroStockAndClearEntries,
        updateProductProfitCost,
        toggleRestockList,
        recordStockMovement,
        addCategory,
        deleteCategory,
        addProductType,
        updateProductType,
        updateProductTypeLabels,
        addBrand,
        updateCourier,
        setDefaultCourier,
        addOrUpdateDeliveryMethod,
        deleteDeliveryMethod,
        addModerator,
        updateModerator,
        deleteModerator,
        setActiveOperator,
        buySmsCredits,
        addLandingPage,
        updateLandingPage,
        duplicateLandingPage,
        deleteLandingPage,
        incrementLandingPageView,
        updateWebsiteSettings,
        updateTrackingSettings,
        updateShopSettings,
        logTrackingEvent,
        clearTrackingLogs,
        recordVisitorSession,
        sendInboxReply,
        addSupplyRecord,
        updateSupplyRecord,
        deleteSupplyRecord,
        addSupplyPaymentRecord,
        updateSupplyPaymentRecord,
        deleteSupplyPaymentRecord,
        addBillingInvoice,
        deleteBillingInvoice,
        clearAllBillingInvoices,
        resetDemoData,
      }}
    >
      {children}
    </PortalContext.Provider>
  );
};

export function usePortalStore(): PortalContextValue {
  const ctx = useContext(PortalContext);
  if (!ctx) throw new Error('usePortalStore must be used inside PortalProvider');
  return ctx;
}
