import React, { useMemo, useState } from 'react';
import {
  Mail,
  FileSpreadsheet,
  X,
  CheckCircle2,
  AlertTriangle,
  Send,
  Download,
  Loader2,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { PortalState } from '../../portal/types';
import {
  buildAdminAllDocumentsWorkbook,
  downloadAdminAllDocumentsExcel,
} from '../../utils/adminExcelExport';
import {
  getGmailAccessToken,
  getSignedInGmailUser,
  sendExcelReportViaGmail,
  signInWithGoogleForGmail,
  signOutGmail,
} from '../../utils/gmailClient';
import {
  DEFAULT_GMAIL_RECIPIENT,
  recordDailyExcelRun,
} from '../../utils/dailyExcelSchedule';

interface GoogleSignInButtonProps {
  onClick: () => void;
  disabled?: boolean;
  label?: string;
}

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  onClick,
  disabled = false,
  label = 'Sign in with Google',
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center justify-center gap-3 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 active:bg-slate-100 text-[#1F1F1F] border border-[#747775]/40 shadow-xs text-[13px] font-medium tracking-[0.25px] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
    >
      <svg
        version="1.1"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 48 48"
        className="w-[18px] h-[18px] shrink-0"
        aria-hidden="true"
      >
        <path
          fill="#EA4335"
          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
        />
        <path
          fill="#4285F4"
          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
        />
        <path
          fill="#FBBC05"
          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
        />
        <path
          fill="#34A853"
          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
        />
        <path fill="none" d="M0 0h48v48H0z" />
      </svg>
      <span>{label}</span>
    </button>
  );
};

interface GmailExcelConfirmModalProps {
  open: boolean;
  onClose: () => void;
  state: PortalState;
  recipientEmail: string;
  onShowToast: (msg: string) => void;
  onAuthChanged?: (user: User | null, hasToken: boolean) => void;
}

