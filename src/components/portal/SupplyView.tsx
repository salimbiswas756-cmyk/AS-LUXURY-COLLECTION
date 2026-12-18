import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Download,
  Edit3,
  PackageCheck,
  Plus,
  Receipt,
  Ruler,
  Scissors,
  Search,
  Trash2,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { usePortalStore } from '../../portal/usePortalStore';
import {
  SupplyPaymentEntry,
  SupplyPaymentRecord,
  SupplyRecord,
} from '../../portal/types';

type SupplyLedgerTab = 'fabric' | 'payment';
type PaymentFilterMode = 'all' | 'due' | 'paid';

const SIZE_PRESETS = ['36', '38', '40', '42', '44', '46', 'S', 'M', 'L', 'XL', 'XXL'];
const COLOR_PRESETS = [
  'Black',
  'Navy Blue',
  'Ivory Gold',
  'Emerald Green',
  'Maroon',
  'Charcoal Grey',
  'Olive',
  'White',
];
const DRESS_PRESETS = [
  'ব্লেজার (Blazer)',
  'পাঞ্জাবি সেট (Panjabi Set)',
  'প্রিন্স কোট (Prince Coat)',
  'শেরওয়ানি',
  'কটি (Waistcoat)',
];

function todayDateStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatBDT(amount: number): string {
  return `৳${Math.round(amount).toLocaleString('en-US')}`;
}

function calcExpectedPieces(yards: number, yardsPerPiece: number): number {
  if (!Number.isFinite(yards) || yards <= 0 || !Number.isFinite(yardsPerPiece) || yardsPerPiece <= 0) {
    return 0;
  }
  return Number((yards / yardsPerPiece).toFixed(2));
}

