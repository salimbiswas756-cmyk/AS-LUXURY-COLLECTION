import React, { useState } from 'react';
import {
  LayoutGrid,
  Mail,
  ShoppingCart,
  PlusCircle,
  ClipboardList,
  Clock,
  RotateCcw,
  FileSpreadsheet,
  SlidersHorizontal,
  ShoppingBag,
  BarChart3,
  TrendingUp,
  MapPin,
  Users,
  PieChart,
  Archive,
  Megaphone,
  Truck,
  UserCheck,
  CreditCard,
  MessageSquareText,
  Store,
  Wallet,
  Plug,
  BellRing,
  Globe,
  Palette,
  LayoutTemplate,
  Share2,
  FileText,
  Activity,
  Link2,
  UserCog,
  LifeBuoy,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  ExternalLink,
  Headphones,
  Bell,
  Moon,
  Sun,
  X,
  CheckCircle2,
  Menu,
  ShieldCheck,
  Lock,
  KeyRound,
  Database,
  Download,
  Send,
  Scissors,
  Trash2,
} from 'lucide-react';
import { Moderator, PortalPageId } from '../../portal/types';
import { usePortalStore } from '../../portal/usePortalStore';
import { downloadAdminAllDocumentsExcel } from '../../utils/adminExcelExport';
import { PWAInstallButton } from '../PWAInstallBanner';
import {
  DAILY_SCHEDULE_EVENT,
  DailyExcelSchedule,
  dismissGmailReminderForToday,
  getLocalTodayDateStr,
  isAutoDownloadDue,
  isGmailReminderDue,
  loadDailyExcelSchedule,
  recordDailyExcelRun,
} from '../../utils/dailyExcelSchedule';
import { GmailExcelConfirmModal } from './GmailExcelModal';

interface PortalLayoutProps {
  activePage: PortalPageId;
  onNavigate: (page: PortalPageId) => void;
  onVisitWebsite: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  children: React.ReactNode;
}

interface NavChild {
  id: PortalPageId;
  label: string;
  icon: React.ReactNode;
}

interface NavGroup {
  id: string;
  label: string;
  icon: React.ReactNode;
  pageId?: PortalPageId;
  children?: NavChild[];
  section?: 'main' | 'config';
  permissionKey?: keyof Moderator['permissions'];
}

