import { TrackingEventLog, TrackingEventName, TrackingSettings } from '../portal/types';

export interface UtmParams {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
}

const UTM_SESSION_KEY = 'as_luxury_utm_v1';
const VISITOR_ID_KEY = 'as_luxury_visitor_id_v1';
const CONSENT_STORAGE_KEY = 'as_luxury_cookie_consent_v1';

export function getOrCreateVisitorId(): string {
  try {
    const existing = localStorage.getItem(VISITOR_ID_KEY);
    if (existing) return existing;
    const created = `vis_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
    localStorage.setItem(VISITOR_ID_KEY, created);
    return created;
  } catch {
    return `vis_${Date.now().toString(36)}`;
  }
}

export function captureUtmParams(): UtmParams {
  try {
    const params = new URLSearchParams(window.location.search);
    const fresh: UtmParams = {
      utmSource: params.get('utm_source')?.trim() || undefined,
      utmMedium: params.get('utm_medium')?.trim() || undefined,
      utmCampaign: params.get('utm_campaign')?.trim() || undefined,
      utmContent: params.get('utm_content')?.trim() || undefined,
      utmTerm: params.get('utm_term')?.trim() || undefined,
    };
    const hasAny = Boolean(
      fresh.utmSource || fresh.utmMedium || fresh.utmCampaign || fresh.utmContent || fresh.utmTerm
    );
    if (hasAny) {
      sessionStorage.setItem(UTM_SESSION_KEY, JSON.stringify(fresh));
      return fresh;
    }
    const saved = sessionStorage.getItem(UTM_SESSION_KEY);
    if (saved) {
      return JSON.parse(saved) as UtmParams;
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

export function getCookieConsentState(): 'granted' | 'declined' | 'unset' {
  try {
    const v = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (v === 'granted' || v === 'declined') return v;
  } catch {
    // ignore
  }
  return 'unset';
}

export function setCookieConsentState(value: 'granted' | 'declined'): void {
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, value);
  } catch {
    // ignore
  }
}

export function generateEventId(prefix = 'evt'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    _fbq?: unknown;
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
    ttq?: {
      track?: (event: string, data?: Record<string, unknown>, opts?: Record<string, unknown>) => void;
      page?: () => void;
      load?: (id: string) => void;
    };
  }
}

const injectedMarkers = new Set<string>();

export interface LandingAdsTrackingOverride {
  fbPixelId?: string;
  tiktokPixelId?: string;
  googleAdsId?: string;
  googleAdsLabel?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
}

export function injectConfiguredPixels(
  settings: TrackingSettings,
  override?: LandingAdsTrackingOverride
): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  if (settings.cookieConsentEnabled && getCookieConsentState() === 'declined') return;

  // Google Search Console meta tag
  if (settings.googleSearchConsoleVerification?.trim()) {
    const existingMeta = document.querySelector('meta[name="google-site-verification"]');
    if (existingMeta) {
      existingMeta.setAttribute('content', settings.googleSearchConsoleVerification.trim());
    } else {
      const m = document.createElement('meta');
      m.name = 'google-site-verification';
      m.content = settings.googleSearchConsoleVerification.trim();
      document.head.appendChild(m);
    }
  }

  // Google Tag Manager
  if (settings.gtmEnabled && /^GTM-[A-Z0-9]+$/i.test(settings.gtmId.trim())) {
    const gtmKey = `gtm:${settings.gtmId.trim()}`;
    if (!injectedMarkers.has(gtmKey)) {
      injectedMarkers.add(gtmKey);
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
      const s = document.createElement('script');
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(settings.gtmId.trim())}`;
      document.head.appendChild(s);
    }
  }

  // Google Analytics 4 / Google Ads gtag (supports global or landing-page AW override)
  const gaId = settings.ga4Enabled ? settings.ga4MeasurementId.trim() : '';
  const gadsId = (override?.googleAdsId?.trim() ||
    (settings.googleAdsEnabled ? settings.googleAdsConversionId.trim() : '')) as string;
  const primaryGtagId = gaId || gadsId;
  if (primaryGtagId && /^(G|AW)-[A-Z0-9-]+$/i.test(primaryGtagId)) {
    const gtagKey = `gtag:${primaryGtagId}`;
    if (!injectedMarkers.has(gtagKey)) {
      injectedMarkers.add(gtagKey);
      const s = document.createElement('script');
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(primaryGtagId)}`;
      document.head.appendChild(s);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag(...args: unknown[]) {
        window.dataLayer?.push(args);
      };
      window.gtag('js', new Date());
      if (gaId) {
        window.gtag('config', gaId, { anonymize_ip: settings.anonymizeIp });
      }
      if (gadsId) {
        window.gtag('config', gadsId);
      }
    } else if (gadsId && typeof window.gtag === 'function' && !injectedMarkers.has(`gads-cfg:${gadsId}`)) {
      injectedMarkers.add(`gads-cfg:${gadsId}`);
      window.gtag('config', gadsId);
    }
  }

  // Dynamic Meta Pixel loader & init (global or landing-page override)
  const fbPixel =
    override?.fbPixelId?.trim() ||
    (settings.metaEnabled && settings.metaBrowserTracking ? settings.metaPixelId.trim() : '');
  if (fbPixel && /^\d{8,20}$/.test(fbPixel)) {
    if (typeof window.fbq !== 'function' && !injectedMarkers.has('fbq-script')) {
      injectedMarkers.add('fbq-script');
      try {
        const n = function fbqStub(...args: unknown[]) {
          const fn = n as unknown as { callMethod?: (...a: unknown[]) => void; queue: unknown[] };
          if (fn.callMethod) {
            fn.callMethod(...args);
          } else {
            fn.queue.push(args);
          }
        } as unknown as {
          (...args: unknown[]): void;
          push: (...args: unknown[]) => void;
          loaded: boolean;
          version: string;
          queue: unknown[];
        };
        n.push = n;
        n.loaded = true;
        n.version = '2.0';
        n.queue = [];
        window.fbq = n;
        if (!window._fbq) window._fbq = n;
        const s = document.createElement('script');
        s.async = true;
        s.src = 'https://connect.facebook.net/en_US/fbevents.js';
        document.head.appendChild(s);
      } catch {
        // ignore ad-blocker interference
      }
    }
    if (typeof window.fbq === 'function' && !injectedMarkers.has(`fbq-init:${fbPixel}`)) {
      injectedMarkers.add(`fbq-init:${fbPixel}`);
      try {
        window.fbq('init', fbPixel);
      } catch {
        // ignore
      }
    }
  }

  // Dynamic TikTok Pixel loader & init (global or landing-page override)
  const ttPixel =
    override?.tiktokPixelId?.trim() || (settings.tiktokEnabled ? settings.tiktokPixelId.trim() : '');
  if (ttPixel && /^[A-Z0-9]{8,28}$/i.test(ttPixel)) {
    if (!injectedMarkers.has(`ttq-init:${ttPixel}`)) {
      injectedMarkers.add(`ttq-init:${ttPixel}`);
      try {
        if (!window.ttq) {
          const stub: {
            track?: (event: string, data?: Record<string, unknown>, opts?: Record<string, unknown>) => void;
            page?: () => void;
            load?: (id: string) => void;
          } = {};
          window.ttq = stub;
        }
        if (!injectedMarkers.has('ttq-script')) {
          injectedMarkers.add('ttq-script');
          const s = document.createElement('script');
          s.async = true;
          s.src = `https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${encodeURIComponent(ttPixel)}&lib=ttq`;
          document.head.appendChild(s);
        }
        window.ttq?.load?.(ttPixel);
      } catch {
        // ignore ad-blocker interference
      }
    }
  }
}

export async function dispatchTrackingEvent(params: {
  eventName: TrackingEventName;
  settings: TrackingSettings;
  valueBDT?: number;
  currency?: string;
  orderNumber?: string;
  phone?: string;
  landingSlug?: string;
  itemIds?: string[];
  searchTerm?: string;
  override?: LandingAdsTrackingOverride;
  onLog?: (log: Omit<TrackingEventLog, 'id' | 'createdAt'>) => void;
}): Promise<{ eventId: string; serverResult?: unknown }> {
  const { settings, eventName, override, onLog } = params;
  if (!settings.enabledEvents?.[eventName]) {
    return { eventId: '' };
  }

  if (settings.cookieConsentEnabled && getCookieConsentState() === 'declined') {
    onLog?.({
      eventName,
      eventId: generateEventId('blocked'),
      platform: 'Consent Guard',
      status: 'logged',
      landingSlug: params.landingSlug,
      errorDetail: 'Skipped pixel dispatch because visitor declined optional cookies.',
    });
    return { eventId: '' };
  }

  injectConfiguredPixels(settings, override);

  const eventId = generateEventId('evt');
  const rawUtm = captureUtmParams();
  const utm: UtmParams = {
    utmSource: rawUtm.utmSource || override?.utmSource || undefined,
    utmMedium: rawUtm.utmMedium || override?.utmMedium || undefined,
    utmCampaign: rawUtm.utmCampaign || override?.utmCampaign || undefined,
    utmContent: rawUtm.utmContent,
    utmTerm: rawUtm.utmTerm,
  };
  const platformsTriggered: string[] = [];

  const activeMetaPixel = override?.fbPixelId?.trim() || settings.metaPixelId.trim();
  const hasMetaActive = Boolean(activeMetaPixel && (override?.fbPixelId?.trim() || (settings.metaEnabled && settings.metaBrowserTracking)));

  // Browser Meta Pixel if fbq exists
  if (hasMetaActive) {
    platformsTriggered.push(override?.fbPixelId?.trim() ? `Meta Ads (${override.fbPixelId.trim()})` : 'Meta Browser');
    try {
      if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
        const custom: Record<string, unknown> = {
          currency: params.currency || 'BDT',
          ...(typeof params.valueBDT === 'number' ? { value: params.valueBDT } : {}),
          ...(params.itemIds?.length ? { content_ids: params.itemIds, content_type: 'product' } : {}),
          ...(params.searchTerm ? { search_string: params.searchTerm } : {}),
          ...(params.orderNumber ? { order_id: params.orderNumber } : {}),
          ...(utm.utmCampaign ? { campaign: utm.utmCampaign } : {}),
        };
        if (override?.fbPixelId?.trim()) {
          window.fbq('trackSingle', override.fbPixelId.trim(), eventName, custom, settings.metaDeduplicationEnabled ? { eventID: eventId } : undefined);
        } else if (settings.metaDeduplicationEnabled) {
          window.fbq('track', eventName, custom, { eventID: eventId });
        } else {
          window.fbq('track', eventName, custom);
        }
      }
    } catch {
      // ignore ad-blocker interference
    }
  }

  const effectiveGadsId = override?.googleAdsId?.trim() || (settings.googleAdsEnabled ? settings.googleAdsConversionId.trim() : '');
  const effectiveGadsLabel = override?.googleAdsLabel?.trim() || settings.googleAdsConversionLabel.trim();

  // Google gtag / dataLayer
  if (settings.ga4Enabled || settings.gtmEnabled || settings.googleAdsEnabled || Boolean(effectiveGadsId)) {
    platformsTriggered.push(effectiveGadsId ? `Google Ads (${effectiveGadsId})` : 'Google');
    try {
      const gtagMap: Record<TrackingEventName, string> = {
        PageView: 'page_view',
        ViewContent: 'view_item',
        Search: 'search',
        AddToCart: 'add_to_cart',
        RemoveFromCart: 'remove_from_cart',
        InitiateCheckout: 'begin_checkout',
        AddPaymentInfo: 'add_payment_info',
        Purchase: 'purchase',
        Lead: 'generate_lead',
        Contact: 'contact',
        CompleteRegistration: 'sign_up',
      };
      const gaEvent = gtagMap[eventName] || eventName;
      if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
        window.gtag('event', gaEvent, {
          currency: params.currency || 'BDT',
          value: params.valueBDT,
          transaction_id: params.orderNumber,
          event_id: eventId,
          campaign_name: utm.utmCampaign,
        });
        if (
          eventName === 'Purchase' &&
          effectiveGadsId &&
          effectiveGadsLabel
        ) {
          window.gtag('event', 'conversion', {
            send_to: `${effectiveGadsId}/${effectiveGadsLabel}`,
            value: params.valueBDT || 0,
            currency: params.currency || 'BDT',
            transaction_id: params.orderNumber,
          });
        }
      }
      if (typeof window !== 'undefined' && Array.isArray(window.dataLayer)) {
        window.dataLayer.push({
          event: gaEvent,
          eventId,
          value: params.valueBDT,
          currency: params.currency || 'BDT',
          orderNumber: params.orderNumber,
          ...utm,
        });
      }
    } catch {
      // ignore
    }
  }

  // Browser TikTok Pixel
  const activeTiktokPixel = override?.tiktokPixelId?.trim() || settings.tiktokPixelId.trim();
  if ((override?.tiktokPixelId?.trim() || settings.tiktokEnabled) && activeTiktokPixel) {
    platformsTriggered.push(
      override?.tiktokPixelId?.trim() ? `TikTok Ads (${override.tiktokPixelId.trim()})` : 'TikTok Browser'
    );
    try {
      window.ttq?.track?.(eventName, {
        value: params.valueBDT,
        currency: params.currency || 'BDT',
        event_id: eventId,
      });
    } catch {
      // ignore
    }
  }

  let serverResult: {
    ok?: boolean;
    results?: {
      meta?: { sent: boolean; error?: string };
      tiktok?: { sent: boolean; error?: string };
    };
  } | undefined;

  const shouldCallMetaCapi =
    settings.metaEnabled && settings.metaCapiEnabled && settings.metaServerTracking && Boolean(activeMetaPixel);
  const shouldCallTiktokServer = settings.tiktokEnabled && settings.tiktokEventsApi;

  if (shouldCallMetaCapi || shouldCallTiktokServer) {
    try {
      const resp = await fetch('/api/tracking/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventName,
          eventId,
          sourceUrl: typeof window !== 'undefined' ? window.location.href : undefined,
          valueBDT: params.valueBDT,
          currency: params.currency || 'BDT',
          orderNumber: params.orderNumber,
          phone: params.phone,
          meta: {
            enabled: shouldCallMetaCapi,
            pixelId: activeMetaPixel,
            testEventCode: settings.metaTestEventCode,
          },
          tiktok: {
            enabled: shouldCallTiktokServer,
            pixelId: settings.tiktokPixelId,
          },
        }),
      });
      if (resp.ok) {
        serverResult = (await resp.json()) as typeof serverResult;
      }
    } catch {
      // ignore network interruption during navigation
    }
  }

  const errors: string[] = [];
  if (serverResult?.results?.meta?.sent) platformsTriggered.push('Meta CAPI');
  else if (serverResult?.results?.meta?.error) errors.push(`Meta CAPI: ${serverResult.results.meta.error}`);

  if (serverResult?.results?.tiktok?.sent) platformsTriggered.push('TikTok API');
  else if (serverResult?.results?.tiktok?.error) errors.push(`TikTok API: ${serverResult.results.tiktok.error}`);

  onLog?.({
    eventName,
    eventId,
    platform: platformsTriggered.length ? platformsTriggered.join(' + ') : 'Local Session',
    status: errors.length > 0 ? 'error' : serverResult ? 'sent' : 'logged',
    valueBDT: params.valueBDT,
    currency: params.currency || 'BDT',
    orderNumber: params.orderNumber,
    landingSlug: params.landingSlug,
    utmSource: utm.utmSource,
    utmMedium: utm.utmMedium,
    utmCampaign: utm.utmCampaign,
    utmContent: utm.utmContent,
    utmTerm: utm.utmTerm,
    errorDetail: errors.length ? errors.join(' | ') : undefined,
  });

  return { eventId, serverResult };
}
