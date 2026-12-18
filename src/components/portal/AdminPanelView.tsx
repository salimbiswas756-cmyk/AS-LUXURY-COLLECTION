import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Users,
  Settings2,
  Truck,
  Globe,
  Database,
  Download,
  RotateCcw,
  Plus,
  Trash2,
  AlertTriangle,
  ExternalLink,
  MessageSquareText,
  Lock,
  Unlock,
  Activity,
  ShoppingBag,
  Layers,
  UserCheck,
  Sparkles,
  KeyRound,
  UserCog,
  Pencil,
  Check,
  X,
  Store,
  Mail,
  Phone,
  FileSpreadsheet,
  Clock,
  Send,
  CheckCircle2,
  LogOut,
  Loader2,
  Camera,
  ChevronDown,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { ModeratorAvatar, resizeProfileImageFile } from './ModeratorAvatar';
import { usePortalStore } from '../../portal/usePortalStore';
import { Moderator, PortalPageId } from '../../portal/types';
import { classifyCustomerGrade } from '../../utils/customerRisk';
import {
  buildAdminAllDocumentsWorkbook,
  downloadAdminAllDocumentsExcel,
} from '../../utils/adminExcelExport';
import {
  clearDailyExcelLogs,
  DAILY_SCHEDULE_EVENT,
  DailyExcelSchedule,
  DEFAULT_GMAIL_RECIPIENT,
  getLocalTodayDateStr,
  loadDailyExcelSchedule,
  recordDailyExcelRun,
  saveDailyExcelSchedule,
} from '../../utils/dailyExcelSchedule';
import {
  getGmailAccessToken,
  getSignedInGmailUser,
  initGmailAuth,
  signInWithGoogleForGmail,
  signOutGmail,
} from '../../utils/gmailClient';
import { GmailExcelConfirmModal, GoogleSignInButton } from './GmailExcelModal';
import { RecycleBinView } from './OrdersViews';

export type AdminTab = 'admin' | 'permissions' | 'staff' | 'excel' | 'system' | 'recycle-bin';

interface AdminPanelViewProps {
  initialTab?: AdminTab;
  onNavigate: (page: PortalPageId) => void;
  onVisitWebsite: () => void;
}

const PERM_KEYS: Array<{
  key: keyof Moderator['permissions'];
  label: string;
  desc: string;
}> = [
  { key: 'orders', label: 'Orders', desc: 'Create, confirm & courier dispatch' },
  { key: 'products', label: 'Products', desc: 'Catalog, pricing & stock edits' },
  { key: 'analytics', label: 'Analytics', desc: 'Sales, profit & area reports' },
  { key: 'customers', label: 'Customers', desc: 'CRM directory & trust grades' },
  { key: 'website', label: 'Website', desc: 'Storefront, landing & pixels' },
  { key: 'shop', label: 'Shop', desc: 'Shop settings, billing & SMS' },
  { key: 'inbox', label: 'Inbox', desc: 'Customer chat & AI capture' },
];