const NAV_ITEMS: NavGroup[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: <LayoutGrid className="w-[18px] h-[18px]" />,
    pageId: 'dashboard',
    section: 'main',
  },
  {
    id: 'inbox',
    label: 'Inbox',
    icon: <Mail className="w-[18px] h-[18px]" />,
    pageId: 'inbox',
    section: 'main',
    permissionKey: 'inbox',
  },
  {
    id: 'manage-order',
    label: 'Manage Order',
    icon: <ShoppingCart className="w-[18px] h-[18px]" />,
    section: 'main',
    permissionKey: 'orders',
    children: [
      { id: 'create-order', label: 'Create Order', icon: <PlusCircle className="w-4 h-4" /> },
      { id: 'orders', label: 'Orders', icon: <ClipboardList className="w-4 h-4" /> },
      { id: 'pre-orders', label: 'Pre-orders', icon: <Clock className="w-4 h-4" /> },
      { id: 'return-orders', label: 'Return Orders', icon: <RotateCcw className="w-4 h-4" /> },
      { id: 'recycle-bin', label: 'Recycle Bin', icon: <Trash2 className="w-4 h-4" /> },
      { id: 'export-orders', label: 'Export Orders', icon: <FileSpreadsheet className="w-4 h-4" /> },
      { id: 'order-settings', label: 'Order Settings', icon: <SlidersHorizontal className="w-4 h-4" /> },
    ],
  },
  {
    id: 'manage-products',
    label: 'Manage Products',
    icon: <ShoppingBag className="w-[18px] h-[18px]" />,
    pageId: 'products',
    section: 'main',
    permissionKey: 'products',
  },
  {
    id: 'supply',
    label: 'Supply',
    icon: <Scissors className="w-[18px] h-[18px]" />,
    pageId: 'supply',
    section: 'main',
    permissionKey: 'products',
  },
  {
    id: 'analytics',
    label: 'Analytics & Report',
    icon: <BarChart3 className="w-[18px] h-[18px]" />,
    section: 'main',
    permissionKey: 'analytics',
    children: [
      { id: 'analytics-overview', label: 'Overview', icon: <LayoutGrid className="w-4 h-4" /> },
      { id: 'sales-report', label: 'Sales Report', icon: <FileText className="w-4 h-4" /> },
      { id: 'sales-trend', label: 'Sales Trend', icon: <TrendingUp className="w-4 h-4" /> },
      { id: 'area-map', label: 'Area Map', icon: <MapPin className="w-4 h-4" /> },
      { id: 'moderator-report', label: 'Moderator Report', icon: <Users className="w-4 h-4" /> },
      { id: 'product-report', label: 'Product Report', icon: <PieChart className="w-4 h-4" /> },
      { id: 'stock-report', label: 'Stock Report', icon: <Archive className="w-4 h-4" /> },
      { id: 'source-campaign', label: 'Source & Campaign', icon: <Megaphone className="w-4 h-4" /> },
      { id: 'courier-report', label: 'Courier Report', icon: <Truck className="w-4 h-4" /> },
      { id: 'customer-report', label: 'Customer Report', icon: <UserCheck className="w-4 h-4" /> },
    ],
  },
  {
    id: 'customers',
    label: 'Customers',
    icon: <Users className="w-[18px] h-[18px]" />,
    pageId: 'customers',
    section: 'main',
    permissionKey: 'customers',
  },
  {
    id: 'billing',
    label: 'Billing & Invoices',
    icon: <CreditCard className="w-[18px] h-[18px]" />,
    pageId: 'billing',
    section: 'config',
    permissionKey: 'shop',
  },
  {
    id: 'sms-credits',
    label: 'SMS Credits',
    icon: <MessageSquareText className="w-[18px] h-[18px]" />,
    pageId: 'sms-credits',
    section: 'config',
    permissionKey: 'shop',
  },
  {
    id: 'manage-shop',
    label: 'Manage Shop',
    icon: <Store className="w-[18px] h-[18px]" />,
    section: 'config',
    permissionKey: 'shop',
    children: [
      { id: 'shop-settings', label: 'Shop Settings', icon: <SlidersHorizontal className="w-4 h-4" /> },
      { id: 'delivery-charge', label: 'Delivery Charge', icon: <Wallet className="w-4 h-4" /> },
      { id: 'courier-integrations', label: 'Courier Integrations', icon: <Plug className="w-4 h-4" /> },
      { id: 'sms-notifications', label: 'SMS Notifications', icon: <BellRing className="w-4 h-4" /> },
    ],
  },
  {
    id: 'manage-website',
    label: 'Manage Website',
    icon: <Globe className="w-[18px] h-[18px]" />,
    section: 'config',
    permissionKey: 'website',
    children: [
      { id: 'website-customization', label: 'Website Customization', icon: <Palette className="w-4 h-4" /> },
      { id: 'landing-page', label: 'Landing Page', icon: <LayoutTemplate className="w-4 h-4" /> },
      { id: 'social-links', label: 'Social Links', icon: <Share2 className="w-4 h-4" /> },
      { id: 'website-policy', label: 'Website Policy', icon: <FileText className="w-4 h-4" /> },
      { id: 'tracking', label: 'Tracking', icon: <Activity className="w-4 h-4" /> },
      { id: 'shop-domain', label: 'Shop Domain', icon: <Link2 className="w-4 h-4" /> },
    ],
  },
  {
    id: 'moderators',
    label: 'Moderators',
    icon: <UserCog className="w-[18px] h-[18px]" />,
    pageId: 'moderators',
    section: 'config',
    permissionKey: 'shop',
  },
  {
    id: 'help-support',
    label: 'Help & Support',
    icon: <LifeBuoy className="w-[18px] h-[18px]" />,
    pageId: 'help-support',
    section: 'config',
  },
  {
    id: 'admin-panel',
    label: 'Admin Panel',
    icon: <ShieldCheck className="w-[18px] h-[18px]" />,
    section: 'config',
    children: [
      { id: 'admin-panel', label: 'Admin Settings', icon: <SlidersHorizontal className="w-4 h-4" /> },
      { id: 'admin-permissions', label: 'Permissions', icon: <KeyRound className="w-4 h-4" /> },
      { id: 'admin-staff', label: 'Staff Settings', icon: <UserCog className="w-4 h-4" /> },
      { id: 'admin-excel', label: 'Daily Excel & Gmail', icon: <FileSpreadsheet className="w-4 h-4" /> },
      { id: 'admin-system', label: 'Couriers & Backup', icon: <Database className="w-4 h-4" /> },
      { id: 'admin-recycle-bin', label: 'Recycle Bin', icon: <Trash2 className="w-4 h-4" /> },
    ],
  },
];

