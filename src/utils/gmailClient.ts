import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const GMAIL_SCOPES = ['https://www.googleapis.com/auth/gmail.send'];

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
GMAIL_SCOPES.forEach((scope) => provider.addScope(scope));

let isSigningIn = false;
// Access tokens are strictly cached in memory only (never in localStorage/sessionStorage).
let cachedAccessToken: string | null = null;

export function initGmailAuth(
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user && cachedAccessToken) {
      onAuthSuccess?.(user, cachedAccessToken);
    } else if (!isSigningIn) {
      if (!user) {
        cachedAccessToken = null;
      }
      onAuthFailure?.();
    }
  });
}

export async function signInWithGoogleForGmail(): Promise<{
  user: User;
  accessToken: string;
} | null> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Could not obtain Gmail access token from Google sign-in.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export function getGmailAccessToken(): string | null {
  return cachedAccessToken;
}

export function getSignedInGmailUser(): User | null {
  return auth.currentUser;
}

export async function signOutGmail(): Promise<void> {
  cachedAccessToken = null;
  await auth.signOut();
}

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function toBase64Url(base64: string): string {
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function foldBase64(b64: string, width = 76): string {
  const parts: string[] = [];
  for (let i = 0; i < b64.length; i += width) {
    parts.push(b64.slice(i, i + width));
  }
  return parts.join('\r\n');
}

export interface SendGmailExcelParams {
  accessToken: string;
  toEmail: string;
  subject: string;
  bodyText: string;
  filename: string;
  base64Xlsx: string;
}

export async function sendExcelReportViaGmail(
  params: SendGmailExcelParams
): Promise<{ id: string; threadId?: string }> {
  const boundary = `as_luxury_boundary_${Date.now()}`;
  const encodedSubject = `=?UTF-8?B?${utf8ToBase64(params.subject)}?=`;
  const bodyB64 = foldBase64(utf8ToBase64(params.bodyText));
  const attachmentB64 = foldBase64(params.base64Xlsx);

  const mimeLines = [
    `To: ${params.toEmail}`,
    `Subject: ${encodedSubject}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    bodyB64,
    '',
    `--${boundary}`,
    `Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet; name="${params.filename}"`,
    `Content-Disposition: attachment; filename="${params.filename}"`,
    'Content-Transfer-Encoding: base64',
    '',
    attachmentB64,
    '',
    `--${boundary}--`,
  ];

  const rawMime = mimeLines.join('\r\n');
  const raw = toBase64Url(utf8ToBase64(rawMime));

  const resp = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw }),
  });

  const data = (await resp.json().catch(() => ({}))) as {
    id?: string;
    threadId?: string;
    error?: { message?: string; code?: number };
  };

  if (!resp.ok || !data.id) {
    if (resp.status === 401) {
      cachedAccessToken = null;
    }
    throw new Error(data.error?.message || `Gmail send failed (HTTP ${resp.status})`);
  }

  return { id: data.id, threadId: data.threadId };
}
