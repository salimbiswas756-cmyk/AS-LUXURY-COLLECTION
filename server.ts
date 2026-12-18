import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import crypto from 'crypto';
import dns from 'dns/promises';
import net from 'net';
import tls from 'tls';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const PATHAO_HOSTS: Record<'sandbox' | 'live', string> = {
  sandbox: 'https://courier-api-sandbox.pathao.com',
  live: 'https://api-hermes.pathao.com',
};

interface PathaoStoreItem {
  store_id: number;
  store_name: string;
  store_address: string;
  is_default_store?: number;
}

interface PathaoServerSession {
  environment: 'sandbox' | 'live';
  clientId: string;
  clientSecret: string;
  username: string;
  password: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  stores: PathaoStoreItem[];
  selectedStoreId: number | null;
  defaultDeliveryType: 48 | 12;
  defaultItemType: 2 | 1;
  defaultWeightKg: number;
  webhookSecret: string;
  lastWebhookAt: string | null;
  lastWebhookStatus: string | null;
  settingsConfirmed: boolean;
  confirmedAt: string | null;
  connected: boolean;
  lastVerifiedAt: string | null;
  lastError: string | null;
}

function detectEnvFromUrl(url: string | undefined): 'sandbox' | 'live' {
  if (url && url.includes('api-hermes.pathao.com')) return 'live';
  return 'sandbox';
}

const pathaoSession: PathaoServerSession = {
  environment: detectEnvFromUrl(process.env.PATHAO_BASE_URL),
  clientId: (process.env.PATHAO_CLIENT_ID || '').trim(),
  clientSecret: (process.env.PATHAO_CLIENT_SECRET || '').trim(),
  username: (process.env.PATHAO_USERNAME || '').trim(),
  password: (process.env.PATHAO_PASSWORD || '').trim(),
  accessToken: '',
  refreshToken: '',
  expiresAt: 0,
  stores: [],
  selectedStoreId: process.env.PATHAO_STORE_ID ? Number(process.env.PATHAO_STORE_ID) || null : null,
  defaultDeliveryType: 48,
  defaultItemType: 2,
  defaultWeightKg: 0.5,
  webhookSecret: (process.env.PATHAO_WEBHOOK_SECRET || '').trim(),
  lastWebhookAt: null,
  lastWebhookStatus: null,
  settingsConfirmed: false,
  confirmedAt: null,
  connected: false,
  lastVerifiedAt: null,
  lastError: null,
};

function hasEnvCredentials(): boolean {
  return Boolean(
    process.env.PATHAO_CLIENT_ID?.trim() &&
      process.env.PATHAO_CLIENT_SECRET?.trim() &&
      process.env.PATHAO_USERNAME?.trim() &&
      process.env.PATHAO_PASSWORD?.trim()
  );
}

function getBaseUrl(env: 'sandbox' | 'live'): string {
  return env === 'live' ? PATHAO_HOSTS.live : PATHAO_HOSTS.sandbox;
}