export const SupplyView: React.FC = () => {
  const {
    state,
    addSupplyRecord,
    updateSupplyRecord,
    deleteSupplyRecord,
    addSupplyPaymentRecord,
    updateSupplyPaymentRecord,
    deleteSupplyPaymentRecord,
    showToast,
  } = usePortalStore();

  const fabricRecords = state.supplyRecords || [];
  const paymentRecords = state.supplyPaymentRecords || [];

  // Active separate tab: 'fabric' vs 'payment'
  const [activeTab, setActiveTab] = useState<SupplyLedgerTab>('fabric');

  // Fabric Ledger filters
  const [fabricSearch, setFabricSearch] = useState('');
  const [fabricSupplierFilter, setFabricSupplierFilter] = useState('all');

  // Payment Ledger filters
  const [paymentSearch, setPaymentSearch] = useState('');
  const [paymentFilterMode, setPaymentFilterMode] = useState<PaymentFilterMode>('all');
  const [paymentSupplierFilter, setPaymentSupplierFilter] = useState('all');

  // ========== MODAL 1: Fabric Issue Add/Edit ==========
  const [fabricModalOpen, setFabricModalOpen] = useState(false);
  const [editingFabricId, setEditingFabricId] = useState<string | null>(null);
  const [issueDate, setIssueDate] = useState(todayDateStr());
  const [supplierName, setSupplierName] = useState('');
  const [supplierPhone, setSupplierPhone] = useState('');
  const [fabricName, setFabricName] = useState('');
  const [dressName, setDressName] = useState('ব্লেজার (Blazer)');
  const [fabricYards, setFabricYards] = useState('15');
  const [yardsPerPiece, setYardsPerPiece] = useState('1.5');
  const [expectedPiecesInput, setExpectedPiecesInput] = useState('10');
  const [manualExpectedOverride, setManualExpectedOverride] = useState(false);
  const [size, setSize] = useState('38, 40, 42');
  const [color, setColor] = useState('Navy Blue');
  const [fabricNote, setFabricNote] = useState('');
  const [deleteFabricConfirmId, setDeleteFabricConfirmId] = useState<string | null>(null);

  // ========== MODAL 2: Supply Payment Add/Edit ==========
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [editingPaymentId, setEditingPaymentId] = useState<string | null>(null);
  const [payDate, setPayDate] = useState(todayDateStr());
  const [paySupplierName, setPaySupplierName] = useState('');
  const [paySupplierPhone, setPaySupplierPhone] = useState('');
  const [payDressName, setPayDressName] = useState('ব্লেজার (Blazer)');
  const [payReceivedPieces, setPayReceivedPieces] = useState('0');
  const [payRatePerPiece, setPayRatePerPiece] = useState('450');
  const [payTotalBill, setPayTotalBill] = useState('0');
  const [manualBillOverride, setManualBillOverride] = useState(false);
  const [payPaidAmount, setPayPaidAmount] = useState('0');
  const [payNote, setPayNote] = useState('');
  const [payLinkedSupplyId, setPayLinkedSupplyId] = useState<string | undefined>(undefined);
  const [deletePaymentConfirmId, setDeletePaymentConfirmId] = useState<string | null>(null);

  // ========== MODAL 3: Quick Installment Payment / Receive Update ==========
  const [quickPayTarget, setQuickPayTarget] = useState<SupplyPaymentRecord | null>(null);
  const [quickPayDate, setQuickPayDate] = useState(todayDateStr());
  const [quickAddPieces, setQuickAddPieces] = useState('0');
  const [quickTotalBill, setQuickTotalBill] = useState('0');
  const [quickAddPaid, setQuickAddPaid] = useState('0');
  const [quickPayNote, setQuickPayNote] = useState('');

  // Summaries
  const fabricSummary = useMemo(() => {
    let totalYards = 0;
    let totalExpectedPieces = 0;
    const suppliers = new Set<string>();
    fabricRecords.forEach((r) => {
      totalYards += Number(r.fabricYards) || 0;
      totalExpectedPieces += Number(r.expectedPieces) || 0;
      if (r.supplierName.trim()) suppliers.add(r.supplierName.trim());
    });
    return {
      totalEntries: fabricRecords.length,
      totalYards: Number(totalYards.toFixed(2)),
      totalExpectedPieces: Number(totalExpectedPieces.toFixed(2)),
      supplierCount: suppliers.size,
      suppliers: Array.from(suppliers),
    };
  }, [fabricRecords]);

  const paymentSummary = useMemo(() => {
    let totalReceivedPieces = 0;
    let totalBill = 0;
    let totalPaid = 0;
    const suppliers = new Set<string>();
    paymentRecords.forEach((p) => {
      totalReceivedPieces += Number(p.receivedPieces) || 0;
      totalBill += Number(p.totalBillBDT) || 0;
      totalPaid += Number(p.paidAmountBDT) || 0;
      if (p.supplierName.trim()) suppliers.add(p.supplierName.trim());
    });
    const totalDue = Math.max(0, totalBill - totalPaid);
    return {
      totalEntries: paymentRecords.length,
      totalReceivedPieces,
      totalBill,
      totalPaid,
      totalDue,
      suppliers: Array.from(suppliers),
    };
  }, [paymentRecords]);

  const filteredFabricRecords = useMemo(() => {
    const q = fabricSearch.trim().toLowerCase();
    return fabricRecords.filter((r) => {
      if (fabricSupplierFilter !== 'all' && r.supplierName !== fabricSupplierFilter) return false;
      if (!q) return true;
      return (
        r.supplierName.toLowerCase().includes(q) ||
        (r.supplierPhone || '').toLowerCase().includes(q) ||
        (r.dressName || '').toLowerCase().includes(q) ||
        (r.fabricName || '').toLowerCase().includes(q) ||
        r.size.toLowerCase().includes(q) ||
        r.color.toLowerCase().includes(q) ||
        r.note.toLowerCase().includes(q) ||
        r.issueDate.includes(q)
      );
    });
  }, [fabricRecords, fabricSearch, fabricSupplierFilter]);

  const filteredPaymentRecords = useMemo(() => {
    const q = paymentSearch.trim().toLowerCase();
    return paymentRecords.filter((p) => {
      const due = Math.max(0, (p.totalBillBDT || 0) - (p.paidAmountBDT || 0));
      if (paymentSupplierFilter !== 'all' && p.supplierName !== paymentSupplierFilter) return false;
      if (paymentFilterMode === 'due' && due <= 0) return false;
      if (paymentFilterMode === 'paid' && (due > 0 || (p.totalBillBDT || 0) <= 0)) return false;
      if (!q) return true;
      return (
        p.supplierName.toLowerCase().includes(q) ||
        (p.supplierPhone || '').toLowerCase().includes(q) ||
        (p.dressName || '').toLowerCase().includes(q) ||
        p.note.toLowerCase().includes(q) ||
        p.paymentDate.includes(q)
      );
    });
  }, [paymentRecords, paymentSearch, paymentFilterMode, paymentSupplierFilter]);

  // ========== Fabric Handlers ==========
  const openAddFabricModal = () => {
    setEditingFabricId(null);
    setIssueDate(todayDateStr());
    setSupplierName('');
    setSupplierPhone('');
    setFabricName('');
    setDressName('ব্লেজার (Blazer)');
    setFabricYards('15');
    setYardsPerPiece('1.5');
    setExpectedPiecesInput('10');
    setManualExpectedOverride(false);
    setSize('38, 40, 42');
    setColor('Navy Blue');
    setFabricNote('');
    setFabricModalOpen(true);
  };

  const openEditFabricModal = (rec: SupplyRecord) => {
    setEditingFabricId(rec.id);
    setIssueDate(rec.issueDate);
    setSupplierName(rec.supplierName);
    setSupplierPhone(rec.supplierPhone || '');
    setFabricName(rec.fabricName || '');
    setDressName(rec.dressName || '');
    setFabricYards(String(rec.fabricYards));
    setYardsPerPiece(String(rec.yardsPerPiece || 1.5));
    setExpectedPiecesInput(String(rec.expectedPieces));
    setManualExpectedOverride(false);
    setSize(rec.size);
    setColor(rec.color);
    setFabricNote(rec.note);
    setFabricModalOpen(true);
  };

  const handleYardsOrRatioChange = (nextYards: string, nextRatio: string) => {
    setFabricYards(nextYards);
    setYardsPerPiece(nextRatio);
    if (!manualExpectedOverride) {
      setExpectedPiecesInput(String(calcExpectedPieces(Number(nextYards), Number(nextRatio))));
    }
  };

  const toggleSizeChip = (chip: string) => {
    const parts = size
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.includes(chip)) {
      setSize(parts.filter((p) => p !== chip).join(', '));
    } else {
      setSize([...parts, chip].join(', '));
    }
  };

  const toggleColorChip = (chip: string) => {
    const parts = color
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.includes(chip)) {
      setColor(parts.filter((p) => p !== chip).join(', '));
    } else {
      setColor([...parts, chip].join(', '));
    }
  };

  const handleSaveFabric = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierName.trim()) {
      showToast('দয়া করে কারিগর বা সাপ্লায়ারের নাম লিখুন।');
      return;
    }
    const yardsNum = Math.max(0, Number(fabricYards) || 0);
    const ratioNum = Math.max(0.1, Number(yardsPerPiece) || 1.5);
    const expectedNum = Math.max(
      0,
      Number(expectedPiecesInput) || calcExpectedPieces(yardsNum, ratioNum)
    );

    if (editingFabricId) {
      const existing = fabricRecords.find((r) => r.id === editingFabricId);
      if (existing) {
        updateSupplyRecord({
          ...existing,
          issueDate: issueDate || todayDateStr(),
          supplierName: supplierName.trim(),
          supplierPhone: supplierPhone.trim(),
          fabricName: fabricName.trim(),
          dressName: dressName.trim(),
          fabricYards: yardsNum,
          yardsPerPiece: ratioNum,
          expectedPieces: expectedNum,
          size: size.trim() || 'Free Size',
          color: color.trim() || 'Assorted',
          note: fabricNote.trim(),
        });
      }
    } else {
      addSupplyRecord({
        issueDate: issueDate || todayDateStr(),
        supplierName: supplierName.trim(),
        supplierPhone: supplierPhone.trim(),
        fabricName: fabricName.trim(),
        dressName: dressName.trim(),
        fabricYards: yardsNum,
        yardsPerPiece: ratioNum,
        expectedPieces: expectedNum,
        size: size.trim() || 'Free Size',
        color: color.trim() || 'Assorted',
        note: fabricNote.trim(),
        paymentDate: '',
        receivedPieces: 0,
        ratePerPieceBDT: 0,
        totalBillBDT: 0,
        paidAmountBDT: 0,
        paymentLogs: [],
      });
    }
    setFabricModalOpen(false);
  };

  // ========== Payment Handlers ==========
  const openAddPaymentModal = (prefillFromFabric?: SupplyRecord) => {
    setEditingPaymentId(null);
    setPayDate(todayDateStr());
    setPaySupplierName(prefillFromFabric?.supplierName || '');
    setPaySupplierPhone(prefillFromFabric?.supplierPhone || '');
    setPayDressName(prefillFromFabric?.dressName || 'ব্লেজার (Blazer)');
    const defaultPieces = prefillFromFabric ? Math.round(prefillFromFabric.expectedPieces) : 0;
    const defaultRate = 450;
    setPayReceivedPieces(String(defaultPieces));
    setPayRatePerPiece(String(defaultRate));
    setPayTotalBill(String(defaultPieces * defaultRate));
    setManualBillOverride(false);
    setPayPaidAmount('0');
    setPayNote(
      prefillFromFabric
        ? `${prefillFromFabric.fabricYards} গজ কাপড়ের (${prefillFromFabric.size}, ${prefillFromFabric.color}) সাপ্লাই বিল`
        : ''
    );
    setPayLinkedSupplyId(prefillFromFabric?.id);
    setActiveTab('payment');
    setPaymentModalOpen(true);
  };

  const openEditPaymentModal = (rec: SupplyPaymentRecord) => {
    setEditingPaymentId(rec.id);
    setPayDate(rec.paymentDate || todayDateStr());
    setPaySupplierName(rec.supplierName);
    setPaySupplierPhone(rec.supplierPhone || '');
    setPayDressName(rec.dressName || '');
    setPayReceivedPieces(String(rec.receivedPieces));
    setPayRatePerPiece(String(rec.ratePerPieceBDT || 0));
    setPayTotalBill(String(rec.totalBillBDT));
    setManualBillOverride(true);
    setPayPaidAmount(String(rec.paidAmountBDT));
    setPayNote(rec.note || '');
    setPayLinkedSupplyId(rec.linkedSupplyId);
    setPaymentModalOpen(true);
  };

  const handlePayPiecesOrRateChange = (nextPieces: string, nextRate: string) => {
    setPayReceivedPieces(nextPieces);
    setPayRatePerPiece(nextRate);
    if (!manualBillOverride) {
      const bill = Math.max(0, Math.round((Number(nextPieces) || 0) * (Number(nextRate) || 0)));
      setPayTotalBill(String(bill));
    }
  };

  const handleSavePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paySupplierName.trim()) {
      showToast('দয়া করে কারিগর বা সাপ্লায়ারের নাম লিখুন।');
      return;
    }
    const recPieces = Math.max(0, Number(payReceivedPieces) || 0);
    const rate = Math.max(0, Number(payRatePerPiece) || 0);
    const bill = Math.max(0, Number(payTotalBill) || 0);
    const paid = Math.max(0, Number(payPaidAmount) || 0);

    if (editingPaymentId) {
      const existing = paymentRecords.find((p) => p.id === editingPaymentId);
      if (existing) {
        updateSupplyPaymentRecord({
          ...existing,
          paymentDate: payDate || todayDateStr(),
          supplierName: paySupplierName.trim(),
          supplierPhone: paySupplierPhone.trim(),
          dressName: payDressName.trim(),
          receivedPieces: recPieces,
          ratePerPieceBDT: rate,
          totalBillBDT: bill,
          paidAmountBDT: paid,
          note: payNote.trim(),
          linkedSupplyId: payLinkedSupplyId,
        });
      }
    } else {
      const logs: SupplyPaymentEntry[] =
        paid > 0 || recPieces > 0
          ? [
              {
                id: `spay-log-${Date.now()}`,
                date: payDate || todayDateStr(),
                amountBDT: paid,
                receivedPiecesAdded: recPieces,
                note: payNote.trim() || 'প্রাথমিক বিল ও পেমেন্ট',
              },
            ]
          : [];
      addSupplyPaymentRecord({
        paymentDate: payDate || todayDateStr(),
        supplierName: paySupplierName.trim(),
        supplierPhone: paySupplierPhone.trim(),
        dressName: payDressName.trim(),
        receivedPieces: recPieces,
        ratePerPieceBDT: rate,
        totalBillBDT: bill,
        paidAmountBDT: paid,
        note: payNote.trim(),
        linkedSupplyId: payLinkedSupplyId,
        paymentLogs: logs,
      });
    }
    setPaymentModalOpen(false);
  };

  const openQuickPayModal = (rec: SupplyPaymentRecord) => {
    setQuickPayTarget(rec);
    setQuickPayDate(todayDateStr());
    setQuickAddPieces('0');
    setQuickTotalBill(String(rec.totalBillBDT));
    setQuickAddPaid(String(Math.max(0, rec.totalBillBDT - rec.paidAmountBDT)));
    setQuickPayNote('');
  };

  const handleQuickPaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickPayTarget) return;
    const addPieces = Math.max(0, Number(quickAddPieces) || 0);
    const nextPieces = quickPayTarget.receivedPieces + addPieces;
    const nextBill = Math.max(0, Number(quickTotalBill) || 0);
    const addPaid = Math.max(0, Number(quickAddPaid) || 0);
    const nextPaid = quickPayTarget.paidAmountBDT + addPaid;

    const newLog: SupplyPaymentEntry = {
      id: `spay-log-${Date.now()}`,
      date: quickPayDate || todayDateStr(),
      amountBDT: addPaid,
      receivedPiecesAdded: addPieces,
      note:
        quickPayNote.trim() ||
        `${addPieces > 0 ? `${addPieces} পিস রিসিভ · ` : ''}${formatBDT(addPaid)} পেমেন্ট`,
    };

    updateSupplyPaymentRecord({
      ...quickPayTarget,
      paymentDate: quickPayDate || quickPayTarget.paymentDate || todayDateStr(),
      receivedPieces: nextPieces,
      totalBillBDT: nextBill,
      paidAmountBDT: nextPaid,
      paymentLogs: [newLog, ...(quickPayTarget.paymentLogs || [])],
    });
    setQuickPayTarget(null);
  };

  // ========== CSV Exports ==========
  const handleExportFabricCsv = () => {
    const header = [
      'তারিখ',
      'কাকে দিয়েছি',
      'মোবাইল',
      'ড্রেস / কাপড়',
      'কত গজ কাপড়',
      'প্রতি পিস গজ',
      '১.৫ গজ ধরে কত পিস ড্রেস',
      'কি সাইজ',
      'কি কালার',
      'নোট',
    ];
    const rows = filteredFabricRecords.map((r) =>
      [
        r.issueDate,
        r.supplierName,
        r.supplierPhone || '',
        [r.dressName, r.fabricName].filter(Boolean).join(' - '),
        r.fabricYards,
        r.yardsPerPiece,
        r.expectedPieces,
        r.size,
        r.color,
        r.note,
      ]
        .map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`)
        .join(',')
    );
    const csv = '\uFEFF' + [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AS-Luxury-Fabric-Supply-${todayDateStr()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('কাপড় প্রদানের Excel (CSV) ডাউনলোড হয়েছে।');
  };

  const handleExportPaymentCsv = () => {
    const header = [
      'সাপ্লাই পেমেন্ট তারিখ',
      'কারিগর / সাপ্লায়ার',
      'মোবাইল',
      'ড্রেস',
      'কতো পিস রিসিভ',
      'রেট / পিস (BDT)',
      'কতো বিল (BDT)',
      'পেমেন্ট জমা (BDT)',
      'পেমেন্ট বাকি (BDT)',
      'নোট',
    ];
    const rows = filteredPaymentRecords.map((p) => {
      const due = Math.max(0, (p.totalBillBDT || 0) - (p.paidAmountBDT || 0));
      return [
        p.paymentDate,
        p.supplierName,
        p.supplierPhone || '',
        p.dressName || '',
        p.receivedPieces,
        p.ratePerPieceBDT,
        p.totalBillBDT,
        p.paidAmountBDT,
        due,
        p.note,
      ]
        .map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`)
        .join(',');
    });
    const csv = '\uFEFF' + [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AS-Luxury-Supply-Payment-${todayDateStr()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('সাপ্লাই পেমেন্টের Excel (CSV) ডাউনলোড হয়েছে।');
  };

  const modalPaymentDue = Math.max(
    0,
    (Number(payTotalBill) || 0) - (Number(payPaidAmount) || 0)
  );
  const quickDuePreview = quickPayTarget
    ? Math.max(
        0,
        (Number(quickTotalBill) || 0) -
          (quickPayTarget.paidAmountBDT + (Number(quickAddPaid) || 0))
      )
    : 0;

  return (
    <div className="space-y-5">
      {/* Top Header + Separate Ledger Tab Switcher */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-orange-500/10 text-[#EA580C] flex items-center justify-center shrink-0">
              {activeTab === 'fabric' ? (
                <Scissors className="w-5 h-5" />
              ) : (
                <Wallet className="w-5 h-5" />
              )}
            </span>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                {activeTab === 'fabric'
                  ? 'কাপড় প্রদান হিসাব (Fabric Issue Ledger)'
                  : 'সাপ্লাই পেমেন্ট হিসাব (Supply Payment Ledger)'}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {activeTab === 'fabric'
                  ? 'তারিখ, কাকে কত গজ কাপড় দিয়েছেন, ১.৫ গজ ধরে কত পিস ড্রেস, সাইজ, কালার ও নোটের আলাদা হিসাব'
                  : 'সাপ্লাই পেমেন্ট তারিখ, কতো পিস রিসিভ, মোট বিল, পরিশোধিত পেমেন্ট ও পেমেন্ট বাকির আলাদা হিসাব'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {activeTab === 'fabric' ? (
              <>
                <button
                  type="button"
                  onClick={handleExportFabricCsv}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  কাপড় হিসাব CSV
                </button>
                <button
                  type="button"
                  onClick={openAddFabricModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  + কাপড় প্রদান এন্ট্রি
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleExportPaymentCsv}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  পেমেন্ট হিসাব CSV
                </button>
                <button
                  type="button"
                  onClick={() => openAddPaymentModal()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold shadow-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  + সাপ্লাই পেমেন্ট এন্ট্রি
                </button>
              </>
            )}
          </div>
        </div>

        {/* Two Completely Separate Account Switcher Tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={() => setActiveTab('fabric')}
            className={`flex items-center justify-between px-4 py-3 rounded-xl border text-left transition-all cursor-pointer ${
              activeTab === 'fabric'
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Scissors className="w-4 h-4 shrink-0" />
              <div>
                <div className="text-xs font-bold">১. কাপড় প্রদান হিসাব (Fabric Supply)</div>
                <div
                  className={`text-[11px] ${
                    activeTab === 'fabric' ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  গজ, ১.৫ গজ ধরে পিস, সাইজ, কালার ও নোট
                </div>
              </div>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-lg text-xs font-extrabold tabular-nums ${
                activeTab === 'fabric'
                  ? 'bg-white/20 text-white'
                  : 'bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300'
              }`}
            >
              {fabricSummary.totalYards} গজ
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('payment')}
            className={`flex items-center justify-between px-4 py-3 rounded-xl border text-left transition-all cursor-pointer ${
              activeTab === 'payment'
                ? 'bg-[#EA580C] text-white border-[#EA580C] shadow-sm'
                : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-orange-400'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Receipt className="w-4 h-4 shrink-0" />
              <div>
                <div className="text-xs font-bold">২. সাপ্লাই পেমেন্ট হিসাব (Supply Payment)</div>
                <div
                  className={`text-[11px] ${
                    activeTab === 'payment' ? 'text-orange-100' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  পেমেন্ট তারিখ, রিসিভ পিস, বিল ও পেমেন্ট বাকি
                </div>
              </div>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-lg text-xs font-extrabold tabular-nums ${
                activeTab === 'payment'
                  ? 'bg-white/20 text-white'
                  : paymentSummary.totalDue > 0
                    ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                    : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              বাকি {formatBDT(paymentSummary.totalDue)}
            </span>
          </button>
        </div>
      </div>

      {/* ==================== TAB 1: কাপড় প্রদান হিসাব ==================== */}
      {activeTab === 'fabric' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  মোট কাপড় প্রদান
                </span>
                <Ruler className="w-4 h-4 text-indigo-500" />
              </div>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1.5 tabular-nums">
                {fabricSummary.totalYards} গজ
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                মোট {fabricSummary.totalEntries}টি কাপড় প্রদান এন্ট্রি
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  ১.৫ গজ ধরে মোট ড্রেস হিসাব
                </span>
                <Scissors className="w-4 h-4 text-emerald-500" />
              </div>
              <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1.5 tabular-nums">
                {fabricSummary.totalExpectedPieces} পিস
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                প্রতি ড্রেস ১.৫ গজ (অথবা কাস্টম গজ) অনুপাতে
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  মোট কারিগর / সাপ্লায়ার
                </span>
                <User className="w-4 h-4 text-orange-500" />
              </div>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1.5 tabular-nums">
                {fabricSummary.supplierCount} জন
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                যাদের কাছে কাপড় দেওয়া হয়েছে
              </p>
            </div>
          </div>

          {/* Search & Supplier Filter */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={fabricSearch}
                onChange={(e) => setFabricSearch(e.target.value)}
                placeholder="নাম, তারিখ, সাইজ, কালার বা নোট দিয়ে খুঁজুন..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>

            <select
              value={fabricSupplierFilter}
              onChange={(e) => setFabricSupplierFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              <option value="all">সব কারিগর / সাপ্লায়ার</option>
              {fabricSummary.suppliers.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          {/* Fabric Issue Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[880px]">
                <thead>
                  <tr className="bg-indigo-50/70 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-200 uppercase">
                    <th className="py-3.5 px-4">তারিখ</th>
                    <th className="py-3.5 px-4">কাকে কাপড় দিয়েছি</th>
                    <th className="py-3.5 px-4">কত গজ ও ১.৫ গজ ধরে পিস</th>
                    <th className="py-3.5 px-4">কি সাইজ</th>
                    <th className="py-3.5 px-4">কি কালার</th>
                    <th className="py-3.5 px-4">নোট</th>
                    <th className="py-3.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {filteredFabricRecords.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-12 text-center text-slate-400 dark:text-slate-500"
                      >
                        কোনো কাপড় প্রদানের হিসাব পাওয়া যায়নি।
                      </td>
                    </tr>
                  ) : (
                    filteredFabricRecords.map((rec) => (
                      <tr
                        key={rec.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors align-top"
                      >
                        <td className="py-3.5 px-4 whitespace-nowrap font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                          {rec.issueDate}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                            <span>{rec.supplierName}</span>
                          </div>
                          {rec.supplierPhone && (
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                              {rec.supplierPhone}
                            </div>
                          )}
                          {(rec.dressName || rec.fabricName) && (
                            <div className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium mt-1">
                              {[rec.dressName, rec.fabricName].filter(Boolean).join(' · ')}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums">
                          <div className="font-extrabold text-slate-900 dark:text-white text-[13px]">
                            {rec.fabricYards} গজ
                          </div>
                          <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-bold mt-0.5">
                            {rec.yardsPerPiece || 1.5} গজ ধরে = {rec.expectedPieces} পিস ড্রেস
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-bold text-indigo-600 dark:text-indigo-400">
                          {rec.size}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-800 dark:text-slate-200">
                          {rec.color}
                        </td>
                        <td className="py-3.5 px-4 max-w-[260px]">
                          <p className="text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                            {rec.note || '—'}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openAddPaymentModal(rec)}
                              title="এই এন্ট্রির জন্য পেমেন্ট হিসাবে যোগ করুন"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EA580C] hover:bg-orange-700 text-white text-[11px] font-bold cursor-pointer"
                            >
                              পেমেন্টে নিন <ArrowRight className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditFabricModal(rec)}
                              title="Edit"
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            {deleteFabricConfirmId === rec.id ? (
                              <div className="inline-flex items-center gap-1 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg px-1.5 py-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    deleteSupplyRecord(rec.id);
                                    setDeleteFabricConfirmId(null);
                                  }}
                                  className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteFabricConfirmId(null)}
                                  className="text-[10px] text-slate-500 cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setDeleteFabricConfirmId(rec.id)}
                                title="Delete"
                                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ==================== TAB 2: সাপ্লাই পেমেন্ট হিসাব ==================== */}
      {activeTab === 'payment' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  মোট রিসিভ পিস
                </span>
                <PackageCheck className="w-4 h-4 text-emerald-500" />
              </div>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1.5 tabular-nums">
                {paymentSummary.totalReceivedPieces} পিস
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                মোট {paymentSummary.totalEntries}টি পেমেন্ট বিল এন্ট্রি
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  মোট সাপ্লাই বিল
                </span>
                <Receipt className="w-4 h-4 text-blue-500" />
              </div>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1.5 tabular-nums">
                {formatBDT(paymentSummary.totalBill)}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                রিসিভ ড্রেস বাবদ মোট বিল
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  মোট পেমেন্ট জমা
                </span>
                <Wallet className="w-4 h-4 text-emerald-500" />
              </div>
              <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1.5 tabular-nums">
                {formatBDT(paymentSummary.totalPaid)}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                পরিশোধকৃত টাকা
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/50 rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                  মোট পেমেন্ট বাকি
                </span>
                <Calendar className="w-4 h-4 text-rose-500" />
              </div>
              <p className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 mt-1.5 tabular-nums">
                {formatBDT(paymentSummary.totalDue)}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                কারিগর/সাপ্লায়ারদের বকেয়া
              </p>
            </div>
          </div>

          {/* Payment Filter Bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'all', label: 'সব পেমেন্ট' },
                { id: 'due', label: 'পেমেন্ট বাকি (Due)' },
                { id: 'paid', label: 'সম্পূর্ণ পরিশোধিত (Paid)' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPaymentFilterMode(tab.id as PaymentFilterMode)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    paymentFilterMode === tab.id
                      ? 'bg-[#EA580C] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <select
                value={paymentSupplierFilter}
                onChange={(e) => setPaymentSupplierFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <option value="all">সব কারিগর / সাপ্লায়ার</option>
                {paymentSummary.suppliers.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>

              <div className="relative min-w-[230px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={paymentSearch}
                  onChange={(e) => setPaymentSearch(e.target.value)}
                  placeholder="সাপ্লায়ার, তারিখ বা নোট খুঁজুন..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                />
              </div>
            </div>
          </div>

          {/* Payment Ledger Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[960px]">
                <thead>
                  <tr className="bg-orange-50/70 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-200 uppercase">
                    <th className="py-3.5 px-4">সাপ্লাই পেমেন্ট তারিখ</th>
                    <th className="py-3.5 px-4">কারিগর / সাপ্লায়ার</th>
                    <th className="py-3.5 px-4">কতো পিস রিসিভ</th>
                    <th className="py-3.5 px-4">কতো বিল</th>
                    <th className="py-3.5 px-4">পেমেন্ট জমা</th>
                    <th className="py-3.5 px-4">পেমেন্ট বাকি</th>
                    <th className="py-3.5 px-4">নোট</th>
                    <th className="py-3.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {filteredPaymentRecords.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-12 text-center text-slate-400 dark:text-slate-500"
                      >
                        কোনো সাপ্লাই পেমেন্ট হিসাব পাওয়া যায়নি।
                      </td>
                    </tr>
                  ) : (
                    filteredPaymentRecords.map((p) => {
                      const due = Math.max(0, (p.totalBillBDT || 0) - (p.paidAmountBDT || 0));
                      return (
                        <tr
                          key={p.id}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors align-top"
                        >
                          <td className="py-3.5 px-4 whitespace-nowrap font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                            {p.paymentDate || '—'}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                              <User className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                              <span>{p.supplierName}</span>
                            </div>
                            {p.supplierPhone && (
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                                {p.supplierPhone}
                              </div>
                            )}
                            {p.dressName && (
                              <div className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium mt-1">
                                {p.dressName}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                            <div className="font-extrabold text-slate-900 dark:text-white text-[13px]">
                              {p.receivedPieces} পিস
                            </div>
                            {p.ratePerPieceBDT > 0 && (
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                রেট: {formatBDT(p.ratePerPieceBDT)} / পিস
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap font-extrabold text-slate-900 dark:text-white tabular-nums">
                            {formatBDT(p.totalBillBDT)}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                            {formatBDT(p.paidAmountBDT)}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                            {due > 0 ? (
                              <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 font-extrabold">
                                বাকি {formatBDT(due)}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-bold">
                                <CheckCircle2 className="w-3 h-3" /> ৳0 (Paid)
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 max-w-[220px]">
                            <p className="text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                              {p.note || '—'}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openQuickPayModal(p)}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                              >
                                + জমা / রিসিভ
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditPaymentModal(p)}
                                title="Edit Payment"
                                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              {deletePaymentConfirmId === p.id ? (
                                <div className="inline-flex items-center gap-1 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg px-1.5 py-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      deleteSupplyPaymentRecord(p.id);
                                      setDeletePaymentConfirmId(null);
                                    }}
                                    className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeletePaymentConfirmId(null)}
                                    className="text-[10px] text-slate-500 cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setDeletePaymentConfirmId(p.id)}
                                  title="Delete"
                                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ==================== MODAL 1: Fabric Issue Form ==================== */}
      {fabricModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingFabricId ? 'কাপড় প্রদানের তথ্য এডিট করুন' : 'নতুন কাপড় প্রদান এন্ট্রি'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  তারিখ, কারিগর, কত গজ (১.৫ গজ ধরে পিস), সাইজ, কালার ও নোট
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFabricModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveFabric} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    তারিখ *
                  </label>
                  <input
                    type="date"
                    required
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    কাকে কাপড় দিয়েছি *
                  </label>
                  <input
                    type="text"
                    required
                    value={supplierName}
                    onChange={(e) => setSupplierName(e.target.value)}
                    placeholder="যেমন: মাস্টার রহিম"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    মোবাইল নম্বর (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    value={supplierPhone}
                    onChange={(e) => setSupplierPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    কোন ড্রেস
                  </label>
                  <input
                    type="text"
                    value={dressName}
                    onChange={(e) => setDressName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {DRESS_PRESETS.map((dp) => (
                      <button
                        key={dp}
                        type="button"
                        onClick={() => setDressName(dp)}
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                          dressName === dp
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {dp}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    কাপড়ের নাম / ধরন (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    value={fabricName}
                    onChange={(e) => setFabricName(e.target.value)}
                    placeholder="যেমন: Cotton-Silk, Wool Blend"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900 rounded-xl p-3">
                <div>
                  <label className="block font-bold text-indigo-900 dark:text-indigo-200 mb-1">
                    কত গজ কাপড় দিয়েছি *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    required
                    value={fabricYards}
                    onChange={(e) => handleYardsOrRatioChange(e.target.value, yardsPerPiece)}
                    className="w-full px-3 py-2 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-bold text-indigo-900 dark:text-indigo-200 mb-1">
                    প্রতি পিস কত গজ (ডিফল্ট 1.5)
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min="0.1"
                    value={yardsPerPiece}
                    onChange={(e) => handleYardsOrRatioChange(fabricYards, e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-bold text-emerald-700 dark:text-emerald-300 mb-1">
                    ১.৫ গজ ধরে কত পিস ড্রেস
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={expectedPiecesInput}
                    onChange={(e) => {
                      setManualExpectedOverride(true);
                      setExpectedPiecesInput(e.target.value);
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 font-extrabold tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    কি সাইজ
                  </label>
                  <input
                    type="text"
                    value={size}
                    onChange={(e) => setSize(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {SIZE_PRESETS.map((s) => {
                      const selected = size
                        .split(',')
                        .map((x) => x.trim())
                        .includes(s);
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() => toggleSizeChip(s)}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                            selected
                              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {s}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    কি কালার
                  </label>
                  <input
                    type="text"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {COLOR_PRESETS.map((c) => {
                      const selected = color
                        .split(',')
                        .map((x) => x.trim())
                        .includes(c);
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => toggleColorChip(c)}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                            selected
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {c}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  নোট (Note)
                </label>
                <textarea
                  rows={2}
                  value={fabricNote}
                  onChange={(e) => setFabricNote(e.target.value)}
                  placeholder="কাপড়, ডিজাইন বা কাজের নোট লিখুন..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setFabricModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
                >
                  {editingFabricId ? 'আপডেট সেভ করুন' : 'কাপড় এন্ট্রি সেভ করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL 2: Supply Payment Form ==================== */}
      {paymentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-xl max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingPaymentId ? 'সাপ্লাই পেমেন্ট এডিট করুন' : 'নতুন সাপ্লাই পেমেন্ট এন্ট্রি'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  সাপ্লাই পেমেন্ট তারিখ, রিসিভ পিস, মোট বিল, জমা ও পেমেন্ট বাকি
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPaymentModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePayment} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    সাপ্লাই পেমেন্ট তারিখ *
                  </label>
                  <input
                    type="date"
                    required
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    কারিগর / সাপ্লায়ার *
                  </label>
                  <input
                    type="text"
                    required
                    list="supply-suppliers-list"
                    value={paySupplierName}
                    onChange={(e) => setPaySupplierName(e.target.value)}
                    placeholder="যেমন: মাস্টার রহিম"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                  <datalist id="supply-suppliers-list">
                    {fabricSummary.suppliers.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    মোবাইল নম্বর (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    value={paySupplierPhone}
                    onChange={(e) => setPaySupplierPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    ড্রেসের নাম
                  </label>
                  <input
                    type="text"
                    value={payDressName}
                    onChange={(e) => setPayDressName(e.target.value)}
                    placeholder="যেমন: ব্লেজার / পাঞ্জাবি সেট"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-orange-50/60 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-900/50 rounded-xl p-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    কতো পিস রিসিভ *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={payReceivedPieces}
                    onChange={(e) =>
                      handlePayPiecesOrRateChange(e.target.value, payRatePerPiece)
                    }
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    রেট / পিস (৳)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={payRatePerPiece}
                    onChange={(e) =>
                      handlePayPiecesOrRateChange(payReceivedPieces, e.target.value)
                    }
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    কতো বিল (৳) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={payTotalBill}
                    onChange={(e) => {
                      setManualBillOverride(true);
                      setPayTotalBill(e.target.value);
                    }}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-extrabold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    পেমেন্ট জমা (৳)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={payPaidAmount}
                    onChange={(e) => setPayPaidAmount(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 font-extrabold tabular-nums"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 rounded-xl px-3.5 py-2.5">
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  পেমেন্ট বাকি (Auto Due):
                </span>
                <span
                  className={`text-sm font-extrabold tabular-nums ${
                    modalPaymentDue > 0 ? 'text-rose-600' : 'text-emerald-600'
                  }`}
                >
                  {formatBDT(modalPaymentDue)}
                </span>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  পেমেন্ট নোট
                </label>
                <textarea
                  rows={2}
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  placeholder="যেমন: বিকাশ / নগদ পেমেন্ট, বা বাকি টাকা কবে দেওয়া হবে..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setPaymentModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white font-bold cursor-pointer"
                >
                  {editingPaymentId ? 'আপডেট সেভ করুন' : 'পেমেন্ট সেভ করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL 3: Quick Installment Payment / Receive ==================== */}
      {quickPayTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  নতুন রিসিভ ও পেমেন্ট জমা
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {quickPayTarget.supplierName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuickPayTarget(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleQuickPaySubmit} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-2 bg-slate-50 dark:bg-slate-800/60 rounded-xl p-3 text-center tabular-nums">
                <div>
                  <div className="text-[10px] text-slate-500">মোট বিল</div>
                  <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                    {formatBDT(quickPayTarget.totalBillBDT)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">আগে জমা</div>
                  <div className="font-bold text-emerald-600 mt-0.5">
                    {formatBDT(quickPayTarget.paidAmountBDT)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">আগের বাকি</div>
                  <div className="font-bold text-rose-600 mt-0.5">
                    {formatBDT(
                      Math.max(0, quickPayTarget.totalBillBDT - quickPayTarget.paidAmountBDT)
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    পেমেন্ট তারিখ *
                  </label>
                  <input
                    type="date"
                    required
                    value={quickPayDate}
                    onChange={(e) => setQuickPayDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    নতুন রিসিভ পিস
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={quickAddPieces}
                    onChange={(e) => {
                      const add = Math.max(0, Number(e.target.value) || 0);
                      setQuickAddPieces(e.target.value);
                      if (quickPayTarget.ratePerPieceBDT > 0) {
                        setQuickTotalBill(
                          String(
                            Math.round(
                              (quickPayTarget.receivedPieces + add) *
                                quickPayTarget.ratePerPieceBDT
                            )
                          )
                        );
                      }
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    মোট বিল (৳)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={quickTotalBill}
                    onChange={(e) => setQuickTotalBill(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    আজ জমা দিলাম (৳)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={quickAddPaid}
                    onChange={(e) => setQuickAddPaid(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 font-extrabold tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  নোট (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  value={quickPayNote}
                  onChange={(e) => setQuickPayNote(e.target.value)}
                  placeholder="যেমন: বিকাশ / নগদ পেমেন্ট"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-between bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 rounded-xl px-3.5 py-2.5">
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  জমার পর পেমেন্ট বাকি:
                </span>
                <span
                  className={`text-sm font-extrabold tabular-nums ${
                    quickDuePreview > 0 ? 'text-rose-600' : 'text-emerald-600'
                  }`}
                >
                  {formatBDT(quickDuePreview)}
                </span>
              </div>

              {quickPayTarget.paymentLogs && quickPayTarget.paymentLogs.length > 0 && (
                <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
                  <div className="text-[11px] font-bold text-slate-500 mb-1.5">
                    পেমেন্ট হিস্ট্রি
                  </div>
                  <div className="max-h-24 overflow-y-auto space-y-1">
                    {quickPayTarget.paymentLogs.map((log) => (
                      <div
                        key={log.id}
                        className="flex items-center justify-between text-[11px] bg-slate-50 dark:bg-slate-800/60 px-2.5 py-1.5 rounded-lg"
                      >
                        <span className="text-slate-600 dark:text-slate-300">
                          {log.date} · {log.note || 'পেমেন্ট'}
                        </span>
                        <span className="font-bold text-emerald-600 tabular-nums">
                          {formatBDT(log.amountBDT)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setQuickPayTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                >
                  জমা সেভ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
