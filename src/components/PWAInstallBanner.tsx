import React, { useState } from 'react';
import { Check, Copy, Download, Globe, Smartphone, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'navbar' | 'portal' | 'menu';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'navbar',
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  if (isInstalled) {
    return null;
  }

  const appOrigin =
    typeof window !== 'undefined' && !window.location.hostname.includes('localhost')
      ? window.location.origin
      : 'https://asluxury.royaltextilebd.com';

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuideModal(true);
  };

  const handleCopy = (val: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(val).catch(() => {});
    }
    setCopiedUrl(val);
    window.setTimeout(() => setCopiedUrl(null), 2000);
  };

  return (
    <>
      {variant === 'navbar' && (
        <button
          type="button"
          onClick={handleClick}
          title="Install AS Luxury Phone App"
          className={`flex flex-col items-center justify-center px-2 py-1 text-[#EA580C] hover:text-orange-700 transition-colors cursor-pointer ${className}`}
        >
          <Smartphone className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
          <span className="text-[10px] sm:text-[11px] font-bold mt-0.5 whitespace-nowrap">
            {isInstallable ? 'Install App' : 'Get App'}
          </span>
        </button>
      )}

      {variant === 'portal' && (
        <button
          type="button"
          onClick={handleClick}
          title="Install AS Luxury Mobile & Desktop App"
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-orange-200 dark:border-orange-900/60 bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 text-xs font-bold hover:bg-orange-100 dark:hover:bg-orange-950/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${className}`}
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">
            {isInstallable ? 'Install App' : 'Phone App'}
          </span>
        </button>
      )}

      {variant === 'menu' && (
        <button
          type="button"
          onClick={handleClick}
          className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-[#18181B] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer ${className}`}
        >
          <Smartphone className="w-4 h-4 text-[#F97316]" />
          <span>{isInstallable ? 'Install AS Luxury App' : 'Install Phone App'}</span>
        </button>
      )}

      {showGuideModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-4 text-slate-900 dark:text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="AS Luxury App Icon"
                  className="w-12 h-12 rounded-xl border border-orange-500/40 shrink-0"
                />
                <div>
                  <h3 className="text-base font-extrabold">AS LUXURY COLLECTION App</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isIOS
                      ? 'Install on iPhone / iPad Home Screen'
                      : 'Install on Android Phone, PC & Google Play Ready'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isInstallable ? (
              <button
                type="button"
                onClick={async () => {
                  const ok = await install();
                  if (ok) setShowGuideModal(false);
                }}
                className="w-full py-2.5 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" /> Install App Now
              </button>
            ) : isIOS ? (
              <div className="p-3.5 rounded-xl bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-900/50 text-xs space-y-1.5">
                <p className="font-bold text-orange-800 dark:text-orange-200">
                  iPhone / iPad-এ App ইনস্টল করার নিয়ম:
                </p>
                <p>1. Safari ব্রাউজারের নিচে <strong>Share (↑)</strong> বাটনে চাপ দিন।</p>
                <p>2. নিচে স্ক্রল করে <strong>Add to Home Screen</strong> সিলেক্ট করুন।</p>
                <p>3. ডান পাশে <strong>Add</strong> চাপলেই ফোনের হোম স্ক্রিনে AS Luxury App যোগ হয়ে যাবে।</p>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-900/50 text-xs space-y-1.5">
                <p className="font-bold text-orange-800 dark:text-orange-200">
                  Android Phone-এ সরাসরি App ইনস্টল করুন:
                </p>
                <p>1. ফোনের <strong>Google Chrome</strong> ব্রাউজারে আপনার সাইট ওপেন করুন।</p>
                <p>2. উপরে ডানদিকের <strong>⋮ (Three Dots)</strong> মেনুতে ক্লিক করুন।</p>
                <p>3. <strong>Install App</strong> বা <strong>Add to Home screen</strong> চাপলেই ফোনে অ্যাপ ইনস্টল হবে।</p>
              </div>
            )}

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-100">
                <Globe className="w-3.5 h-3.5 text-indigo-600" />
                Google Search &amp; Google Play Store Ready URLs
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Google Search-এ পেতে <strong>Google Search Console</strong>-এ নিচের Sitemap সাবমিট করুন এবং Play Store-এ পাবলিশ করতে PWABuilder দিয়ে <code>.aab</code> ফাইল তৈরি করুন:
              </p>
              <div className="space-y-1.5">
                {[
                  { label: 'App & Website URL', val: appOrigin },
                  { label: 'Google Sitemap', val: `${appOrigin}/sitemap.xml` },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    <div className="min-w-0">
                      <span className="block text-[10px] text-slate-400">{item.label}</span>
                      <span className="block font-mono text-[11px] truncate">{item.val}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(item.val)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold cursor-pointer shrink-0"
                    >
                      {copiedUrl === item.val ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" /> Copy
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white shadow-lg">
      <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
      Offline Mode — Cached app data active
    </div>
  );
};
