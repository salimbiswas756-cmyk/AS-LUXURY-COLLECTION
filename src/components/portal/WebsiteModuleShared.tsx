import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Loader2,
  RotateCcw,
  Save,
  Send,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { usePortalStore } from '../../portal/usePortalStore';
import { Moderator } from '../../portal/types';

export function useWebsitePermission(requiredKey: 'website' | 'shop' = 'website') {
  const { state, setActiveOperator } = usePortalStore();
  const activeOperator: Moderator | undefined =
    state.moderators.find((m) => m.id === state.activeOperatorId) || state.moderators[0];

  const hasPermission = activeOperator ? Boolean(activeOperator.permissions[requiredKey]) : true;

  return {
    activeOperator,
    moderators: state.moderators,
    setActiveOperator,
    hasPermission,
  };
}

export const PermissionGuardBanner: React.FC<{
  permissionKey?: 'website' | 'shop';
  moduleTitle: string;
}> = ({ permissionKey = 'website', moduleTitle }) => {
  const { activeOperator, moderators, setActiveOperator, hasPermission } =
    useWebsitePermission(permissionKey);

  return (
    <div
      className={`rounded-2xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs ${
        hasPermission
          ? 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800'
          : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200'
      }`}
    >
      <div className="flex items-center gap-2.5">
        {hasPermission ? (
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
        ) : (
          <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
        )}
        <div>
          <span className="font-bold">
            {hasPermission
              ? `${activeOperator?.name || 'Admin'} (${activeOperator?.role || 'Owner'})`
              : `Restricted Access for ${activeOperator?.name || 'Operator'}`}
          </span>
          <span className="text-slate-500 dark:text-slate-400 ml-2">
            · {permissionKey === 'shop' ? 'Shop & Domain' : 'Website'} permission{' '}
            {hasPermission ? `active for ${moduleTitle}` : `disabled — read-only mode`}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <label className="text-[11px] text-slate-500 dark:text-slate-400">Active Operator:</label>
        <select
          value={activeOperator?.id || ''}
          onChange={(e) => setActiveOperator(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
        >
          {moderators.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} ({m.role})
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};

interface GlobalSettingsToolbarProps {
  title: string;
  subtitle?: string;
  dirty?: boolean;
  saving?: boolean;
  canEdit: boolean;
  successMessage?: string | null;
  errorMessage?: string | null;
  onDismissAlert?: () => void;
  onSave: () => void;
  onCancel?: () => void;
  onPreview?: () => void;
  onPublish?: () => void;
  onReset?: () => void;
  publishLabel?: string;
}

export const GlobalSettingsToolbar: React.FC<GlobalSettingsToolbarProps> = ({
  title,
  subtitle,
  dirty,
  saving,
  canEdit,
  successMessage,
  errorMessage,
  onDismissAlert,
  onSave,
  onCancel,
  onPreview,
  onPublish,
  onReset,
  publishLabel = 'Publish',
}) => {
  return (
    <div className="space-y-3">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">{title}</h2>
            {dirty && (
              <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                · Unsaved changes
              </span>
            )}
          </div>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onReset && (
            <button
              type="button"
              disabled={!canEdit || saving}
              onClick={onReset}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-45 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Settings
            </button>
          )}
          {onCancel && (
            <button
              type="button"
              disabled={!dirty || saving}
              onClick={onCancel}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-45 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> Cancel Changes
            </button>
          )}
          {onPreview && (
            <button
              type="button"
              onClick={onPreview}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-semibold hover:bg-indigo-100 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" /> Preview
            </button>
          )}
          <button
            type="button"
            disabled={!canEdit || saving}
            onClick={onSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 disabled:opacity-45 cursor-pointer"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            Save Changes
          </button>
          {onPublish && (
            <button
              type="button"
              disabled={!canEdit || saving}
              onClick={onPublish}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-45 cursor-pointer"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              {publishLabel}
            </button>
          )}
        </div>
      </div>

      {successMessage && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-emerald-800 dark:text-emerald-200">
          <span className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            {successMessage}
          </span>
          {onDismissAlert && (
            <button type="button" onClick={onDismissAlert} className="p-1 cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {errorMessage && (
        <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-rose-800 dark:text-rose-200">
          <span className="flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            {errorMessage}
          </span>
          {onDismissAlert && (
            <button type="button" onClick={onDismissAlert} className="p-1 cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