async function issuePathaoAccessToken(session: PathaoServerSession): Promise<string> {
  if (session.accessToken && Date.now() < session.expiresAt - 60_000) {
    return session.accessToken;
  }

  const baseUrl = getBaseUrl(session.environment);
  const resp = await fetch(`${baseUrl}/aladdin/api/v1/issue-token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      client_id: session.clientId,
      client_secret: session.clientSecret,
      grant_type: 'password',
      username: session.username,
      password: session.password,
    }),
  });

  const payload = (await resp.json().catch(() => ({}))) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    message?: string;
    error_description?: string;
  };

  if (!resp.ok || !payload.access_token) {
    const errMsg =
      payload.message ||
      payload.error_description ||
      `Pathao authentication failed (HTTP ${resp.status})`;
    throw new Error(errMsg);
  }

  session.accessToken = payload.access_token;
  session.refreshToken = payload.refresh_token || '';
  session.expiresAt = Date.now() + Number(payload.expires_in || 3600) * 1000;
  return session.accessToken;
}

async function fetchPathaoStores(
  baseUrl: string,
  accessToken: string
): Promise<PathaoStoreItem[]> {
  const resp = await fetch(`${baseUrl}/aladdin/api/v1/stores`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
  });

  if (!resp.ok) {
    return [];
  }

  const json = (await resp.json().catch(() => ({}))) as {
    data?: { data?: PathaoStoreItem[] } | PathaoStoreItem[];
  };
  if (Array.isArray(json.data)) return json.data;
  if (json.data && Array.isArray(json.data.data)) return json.data.data;
  return [];
}

function buildPublicPathaoStatus() {
  return {
    connected: pathaoSession.connected,
    hasServerEnv: hasEnvCredentials(),
    environment: pathaoSession.environment,
    baseUrl: getBaseUrl(pathaoSession.environment),
    clientIdPreview: pathaoSession.clientId
      ? `${pathaoSession.clientId.slice(0, 4)}••••`
      : '',
    stores: pathaoSession.stores,
    selectedStoreId: pathaoSession.selectedStoreId,
    defaultDeliveryType: pathaoSession.defaultDeliveryType,
    defaultItemType: pathaoSession.defaultItemType,
    defaultWeightKg: pathaoSession.defaultWeightKg,
    webhookSecretConfigured: Boolean(pathaoSession.webhookSecret),
    lastWebhookAt: pathaoSession.lastWebhookAt,
    lastWebhookStatus: pathaoSession.lastWebhookStatus,
    settingsConfirmed: pathaoSession.settingsConfirmed,
    confirmedAt: pathaoSession.confirmedAt,
    lastVerifiedAt: pathaoSession.lastVerifiedAt,
    lastError: pathaoSession.lastError,
  };
}

// ==================== SERVER-SIDE TRACKING SECRETS (NEVER EXPOSED TO CLIENT) ====================
const trackingSecrets = {
  metaAccessToken: (process.env.META_CAPI_ACCESS_TOKEN || '').trim(),
  tiktokAccessToken: (process.env.TIKTOK_EVENTS_ACCESS_TOKEN || '').trim(),
};

function buildPublicTrackingStatus() {
  const metaToken = trackingSecrets.metaAccessToken;
  const ttToken = trackingSecrets.tiktokAccessToken;
  return {
    metaTokenConfigured: Boolean(metaToken),
    metaTokenPreview: metaToken ? `••••••••${metaToken.slice(-4)}` : '',
    metaFromEnv: Boolean(process.env.META_CAPI_ACCESS_TOKEN?.trim()),
    tiktokTokenConfigured: Boolean(ttToken),
    tiktokTokenPreview: ttToken ? `••••••••${ttToken.slice(-4)}` : '',
    tiktokFromEnv: Boolean(process.env.TIKTOK_EVENTS_ACCESS_TOKEN?.trim()),
  };
}

function sha256Normalized(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const clean = value.trim().toLowerCase();
  if (!clean) return undefined;
  return crypto.createHash('sha256').update(clean).digest('hex');
}

function isValidPublicHostname(raw: string): boolean {
  const host = raw.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0].split(':')[0];
  if (!host || host.length > 253) return false;
  if (net.isIP(host) !== 0) return false;
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) return false;
  if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host)) return false;
  return true;
}

function probeTlsCertificate(
  host: string,
  timeoutMs = 4500
): Promise<{
  ok: boolean;
  authorized: boolean;
  authorizationError?: string;
  issuer?: string;
  subject?: string;
  validTo?: string;
  error?: string;
}> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (res: {
      ok: boolean;
      authorized: boolean;
      authorizationError?: string;
      issuer?: string;
      subject?: string;
      validTo?: string;
      error?: string;
    }) => {
      if (settled) return;
      settled = true;
      resolve(res);
    };

    const socket = tls.connect(
      {
        host,
        port: 443,
        servername: host,
        rejectUnauthorized: false,
      },
      () => {
        try {
          const cert = socket.getPeerCertificate();
          const authorized = socket.authorized;
          const authErr = socket.authorizationError
            ? String(socket.authorizationError)
            : undefined;
          socket.end();
          const rawIssuer = cert?.issuer?.O ?? cert?.issuer?.CN;
          const rawSubject = cert?.subject?.CN;
          finish({
            ok: Boolean(cert && Object.keys(cert).length > 0),
            authorized,
            authorizationError: authErr,
            issuer: Array.isArray(rawIssuer) ? rawIssuer[0] : rawIssuer,
            subject: Array.isArray(rawSubject) ? rawSubject[0] : rawSubject,
            validTo: cert?.valid_to || undefined,
          });
        } catch (err) {
          socket.destroy();
          finish({
            ok: false,
            authorized: false,
            error: err instanceof Error ? err.message : 'TLS certificate read error',
          });
        }
      }
    );

    socket.setTimeout(timeoutMs, () => {
      socket.destroy();
      finish({ ok: false, authorized: false, error: 'HTTPS port 443 connection timed out' });
    });

    socket.on('error', (err) => {
      finish({ ok: false, authorized: false, error: err.message });
    });
  });
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Pathao status (never exposes secrets or tokens)
  app.get('/api/couriers/pathao/status', (_req: Request, res: Response) => {
    res.json(buildPublicPathaoStatus());
  });

  // Connect & verify Pathao OAuth 2.0 token + fetch pickup stores
  app.post('/api/couriers/pathao/connect', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as {
        environment?: unknown;
        clientId?: unknown;
        clientSecret?: unknown;
        username?: unknown;
        password?: unknown;
        useServerEnv?: unknown;
      };

      const env: 'sandbox' | 'live' = body.environment === 'live' ? 'live' : 'sandbox';

      if (body.useServerEnv && hasEnvCredentials()) {
        pathaoSession.environment = detectEnvFromUrl(process.env.PATHAO_BASE_URL);
        pathaoSession.clientId = (process.env.PATHAO_CLIENT_ID || '').trim();
        pathaoSession.clientSecret = (process.env.PATHAO_CLIENT_SECRET || '').trim();
        pathaoSession.username = (process.env.PATHAO_USERNAME || '').trim();
        pathaoSession.password = (process.env.PATHAO_PASSWORD || '').trim();
      } else {
        const clientId = typeof body.clientId === 'string' ? body.clientId.trim() : '';
        const clientSecret = typeof body.clientSecret === 'string' ? body.clientSecret.trim() : '';
        const username = typeof body.username === 'string' ? body.username.trim() : '';
        const password = typeof body.password === 'string' ? body.password : '';

        if (!clientId || !clientSecret) {
          res.status(400).json({
            ok: false,
            error: 'Client ID এবং Client Secret দুটোই প্রয়োজন।',
          });
          return;
        }
        if (!username || !password) {
          res.status(400).json({
            ok: false,
            error:
              'Pathao OAuth 2.0 টোকেন পেতে আপনার Pathao Merchant Email (Username) এবং Password দিতে হবে।',
          });
          return;
        }

        pathaoSession.environment = env;
        pathaoSession.clientId = clientId;
        pathaoSession.clientSecret = clientSecret;
        pathaoSession.username = username;
        pathaoSession.password = password;
      }

      // Reset cached token before verifying
      pathaoSession.accessToken = '';
      pathaoSession.expiresAt = 0;

      const token = await issuePathaoAccessToken(pathaoSession);
      const stores = await fetchPathaoStores(getBaseUrl(pathaoSession.environment), token);

      const defaultStore =
        stores.find((s) => s.is_default_store === 1) || stores[0] || null;

      pathaoSession.stores = stores;
      pathaoSession.selectedStoreId =
        pathaoSession.selectedStoreId || (defaultStore ? defaultStore.store_id : null);
      pathaoSession.connected = true;
      pathaoSession.lastVerifiedAt = new Date().toISOString();
      pathaoSession.lastError = null;

      res.json({
        ok: true,
        ...buildPublicPathaoStatus(),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Pathao connection failed';
      pathaoSession.connected = false;
      pathaoSession.accessToken = '';
      pathaoSession.lastError = msg;
      res.status(400).json({
        ok: false,
        error: msg,
        ...buildPublicPathaoStatus(),
      });
    }
  });

  app.post('/api/couriers/pathao/select-store', (req: Request, res: Response) => {
    const storeId = Number((req.body as { storeId?: unknown })?.storeId);
    if (!Number.isFinite(storeId) || storeId <= 0) {
      res.status(400).json({ ok: false, error: 'Valid storeId is required.' });
      return;
    }
    pathaoSession.selectedStoreId = storeId;
    res.json({ ok: true, selectedStoreId: storeId });
  });

  app.get('/api/couriers/pathao/stores', async (_req: Request, res: Response) => {
    try {
      if (!pathaoSession.connected && !hasEnvCredentials()) {
        res.status(400).json({ ok: false, error: 'Pathao OAuth is not connected yet.' });
        return;
      }
      const token = await issuePathaoAccessToken(pathaoSession);
      const stores = await fetchPathaoStores(getBaseUrl(pathaoSession.environment), token);
      pathaoSession.stores = stores;
      if (!pathaoSession.selectedStoreId && stores.length > 0) {
        const def = stores.find((s) => s.is_default_store === 1) || stores[0];
        pathaoSession.selectedStoreId = def.store_id;
      }
      res.json({ ok: true, stores, selectedStoreId: pathaoSession.selectedStoreId });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to sync stores from Pathao.',
      });
    }
  });

  app.post('/api/couriers/pathao/settings', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      environment?: unknown;
      selectedStoreId?: unknown;
      defaultDeliveryType?: unknown;
      defaultItemType?: unknown;
      defaultWeightKg?: unknown;
      webhookSecret?: unknown;
      settingsConfirmed?: unknown;
    };

    if (body.environment === 'live' || body.environment === 'sandbox') {
      pathaoSession.environment = body.environment;
    }
    if (body.selectedStoreId !== undefined) {
      const sid = Number(body.selectedStoreId);
      if (Number.isFinite(sid) && sid > 0) {
        pathaoSession.selectedStoreId = sid;
      }
    }
    if (body.defaultDeliveryType === 12 || body.defaultDeliveryType === 48) {
      pathaoSession.defaultDeliveryType = body.defaultDeliveryType;
    }
    if (body.defaultItemType === 1 || body.defaultItemType === 2) {
      pathaoSession.defaultItemType = body.defaultItemType;
    }
    if (typeof body.defaultWeightKg === 'number' && Number.isFinite(body.defaultWeightKg)) {
      pathaoSession.defaultWeightKg = Math.max(0.1, Math.min(20, body.defaultWeightKg));
    }
    if (typeof body.webhookSecret === 'string') {
      pathaoSession.webhookSecret = body.webhookSecret.trim();
    }
    if (body.settingsConfirmed === true) {
      pathaoSession.settingsConfirmed = true;
      pathaoSession.confirmedAt = new Date().toISOString();
    }

    res.json({ ok: true, ...buildPublicPathaoStatus() });
  });

  app.post('/api/couriers/pathao/disconnect', (_req: Request, res: Response) => {
    pathaoSession.accessToken = '';
    pathaoSession.refreshToken = '';
    pathaoSession.expiresAt = 0;
    pathaoSession.stores = [];
    pathaoSession.selectedStoreId = null;
    pathaoSession.settingsConfirmed = false;
    pathaoSession.confirmedAt = null;
    pathaoSession.connected = false;
    pathaoSession.lastVerifiedAt = null;
    pathaoSession.lastError = null;
    res.json({ ok: true, ...buildPublicPathaoStatus() });
  });

  // Dispatch parcel(s) via real Pathao /aladdin/api/v1/orders
  app.post('/api/couriers/pathao/book', async (req: Request, res: Response) => {
    try {
      if (!pathaoSession.connected && !hasEnvCredentials()) {
        res.status(400).json({
          ok: false,
          error: 'Pathao Merchant API is not connected on server.',
        });
        return;
      }

      if (!pathaoSession.connected && hasEnvCredentials()) {
        pathaoSession.environment = detectEnvFromUrl(process.env.PATHAO_BASE_URL);
        pathaoSession.clientId = (process.env.PATHAO_CLIENT_ID || '').trim();
        pathaoSession.clientSecret = (process.env.PATHAO_CLIENT_SECRET || '').trim();
        pathaoSession.username = (process.env.PATHAO_USERNAME || '').trim();
        pathaoSession.password = (process.env.PATHAO_PASSWORD || '').trim();
      }

      const token = await issuePathaoAccessToken(pathaoSession);
      const baseUrl = getBaseUrl(pathaoSession.environment);

      if (!pathaoSession.selectedStoreId) {
        const stores = await fetchPathaoStores(baseUrl, token);
        pathaoSession.stores = stores;
        const firstStore = stores.find((s) => s.is_default_store === 1) || stores[0];
        if (firstStore) pathaoSession.selectedStoreId = firstStore.store_id;
      }

      if (!pathaoSession.selectedStoreId) {
        res.status(400).json({
          ok: false,
          error: 'No active Pathao Pickup Store found on your Pathao account.',
        });
        return;
      }

      const body = req.body as {
        deliveryType?: number;
        itemType?: number;
        defaultWeightKg?: number;
        orders?: Array<{
          orderId: string;
          orderNumber: string;
          recipientName: string;
          recipientPhone: string;
          recipientAddress: string;
          codAmountBDT: number;
          itemQuantity: number;
          itemDescription: string;
          specialInstruction?: string;
        }>;
      };

      const orders = Array.isArray(body?.orders) ? body.orders : [];
      if (orders.length === 0) {
        res.status(400).json({ ok: false, error: 'No orders provided.' });
        return;
      }

      const resolvedDeliveryType =
        body.deliveryType === 12 || body.deliveryType === 48
          ? body.deliveryType
          : pathaoSession.defaultDeliveryType;
      const resolvedItemType =
        body.itemType === 1 || body.itemType === 2
          ? body.itemType
          : pathaoSession.defaultItemType;
      const resolvedWeight =
        typeof body.defaultWeightKg === 'number' && Number.isFinite(body.defaultWeightKg)
          ? Math.max(0.1, Math.min(20, body.defaultWeightKg))
          : pathaoSession.defaultWeightKg;

      const results: Array<{
        orderId: string;
        ok: boolean;
        consignmentId?: string;
        error?: string;
      }> = [];

      for (const ord of orders) {
        const cleanPhone = String(ord.recipientPhone || '')
          .replace(/\D/g, '')
          .replace(/^88/, '')
          .slice(0, 11);

        const orderResp = await fetch(`${baseUrl}/aladdin/api/v1/orders`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            store_id: pathaoSession.selectedStoreId,
            merchant_order_id: String(ord.orderNumber || '').slice(0, 50),
            recipient_name: String(ord.recipientName || 'Customer').slice(0, 100),
            recipient_phone: cleanPhone,
            recipient_address: String(ord.recipientAddress || 'Dhaka, Bangladesh').slice(0, 220),
            delivery_type: resolvedDeliveryType,
            item_type: resolvedItemType,
            special_instruction: String(ord.specialInstruction || '').slice(0, 250),
            item_quantity: Math.max(1, Number(ord.itemQuantity) || 1),
            item_weight: resolvedWeight,
            item_description: String(ord.itemDescription || 'Fashion Item').slice(0, 200),
            amount_to_collect: Math.max(0, Math.round(Number(ord.codAmountBDT) || 0)),
          }),
        });

        const orderJson = (await orderResp.json().catch(() => ({}))) as {
          message?: string;
          data?: { consignment_id?: string };
        };

        if (orderResp.ok && orderJson.data?.consignment_id) {
          results.push({
            orderId: ord.orderId,
            ok: true,
            consignmentId: orderJson.data.consignment_id,
          });
        } else {
          results.push({
            orderId: ord.orderId,
            ok: false,
            error: orderJson.message || `Pathao HTTP ${orderResp.status}`,
          });
        }
      }

      res.json({ ok: true, results });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Pathao booking error';
      res.status(500).json({ ok: false, error: msg });
    }
  });

  // Pathao Webhook receiver endpoint
  app.post('/api/couriers/pathao/webhook', (req: Request, res: Response) => {
    const incomingSecret = req.get('x-pathao-signature') || '';
    if (pathaoSession.webhookSecret && incomingSecret && incomingSecret !== pathaoSession.webhookSecret) {
      res.status(401).json({ received: false, error: 'Invalid X-PATHAO-Signature header.' });
      return;
    }

    const body = (req.body || {}) as {
      consignment_id?: unknown;
      order_status?: unknown;
      event?: unknown;
    };
    const statusText =
      typeof body.order_status === 'string'
        ? body.order_status
        : typeof body.event === 'string'
        ? body.event
        : 'webhook_ping';
    pathaoSession.lastWebhookAt = new Date().toISOString();
    pathaoSession.lastWebhookStatus = statusText;

    res.status(202).json({
      received: true,
      consignmentId: typeof body.consignment_id === 'string' ? body.consignment_id : null,
      status: statusText,
      receivedAt: pathaoSession.lastWebhookAt,
    });
  });

  // ==================== MARKETING TRACKING (SERVER-SIDE CAPI & TIKTOK EVENTS API) ====================
  app.get('/api/tracking/status', (_req: Request, res: Response) => {
    res.json(buildPublicTrackingStatus());
  });

  app.post('/api/tracking/credentials', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      metaAccessToken?: unknown;
      tiktokAccessToken?: unknown;
      clearMetaToken?: unknown;
      clearTiktokToken?: unknown;
    };

    if (body.clearMetaToken === true) {
      trackingSecrets.metaAccessToken = '';
    } else if (typeof body.metaAccessToken === 'string' && body.metaAccessToken.trim()) {
      trackingSecrets.metaAccessToken = body.metaAccessToken.trim();
    }

    if (body.clearTiktokToken === true) {
      trackingSecrets.tiktokAccessToken = '';
    } else if (typeof body.tiktokAccessToken === 'string' && body.tiktokAccessToken.trim()) {
      trackingSecrets.tiktokAccessToken = body.tiktokAccessToken.trim();
    }

    res.json({
      ok: true,
      ...buildPublicTrackingStatus(),
    });
  });

  app.post('/api/tracking/event', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as {
        eventName?: string;
        eventId?: string;
        sourceUrl?: string;
        valueBDT?: number;
        currency?: string;
        orderNumber?: string;
        phone?: string;
        meta?: {
          enabled?: boolean;
          pixelId?: string;
          testEventCode?: string;
        };
        tiktok?: {
          enabled?: boolean;
          pixelId?: string;
        };
      };

      const eventName = String(body.eventName || 'PageView').trim();
      const eventId = String(body.eventId || `evt_${Date.now()}`).trim();
      const eventTime = Math.floor(Date.now() / 1000);
      const clientIp = req.ip || undefined;
      const userAgent = req.get('user-agent') || undefined;

      const results: {
        meta?: { sent: boolean; status?: number; error?: string; eventsReceived?: number };
        tiktok?: { sent: boolean; status?: number; error?: string };
      } = {};

      if (body.meta?.enabled) {
        const pixelId = String(body.meta.pixelId || '').trim();
        const token = trackingSecrets.metaAccessToken;
        if (!pixelId) {
          results.meta = { sent: false, error: 'Meta Pixel ID is missing.' };
        } else if (!token) {
          results.meta = {
            sent: false,
            error: 'META_CAPI_ACCESS_TOKEN is not configured on server.',
          };
        } else {
          const hashedPhone = sha256Normalized(
            body.phone ? body.phone.replace(/\D/g, '') : undefined
          );
          const metaPayload: Record<string, unknown> = {
            data: [
              {
                event_name: eventName,
                event_time: eventTime,
                event_id: eventId,
                action_source: 'website',
                event_source_url: body.sourceUrl || 'https://asluxurycollection.com',
                user_data: {
                  client_ip_address: clientIp,
                  client_user_agent: userAgent,
                  ...(hashedPhone ? { ph: [hashedPhone] } : {}),
                },
                custom_data: {
                  currency: body.currency || 'BDT',
                  ...(typeof body.valueBDT === 'number' ? { value: body.valueBDT } : {}),
                  ...(body.orderNumber ? { order_id: body.orderNumber } : {}),
                },
              },
            ],
          };
          if (body.meta.testEventCode?.trim()) {
            metaPayload.test_event_code = body.meta.testEventCode.trim();
          }

          const url = `https://graph.facebook.com/v19.0/${encodeURIComponent(
            pixelId
          )}/events?access_token=${encodeURIComponent(token)}`;
          const capiResp = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(metaPayload),
          });
          const capiJson = (await capiResp.json().catch(() => ({}))) as {
            events_received?: number;
            error?: { message?: string };
          };
          if (capiResp.ok) {
            results.meta = {
              sent: true,
              status: capiResp.status,
              eventsReceived: capiJson.events_received ?? 1,
            };
          } else {
            results.meta = {
              sent: false,
              status: capiResp.status,
              error: capiJson.error?.message || `Meta CAPI HTTP ${capiResp.status}`,
            };
          }
        }
      }

      if (body.tiktok?.enabled) {
        const ttPixel = String(body.tiktok.pixelId || '').trim();
        const ttToken = trackingSecrets.tiktokAccessToken;
        if (!ttPixel) {
          results.tiktok = { sent: false, error: 'TikTok Pixel ID is missing.' };
        } else if (!ttToken) {
          results.tiktok = {
            sent: false,
            error: 'TIKTOK_EVENTS_ACCESS_TOKEN is not configured on server.',
          };
        } else {
          const ttEventMap: Record<string, string> = {
            PageView: 'Pageview',
            ViewContent: 'ViewContent',
            AddToCart: 'AddToCart',
            InitiateCheckout: 'InitiateCheckout',
            AddPaymentInfo: 'AddPaymentInfo',
            Purchase: 'CompletePayment',
            Search: 'Search',
            Lead: 'SubmitForm',
            Contact: 'Contact',
            CompleteRegistration: 'CompleteRegistration',
          };
          const ttResp = await fetch('https://business-api.tiktok.com/open_api/v1.3/event/track/', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Access-Token': ttToken,
            },
            body: JSON.stringify({
              event_source: 'web',
              event_source_id: ttPixel,
              data: [
                {
                  event: ttEventMap[eventName] || eventName,
                  event_time: eventTime,
                  event_id: eventId,
                  page: { url: body.sourceUrl || 'https://asluxurycollection.com' },
                  properties: {
                    currency: body.currency || 'BDT',
                    ...(typeof body.valueBDT === 'number' ? { value: body.valueBDT } : {}),
                    ...(body.orderNumber ? { order_id: body.orderNumber } : {}),
                  },
                },
              ],
            }),
          });
          const ttJson = (await ttResp.json().catch(() => ({}))) as {
            code?: number;
            message?: string;
          };
          if (ttResp.ok && (ttJson.code === undefined || ttJson.code === 0)) {
            results.tiktok = { sent: true, status: ttResp.status };
          } else {
            results.tiktok = {
              sent: false,
              status: ttResp.status,
              error: ttJson.message || `TikTok Events API HTTP ${ttResp.status}`,
            };
          }
        }
      }

      res.json({ ok: true, eventId, results });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Tracking relay error',
      });
    }
  });

  // ==================== REAL SHOP DOMAIN DNS & SSL VERIFICATION ====================
  app.post('/api/domain/verify', async (req: Request, res: Response) => {
    const rawDomain = String((req.body as { domain?: unknown })?.domain || '');
    const verificationToken = String(
      (req.body as { verificationToken?: unknown })?.verificationToken || ''
    ).trim();

    const cleanHost = rawDomain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .split('/')[0]
      .split(':')[0];

    if (!isValidPublicHostname(cleanHost)) {
      res.status(400).json({
        ok: false,
        error: 'Enter a valid public domain name (e.g. shop.yourdomain.com) without IP/localhost.',
      });
      return;
    }

    const apexHost = cleanHost.startsWith('www.') ? cleanHost.slice(4) : cleanHost;
    const wwwHost = `www.${apexHost}`;
    const checkedAt = new Date().toISOString();

    let aRecords: string[] = [];
    let cnameRecords: string[] = [];
    let txtRecords: string[] = [];
    let dnsError = '';

    try {
      const aRes = await dns.resolve4(cleanHost).catch(() => [] as string[]);
      aRecords = Array.isArray(aRes) ? aRes : [];
    } catch {
      aRecords = [];
    }

    try {
      const hostCnameRes = await dns.resolveCname(cleanHost).catch(() => [] as string[]);
      const wwwCnameRes =
        wwwHost !== cleanHost
          ? await dns.resolveCname(wwwHost).catch(() => [] as string[])
          : ([] as string[]);
      cnameRecords = [...new Set([...(Array.isArray(hostCnameRes) ? hostCnameRes : []), ...(Array.isArray(wwwCnameRes) ? wwwCnameRes : [])])];
    } catch {
      cnameRecords = [];
    }

    try {
      const apexTxt = await dns.resolveTxt(apexHost).catch(() => [] as string[][]);
      const verifyTxt = await dns
        .resolveTxt(`_asluxury-verify.${apexHost}`)
        .catch(() => [] as string[][]);
      txtRecords = [...apexTxt, ...verifyTxt].map((parts) => parts.join(''));
    } catch (err) {
      dnsError = err instanceof Error ? err.message : 'TXT lookup failed';
    }

    const tlsResult =
      aRecords.length > 0 || cnameRecords.length > 0
        ? await probeTlsCertificate(cleanHost)
        : {
            ok: false,
            authorized: false,
            error: 'Skipped SSL handshake because no live A or CNAME record resolved yet.',
          };

    const hasDns = aRecords.length > 0 || cnameRecords.length > 0;
    const txtVerified = verificationToken
      ? txtRecords.some((txt) => txt.includes(verificationToken))
      : false;
    const sslActive = Boolean(tlsResult.ok && tlsResult.authorized);

    const dnsStatus = hasDns ? 'verified' : 'missing';
    const sslStatus = sslActive ? 'active' : tlsResult.ok ? 'pending' : 'inactive';
    const verificationStatus = txtVerified || (hasDns && sslActive) ? 'verified' : 'pending';
    const connectionStatus =
      hasDns && sslActive
        ? 'connected'
        : hasDns
          ? 'pending'
          : 'failed';

    const notes: string[] = [];
    if (!hasDns) {
      notes.push(`No A record or CNAME found for ${cleanHost}.`);
    } else {
      notes.push(`DNS resolves (${aRecords.join(', ') || cnameRecords.join(', ')}).`);
    }
    if (!txtVerified && !(hasDns && sslActive)) {
      notes.push(
        `TXT verification record missing for _asluxury-verify.${apexHost} (current external DNS does not include your verification token yet).`
      );
    }
    if (!sslActive) {
      notes.push(
        tlsResult.error ||
          tlsResult.authorizationError ||
          'Valid trusted TLS/SSL certificate not verified for this storefront host.'
      );
    }
    if (dnsError) notes.push(dnsError);

    res.json({
      ok: true,
      domain: cleanHost,
      lastCheckedAt: checkedAt,
      connectionStatus,
      dnsStatus,
      sslStatus,
      httpsEnabled: sslActive,
      verificationStatus,
      aRecordFound: aRecords,
      cnameFound: cnameRecords,
      txtFound: txtRecords,
      sslIssuer: tlsResult.issuer,
      sslExpiresAt: tlsResult.validTo,
      lastCheckMessage: notes.join(' '),
    });
  });

  app.get('/robots.txt', (req: Request, res: Response) => {
    const host = req.get('host') || 'asluxury.royaltextilebd.com';
    const proto = req.get('x-forwarded-proto') || req.protocol || 'https';
    res
      .setHeader('Cache-Control', 'public, max-age=3600')
      .type('text/plain; charset=utf-8')
      .send(
        `User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${proto}://${host}/sitemap.xml\n`
      );
  });

  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const host = req.get('host') || 'asluxury.royaltextilebd.com';
    const proto = req.get('x-forwarded-proto') || req.protocol || 'https';
    const base = `${proto}://${host}`;
    const pages = [
      { path: '/', freq: 'daily', priority: '1.0' },
      { path: '/lp/blazer', freq: 'weekly', priority: '0.9' },
      { path: '/lp/panjabi-set', freq: 'weekly', priority: '0.9' },
      { path: '/lp/royal-suit', freq: 'weekly', priority: '0.9' },
      { path: '/lp/premium-fashion', freq: 'weekly', priority: '0.8' },
      { path: '/lp/accessories', freq: 'weekly', priority: '0.8' },
    ];
    const urls = pages
      .map(
        (p) =>
          `  <url><loc>${base}${p.path}</loc><changefreq>${p.freq}</changefreq><priority>${p.priority}</priority></url>`
      )
      .join('\n');
    res
      .setHeader('Cache-Control', 'public, max-age=3600')
      .type('application/xml; charset=utf-8')
      .send(
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
      );
  });

  app.get('/.well-known/assetlinks.json', (_req: Request, res: Response) => {
    const pkg =
      (process.env.ANDROID_APP_PACKAGE || '').trim() ||
      'com.royaltextilebd.asluxury.twa';
    const fp = (process.env.ANDROID_SHA256_FINGERPRINT || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    res.type('application/json').json([
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: pkg,
          sha256_cert_fingerprints: fp,
        },
      },
    ]);
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        setHeaders(res, filePath) {
          if (filePath.endsWith('.webmanifest')) {
            res.setHeader('Content-Type', 'application/manifest+json');
          }
        },
      })
    );
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
