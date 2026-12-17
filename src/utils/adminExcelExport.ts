import * as XLSX from 'xlsx';
import { PortalState } from '../portal/types';
import { classifyCustomerGrade, formatOrderCourierRatio } from './customerRisk';

export interface AdminExcelSummary {
  ordersCount: number;
  productsCount: number;
  customersCount: number;
  preOrdersCount: number;
  staffCount: number;
  totalRevenueBDT: number;
  filename: string;
  sheetNames: string[];
}

export interface BuiltAdminWorkbook {
  workbook: XLSX.WorkBook;
  filename: string;
  base64Xlsx: string;
  summary: AdminExcelSummary;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function buildAdminAllDocumentsWorkbook(state: PortalState): BuiltAdminWorkbook {
  const wb = XLSX.utils.book_new();
  const today = new Date().toISOString().slice(0, 10);
  const generatedAt = new Date().toLocaleString('en-GB', { hour12: true });
  const holdCutoff = state.shopSettings.orderSettings.autoHoldBelowPct ?? 50;

  const activeOrders = state.orders.filter(
    (o) => o.status !== 'cancelled' && o.status !== 'incomplete'
  );
  const totalRevenueBDT = activeOrders.reduce((s, o) => s + o.codAmountBDT, 0);
  const deliveredOrders = state.orders.filter(
    (o) => o.status === 'received' || o.courierStatus === 'delivered'
  ).length;
  const confirmedOrders = state.orders.filter((o) => o.status === 'confirmed').length;
  const holdOrders = state.orders.filter((o) => o.status === 'hold').length;
  const returnedOrders = state.orders.filter(
    (o) => o.status === 'return' || o.status === 'cancelled'
  ).length;
  const lowStockCount = state.products.filter((p) => p.stock <= 5).length;

  // Compute net profit across active orders
  const productCostMap = new Map<string, number>();
  state.products.forEach((p) => {
    productCostMap.set(p.id, p.costPriceBDT || Math.round(p.priceBDT * 0.6));
  });
  let totalCostBDT = 0;
  activeOrders.forEach((o) => {
    o.items.forEach((it) => {
      totalCostBDT += (productCostMap.get(it.productId) ?? Math.round(it.unitPriceBDT * 0.6)) * it.quantity;
    });
  });
  const totalDeliveryBDT = activeOrders.reduce((s, o) => s + (o.deliveryChargeBDT || 0), 0);
  const netProfitBDT = totalRevenueBDT - totalCostBDT - totalDeliveryBDT;

  // 1. Executive Summary Sheet
  const summaryRows = [
    ['AS LUXURY — ADMIN PANEL ALL DOCUMENTS REPORT', ''],
    ['Generated Date & Time', generatedAt],
    ['Shop Name', state.shopSettings.shopName],
    ['Domain', state.shopSettings.domain],
    ['Support Phone', state.shopSettings.supportPhone],
    ['Support Email', state.shopSettings.supportEmail],
    ['Plan & Status', `${state.shopSettings.planName} (${state.shopSettings.subscriptionStatus})`],
    ['', ''],
    ['KEY METRICS', 'VALUE'],
    ['Total Orders', state.orders.length],
    ['Active Orders (Non-Cancelled)', activeOrders.length],
    ['Delivered Orders', deliveredOrders],
    ['Confirmed Orders', confirmedOrders],
    ['Auto-Held / Risk Hold Orders', holdOrders],
    ['Returned / Cancelled Orders', returnedOrders],
    ['Total Gross Revenue (BDT)', totalRevenueBDT],
    ['Estimated Product Cost (BDT)', totalCostBDT],
    ['Delivery Charges (BDT)', totalDeliveryBDT],
    ['Estimated Net Profit (BDT)', netProfitBDT],
    ['Total Products', state.products.length],
    ['Low Stock Products (<= 5 pcs)', lowStockCount],
    ['Pre-Orders Queue', state.preOrders.length],
    ['Staff & Moderators', state.moderators.length],
    ['SMS Credits Balance', state.smsBalance],
    ['Default Courier', state.couriers.find((c) => c.isDefault)?.id || 'Steadfast'],
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 36 }, { wch: 38 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Executive Summary');

  // 2. Orders Sheet
  const ordersSheetData = state.orders.map((o) => {
    const ratio = formatOrderCourierRatio(state.orders, o);
    const grade = classifyCustomerGrade(o.customerSuccessRate, holdCutoff);
    return {
      'Order Number': `#${o.orderNumber}`,
      'Order Date': new Date(o.createdAt).toLocaleString('en-GB', { hour12: true }),
      'Entry Mode': o.entryMode,
      Source: o.source,
      'Order Type': o.orderType === 'wholesale' ? 'Wholesale' : 'Retail',
      'Customer Name': o.customerName,
      Phone: o.customerPhone,
      Address: o.address,
      Division: o.division,
      District: o.district || '',
      Thana: o.thana || '',
      Items: o.items.map((it) => `${it.productName} (${it.variant}) x${it.quantity}`).join('; '),
      'Total Qty': o.items.reduce((s, it) => s + it.quantity, 0),
      'Subtotal (BDT)': o.subtotalBDT,
      'Delivery Charge (BDT)': o.deliveryChargeBDT,
      'Discount (BDT)': o.discountBDT,
      'COD Total (BDT)': o.codAmountBDT,
      'Order Status': o.status,
      Courier: o.courier,
      'Courier Status': o.courierStatus,
      'Tracking / Consignment': o.consignmentId || o.trackingCode || '',
      'Courier Ratio': ratio.isNew ? 'New' : ratio.fractionLabel,
      'Success %': `${o.customerSuccessRate}%`,
      'Trust Grade': grade.titleEn,
      'Verified By': o.verifiedBy || '',
      'Courier Note': o.courierNote || '',
    };
  });
  const wsOrders = XLSX.utils.json_to_sheet(
    ordersSheetData.length > 0 ? ordersSheetData : [{ Note: 'No orders recorded yet' }]
  );
  wsOrders['!cols'] = [
    { wch: 14 },
    { wch: 20 },
    { wch: 12 },
    { wch: 14 },
    { wch: 10 },
    { wch: 20 },
    { wch: 15 },
    { wch: 28 },
    { wch: 12 },
    { wch: 12 },
    { wch: 14 },
    { wch: 36 },
    { wch: 10 },
    { wch: 14 },
    { wch: 16 },
    { wch: 14 },
    { wch: 15 },
    { wch: 14 },
    { wch: 12 },
    { wch: 15 },
    { wch: 18 },
    { wch: 14 },
    { wch: 10 },
    { wch: 22 },
    { wch: 16 },
    { wch: 24 },
  ];
  XLSX.utils.book_append_sheet(wb, wsOrders, 'Orders');

  // 3. Products & Stock Sheet
  const prodStats = new Map<string, { sold: number; rev: number }>();
  activeOrders.forEach((o) => {
    o.items.forEach((it) => {
      const prev = prodStats.get(it.productId) || { sold: 0, rev: 0 };
      prev.sold += it.quantity;
      prev.rev += it.unitPriceBDT * it.quantity;
      prodStats.set(it.productId, prev);
    });
  });

  const productsSheetData = state.products.map((p) => {
    const st = prodStats.get(p.id) || { sold: 0, rev: 0 };
    const cost = p.costPriceBDT || Math.round(p.priceBDT * 0.6);
    return {
      SKU: p.sku,
      'Product Name': p.name,
      Category: p.category,
      'Selling Price (BDT)': p.priceBDT,
      'Buying Cost (BDT)': cost,
      'Profit Per Unit (BDT)': p.priceBDT - cost,
      'Current Stock': p.stock,
      'Low Stock Alert': p.stock <= 5 ? 'LOW STOCK' : 'OK',
      'Units Sold': st.sold,
      'Sales Revenue (BDT)': st.rev,
      Variants: p.variants.join(', '),
      Status: p.inStock && p.stock > 0 ? 'In Stock' : 'Out of Stock',
    };
  });
  const wsProducts = XLSX.utils.json_to_sheet(
    productsSheetData.length > 0 ? productsSheetData : [{ Note: 'No products found' }]
  );
  wsProducts['!cols'] = [
    { wch: 14 },
    { wch: 28 },
    { wch: 16 },
    { wch: 16 },
    { wch: 16 },
    { wch: 18 },
    { wch: 14 },
    { wch: 14 },
    { wch: 12 },
    { wch: 18 },
    { wch: 28 },
    { wch: 10 },
  ];
  XLSX.utils.book_append_sheet(wb, wsProducts, 'Products & Stock');

  // 4. Customers & Trust Ratio Sheet
  const custMap = new Map<
    string,
    {
      name: string;
      phone: string;
      address: string;
      division: string;
      district: string;
      totalOrders: number;
      delivered: number;
      returned: number;
      totalSpent: number;
      rate: number;
      lastDate: string;
    }
  >();
  state.orders.forEach((o) => {
    const key = o.customerPhone.replace(/\D/g, '') || o.customerPhone;
    const existing = custMap.get(key) || {
      name: o.customerName,
      phone: o.customerPhone,
      address: o.address,
      division: o.division,
      district: o.district || '',
      totalOrders: 0,
      delivered: 0,
      returned: 0,
      totalSpent: 0,
      rate: o.customerSuccessRate,
      lastDate: o.createdAt,
    };
    existing.totalOrders += 1;
    if (o.status === 'received' || o.courierStatus === 'delivered') {
      existing.delivered += 1;
    } else if (o.status === 'return' || o.status === 'cancelled') {
      existing.returned += 1;
    }
    if (o.status !== 'cancelled' && o.status !== 'incomplete') {
      existing.totalSpent += o.codAmountBDT;
    }
    if (new Date(o.createdAt) > new Date(existing.lastDate)) {
      existing.lastDate = o.createdAt;
    }
    custMap.set(key, existing);
  });

  const customersSheetData = Array.from(custMap.values()).map((c) => {
    const grade = classifyCustomerGrade(c.rate, holdCutoff);
    return {
      'Customer Name': c.name,
      Phone: c.phone,
      Address: c.address,
      Division: c.division,
      District: c.district,
      'Orders Count': c.totalOrders,
      Delivered: c.delivered,
      'Returned / Cancelled': c.returned,
      'Courier Ratio': c.totalOrders <= 1 && c.delivered === 0 && c.returned === 0 ? 'New' : `${c.totalOrders}/${c.delivered}`,
      'Success Rate %': `${c.rate}%`,
      'Customer Grade': grade.titleEn,
      'Total Spent (BDT)': c.totalSpent,
      'Last Order': new Date(c.lastDate).toLocaleDateString('en-GB'),
    };
  });
  const wsCustomers = XLSX.utils.json_to_sheet(
    customersSheetData.length > 0 ? customersSheetData : [{ Note: 'No customer records yet' }]
  );
  wsCustomers['!cols'] = [
    { wch: 22 },
    { wch: 15 },
    { wch: 28 },
    { wch: 14 },
    { wch: 14 },
    { wch: 13 },
    { wch: 11 },
    { wch: 18 },
    { wch: 14 },
    { wch: 14 },
    { wch: 22 },
    { wch: 16 },
    { wch: 14 },
  ];
  XLSX.utils.book_append_sheet(wb, wsCustomers, 'Customers & Risk');

  // 5. Pre-Orders Sheet
  const preOrdersSheetData = state.preOrders.map((po) => ({
    ID: po.id,
    'Customer Name': po.customerName,
    Phone: po.customerPhone,
    Address: po.address || '',
    Product: po.productTitle,
    Qty: po.quantity,
    'Price Quoted (BDT)': po.priceToldBDT || 0,
    'Follow-up Date': po.followUpDate,
    Status: po.status,
    Note: po.note || '',
  }));
  const wsPreOrders = XLSX.utils.json_to_sheet(
    preOrdersSheetData.length > 0 ? preOrdersSheetData : [{ Note: 'No pre-orders' }]
  );
  wsPreOrders['!cols'] = [
    { wch: 14 },
    { wch: 20 },
    { wch: 15 },
    { wch: 24 },
    { wch: 24 },
    { wch: 8 },
    { wch: 16 },
    { wch: 14 },
    { wch: 12 },
    { wch: 26 },
  ];
  XLSX.utils.book_append_sheet(wb, wsPreOrders, 'Pre-Orders');

  // 6. Staff & Permissions Sheet
  const staffSheetData = state.moderators.map((m) => ({
    Name: m.name,
    Role: m.role,
    Email: m.email,
    Phone: m.phone || '',
    Online: m.online ? 'Online' : 'Offline',
    'Replies Today': m.repliesToday,
    'Open Chats': m.openChats,
    'Avg Reply (min)': m.avgReplyMinutes,
    Orders: m.permissions.orders ? 'YES' : 'NO',
    Products: m.permissions.products ? 'YES' : 'NO',
    Analytics: m.permissions.analytics ? 'YES' : 'NO',
    Customers: m.permissions.customers ? 'YES' : 'NO',
    Website: m.permissions.website ? 'YES' : 'NO',
    Shop: m.permissions.shop ? 'YES' : 'NO',
    Inbox: m.permissions.inbox ? 'YES' : 'NO',
  }));
  const wsStaff = XLSX.utils.json_to_sheet(staffSheetData);
  wsStaff['!cols'] = [
    { wch: 20 },
    { wch: 16 },
    { wch: 24 },
    { wch: 15 },
    { wch: 10 },
    { wch: 13 },
    { wch: 12 },
    { wch: 14 },
    { wch: 9 },
    { wch: 10 },
    { wch: 10 },
    { wch: 11 },
    { wch: 9 },
    { wch: 8 },
    { wch: 8 },
  ];
  XLSX.utils.book_append_sheet(wb, wsStaff, 'Staff & Permissions');

  // 7. Couriers & SMS Logs Sheet
  const courierSheetData = state.couriers.map((c) => ({
    Courier: c.id,
    Connected: c.connected ? 'Yes' : 'No',
    Active: c.active ? 'Yes' : 'No',
    Default: c.isDefault ? 'DEFAULT' : '',
    Environment: c.environment || 'sandbox',
    'Pickup Store': c.pickupStore || '',
    'Store ID': c.storeId || '',
    'Delivery Type': c.defaultDeliveryType === 12 ? '12h Express' : '48h Normal',
    'Weight (kg)': c.defaultWeightKg || 0.5,
    'Settings Confirmed': c.settingsConfirmed ? 'Confirmed' : 'Pending',
    'Last Webhook': c.lastWebhookAgo,
  }));
  const wsCouriers = XLSX.utils.json_to_sheet(courierSheetData);
  wsCouriers['!cols'] = [
    { wch: 14 },
    { wch: 11 },
    { wch: 9 },
    { wch: 11 },
    { wch: 12 },
    { wch: 22 },
    { wch: 11 },
    { wch: 14 },
    { wch: 12 },
    { wch: 18 },
    { wch: 22 },
  ];
  XLSX.utils.book_append_sheet(wb, wsCouriers, 'Couriers & Setup');

  const filename = `AS-LUXURY-All-Documents-${today}.xlsx`;
  const arrayBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  const base64Xlsx = arrayBufferToBase64(arrayBuffer);

  return {
    workbook: wb,
    filename,
    base64Xlsx,
    summary: {
      ordersCount: state.orders.length,
      productsCount: state.products.length,
      customersCount: custMap.size,
      preOrdersCount: state.preOrders.length,
      staffCount: state.moderators.length,
      totalRevenueBDT,
      filename,
      sheetNames: wb.SheetNames,
    },
  };
}

export function downloadAdminAllDocumentsExcel(state: PortalState): AdminExcelSummary {
  const built = buildAdminAllDocumentsWorkbook(state);
  XLSX.writeFile(built.workbook, built.filename);
  return built.summary;
}