const ROLE_PRESETS: Array<{
  id: string;
  label: string;
  role: Moderator['role'];
  permissions: Moderator['permissions'];
}> = [
  {
    id: 'full-admin',
    label: 'Full Admin (All 7)',
    role: 'Lead Moderator',
    permissions: {
      orders: true,
      products: true,
      analytics: true,
      customers: true,
      website: true,
      shop: true,
      inbox: true,
    },
  },
  {
    id: 'order-manager',
    label: 'Order & Catalog Manager',
    role: 'Senior Moderator',
    permissions: {
      orders: true,
      products: true,
      analytics: true,
      customers: true,
      website: false,
      shop: false,
      inbox: true,
    },
  },
  {
    id: 'support-agent',
    label: 'Support & Order Agent',
    role: 'Support Agent',
    permissions: {
      orders: true,
      products: false,
      analytics: false,
      customers: true,
      website: false,
      shop: false,
      inbox: true,
    },
  },
  {
    id: 'view-only',
    label: 'Inbox Only (Minimal)',
    role: 'Support Agent',
    permissions: {
      orders: false,
      products: false,
      analytics: false,
      customers: false,
      website: false,
      shop: false,
      inbox: true,
    },
  },
];

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  initialTab = 'admin',
  onNavigate,
  onVisitWebsite,
}) => {
  const {
    state,
    updateShopSettings,
    updateWebsiteSettings,
    updateModerator,
    addModerator,
    deleteModerator,
    setActiveOperator,
    updateCourier,
    setDefaultCourier,
    updateLandingPage,
    zeroStockAndClearEntries,
    resetDemoData,
    showToast,
  } = usePortalStore();

  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Admin Settings Drafts
  const [shopNameDraft, setShopNameDraft] = useState(state.shopSettings.shopName);
  const [taglineDraft, setTaglineDraft] = useState(state.shopSettings.tagline);
  const [supportPhoneDraft, setSupportPhoneDraft] = useState(state.shopSettings.supportPhone);
  const [supportEmailDraft, setSupportEmailDraft] = useState(state.shopSettings.supportEmail);
  const [addressDraft, setAddressDraft] = useState(state.shopSettings.address);
  const [announcementDraft, setAnnouncementDraft] = useState(
    state.websiteSettings.announcementText
  );
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmCleanEntries, setConfirmCleanEntries] = useState(false);

  // Add Staff state
  const [showAddStaff, setShowAddStaff] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newRole, setNewRole] = useState<Moderator['role']>('Support Agent');
  const [newAvatarUrl, setNewAvatarUrl] = useState<string | undefined>(undefined);

  // Edit Staff state
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editRole, setEditRole] = useState<Moderator['role']>('Support Agent');
  const [editAvatarUrl, setEditAvatarUrl] = useState<string | undefined>(undefined);

  // Daily Excel & Gmail Automation state
  const [excelSchedule, setExcelSchedule] = useState<DailyExcelSchedule>(() =>
    loadDailyExcelSchedule()
  );
  const [recipientDraft, setRecipientDraft] = useState(excelSchedule.recipientEmail);
  const [dailyTimeDraft, setDailyTimeDraft] = useState(excelSchedule.dailyTime);
  const [gmailUser, setGmailUser] = useState<User | null>(() => getSignedInGmailUser());
  const [gmailHasToken, setGmailHasToken] = useState<boolean>(() =>
    Boolean(getGmailAccessToken())
  );
  const [connectingGoogle, setConnectingGoogle] = useState(false);
  const [showGmailModal, setShowGmailModal] = useState(false);
  const [showSessionMenu, setShowSessionMenu] = useState(false);

  useEffect(() => {
    const syncSchedule = () => {
      const latest = loadDailyExcelSchedule();
      setExcelSchedule(latest);
    };
    window.addEventListener(DAILY_SCHEDULE_EVENT, syncSchedule);
    const unsubAuth = initGmailAuth(
      (user, token) => {
        setGmailUser(user);
        setGmailHasToken(Boolean(token));
      },
      () => {
        setGmailUser(getSignedInGmailUser());
        setGmailHasToken(Boolean(getGmailAccessToken()));
      }
    );
    return () => {
      window.removeEventListener(DAILY_SCHEDULE_EVENT, syncSchedule);
      unsubAuth();
    };
  }, []);

  const activeOperator = useMemo(
    () =>
      state.moderators.find((m) => m.id === state.activeOperatorId) ||
      state.moderators[0],
    [state.moderators, state.activeOperatorId]
  );

  const isSuperAdmin = activeOperator?.role === 'Lead Moderator';
  const orderCfg = state.shopSettings.orderSettings;
  const autoHoldThreshold = orderCfg.autoHoldBelowPct ?? 50;

  const stats = useMemo(() => {
    const activeOrders = state.orders.filter(
      (o) => o.status !== 'cancelled' && o.status !== 'incomplete'
    );
    const totalRevenue = activeOrders.reduce((s, o) => s + o.codAmountBDT, 0);
    const heldOrders = state.orders.filter((o) => o.status === 'hold').length;
    const riskOrders = state.orders.filter((o) => {
      const g = classifyCustomerGrade(o.customerSuccessRate, autoHoldThreshold);
      return g.grade === 'C' || (g.grade === 'B' && !o.riskVerified);
    }).length;
    const pendingPlaced = state.orders.filter((o) => o.status === 'placed').length;
    const lowStock = state.products.filter((p) => p.stock <= 5).length;
    const unreadInbox = state.inbox.filter((c) => c.unread).length;
    const connectedCouriers = state.couriers.filter((c) => c.connected && c.active).length;

    return {
      totalOrders: state.orders.length,
      totalRevenue,
      heldOrders,
      riskOrders,
      pendingPlaced,
      lowStock,
      unreadInbox,
      connectedCouriers,
    };
  }, [state.orders, state.products, state.inbox, state.couriers, autoHoldThreshold]);

  const activityFeed = useMemo(() => {
    const items: Array<{
      id: string;
      title: string;
      detail: string;
      time: string;
      tone: 'orange' | 'emerald' | 'rose';
    }> = [];
    state.orders.slice(0, 4).forEach((o) => {
      items.push({
        id: `ord-${o.id}`,
        title: `Order #${o.orderNumber} (${o.status.toUpperCase()})`,
        detail: `${o.customerName} · ৳${o.codAmountBDT.toLocaleString()} · ${o.courier}`,
        time: new Date(o.createdAt).toLocaleDateString(),
        tone: o.status === 'hold' || o.status === 'return' ? 'rose' : 'emerald',
      });
    });
    state.smsLogs.slice(0, 3).forEach((s) => {
      items.push({
        id: `sms-${s.id}`,
        title: `SMS · ${s.event}`,
        detail: `${s.phone} · ${s.creditsUsed} credit`,
        time: new Date(s.createdAt).toLocaleDateString(),
        tone: 'orange',
      });
    });
    return items.slice(0, 6);
  }, [state.orders, state.smsLogs]);

  const handleToggleOrderSetting = (
    key: keyof typeof state.shopSettings.orderSettings,
    value: boolean | number
  ) => {
    updateShopSettings({
      ...state.shopSettings,
      orderSettings: {
        ...state.shopSettings.orderSettings,
        [key]: value,
      },
    });
  };

  const handleToggleSms = (key: keyof typeof state.shopSettings.smsNotifications) => {
    updateShopSettings({
      ...state.shopSettings,
      smsNotifications: {
        ...state.shopSettings.smsNotifications,
        [key]: !state.shopSettings.smsNotifications[key],
      },
    });
  };

  const handleSaveAdminShopSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateShopSettings(
      {
        ...state.shopSettings,
        shopName: shopNameDraft.trim() || state.shopSettings.shopName,
        tagline: taglineDraft.trim() || state.shopSettings.tagline,
        supportPhone: supportPhoneDraft.trim() || state.shopSettings.supportPhone,
        supportEmail: supportEmailDraft.trim() || state.shopSettings.supportEmail,
        address: addressDraft.trim() || state.shopSettings.address,
      },
      true
    );
    updateWebsiteSettings({
      ...state.websiteSettings,
      announcementText: announcementDraft.trim() || state.websiteSettings.announcementText,
    });
    showToast('Admin profile, shop & storefront settings updated.');
  };

  const handleTogglePermission = (
    mod: Moderator,
    permKey: keyof Moderator['permissions']
  ) => {
    updateModerator({
      ...mod,
      permissions: {
        ...mod.permissions,
        [permKey]: !mod.permissions[permKey],
      },
    });
  };

  const handleApplyPermissionPreset = (
    mod: Moderator,
    preset: (typeof ROLE_PRESETS)[number]
  ) => {
    updateModerator({
      ...mod,
      role: preset.role,
      permissions: { ...preset.permissions },
    });
    showToast(`Applied "${preset.label}" to ${mod.name}.`);
  };

  const handleSetAllPermissions = (mod: Moderator, grantAll: boolean) => {
    updateModerator({
      ...mod,
      permissions: {
        orders: grantAll,
        products: grantAll,
        analytics: grantAll,
        customers: grantAll,
        website: grantAll,
        shop: grantAll,
        inbox: grantAll,
      },
    });
  };

  const handleCreateStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) {
      showToast('Please enter staff member name and email.');
      return;
    }
    const initials =
      newName
        .trim()
        .split(/\s+/)
        .map((w) => w[0]?.toUpperCase() || '')
        .join('')
        .slice(0, 2) || 'ST';

    const colors = ['bg-orange-600', 'bg-indigo-600', 'bg-emerald-600', 'bg-rose-600'];
    const matchedPreset =
      newRole === 'Lead Moderator'
        ? ROLE_PRESETS[0]
        : newRole === 'Senior Moderator'
        ? ROLE_PRESETS[1]
        : ROLE_PRESETS[2];

    addModerator({
      name: newName.trim(),
      email: newEmail.trim(),
      phone: newPhone.trim() || undefined,
      initials,
      avatarColor: colors[state.moderators.length % colors.length],
      avatarUrl: newAvatarUrl,
      shopName: state.shopSettings.shopName,
      online: true,
      role: newRole,
      permissions: { ...matchedPreset.permissions },
    });

    setNewName('');
    setNewEmail('');
    setNewPhone('');
    setNewAvatarUrl(undefined);
    setShowAddStaff(false);
  };

  const startEditStaff = (mod: Moderator) => {
    setEditingStaffId(mod.id);
    setEditName(mod.name);
    setEditEmail(mod.email);
    setEditPhone(mod.phone || '');
    setEditRole(mod.role);
    setEditAvatarUrl(mod.avatarUrl);
  };

  const handleUploadNewStaffPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeProfileImageFile(file, 180);
      setNewAvatarUrl(dataUrl);
    } catch {
      showToast('Could not read selected picture.');
    }
  };

  const handleUploadEditStaffPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeProfileImageFile(file, 180);
      setEditAvatarUrl(dataUrl);
    } catch {
      showToast('Could not read selected picture.');
    }
  };

  const handleSaveStaffEdit = (mod: Moderator) => {
    if (!editName.trim() || !editEmail.trim()) {
      showToast('Staff name & email cannot be empty.');
      return;
    }
    const initials =
      editName
        .trim()
        .split(/\s+/)
        .map((w) => w[0]?.toUpperCase() || '')
        .join('')
        .slice(0, 2) || mod.initials;

    updateModerator({
      ...mod,
      name: editName.trim(),
      email: editEmail.trim(),
      phone: editPhone.trim() || undefined,
      role: editRole,
      initials,
      avatarUrl: editAvatarUrl,
    });
    setEditingStaffId(null);
  };

  const handleExportJsonBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      shopName: state.shopSettings.shopName,
      state,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `as-luxury-admin-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Full portal JSON backup downloaded.');
  };

  const workbookPreview = useMemo(() => buildAdminAllDocumentsWorkbook(state), [state]);

  const handleDownloadAllExcelNow = () => {
    const summary = downloadAdminAllDocumentsExcel(state);
    const updated = recordDailyExcelRun({
      action: 'manual-download',
      filename: summary.filename,
      ordersCount: summary.ordersCount,
      totalRevenueBDT: summary.totalRevenueBDT,
    });
    setExcelSchedule(updated);
    showToast(`All-Documents Excel downloaded (${summary.filename})`);
  };

  const handleSaveDailyExcelConfig = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedEmail = recipientDraft.trim() || DEFAULT_GMAIL_RECIPIENT;
    const saved = saveDailyExcelSchedule({
      ...excelSchedule,
      recipientEmail: cleanedEmail,
      dailyTime: dailyTimeDraft || '09:00',
    });
    setExcelSchedule(saved);
    setRecipientDraft(saved.recipientEmail);
    showToast(`Daily Excel automation updated for ${saved.recipientEmail} at ${saved.dailyTime}`);
  };

  const handleToggleDailyExcelFlag = (
    key: 'autoDownloadEnabled' | 'gmailReminderEnabled'
  ) => {
    const saved = saveDailyExcelSchedule({
      ...excelSchedule,
      [key]: !excelSchedule[key],
    });
    setExcelSchedule(saved);
  };

  const handleConnectGoogleAccount = async () => {
    setConnectingGoogle(true);
    try {
      const res = await signInWithGoogleForGmail();
      setGmailUser(res?.user ?? null);
      setGmailHasToken(Boolean(res?.accessToken));
      if (res?.user?.email) {
        showToast(`Connected Google Gmail (${res.user.email})`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      showToast(msg);
    } finally {
      setConnectingGoogle(false);
    }
  };

  const handleDisconnectGoogleAccount = async () => {
    await signOutGmail();
    setGmailUser(null);
    setGmailHasToken(false);
    showToast('Disconnected Google Gmail session.');
  };

  const tabItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'admin',
      label: 'Admin Settings',
      icon: <Settings2 className="w-4 h-4" />,
    },
    {
      id: 'permissions',
      label: 'Permissions (RBAC)',
      icon: <KeyRound className="w-4 h-4" />,
    },
    {
      id: 'staff',
      label: `Staff Settings (${state.moderators.length})`,
      icon: <UserCog className="w-4 h-4" />,
    },
    {
      id: 'excel',
      label: 'Daily Excel & Gmail',
      icon: <FileSpreadsheet className="w-4 h-4" />,
    },
    {
      id: 'system',
      label: 'Couriers & Backup',
      icon: <Database className="w-4 h-4" />,
    },
    {
      id: 'recycle-bin',
      label: `Recycle Bin (${(state.deletedOrders || []).length})`,
      icon: <Trash2 className="w-4 h-4" />,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Admin Command Banner */}
      <div className="rounded-2xl bg-gradient-to-br from-[#18181B] via-[#1F1A17] to-[#2B1810] text-white p-5 sm:p-6 border border-orange-500/30 shadow-lg">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-orange-500/20 border border-orange-400/30 text-orange-300 text-[11px] font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              ADMIN PANEL · {state.shopSettings.planName}
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              {state.shopSettings.shopName} — Admin, Permission & Staff Settings
            </h2>
            <p className="text-xs text-stone-300 max-w-2xl">
              এখান থেকে Admin অ্যাকাউন্ট ও শপ সেটিংস, স্টাফদের Module Permissions (RBAC), নতুন স্টাফ অ্যাড/এডিট এবং অর্ডার ও কুরিয়ার অটোমেশন কন্ট্রোল করুন।
            </p>
          </div>

          {/* Active Operator Switcher (Pictures & Names) */}
          <div className="relative bg-white/5 border border-white/10 rounded-xl p-3 min-w-[270px]">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-orange-300">
                Active Admin / Staff Session
              </p>
              {activeOperator && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('staff');
                    startEditStaff(activeOperator);
                  }}
                  title="Edit Picture & Name"
                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-stone-300 hover:text-white cursor-pointer"
                >
                  <Camera className="w-3 h-3" /> Edit Photo
                </button>
              )}
            </div>
            <div className="flex items-center gap-2.5 mb-2">
              <ModeratorAvatar moderator={activeOperator} size="md" showOnlineDot />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-white truncate">
                  {activeOperator?.name}
                </p>
                <p className="text-[10px] text-stone-300 truncate">
                  {activeOperator?.role} {isSuperAdmin ? '· Super Admin' : '· Custom Permissions'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowSessionMenu((prev) => !prev)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-[#111115] border border-white/15 text-xs text-white flex items-center justify-between gap-2 hover:border-orange-500/60 cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <ModeratorAvatar moderator={activeOperator} size="xs" />
                <span className="truncate font-semibold">
                  {activeOperator?.name} ({activeOperator?.role === 'Lead Moderator' ? 'Admin' : activeOperator?.role})
                </span>
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-stone-400 shrink-0 transition-transform ${
                  showSessionMenu ? 'rotate-180' : ''
                }`}
              />
            </button>

            {showSessionMenu && (
              <div className="absolute left-0 right-0 top-full mt-1.5 bg-[#18181D] border border-white/15 rounded-xl shadow-2xl p-1.5 z-50 space-y-1 max-h-60 overflow-y-auto">
                {state.moderators.map((m) => {
                  const isCurrent = m.id === activeOperator?.id;
                  return (
                    <div
                      key={m.id}
                      className={`flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg ${
                        isCurrent
                          ? 'bg-orange-500/20 border border-orange-500/30'
                          : 'hover:bg-white/[0.07]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setActiveOperator(m.id);
                          setShowSessionMenu(false);
                          showToast(`Switched active operator to ${m.name} (${m.role})`);
                        }}
                        className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <ModeratorAvatar moderator={m} size="sm" showOnlineDot />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-white truncate">{m.name}</p>
                          <p className="text-[10px] text-stone-400 truncate">{m.role}</p>
                        </div>
                        {isCurrent && <Check className="w-3.5 h-3.5 text-orange-400 shrink-0" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowSessionMenu(false);
                          setActiveTab('staff');
                          startEditStaff(m);
                        }}
                        title={`Edit ${m.name}'s picture & name`}
                        className="p-1 rounded text-stone-400 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Live Quick Navigation */}
        <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('admin')}
            className="px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold cursor-pointer transition-colors"
          >
            Admin Settings
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('permissions')}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-semibold cursor-pointer transition-colors"
          >
            Manage Permissions
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('staff')}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-semibold cursor-pointer transition-colors"
          >
            Staff Settings ({state.moderators.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('excel')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/30 hover:bg-amber-500/30 text-amber-200 text-xs font-semibold cursor-pointer transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Daily Excel & Gmail
          </button>
          <button
            type="button"
            onClick={handleDownloadAllExcelNow}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-semibold cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" /> Download .xlsx
          </button>
          <button
            type="button"
            onClick={() => setShowGmailModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer transition-colors"
          >
            <Mail className="w-3.5 h-3.5" /> Send to Gmail
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('recycle-bin')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 border border-rose-400/30 hover:bg-rose-500/30 text-rose-200 text-xs font-semibold cursor-pointer transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" /> Recycle Bin ({(state.deletedOrders || []).length})
          </button>
          <button
            type="button"
            onClick={onVisitWebsite}
            className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer transition-colors"
          >
            <Globe className="w-3.5 h-3.5" /> Visit Website <ExternalLink className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* KPI Command Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        {[
          {
            label: 'Total Revenue',
            value: `৳${stats.totalRevenue.toLocaleString()}`,
            sub: `${stats.totalOrders} total orders`,
            tone: 'text-emerald-600',
            onClick: () => onNavigate('sales-report'),
          },
          {
            label: 'Held / Risk Orders',
            value: `${stats.heldOrders} Hold`,
            sub: `${stats.riskOrders} B/C signal alerts`,
            tone: stats.heldOrders > 0 ? 'text-rose-600' : 'text-emerald-600',
            onClick: () => onNavigate('orders'),
          },
          {
            label: 'Admin & Staff',
            value: `${state.moderators.length} Members`,
            sub: `${state.moderators.filter((m) => m.online).length} online now`,
            tone: 'text-indigo-600',
            onClick: () => setActiveTab('staff'),
          },
          {
            label: 'RBAC Active Role',
            value: activeOperator?.role === 'Lead Moderator' ? 'Super Admin' : activeOperator?.role || 'Staff',
            sub: `${Object.values(activeOperator?.permissions || {}).filter(Boolean).length}/7 modules`,
            tone: 'text-orange-600',
            onClick: () => setActiveTab('permissions'),
          },
          {
            label: 'Courier Gateways',
            value: `${stats.connectedCouriers}/${state.couriers.length}`,
            sub: `Default: ${state.couriers.find((c) => c.isDefault)?.id || 'Steadfast'}`,
            tone: 'text-amber-600',
            onClick: () => setActiveTab('system'),
          },
          {
            label: 'SMS Credits',
            value: `${state.smsBalance}`,
            sub: `${stats.unreadInbox} unread chats`,
            tone: 'text-sky-600',
            onClick: () => onNavigate('sms-credits'),
          },
        ].map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={card.onClick}
            className="text-left p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-orange-300 dark:hover:border-orange-700 transition-all cursor-pointer"
          >
            <p className="text-[11px] font-semibold text-slate-500">{card.label}</p>
            <p className={`text-base sm:text-lg font-extrabold mt-1 tabular-nums truncate ${card.tone}`}>
              {card.value}
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5 truncate">{card.sub}</p>
          </button>
        ))}
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap items-center gap-2 bg-white dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 w-fit">
        {tabItems.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#EA580C] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: ADMIN SETTINGS (SHOP MASTER + FRAUD AUTOMATION + SMS) */}
      {activeTab === 'admin' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Shop & Admin Profile Settings */}
          <form
            onSubmit={handleSaveAdminShopSettings}
            className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Store className="w-4 h-4 text-orange-600" /> Admin & Shop Master Settings
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                {state.shopSettings.subscriptionStatus}
              </span>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Shop / Brand Name
              </label>
              <input
                type="text"
                value={shopNameDraft}
                onChange={(e) => setShopNameDraft(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Brand Tagline
              </label>
              <input
                type="text"
                value={taglineDraft}
                onChange={(e) => setTaglineDraft(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Admin Hotline Phone
                </label>
                <input
                  type="text"
                  value={supportPhoneDraft}
                  onChange={(e) => setSupportPhoneDraft(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Admin Email
                </label>
                <input
                  type="email"
                  value={supportEmailDraft}
                  onChange={(e) => setSupportEmailDraft(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Showroom / Pickup Address
              </label>
              <input
                type="text"
                value={addressDraft}
                onChange={(e) => setAddressDraft(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Website Top Announcement Banner
              </label>
              <input
                type="text"
                value={announcementDraft}
                onChange={(e) => setAnnouncementDraft(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold cursor-pointer transition-colors"
            >
              Save Admin & Shop Settings
            </button>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <p className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <MessageSquareText className="w-3.5 h-3.5 text-orange-600" /> SMS Triggers
              </p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: 'onPlaced' as const, label: 'On Placed' },
                  { key: 'onConfirmed' as const, label: 'Confirmed' },
                  { key: 'onDelivered' as const, label: 'Delivered' },
                ].map((item) => {
                  const active = state.shopSettings.smsNotifications[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => handleToggleSms(item.key)}
                      className={`py-1.5 px-2 rounded-lg text-[10px] font-bold border cursor-pointer transition-colors ${
                        active
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-300'
                          : 'bg-slate-50 border-slate-200 text-slate-500 dark:bg-slate-800 dark:border-slate-700'
                      }`}
                    >
                      {item.label}: {active ? 'ON' : 'OFF'}
                    </button>
                  );
                })}
              </div>
            </div>
          </form>

          {/* Right: Fraud, Grade & Delivery Guardrails */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-orange-600" /> Order Fraud & Grade Automation Rules
                </h3>
                <p className="text-[11px] text-slate-500">
                  ভালো কাস্টমার (Grade A 80-100%), মাঝারি (Grade B 51-79%) এবং ঝুঁকিপূর্ণ (Grade C ≤{autoHoldThreshold}%) অটো-হোল্ড নিয়ন্ত্রণ করুন।
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('order-settings')}
                className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
              >
                Order Settings →
              </button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {[
                {
                  key: 'autoFraudAlert' as const,
                  title: 'Enable Courier Ratio & Grade Classification',
                  desc: 'Customer phone অনুযায়ী New বা 10/8 রেশিও এবং Grade A/B/C দেখাবে।',
                },
                {
                  key: 'autoHoldRiskyCustomer' as const,
                  title: 'Auto-Hold Grade C / Fraud Customers',
                  desc: 'রেশিও থ্রেশহোল্ডের নিচে হলে অর্ডার অটোমেটিক Hold অবস্থায় যাবে।',
                },
                {
                  key: 'signalGradeB' as const,
                  title: 'Show Verification Signal for Grade B (51–79%)',
                  desc: 'মাঝারি কাস্টমারে কল করে কনফার্ম করার সিগন্যাল দেখাবে।',
                },
                {
                  key: 'requireConfirmBeforeDelivery' as const,
                  title: 'Require Verify & Confirm Before Courier Delivery',
                  desc: 'Hold / Risk অর্ডার Verify & Confirm না করা পর্যন্ত কুরিয়ারে পাঠানো ব্লক রাখবে।',
                },
                {
                  key: 'autoConfirmWebsite' as const,
                  title: 'Auto-Confirm Grade A Website Orders',
                  desc: 'Grade A ভালো কাস্টমারের ওয়েবসাইট অর্ডার সরাসরি Confirmed হবে।',
                },
              ].map((row) => {
                const enabled = Boolean(state.shopSettings.orderSettings[row.key]);
                return (
                  <div
                    key={row.key}
                    className="py-3 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        {row.title}
                      </p>
                      <p className="text-[11px] text-slate-500">{row.desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleOrderSetting(row.key, !enabled)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-colors cursor-pointer shrink-0 ${
                        enabled
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {enabled ? 'ON' : 'OFF'}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Auto-Hold Cutoff Threshold (%)
                </p>
                <p className="text-[11px] text-slate-500">
                  এর সমান বা কম রেশিও হলে কাস্টমার Grade C (Risk) হিসেবে হোল্ড হবে।
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {[30, 40, 50, 60].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => handleToggleOrderSetting('autoHoldBelowPct', pct)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                      autoHoldThreshold === pct
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    ≤ {pct}%
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PERMISSIONS (RBAC MATRIX & ROLE PRESETS) */}
      {activeTab === 'permissions' && (
        <div className="space-y-5">
          {/* Module Legend & Presets Info */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-orange-600" /> Module Permissions & Role Access Control (RBAC)
                </h3>
                <p className="text-[11px] text-slate-500">
                  প্রতিটি স্টাফের জন্য ৭টি মডিউলের পারমিশন আলাদাভাবে চালু/বন্ধ করুন বা ১-ক্লিকে রোল প্রিসেট অ্যাপ্লাই করুন। পারমিশন পরিবর্তন করলে সাইডবার মেনু সাথে সাথে আপডেট হবে।
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('staff')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-orange-200 dark:border-orange-800 text-orange-700 dark:text-orange-300 text-xs font-bold hover:bg-orange-50 dark:hover:bg-orange-950/30 cursor-pointer"
              >
                <UserCog className="w-3.5 h-3.5" /> Go to Staff Settings
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {PERM_KEYS.map((pk) => (
                <div
                  key={pk.key}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70"
                >
                  <p className="text-[11px] font-bold text-slate-900 dark:text-white">
                    {pk.label}
                  </p>
                  <p className="text-[10px] text-slate-500 leading-snug mt-0.5">
                    {pk.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Permissions Matrix */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[920px]">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-bold uppercase text-slate-400">
                  <th className="py-2.5 px-2">Staff / Admin Member</th>
                  <th className="py-2.5 px-2">Quick Permission Preset</th>
                  {PERM_KEYS.map((pk) => (
                    <th key={pk.key} className="py-2.5 px-2 text-center">
                      {pk.label}
                    </th>
                  ))}
                  <th className="py-2.5 px-2 text-right">Bulk Toggle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {state.moderators.map((mod) => {
                  const grantedCount = Object.values(mod.permissions).filter(Boolean).length;
                  const isCurrent = mod.id === activeOperator?.id;
                  return (
                    <tr
                      key={mod.id}
                      className={
                        isCurrent
                          ? 'bg-orange-50/50 dark:bg-orange-950/15'
                          : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                      }
                    >
                      <td className="py-3 px-2">
                        <div className="flex items-center gap-2.5">
                          <ModeratorAvatar moderator={mod} size="sm" showOnlineDot />
                          <div>
                            <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                              {mod.name}
                              {isCurrent && (
                                <span className="px-1.5 py-0.5 rounded bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-300 text-[9px] font-bold">
                                  ACTIVE
                                </span>
                              )}
                            </p>
                            <p className="text-[10px] text-slate-500">
                              {mod.role} · {grantedCount}/7 enabled
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-2">
                        <select
                          value=""
                          onChange={(e) => {
                            const chosen = ROLE_PRESETS.find((p) => p.id === e.target.value);
                            if (chosen) handleApplyPermissionPreset(mod, chosen);
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-semibold cursor-pointer"
                        >
                          <option value="" disabled>
                            Apply Role Preset...
                          </option>
                          {ROLE_PRESETS.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      {PERM_KEYS.map((pk) => {
                        const granted = mod.permissions[pk.key];
                        return (
                          <td key={pk.key} className="py-3 px-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleTogglePermission(mod, pk.key)}
                              title={`Toggle ${pk.label} access for ${mod.name}`}
                              className={`w-8 h-8 rounded-lg inline-flex items-center justify-center border cursor-pointer transition-colors ${
                                granted
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-600 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-300'
                                  : 'bg-slate-50 border-slate-200 text-slate-400 dark:bg-slate-800 dark:border-slate-700'
                              }`}
                            >
                              {granted ? (
                                <Unlock className="w-3.5 h-3.5" />
                              ) : (
                                <Lock className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </td>
                        );
                      })}
                      <td className="py-3 px-2 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleSetAllPermissions(mod, true)}
                            className="px-2 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold hover:bg-emerald-100 cursor-pointer"
                          >
                            All ON
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSetAllPermissions(mod, false)}
                            className="px-2 py-1 rounded-md bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-[10px] font-bold hover:bg-rose-100 cursor-pointer"
                          >
                            Revoke
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: STAFF SETTINGS (ADD, EDIT, ROLE, ONLINE STATUS, PERFORMANCE) */}
      {activeTab === 'staff' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-orange-600" /> Staff Directory & Settings
              </h3>
              <p className="text-[11px] text-slate-500">
                নতুন স্টাফ/মডারেটর যোগ করুন, নাম/ইমেইল/ফোন/রোল এডিট করুন, অনলাইন স্ট্যাটাস ও অ্যাক্টিভ সেশন সুইচ করুন।
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('permissions')}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Edit Permissions
              </button>
              <button
                type="button"
                onClick={() => setShowAddStaff((s) => !s)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EA580C] text-white text-xs font-bold hover:bg-orange-700 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Staff / Admin
              </button>
            </div>
          </div>

          {showAddStaff && (
            <form
              onSubmit={handleCreateStaff}
              className="p-4 rounded-xl bg-orange-50/70 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-900/50 space-y-3"
            >
              <div className="flex flex-wrap items-center gap-3">
                <ModeratorAvatar
                  moderator={{
                    name: newName || 'New Staff',
                    initials:
                      (newName.trim() || 'NS')
                        .split(/\s+/)
                        .map((w) => w[0]?.toUpperCase() || '')
                        .join('')
                        .slice(0, 2) || 'NS',
                    avatarColor: '#EA580C',
                    avatarUrl: newAvatarUrl,
                    online: true,
                  }}
                  size="lg"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer hover:bg-slate-50">
                  <Camera className="w-3.5 h-3.5 text-orange-600" />
                  <span>{newAvatarUrl ? 'Change Picture' : 'Upload Picture'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadNewStaffPhoto}
                    className="hidden"
                  />
                </label>
                {newAvatarUrl && (
                  <button
                    type="button"
                    onClick={() => setNewAvatarUrl(undefined)}
                    className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                  >
                    Remove Picture
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Tariqul Islam"
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="staff@asluxury.bd"
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Phone
                  </label>
                  <input
                    type="text"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Role
                  </label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as Moderator['role'])}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  >
                    <option value="Lead Moderator">Lead Moderator (Admin)</option>
                    <option value="Senior Moderator">Senior Moderator</option>
                    <option value="Support Agent">Support Agent</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-slate-900 dark:bg-orange-600 text-white text-xs font-bold cursor-pointer h-[32px]"
                >
                  Save Staff
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.moderators.map((mod) => {
              const isCurrent = mod.id === activeOperator?.id;
              const isEditing = editingStaffId === mod.id;
              const grantedCount = Object.values(mod.permissions).filter(Boolean).length;

              return (
                <div
                  key={mod.id}
                  className={`p-4 rounded-2xl border transition-all space-y-3 ${
                    isCurrent
                      ? 'border-orange-300 bg-orange-50/40 dark:border-orange-700 dark:bg-orange-950/15'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30'
                  }`}
                >
                  {isEditing ? (
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-3">
                        <ModeratorAvatar
                          moderator={{
                            ...mod,
                            name: editName || mod.name,
                            avatarUrl: editAvatarUrl,
                          }}
                          size="lg"
                        />
                        <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold cursor-pointer hover:bg-slate-50">
                          <Camera className="w-3.5 h-3.5 text-orange-600" />
                          <span>{editAvatarUrl ? 'Change Picture' : 'Upload Picture'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleUploadEditStaffPhoto}
                            className="hidden"
                          />
                        </label>
                        {editAvatarUrl && (
                          <button
                            type="button"
                            onClick={() => setEditAvatarUrl(undefined)}
                            className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          placeholder="Full Name"
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
                        />
                        <select
                          value={editRole}
                          onChange={(e) => setEditRole(e.target.value as Moderator['role'])}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
                        >
                          <option value="Lead Moderator">Lead Moderator (Admin)</option>
                          <option value="Senior Moderator">Senior Moderator</option>
                          <option value="Support Agent">Support Agent</option>
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="email"
                          value={editEmail}
                          onChange={(e) => setEditEmail(e.target.value)}
                          placeholder="Email"
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                        />
                        <input
                          type="text"
                          value={editPhone}
                          onChange={(e) => setEditPhone(e.target.value)}
                          placeholder="Phone"
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingStaffId(null)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                        >
                          <X className="w-3 h-3" /> Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveStaffEdit(mod)}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                        >
                          <Check className="w-3 h-3" /> Save Changes
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <ModeratorAvatar moderator={mod} size="lg" showOnlineDot />
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                              {mod.name}
                              {isCurrent && (
                                <span className="px-1.5 py-0.5 rounded bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-300 text-[9px] font-bold">
                                  ACTIVE
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] font-semibold text-orange-600 dark:text-orange-400">
                              {mod.role} · {grantedCount}/7 Modules
                            </p>
                            <div className="flex flex-wrap items-center gap-2.5 mt-1 text-[11px] text-slate-500">
                              <span className="inline-flex items-center gap-1 truncate">
                                <Mail className="w-3 h-3" /> {mod.email}
                              </span>
                              {mod.phone && (
                                <span className="inline-flex items-center gap-1 tabular-nums">
                                  <Phone className="w-3 h-3" /> {mod.phone}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            updateModerator({ ...mod, online: !mod.online })
                          }
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer shrink-0 ${
                            mod.online
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {mod.online ? '● Online' : '○ Offline'}
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/70 text-[11px]">
                        <div>
                          <span className="text-slate-400">Replies Today</span>
                          <p className="font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                            {mod.repliesToday}
                          </p>
                        </div>
                        <div>
                          <span className="text-slate-400">Open Chats</span>
                          <p className="font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                            {mod.openChats}
                          </p>
                        </div>
                        <div>
                          <span className="text-slate-400">Avg Reply</span>
                          <p className="font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                            {mod.avgReplyMinutes}m
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEditStaff(mod)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold hover:bg-slate-100 cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" /> Edit Staff
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveTab('permissions')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold hover:bg-slate-100 cursor-pointer"
                          >
                            <KeyRound className="w-3 h-3" /> Permissions
                          </button>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {!isCurrent && (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveOperator(mod.id);
                                showToast(`Switched active session to ${mod.name}.`);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-orange-600 text-white text-[11px] font-bold cursor-pointer"
                            >
                              Login As
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={state.moderators.length <= 1 || isCurrent}
                            onClick={() => deleteModerator(mod.id)}
                            title={
                              isCurrent
                                ? 'Cannot remove active operator'
                                : 'Remove staff member'
                            }
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: DAILY ALL-DOCUMENTS EXCEL & GMAIL AUTOMATION */}
      {activeTab === 'excel' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Schedule Settings & Instant Export/Send */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                    AS LUXURY — Daily All-Documents Excel & Gmail Automation
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    প্রতিদিন নির্ধারিত সময়ে সম্পূর্ণ অ্যাডমিন প্যানেলের ৭ শিট Excel (.xlsx) অটোমেটিক ডাউনলোড হবে এবং নির্ধারিত Gmail ({excelSchedule.recipientEmail})-এ পাঠানোর জন্য প্রস্তুত থাকবে।
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold border border-emerald-200 dark:border-emerald-800">
                  7 Excel Sheets
                </span>
              </div>

              {/* 7 Workbook Sheets Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { label: 'Orders', val: workbookPreview.summary.ordersCount },
                  { label: 'Products & Stock', val: workbookPreview.summary.productsCount },
                  { label: 'Customers & Risk', val: workbookPreview.summary.customersCount },
                  { label: 'Pre-Orders / Staff', val: `${workbookPreview.summary.preOrdersCount} / ${workbookPreview.summary.staffCount}` },
                ].map((box) => (
                  <div
                    key={box.label}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/70"
                  >
                    <p className="text-[10px] font-semibold text-slate-500">{box.label}</p>
                    <p className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
                      {box.val}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {workbookPreview.summary.sheetNames.map((sheet) => (
                  <span
                    key={sheet}
                    className="px-2 py-0.5 rounded-md bg-orange-50 dark:bg-orange-950/30 border border-orange-200/70 dark:border-orange-900/50 text-[10px] font-semibold text-orange-800 dark:text-orange-300"
                  >
                    Sheet: {sheet}
                  </span>
                ))}
              </div>

              {/* Schedule Configuration Form */}
              <form
                onSubmit={handleSaveDailyExcelConfig}
                className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Target Gmail Address
                    </label>
                    <input
                      type="email"
                      required
                      value={recipientDraft}
                      onChange={(e) => setRecipientDraft(e.target.value)}
                      placeholder="salimbiswas756@gmail.com"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Daily Schedule Time
                    </label>
                    <div className="relative">
                      <Clock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="time"
                        value={dailyTimeDraft}
                        onChange={(e) => setDailyTimeDraft(e.target.value)}
                        className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleToggleDailyExcelFlag('autoDownloadEnabled')}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      excelSchedule.autoDownloadEnabled
                        ? 'bg-emerald-50/70 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-800'
                        : 'bg-slate-50 border-slate-200 dark:bg-slate-800/40 dark:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        Daily Auto-Download (.xlsx)
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          excelSchedule.autoDownloadEnabled
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {excelSchedule.autoDownloadEnabled ? 'ON' : 'OFF'}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1">
                      প্রতিদিন {excelSchedule.dailyTime} এর পর পোর্টাল ওপেন হলে অটো .xlsx সেভ হবে।
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleDailyExcelFlag('gmailReminderEnabled')}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      excelSchedule.gmailReminderEnabled
                        ? 'bg-indigo-50/70 border-indigo-200 dark:bg-indigo-950/30 dark:border-indigo-800'
                        : 'bg-slate-50 border-slate-200 dark:bg-slate-800/40 dark:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        Daily Gmail Delivery Prompt
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          excelSchedule.gmailReminderEnabled
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {excelSchedule.gmailReminderEnabled ? 'ON' : 'OFF'}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1">
                      প্রতিদিন নির্ধারিত সময়ে Gmail-এ পাঠানোর কনফার্মেশন অ্যালার্ট দেখাবে।
                    </p>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-orange-600 text-white text-xs font-bold hover:brightness-110 cursor-pointer"
                  >
                    Save Daily Schedule
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadAllExcelNow}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Download All Docs Excel (.xlsx)
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowGmailModal(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" /> Send Excel to Gmail Now
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Right: Google Gmail Account Connection + Today Status + Real History */}
          <div className="lg:col-span-5 space-y-5">
            {/* Google Workspace Gmail Auth Card */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Mail className="w-4 h-4 text-orange-600" /> Google Workspace Gmail Sender
                </h3>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    gmailHasToken && gmailUser
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {gmailHasToken && gmailUser ? 'Connected' : 'Sign-In Required'}
                </span>
              </div>

              {gmailHasToken && gmailUser ? (
                <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-900/60 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200 truncate">
                          {gmailUser.displayName || gmailUser.email}
                        </p>
                        <p className="text-[11px] text-emerald-700 dark:text-emerald-400 truncate">
                          {gmailUser.email}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleDisconnectGoogleAccount}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-emerald-300 dark:border-emerald-800 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100/60 cursor-pointer shrink-0"
                    >
                      <LogOut className="w-3 h-3" /> Sign out
                    </button>
                  </div>
                  <p className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80">
                    Authorized to send AS LUXURY .xlsx reports to{' '}
                    <strong>{excelSchedule.recipientEmail}</strong> when you confirm.
                  </p>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-3">
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    Connect your Google account with permission to send daily{' '}
                    <strong>AS LUXURY</strong> Excel reports via Gmail directly to{' '}
                    <strong>{excelSchedule.recipientEmail}</strong>.
                  </p>
                  <GoogleSignInButton
                    onClick={handleConnectGoogleAccount}
                    disabled={connectingGoogle}
                    label={
                      connectingGoogle ? 'Connecting Google...' : 'Sign in with Google'
                    }
                  />
                  {connectingGoogle && (
                    <p className="text-[10px] text-slate-500 inline-flex items-center gap-1">
                      <Loader2 className="w-3 h-3 animate-spin" /> Waiting for Google permission...
                    </p>
                  )}
                </div>
              )}

              {/* Today's Execution Status */}
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/70">
                  <p className="text-[10px] text-slate-500 font-semibold">Today Auto-Download</p>
                  <p className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">
                    {excelSchedule.lastDownloadedDate === getLocalTodayDateStr()
                      ? 'Completed Today'
                      : excelSchedule.lastDownloadedDate || 'Not yet today'}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/70">
                  <p className="text-[10px] text-slate-500 font-semibold">Today Gmail Delivery</p>
                  <p className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">
                    {excelSchedule.lastSentDate === getLocalTodayDateStr()
                      ? 'Sent Today'
                      : excelSchedule.lastSentDate || 'Pending Confirmation'}
                  </p>
                </div>
              </div>
            </div>

            {/* Real Recorded Delivery & Auto-Download History */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-orange-600" /> Excel & Gmail Run History
                </h3>
                {excelSchedule.logs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setExcelSchedule(clearDailyExcelLogs())}
                    className="text-[11px] font-semibold text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              {excelSchedule.logs.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 text-center text-[11px] text-slate-500">
                  No Excel downloads or Gmail sends recorded yet. Click{' '}
                  <strong>Download All Docs Excel (.xlsx)</strong> or{' '}
                  <strong>Send Excel to Gmail Now</strong> to record your first run.
                </div>
              ) : (
                <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                  {excelSchedule.logs.map((entry) => (
                    <div
                      key={entry.id}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60 flex items-start justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 dark:text-white truncate">
                          {entry.action === 'gmail-sent'
                            ? `Sent to ${entry.recipientEmail}`
                            : entry.action === 'auto-download'
                            ? 'Daily Auto-Download (.xlsx)'
                            : 'Manual Excel Download (.xlsx)'}
                        </p>
                        <p className="text-[10px] text-slate-500 truncate">
                          {entry.filename} · {entry.ordersCount} orders · ৳
                          {entry.totalRevenueBDT.toLocaleString()}
                        </p>
                      </div>
                      <span className="text-[10px] text-slate-400 shrink-0 tabular-nums">
                        {new Date(entry.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: COURIERS, LANDING PAGES & BACKUP */}
      {activeTab === 'system' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Couriers & Landing Pages */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Truck className="w-4 h-4 text-orange-600" /> Courier Gateway Master Controls
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('courier-integrations')}
                  className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
                >
                  API Keys & Webhooks →
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {state.couriers.map((courier) => (
                  <div
                    key={courier.id}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex flex-col justify-between gap-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          {courier.id}
                          {courier.isDefault && (
                            <span className="px-1.5 py-0.5 rounded bg-orange-100 text-orange-700 text-[9px] font-bold">
                              DEFAULT
                            </span>
                          )}
                        </p>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          Webhook: {courier.lastWebhookAgo}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateCourier({
                            ...courier,
                            connected: !courier.connected,
                            active: !courier.connected,
                          })
                        }
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                          courier.connected
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {courier.connected ? 'Connected' : 'Off'}
                      </button>
                    </div>
                    {!courier.isDefault && courier.connected && (
                      <button
                        type="button"
                        onClick={() => setDefaultCourier(courier.id)}
                        className="text-[11px] font-semibold text-indigo-600 hover:underline text-left cursor-pointer"
                      >
                        Make Default Courier
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-orange-600" /> Landing Pages Status
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('landing-page')}
                  className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
                >
                  Open Builder →
                </button>
              </div>
              <div className="space-y-2">
                {state.landingPages.map((lp) => (
                  <div
                    key={lp.id}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {lp.headline}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        /{lp.slug} · {lp.views} views · {lp.ordersCount} orders
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateLandingPage({
                          ...lp,
                          status: lp.status === 'published' ? 'draft' : 'published',
                        })
                      }
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer shrink-0 ${
                        lp.status === 'published'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {lp.status === 'published'
                        ? 'Live'
                        : lp.status === 'scheduled'
                        ? 'Scheduled'
                        : 'Draft'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* System Activity & JSON Backup */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-orange-600" /> Recent System Activity Log
              </h3>
              <div className="space-y-2">
                {activityFeed.map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 flex items-start justify-between gap-2 text-xs"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                          item.tone === 'rose'
                            ? 'bg-rose-500'
                            : item.tone === 'orange'
                            ? 'bg-orange-500'
                            : 'bg-emerald-500'
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800 dark:text-slate-200 truncate">
                          {item.title}
                        </p>
                        <p className="text-[10px] text-slate-500 truncate">{item.detail}</p>
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0">{item.time}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-orange-600" /> Workspace Backup & Reset
              </h3>
              <p className="text-[11px] text-slate-500">
                সকল অর্ডার, প্রোডাক্ট, কাস্টমার ও সেটিংস Excel (.xlsx) বা JSON ফাইলে ব্যাকআপ নিন।
              </p>
              <button
                type="button"
                onClick={handleDownloadAllExcelNow}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" /> Download All-Documents Excel (.xlsx)
              </button>
              <button
                type="button"
                onClick={handleExportJsonBackup}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-900 dark:bg-orange-600 text-white text-xs font-bold hover:brightness-110 cursor-pointer"
              >
                <Download className="w-4 h-4" /> Download Full JSON Backup
              </button>

              {!confirmCleanEntries ? (
                <button
                  type="button"
                  onClick={() => setConfirmCleanEntries(true)}
                  className="w-full inline-flex items-center justify-center gap-2 py-2 rounded-xl border border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-300 text-xs font-semibold hover:bg-amber-50 dark:hover:bg-amber-950/30 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Zero Stock & Clear All Entry Data
                </button>
              ) : (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-2">
                  <p className="text-[11px] font-bold text-amber-800 dark:text-amber-200 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" /> সব স্টক জিরো ও সব অর্ডার/লেজার/সাপ্লাই এন্ট্রি মুছবেন?
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        zeroStockAndClearEntries(false);
                        setConfirmCleanEntries(false);
                      }}
                      className="flex-1 py-1.5 px-2 rounded-lg bg-amber-600 text-white text-[11px] font-bold cursor-pointer"
                    >
                      Keep Products (Stock 0)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        zeroStockAndClearEntries(true);
                        setConfirmCleanEntries(false);
                      }}
                      className="flex-1 py-1.5 px-2 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                    >
                      Clear Products Too
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmCleanEntries(false)}
                      className="py-1.5 px-2.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="w-full inline-flex items-center justify-center gap-2 py-2 rounded-xl border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-xs font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset Workspace Data
                </button>
              ) : (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 space-y-2">
                  <p className="text-[11px] font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" /> Confirm reset to clean AS LUXURY workspace?
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        resetDemoData();
                        setConfirmReset(false);
                      }}
                      className="flex-1 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
                    >
                      Yes, Reset Data
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="flex-1 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: RECYCLE BIN (ADMIN-ONLY DELETED ORDERS ARCHIVE) */}
      {activeTab === 'recycle-bin' && <RecycleBinView onNavigate={onNavigate} />}

      {/* Mandatory Confirmation Modal before Sending via Gmail */}
      <GmailExcelConfirmModal
        open={showGmailModal}
        onClose={() => setShowGmailModal(false)}
        state={state}
        recipientEmail={excelSchedule.recipientEmail}
        onShowToast={showToast}
        onAuthChanged={(user, hasToken) => {
          setGmailUser(user);
          setGmailHasToken(hasToken);
        }}
      />
    </div>
  );
};