function getBreadcrumb(pageId: PortalPageId, shopName: string): { title: string; trail: string[] } {
  for (const item of NAV_ITEMS) {
    if (item.pageId === pageId) {
      const prefix = item.section === 'config' ? [shopName, 'Configuration'] : [shopName];
      return { title: item.label, trail: [...prefix, item.label] };
    }
    const child = item.children?.find((c) => c.id === pageId);
    if (child) {
      const prefix = item.section === 'config' ? [shopName, 'Configuration', item.label] : [shopName, item.label];
      return { title: child.label, trail: [...prefix, child.label] };
    }
  }
  return { title: 'Dashboard', trail: [shopName, 'Dashboard'] };
}

function getParentGroupId(pageId: PortalPageId): string | null {
  for (const item of NAV_ITEMS) {
    if (item.children?.some((c) => c.id === pageId)) return item.id;
  }
  return null;
}

export const PortalLayout: React.FC<PortalLayoutProps> = ({
  activePage,
  onNavigate,
  onVisitWebsite,
  darkMode,
  onToggleDarkMode,
  children,
}) => {
  const { state, toast, clearToast, setActiveOperator, showToast } = usePortalStore();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    'admin-panel': true,
    'manage-order': true,
    'manage-products': false,
    analytics: true,
    'manage-shop': false,
    'manage-website': false,
  });
  const [showNotifications, setShowNotifications] = useState(false);
  const [showWalkthrough, setShowWalkthrough] = useState(false);
  const [excelSchedule, setExcelSchedule] = useState<DailyExcelSchedule>(() =>
    loadDailyExcelSchedule()
  );
  const [showGmailConfirmModal, setShowGmailConfirmModal] = useState(false);
  const autoDownloadLockRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    const handleSync = () => setExcelSchedule(loadDailyExcelSchedule());
    window.addEventListener(DAILY_SCHEDULE_EVENT, handleSync);
    return () => window.removeEventListener(DAILY_SCHEDULE_EVENT, handleSync);
  }, []);

  React.useEffect(() => {
    const checkDailyAutomation = () => {
      const latest = loadDailyExcelSchedule();
      setExcelSchedule(latest);

      if (isAutoDownloadDue(latest)) {
        const todayKey = getLocalTodayDateStr();
        if (autoDownloadLockRef.current === todayKey) return;
        autoDownloadLockRef.current = todayKey;

        const summary = downloadAdminAllDocumentsExcel(state);
        const updated = recordDailyExcelRun({
          action: 'auto-download',
          filename: summary.filename,
          ordersCount: summary.ordersCount,
          totalRevenueBDT: summary.totalRevenueBDT,
        });
        setExcelSchedule(updated);
        showToast(`Daily AS LUXURY Excel downloaded automatically (${summary.filename})`);
      }
    };

    checkDailyAutomation();
    const timer = window.setInterval(checkDailyAutomation, 60000);
    return () => window.clearInterval(timer);
  }, [state, showToast]);

  const gmailReminderDue = isGmailReminderDue(excelSchedule);

  const activeOperator =
    state.moderators.find((m) => m.id === state.activeOperatorId) || state.moderators[0];
  const leadAdmin =
    state.moderators.find((m) => m.role === 'Lead Moderator') || state.moderators[0];

  const hasGroupAccess = (permKey?: keyof Moderator['permissions']): boolean => {
    if (!permKey || !activeOperator) return true;
    if (activeOperator.role === 'Lead Moderator') return true;
    return Boolean(activeOperator.permissions[permKey]);
  };

  const activeNavGroup = NAV_ITEMS.find(
    (item) =>
      item.pageId === activePage || item.children?.some((child) => child.id === activePage)
  );
  const isCurrentPageAuthorized = hasGroupAccess(activeNavGroup?.permissionKey);

  const unreadInboxCount = state.inbox.filter((m) => m.unread).length;
  const placedOrdersCount = state.orders.filter((o) => o.status === 'placed').length;
  const heldOrdersCount = state.orders.filter((o) => o.status === 'hold').length;
  const deletedOrdersCount = (state.deletedOrders || []).length;
  const totalNotifications = unreadInboxCount + (placedOrdersCount > 0 ? 1 : 0);
  const breadcrumb = getBreadcrumb(activePage, 'AS LUXURY');

  const toggleGroup = (groupId: string) => {
    setOpenGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const handleSelectPage = (pageId: PortalPageId) => {
    const parent = getParentGroupId(pageId);
    if (parent) {
      setOpenGroups((prev) => ({ ...prev, [parent]: true }));
    }
    onNavigate(pageId);
    setMobileOpen(false);
  };

  const renderNavSection = (section: 'main' | 'config') => {
    const items = NAV_ITEMS.filter((i) => i.section === section);
    return items.map((item) => {
      const hasChildren = Boolean(item.children?.length);
      const isDirectActive = item.pageId === activePage;
      const isGroupActive = Boolean(item.children?.some((c) => c.id === activePage));
      const isOpen = openGroups[item.id] || isGroupActive;
      const allowed = hasGroupAccess(item.permissionKey);

      return (
        <div key={item.id} className="mb-1">
          <button
            type="button"
            onClick={() => {
              if (!allowed) {
                showToast(
                  `Access restricted for ${activeOperator?.name || 'Staff'} (${activeOperator?.role}). Enable permission in Admin Panel.`
                );
                return;
              }
              if (item.pageId) {
                handleSelectPage(item.pageId);
              } else if (hasChildren) {
                if (sidebarCollapsed) setSidebarCollapsed(false);
                toggleGroup(item.id);
              }
            }}
            className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-[13.5px] font-medium transition-all cursor-pointer ${
              !allowed
                ? 'text-stone-500/70 opacity-60 hover:bg-white/[0.03]'
                : isDirectActive || isGroupActive
                ? 'bg-gradient-to-r from-[#EA580C] to-[#F97316] text-white shadow-sm shadow-orange-600/30'
                : 'text-stone-300 hover:bg-white/[0.07] hover:text-white'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="shrink-0">{item.icon}</span>
              {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              {!sidebarCollapsed && item.id === 'inbox' && unreadInboxCount > 0 && (
                <span className="ml-auto px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-orange-500/20 text-orange-300">
                  {unreadInboxCount}
                </span>
              )}
              {!sidebarCollapsed && item.id === 'admin-panel' && heldOrdersCount > 0 && (
                <span className="ml-auto px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-rose-500/25 text-rose-200 border border-rose-400/30">
                  {heldOrdersCount}
                </span>
              )}
            </div>
            {!sidebarCollapsed && !allowed && (
              <Lock className="w-3.5 h-3.5 shrink-0 text-stone-500" />
            )}
            {!sidebarCollapsed && allowed && hasChildren && (
              <ChevronDown
                className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
              />
            )}
          </button>

          {!sidebarCollapsed && allowed && hasChildren && isOpen && (
            <div className="mt-1 ml-2 pl-2 border-l border-white/10 space-y-0.5">
              {item.children!.map((child) => {
                const active = activePage === child.id;
                return (
                  <button
                    key={child.id}
                    type="button"
                    onClick={() => handleSelectPage(child.id)}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] transition-colors cursor-pointer ${
                      active
                        ? 'bg-orange-500/15 text-orange-300 font-semibold border border-orange-500/30'
                        : 'text-stone-400 hover:bg-white/[0.06] hover:text-stone-100'
                    }`}
                  >
                    <span className={active ? 'text-orange-400' : 'text-stone-500'}>
                      {child.icon}
                    </span>
                    <span className="truncate">{child.label}</span>
                    {(child.id === 'recycle-bin' || child.id === 'admin-recycle-bin') && deletedOrdersCount > 0 && (
                      <span className="ml-auto px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 tabular-nums">
                        {deletedOrdersCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      );
    });
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#111115] text-stone-200 border-r border-orange-500/20">
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
        <button
          type="button"
          onClick={() => handleSelectPage('dashboard')}
          className="flex items-center gap-2.5 min-w-0 cursor-pointer"
        >
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#EA580C] to-[#F97316] text-white flex items-center justify-center font-bold text-sm shadow-sm shadow-orange-600/30 shrink-0">
            AS
          </div>
          {!sidebarCollapsed && (
            <div className="text-left min-w-0">
              <p className="text-[13px] font-extrabold tracking-tight text-white truncate">
                AS LUXURY
              </p>
              <p className="text-[10px] font-semibold text-orange-400 truncate">Merchant Portal</p>
            </div>
          )}
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-stone-400 hover:bg-white/10"
          aria-label="Close sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Menu */}
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {renderNavSection('main')}

        {!sidebarCollapsed && (
          <div className="mt-5 mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-orange-400/75">
            Configuration
          </div>
        )}
        {sidebarCollapsed && <div className="my-3 border-t border-white/10" />}

        {renderNavSection('config')}
      </nav>

      {/* Sidebar Bottom: Quick Website Switch */}
      <div className="p-3 border-t border-white/10 shrink-0">

        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            onVisitWebsite();
          }}
          title="Go to Live Website"
          className={`w-full inline-flex items-center ${
            sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-3'
          } py-2.5 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#F97316] text-white text-xs font-semibold hover:brightness-110 transition-all cursor-pointer shadow-sm shadow-orange-600/25`}
        >
          <span className="inline-flex items-center gap-2">
            <Globe className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>Visit Website</span>}
          </span>
          {!sidebarCollapsed && <ExternalLink className="w-3.5 h-3.5 opacity-85" />}
        </button>
      </div>
    </div>
  );

  return (
    <div className="portal-theme min-h-screen flex bg-[#FAF6F0] dark:bg-[#09090B] text-slate-900 dark:text-slate-100 transition-colors">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 sticky top-0 h-screen ${
          sidebarCollapsed ? 'w-[72px]' : 'w-[248px]'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-slate-900/40 backdrop-blur-xs"
          onClick={() => setMobileOpen(false)}
        >
          <div className="w-[260px] h-full" onClick={(e) => e.stopPropagation()}>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-[#FFFDF9]/95 dark:bg-[#111114]/95 backdrop-blur-md border-b border-[#EADFD2] dark:border-white/10 px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-orange-200 dark:border-white/15 text-slate-700 dark:text-stone-200 hover:bg-orange-50 dark:hover:bg-white/10 cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="hidden lg:flex p-2 rounded-lg text-slate-600 hover:bg-orange-50 hover:text-orange-700 dark:text-stone-300 dark:hover:bg-white/10 cursor-pointer"
              title="Toggle sidebar"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="w-[18px] h-[18px]" />
              ) : (
                <PanelLeftClose className="w-[18px] h-[18px]" />
              )}
            </button>

            <div className="min-w-0">
              <h1 className="text-[15px] sm:text-base font-bold text-slate-900 dark:text-white truncate leading-tight">
                {breadcrumb.title}
              </h1>
              <p className="text-[11px] text-orange-700/80 dark:text-orange-400/80 truncate font-medium">
                {breadcrumb.trail.join(' › ')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowWalkthrough(true)}
              title="Quick Feature Walkthrough"
              className="relative w-9 h-9 rounded-full bg-orange-50 dark:bg-orange-950/60 text-orange-600 dark:text-orange-300 flex items-center justify-center hover:bg-orange-100 transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current ml-0.5" />
              <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-rose-500" />
            </button>

            <PWAInstallButton variant="portal" />

            <button
              type="button"
              onClick={onVisitWebsite}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#F97316] text-white text-xs sm:text-[13px] font-semibold shadow-sm shadow-orange-600/25 hover:brightness-105 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Visit website</span>
              <ExternalLink className="w-3 h-3 opacity-80 hidden sm:inline" />
            </button>

            <button
              type="button"
              onClick={() => handleSelectPage('help-support')}
              title="Help & Support"
              className="hidden sm:flex w-9 h-9 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 items-center justify-center cursor-pointer"
            >
              <Headphones className="w-[18px] h-[18px]" />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowNotifications((p) => !p)}
                title="Notifications"
                className="relative w-9 h-9 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <Bell className="w-[18px] h-[18px]" />
                {totalNotifications > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {totalNotifications}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-4 z-50">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Alerts & Activity
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowNotifications(false)}
                      className="text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="space-y-2 text-xs">
                    {placedOrdersCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowNotifications(false);
                          handleSelectPage('orders');
                        }}
                        className="w-full text-left p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-slate-700 dark:text-slate-200 hover:bg-blue-100/70 transition-colors cursor-pointer"
                      >
                        <p className="font-semibold text-blue-700 dark:text-blue-300">
                          {placedOrdersCount} Placed Orders Pending Confirmation
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Click to review and confirm or dispatch via courier.
                        </p>
                      </button>
                    )}
                    {unreadInboxCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowNotifications(false);
                          handleSelectPage('inbox');
                        }}
                        className="w-full text-left p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-slate-700 dark:text-slate-200 hover:bg-indigo-100/70 transition-colors cursor-pointer"
                      >
                        <p className="font-semibold text-indigo-700 dark:text-indigo-300">
                          {unreadInboxCount} Unread Inbox Conversations
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Use AI order capture directly inside chat threads.
                        </p>
                      </button>
                    )}
                    <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300">
                      SMS Balance: <span className="font-bold tabular-nums">{state.smsBalance}</span> credits remaining
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onToggleDarkMode}
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="w-9 h-9 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
            >
              {darkMode ? <Sun className="w-[18px] h-[18px] text-amber-400" /> : <Moon className="w-[18px] h-[18px]" />}
            </button>

            <button
              type="button"
              onClick={() => handleSelectPage('shop-settings')}
              className="flex items-center gap-2 pl-1.5 pr-2 py-1 rounded-full border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#18181B] to-[#EA580C] text-white text-xs font-bold flex items-center justify-center">
                AS
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:inline" />
            </button>
          </div>
        </header>

        {/* Daily Gmail Excel Reminder Banner (requires explicit confirmation before sending) */}
        {gmailReminderDue && (
          <div className="bg-gradient-to-r from-amber-50 via-orange-50 to-indigo-50 dark:from-orange-950/40 dark:via-slate-900 dark:to-indigo-950/40 border-b border-orange-200 dark:border-orange-900/50 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 no-print">
            <div className="flex items-center gap-2.5 text-xs">
              <div className="w-7 h-7 rounded-lg bg-orange-600 text-white flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
              <div>
                <p className="font-bold text-slate-900 dark:text-white">
                  Daily AS LUXURY All-Documents Excel Report Ready ({excelSchedule.dailyTime})
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  Target Gmail: <strong>{excelSchedule.recipientEmail}</strong> · 7 formatted .xlsx sheets ready for delivery.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const summary = downloadAdminAllDocumentsExcel(state);
                  const updated = recordDailyExcelRun({
                    action: 'manual-download',
                    filename: summary.filename,
                    ordersCount: summary.ordersCount,
                    totalRevenueBDT: summary.totalRevenueBDT,
                  });
                  setExcelSchedule(updated);
                  showToast(`Downloaded ${summary.filename}`);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Download .xlsx
              </button>
              <button
                type="button"
                onClick={() => setShowGmailConfirmModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" /> Review & Send to Gmail
              </button>
              <button
                type="button"
                onClick={() => setExcelSchedule(dismissGmailReminderForToday())}
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                Dismiss Today
              </button>
            </div>
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
          {isCurrentPageAuthorized ? (
            children
          ) : (
            <div className="max-w-lg mx-auto mt-12 bg-white dark:bg-slate-900 rounded-2xl border border-rose-200 dark:border-rose-900/60 p-6 text-center space-y-4 shadow-sm">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Access Restricted ({activeOperator?.role})
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  <strong>{activeOperator?.name}</strong>-এর এই সেকশনে প্রবেশের অনুমতি নেই। Admin Panel থেকে পারমিশন চালু করুন অথবা Lead Admin সেশনে ফিরে যান।
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {leadAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveOperator(leadAdmin.id);
                      showToast(`Switched back to Admin (${leadAdmin.name}).`);
                    }}
                    className="px-4 py-2 rounded-xl bg-[#EA580C] text-white text-xs font-bold hover:bg-orange-700 cursor-pointer"
                  >
                    Switch to Lead Admin ({leadAdmin.name})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleSelectPage('dashboard')}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Back to Dashboard
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Global Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-medium shadow-xl border border-slate-700 no-print"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
          <button
            type="button"
            onClick={clearToast}
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Walkthrough / Guide Modal */}
      {showWalkthrough && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowWalkthrough(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                AS LUXURY COLLECTION — Portal Tour
              </h3>
              <button
                type="button"
                onClick={() => setShowWalkthrough(false)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <p>
                <strong>1. AI & Manual Order Entry:</strong> Open <em>Manage Order › Create Order</em> to paste raw Facebook/Messenger chat messages into the <strong>AI Order</strong> parser or enter manually with automatic past-customer detection.
              </p>
              <p>
                <strong>2. One-Click Courier & Sticker Printing:</strong> In <em>Orders</em>, select parcels to confirm in bulk, dispatch directly to Steadfast / Pathao / CarryBee, or print barcode courier stickers.
              </p>
              <p>
                <strong>3. Live Storefront & Landing Pages:</strong> Click <strong>Visit website</strong> at the top-right to shop the live AS LUXURY COLLECTION storefront, or publish product-specific mobile landing pages under <em>Manage Website › Landing Page</em>.
              </p>
              <p>
                <strong>4. Full Analytics Suite:</strong> Explore Overview funnel, 30-day Sales Trends with weekend shading, interactive Bangladesh Area Map, Product Profit Drilldown, Stock Days Left, and Fraud Risk accuracy.
              </p>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowWalkthrough(false);
                  handleSelectPage('create-order');
                }}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 cursor-pointer"
              >
                Try AI Order Creator
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Daily Gmail Delivery Confirmation Modal */}
      <GmailExcelConfirmModal
        open={showGmailConfirmModal}
        onClose={() => setShowGmailConfirmModal(false)}
        state={state}
        recipientEmail={excelSchedule.recipientEmail}
        onShowToast={showToast}
      />
    </div>
  );
};
