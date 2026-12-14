import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Eye,
  Globe,
  HelpCircle,
  Link2,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { usePortalStore } from '../../portal/usePortalStore';
import { CustomDomainRecord } from '../../portal/types';
import { DEFAULT_CUSTOM_DOMAINS } from '../../portal/websiteDefaults';
import {
  GlobalSettingsToolbar,
  PermissionGuardBanner,
  useWebsitePermission,
} from './WebsiteModuleShared';

interface DomainVerifyApiResponse {
  ok: boolean;
  error?: string;
  domain: string;
  lastCheckedAt: string;
  connectionStatus: 'connected' | 'pending' | 'failed';
  dnsStatus: 'verified' | 'mismatch' | 'missing';
  sslStatus: 'active' | 'inactive' | 'pending';
  httpsEnabled: boolean;
  verificationStatus: 'verified' | 'pending' | 'failed';
  aRecordFound: string[];
  cnameFound: string[];
  txtFound: string[];
  sslIssuer?: string;
  sslExpiresAt?: string;
  lastCheckMessage: string;
}

export const ShopDomainManagerView: React.FC = () => {
  const { state, updateShopSettings, showToast } = usePortalStore();
  const { hasPermission } = useWebsitePermission('shop');

  const initialDomains =
    state.shopSettings.customDomains && state.shopSettings.customDomains.length > 0
      ? state.shopSettings.customDomains
      : DEFAULT_CUSTOM_DOMAINS;

  const [domains, setDomains] = useState<CustomDomainRecord[]>(initialDomains);
  const [canonicalDomain, setCanonicalDomain] = useState(
    state.shopSettings.canonicalDomain || `https://${initialDomains[0]?.domain || 'asluxurycollection.com'}`
  );
  const [wwwRedirectMode, setWwwRedirectMode] = useState<'both' | 'www' | 'non-www'>(
    state.shopSettings.wwwRedirectMode || 'non-www'
  );
  const [newDomainInput, setNewDomainInput] = useState('');
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const incoming =
      state.shopSettings.customDomains && state.shopSettings.customDomains.length > 0
        ? state.shopSettings.customDomains
        : DEFAULT_CUSTOM_DOMAINS;
    setDomains(incoming);
    setCanonicalDomain(
      state.shopSettings.canonicalDomain || `https://${incoming[0]?.domain || 'asluxurycollection.com'}`
    );
    setWwwRedirectMode(state.shopSettings.wwwRedirectMode || 'non-www');
    setDirty(false);
  }, [state.shopSettings]);

  const primaryDomain = domains.find((d) => d.isPrimary) || domains[0];

  const persistDomains = (
    nextDomains: CustomDomainRecord[],
    nextCanonical = canonicalDomain,
    nextWww = wwwRedirectMode,
    msg?: string
  ) => {
    setSaving(true);
    setErrorMsg(null);
    const nextPrimary = nextDomains.find((d) => d.isPrimary) || nextDomains[0];
    updateShopSettings({
      ...state.shopSettings,
      customDomains: nextDomains,
      canonicalDomain: nextCanonical,
      wwwRedirectMode: nextWww,
      domain: nextPrimary?.domain || state.shopSettings.domain,
      domainVerified: nextPrimary?.verificationStatus === 'verified',
    });
    setDirty(false);
    setSaving(false);
    setSuccessMsg(msg || 'Domain and canonical SEO configuration saved.');
  };

  const handleAddDomain = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasPermission) return;
    const clean = newDomainInput
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .split('/')[0]
      .split(':')[0];
    if (!clean || !clean.includes('.')) {
      setErrorMsg('Enter a valid domain name such as shop.yourdomain.com.');
      return;
    }
    if (domains.some((d) => d.domain === clean)) {
      setErrorMsg(`Domain "${clean}" is already listed.`);
      return;
    }
    const created: CustomDomainRecord = {
      id: `dom-${Date.now()}`,
      domain: clean,
      isPrimary: false,
      wwwMode: wwwRedirectMode,
      canonicalDomain: `https://${clean}`,
      connectionStatus: 'unchecked',
      dnsStatus: 'unchecked',
      sslStatus: 'unchecked',
      httpsEnabled: false,
      verificationStatus: 'pending',
      verificationToken: `as-luxury-verify=${Math.random().toString(36).slice(2, 10)}`,
      lastCheckedAt: null,
      lastCheckMessage: 'Configure A, CNAME, and TXT DNS records, then run live DNS & SSL verification.',
    };
    const next = [...domains, created];
    setDomains(next);
    setNewDomainInput('');
    setDirty(true);
    setSuccessMsg(`Added "${clean}". Point your DNS records and click Verify DNS & SSL.`);
  };

  const handleVerifyDomain = async (record: CustomDomainRecord) => {
    setVerifyingId(record.id);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const resp = await fetch('/api/domain/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          domain: record.domain,
          verificationToken: record.verificationToken,
        }),
      });
      const data = (await resp.json()) as DomainVerifyApiResponse;
      if (!resp.ok || !data.ok) {
        setErrorMsg(data.error || `Could not verify ${record.domain}`);
        return;
      }

      const nextDomains = domains.map((d) =>
        d.id === record.id
          ? {
              ...d,
              connectionStatus: data.connectionStatus,
              dnsStatus: data.dnsStatus,
              sslStatus: data.sslStatus,
              httpsEnabled: data.httpsEnabled,
              verificationStatus: data.verificationStatus,
              lastCheckedAt: data.lastCheckedAt,
              aRecordFound: data.aRecordFound,
              cnameFound: data.cnameFound,
              txtFound: data.txtFound,
              sslIssuer: data.sslIssuer,
              sslExpiresAt: data.sslExpiresAt,
              lastCheckMessage: data.lastCheckMessage,
            }
          : d
      );
      setDomains(nextDomains);
      if (hasPermission) {
        persistDomains(
          nextDomains,
          canonicalDomain,
          wwwRedirectMode,
          `Live DNS & TLS probe completed for ${record.domain} (${data.connectionStatus}).`
        );
      }
    } catch {
      setErrorMsg('Failed to reach backend DNS/SSL verification endpoint.');
    } finally {
      setVerifyingId(null);
    }
  };

  const handleSetPrimary = (id: string) => {
    if (!hasPermission) return;
    const target = domains.find((d) => d.id === id);
    if (!target) return;
    const nextDomains = domains.map((d) => ({ ...d, isPrimary: d.id === id }));
    const nextCanonical = `https://${wwwRedirectMode === 'www' && !target.domain.startsWith('www.') ? `www.${target.domain}` : target.domain}`;
    setDomains(nextDomains);
    setCanonicalDomain(nextCanonical);
    setDirty(true);
  };

  const handleDeleteDomain = (id: string) => {
    if (!hasPermission) return;
    const nextDomains = domains.filter((d) => d.id !== id);
    setDomains(nextDomains);
    setConfirmDeleteId(null);
    setDirty(true);
  };

  const handleReset = () => {
    if (!hasPermission) return;
    setDomains(DEFAULT_CUSTOM_DOMAINS);
    setCanonicalDomain('https://asluxurycollection.com');
    setWwwRedirectMode('non-www');
    setDirty(true);
    setSuccessMsg('Domain draft reset. Click Save Changes to persist.');
  };

  const copyTxt = (value: string, label: string) => {
    navigator.clipboard?.writeText(value);
    showToast(`Copied ${label}`);
  };

  const statusTone = (val: string) => {
    if (val === 'connected' || val === 'verified' || val === 'active') {
      return 'text-emerald-600 font-bold';
    }
    if (val === 'pending') return 'text-amber-600 font-bold';
    if (val === 'failed' || val === 'missing' || val === 'inactive' || val === 'mismatch') {
      return 'text-rose-600 font-bold';
    }
    return 'text-slate-500 font-semibold';
  };

  return (
    <div className="space-y-5">
      <PermissionGuardBanner permissionKey="shop" moduleTitle="Shop Domain & SSL Manager" />

      <GlobalSettingsToolbar
        title="Shop Domain & SSL Management"
        subtitle="Connect custom domains, configure www/non-www canonical SEO URLs, and run real DNS & TLS verification"
        dirty={dirty}
        saving={saving}
        canEdit={hasPermission}
        successMessage={successMsg}
        errorMessage={errorMsg}
        onDismissAlert={() => {
          setSuccessMsg(null);
          setErrorMsg(null);
        }}
        onSave={() => persistDomains(domains)}
        onCancel={() => {
          setDomains(initialDomains);
          setDirty(false);
        }}
        onPreview={() => setShowPreviewModal(true)}
        onPublish={() =>
          persistDomains(
            domains,
            canonicalDomain,
            wwwRedirectMode,
            'Primary domain and canonical SEO rules published.'
          )
        }
        onReset={handleReset}
      />

      {/* Current Website Domain Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 flex items-center justify-center">
                <Globe className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                  Current Storefront Host
                </p>
                <p className="text-base font-bold font-mono">{primaryDomain?.domain}</p>
              </div>
            </div>

            <button
              type="button"
              disabled={!primaryDomain || verifyingId === primaryDomain.id}
              onClick={() => primaryDomain && void handleVerifyDomain(primaryDomain)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EA580C] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {verifyingId === primaryDomain?.id ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              Run Live DNS & SSL Check
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
              <p className="text-[10px] uppercase text-slate-400">Connection</p>
              <p className={`mt-1 capitalize ${statusTone(primaryDomain?.connectionStatus || 'unchecked')}`}>
                {primaryDomain?.connectionStatus || 'unchecked'}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
              <p className="text-[10px] uppercase text-slate-400">SSL / HTTPS</p>
              <p className={`mt-1 capitalize ${statusTone(primaryDomain?.sslStatus || 'unchecked')}`}>
                {primaryDomain?.sslStatus === 'active'
                  ? 'Active (HTTPS)'
                  : primaryDomain?.sslStatus || 'unchecked'}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
              <p className="text-[10px] uppercase text-slate-400">DNS Status</p>
              <p className={`mt-1 capitalize ${statusTone(primaryDomain?.dnsStatus || 'unchecked')}`}>
                {primaryDomain?.dnsStatus || 'unchecked'}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
              <p className="text-[10px] uppercase text-slate-400">Verification</p>
              <p className={`mt-1 capitalize ${statusTone(primaryDomain?.verificationStatus || 'pending')}`}>
                {primaryDomain?.verificationStatus || 'pending'}
              </p>
            </div>
          </div>

          {primaryDomain?.lastCheckMessage && (
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2">
              {primaryDomain.connectionStatus === 'connected' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div>
                <p>{primaryDomain.lastCheckMessage}</p>
                <p className="text-[10px] text-slate-400 mt-1">
                  Last Checked:{' '}
                  {primaryDomain.lastCheckedAt
                    ? new Date(primaryDomain.lastCheckedAt).toLocaleString()
                    : 'Not checked yet'}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Connect Domain + www/Canonical Settings */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
          <form onSubmit={handleAddDomain} className="space-y-2.5">
            <label className="block text-xs font-bold">Connect New Custom Domain</label>
            <div className="flex gap-2">
              <input
                type="text"
                disabled={!hasPermission}
                value={newDomainInput}
                onChange={(e) => setNewDomainInput(e.target.value)}
                placeholder="shop.yourdomain.com"
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
              />
              <button
                type="submit"
                disabled={!hasPermission}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#EA580C] text-white text-xs font-semibold cursor-pointer disabled:opacity-45"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </form>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">www & non-www Redirect Preference</label>
              <select
                disabled={!hasPermission}
                value={wwwRedirectMode}
                onChange={(e) => {
                  setWwwRedirectMode(e.target.value as typeof wwwRedirectMode);
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                <option value="non-www">Redirect www → non-www (Recommended SEO)</option>
                <option value="www">Redirect non-www → www</option>
                <option value="both">Serve both without redirect</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">SEO Canonical Domain URL</label>
              <input
                type="url"
                disabled={!hasPermission}
                value={canonicalDomain}
                onChange={(e) => {
                  setCanonicalDomain(e.target.value);
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Connected Domains Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-sm font-bold">Configured Storefront Domains ({domains.length})</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400">
                <th className="py-2.5 px-4">Domain Name</th>
                <th className="py-2.5 px-3">Connection</th>
                <th className="py-2.5 px-3">SSL / HTTPS</th>
                <th className="py-2.5 px-3">DNS</th>
                <th className="py-2.5 px-3">Verification</th>
                <th className="py-2.5 px-3">Last Checked</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {domains.map((d) => (
                <tr key={d.id}>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold">{d.domain}</span>
                      {d.isPrimary && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600">
                          <Star className="w-3 h-3 fill-current" /> Primary
                        </span>
                      )}
                    </div>
                    {d.sslIssuer && (
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        TLS Issuer: {d.sslIssuer} {d.sslExpiresAt ? `· Valid to ${d.sslExpiresAt}` : ''}
                      </p>
                    )}
                  </td>
                  <td className={`py-3 px-3 capitalize ${statusTone(d.connectionStatus)}`}>
                    {d.connectionStatus}
                  </td>
                  <td className={`py-3 px-3 capitalize ${statusTone(d.sslStatus)}`}>
                    <span className="inline-flex items-center gap-1">
                      <Lock className="w-3 h-3" />
                      {d.sslStatus} ({d.httpsEnabled ? 'HTTPS On' : 'HTTPS Off'})
                    </span>
                  </td>
                  <td className={`py-3 px-3 capitalize ${statusTone(d.dnsStatus)}`}>
                    {d.dnsStatus}
                    {d.aRecordFound && d.aRecordFound.length > 0 && (
                      <p className="text-[10px] text-slate-400 font-mono">
                        A: {d.aRecordFound.join(', ')}
                      </p>
                    )}
                  </td>
                  <td className={`py-3 px-3 capitalize ${statusTone(d.verificationStatus)}`}>
                    {d.verificationStatus}
                  </td>
                  <td className="py-3 px-3 text-[11px] text-slate-500">
                    {d.lastCheckedAt ? new Date(d.lastCheckedAt).toLocaleString() : 'Never'}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={verifyingId === d.id}
                        onClick={() => void handleVerifyDomain(d)}
                        className="px-2.5 py-1 rounded-lg bg-[#EA580C] text-white font-semibold cursor-pointer disabled:opacity-50"
                      >
                        {verifyingId === d.id ? 'Checking...' : 'Verify'}
                      </button>
                      {!d.isPrimary && (
                        <>
                          <button
                            type="button"
                            disabled={!hasPermission}
                            onClick={() => handleSetPrimary(d.id)}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold cursor-pointer"
                          >
                            Set Primary
                          </button>
                          <button
                            type="button"
                            disabled={!hasPermission}
                            onClick={() => setConfirmDeleteId(d.id)}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title="Remove domain"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* DNS Instructions & Troubleshooting */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Link2 className="w-4 h-4 text-indigo-600" /> Required DNS Records (External Registrar / Cloudflare)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400">
                  <th className="py-2 pr-3">Type</th>
                  <th className="py-2 px-3">Host / Name</th>
                  <th className="py-2 px-3">Value / Target</th>
                  <th className="py-2 pl-3 text-right">Copy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono text-[11px]">
                <tr>
                  <td className="py-2.5 pr-3 font-bold">A</td>
                  <td className="py-2.5 px-3">@</td>
                  <td className="py-2.5 px-3">Your Hosting Server Public IPv4</td>
                  <td className="py-2.5 pl-3 text-right font-sans text-slate-400">From host panel</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-bold">CNAME</td>
                  <td className="py-2.5 px-3">www</td>
                  <td className="py-2.5 px-3">{primaryDomain?.domain || 'asluxurycollection.com'}</td>
                  <td className="py-2.5 pl-3 text-right font-sans">
                    <button
                      type="button"
                      onClick={() =>
                        copyTxt(primaryDomain?.domain || 'asluxurycollection.com', 'CNAME Target')
                      }
                      className="text-indigo-600 font-semibold cursor-pointer inline-flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3" /> Copy
                    </button>
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-bold">TXT</td>
                  <td className="py-2.5 px-3">_asluxury-verify</td>
                  <td className="py-2.5 px-3 break-all">
                    {primaryDomain?.verificationToken || 'as-luxury-verify=pending'}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-sans">
                    <button
                      type="button"
                      onClick={() =>
                        copyTxt(
                          primaryDomain?.verificationToken || '',
                          'TXT Verification Token'
                        )
                      }
                      className="text-indigo-600 font-semibold cursor-pointer inline-flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3" /> Copy
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-3 text-xs">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-indigo-600" /> Setup Steps & Troubleshooting
          </h3>
          <ol className="list-decimal pl-4 space-y-1.5 text-slate-600 dark:text-slate-300 leading-relaxed">
            <li>Open DNS Management in Cloudflare, Namecheap, GoDaddy, or Hostinger.</li>
            <li>Point root A record (@) to your production hosting IP and set CNAME for www.</li>
            <li>Add the TXT verification record under host <span className="font-mono">_asluxury-verify</span>.</li>
            <li>Set Cloudflare SSL/TLS encryption mode to <strong>Full (Strict)</strong> after origin SSL is issued.</li>
            <li>Wait 5–30 minutes for DNS TTL propagation, then click <strong>Verify</strong> above.</li>
          </ol>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {confirmDeleteId && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setConfirmDeleteId(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-bold">Remove Custom Domain?</h3>
            <p className="text-xs text-slate-500">
              This removes the domain configuration from the shop manager. DNS records on your registrar are untouched.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteDomain(confirmDeleteId)}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
              >
                Remove Domain
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {showPreviewModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowPreviewModal(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-3 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Eye className="w-4 h-4 text-indigo-600" /> Canonical & Domain Routing Preview
              </h3>
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="p-1 text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 space-y-1.5 font-mono">
              <p>Primary Host: {primaryDomain?.domain}</p>
              <p>Canonical Tag: &lt;link rel="canonical" href="{canonicalDomain}" /&gt;</p>
              <p>WWW Mode: {wwwRedirectMode}</p>
              <p>Verification: {primaryDomain?.verificationStatus}</p>
              <p>SSL Active: {primaryDomain?.httpsEnabled ? 'Yes' : 'No (Pending verification)'}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