export const GmailExcelConfirmModal: React.FC<GmailExcelConfirmModalProps> = ({
  open,
  onClose,
  state,
  recipientEmail,
  onShowToast,
  onAuthChanged,
}) => {
  const [connecting, setConnecting] = useState(false);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sentMessageId, setSentMessageId] = useState<string | null>(null);
  const [tokenVersion, setTokenVersion] = useState(0);

  const built = useMemo(() => {
    if (!open) return null;
    return buildAdminAllDocumentsWorkbook(state);
  }, [open, state]);

  if (!open || !built) return null;

  const targetEmail = recipientEmail.trim() || DEFAULT_GMAIL_RECIPIENT;
  const activeToken = getGmailAccessToken();
  const signedUser = getSignedInGmailUser();
  const isConnected = Boolean(activeToken && signedUser);
  const todayStr = new Date().toISOString().slice(0, 10);
  const emailSubject = `${state.shopSettings.shopName} — Daily All-Documents Excel Report (${todayStr})`;

  const handleConnectGoogle = async () => {
    setErrorMsg(null);
    setConnecting(true);
    try {
      const res = await signInWithGoogleForGmail();
      setTokenVersion((v) => v + 1);
      onAuthChanged?.(res?.user ?? null, Boolean(res?.accessToken));
      if (res?.user?.email) {
        onShowToast(`Connected Google Gmail as ${res.user.email}`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      setErrorMsg(msg);
    } finally {
      setConnecting(false);
    }
  };

  const handleSignOut = async () => {
    await signOutGmail();
    setTokenVersion((v) => v + 1);
    onAuthChanged?.(null, false);
  };

  const handleConfirmAndSend = async () => {
    const token = getGmailAccessToken();
    if (!token) {
      setErrorMsg('Please sign in with Google first to authorize Gmail delivery.');
      return;
    }

    setErrorMsg(null);
    setSending(true);
    try {
      const bodyText = [
        `Hello,`,
        ``,
        `Attached is the daily AS LUXURY Admin Panel All-Documents Excel workbook (.xlsx) for ${todayStr}.`,
        ``,
        `Summary Included:`,
        `- Orders: ${built.summary.ordersCount}`,
        `- Gross Revenue: BDT ${built.summary.totalRevenueBDT.toLocaleString()}`,
        `- Products: ${built.summary.productsCount}`,
        `- Unique Customers: ${built.summary.customersCount}`,
        `- Pre-Orders: ${built.summary.preOrdersCount}`,
        `- Staff & Permissions: ${built.summary.staffCount}`,
        ``,
        `Excel Sheets: ${built.summary.sheetNames.join(', ')}`,
        ``,
        `Sent via ${state.shopSettings.shopName} Admin Panel`,
      ].join('\n');

      const result = await sendExcelReportViaGmail({
        accessToken: token,
        toEmail: targetEmail,
        subject: emailSubject,
        bodyText,
        filename: built.filename,
        base64Xlsx: built.base64Xlsx,
      });

      recordDailyExcelRun({
        action: 'gmail-sent',
        filename: built.filename,
        recipientEmail: targetEmail,
        ordersCount: built.summary.ordersCount,
        totalRevenueBDT: built.summary.totalRevenueBDT,
        messageId: result.id,
      });

      setSentMessageId(result.id);
      onShowToast(`Excel report sent via Gmail to ${targetEmail}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to send via Gmail.';
      setErrorMsg(msg);
      setTokenVersion((v) => v + 1);
      onAuthChanged?.(getSignedInGmailUser(), Boolean(getGmailAccessToken()));
    } finally {
      setSending(false);
    }
  };

  const handleDownloadOnly = () => {
    const summary = downloadAdminAllDocumentsExcel(state);
    recordDailyExcelRun({
      action: 'manual-download',
      filename: summary.filename,
      ordersCount: summary.ordersCount,
      totalRevenueBDT: summary.totalRevenueBDT,
    });
    onShowToast(`Downloaded ${summary.filename}`);
  };

  return (
    <div
      key={tokenVersion}
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 no-print"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#18181B] to-[#2B1810] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-600 flex items-center justify-center">
              <Mail className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-bold">
                Confirm Daily Excel Email Delivery (Gmail)
              </h3>
              <p className="text-[11px] text-stone-300">
                All AS LUXURY Admin Panel documents formatted as 7-sheet .xlsx
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-300 hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          {/* Email Preview Card */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500 font-semibold">Recipient Gmail:</span>
              <span className="font-bold text-slate-900 dark:text-white">{targetEmail}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500 font-semibold">Subject:</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[340px]">
                {emailSubject}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500 font-semibold">Excel Attachment:</span>
              <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-400">
                <FileSpreadsheet className="w-3.5 h-3.5" />
                {built.filename}
              </span>
            </div>
            <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
              <p className="text-[11px] font-semibold text-slate-500 mb-1.5">
                7 Workbook Sheets ({built.summary.ordersCount} Orders · ৳
                {built.summary.totalRevenueBDT.toLocaleString()} Revenue):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {built.summary.sheetNames.map((sheet) => (
                  <span
                    key={sheet}
                    className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-700 dark:text-slate-300"
                  >
                    {sheet}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Google Account Auth Gate */}
          {!isConnected ? (
            <div className="rounded-xl border border-orange-200 dark:border-orange-900/50 bg-orange-50/60 dark:bg-orange-950/20 p-4 space-y-3">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold text-slate-900 dark:text-white">
                    Connect Google Gmail to Send Excel Report
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    Sign in with Google to grant permission to send the{' '}
                    <strong>AS LUXURY</strong> daily Excel workbook directly to{' '}
                    <strong>{targetEmail}</strong> via Gmail.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <GoogleSignInButton
                  onClick={handleConnectGoogle}
                  disabled={connecting}
                  label={connecting ? 'Connecting Google...' : 'Sign in with Google'}
                />
                <button
                  type="button"
                  onClick={handleDownloadOnly}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Download .xlsx Locally
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/20 p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <div className="min-w-0">
                  <p className="font-bold text-emerald-800 dark:text-emerald-300 truncate">
                    Gmail Ready: {signedUser?.email || 'Google Account Connected'}
                  </p>
                  <p className="text-[10px] text-emerald-700/80 dark:text-emerald-400/80">
                    Click Confirm & Send below to email {built.filename}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-emerald-300 dark:border-emerald-800 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100/70 cursor-pointer shrink-0"
              >
                <LogOut className="w-3 h-3" /> Switch
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 p-3 flex items-start gap-2 text-rose-700 dark:text-rose-300">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-1.5 flex-1">
                <p className="font-semibold">{errorMsg}</p>
                <button
                  type="button"
                  onClick={handleConnectGoogle}
                  className="text-[11px] font-bold underline cursor-pointer"
                >
                  Reconnect Google Account
                </button>
              </div>
            </div>
          )}

          {sentMessageId && (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 p-3 flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <div>
                <p className="font-bold">Email Sent Successfully to {targetEmail}!</p>
                <p className="text-[10px] opacity-80">Gmail Message ID: {sentMessageId}</p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleDownloadOnly}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Save .xlsx Copy
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {sentMessageId ? 'Close' : 'Cancel'}
            </button>
            <button
              type="button"
              disabled={!isConnected || sending}
              onClick={handleConfirmAndSend}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {sending ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Sending...
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" /> Confirm & Send Email
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
