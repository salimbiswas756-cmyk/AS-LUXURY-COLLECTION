export interface ResolvedVideoSource {
  kind: 'native' | 'iframe' | 'idb';
  src: string;
}

const IDB_NAME = 'as_luxury_media_db';
const IDB_STORE = 'videos';
const IDB_PREFIX = 'idb-vid://';

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open media DB'));
  });
}

async function putVideoBlobInIdb(key: string, blob: Blob): Promise<void> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(blob, key);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('Failed to store video'));
    };
  });
}

export async function getVideoObjectUrlFromIdb(uri: string): Promise<string | null> {
  if (!uri.startsWith(IDB_PREFIX)) return null;
  const key = uri.slice(IDB_PREFIX.length);
  try {
    const db = await openMediaDb();
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => {
        db.close();
        resolve(req.result as Blob | undefined);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
    if (!blob) return null;
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

export function compressImageFile(file: File, maxDim = 1000): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const result = String(reader.result || '');
      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export async function readVideoFileAsDataUrl(file: File, maxSizeMB = 35): Promise<string> {
  if (!file.type.startsWith('video/')) {
    throw new Error('অনুগ্রহ করে সঠিক ভিডিও ফাইল (MP4, WebM, MOV) সিলেক্ট করুন।');
  }
  if (file.size > maxSizeMB * 1024 * 1024) {
    throw new Error(
      `ভিডিও ফাইলটি ${maxSizeMB} MB-এর চেয়ে বড়। অনুগ্রহ করে ${maxSizeMB} MB-এর নিচে ভিডিও দিন অথবা YouTube / Facebook / MP4 লিংক দিন।`
    );
  }

  // Prefer IndexedDB blob storage so large videos never overflow localStorage quota
  try {
    const id = `vid-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    await putVideoBlobInIdb(id, file);
    return `${IDB_PREFIX}${id}`;
  } catch {
    // Fallback to DataURL for small clips if IndexedDB is blocked
    if (file.size > 2.5 * 1024 * 1024) {
      throw new Error(
        'ব্রাউজার স্টোরেজ পূর্ণ। ২.৫ MB-এর ছোট ভিডিও দিন অথবা YouTube / MP4 লিংক ব্যবহার করুন।'
      );
    }
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read video file.'));
      reader.onload = () => resolve(String(reader.result || ''));
      reader.readAsDataURL(file);
    });
  }
}

export function isUploadedVideoRef(url?: string): boolean {
  const trimmed = (url || '').trim();
  return trimmed.startsWith(IDB_PREFIX) || trimmed.startsWith('data:video/');
}

export function resolveVideoSource(rawUrl?: string): ResolvedVideoSource | null {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return null;

  if (trimmed.startsWith(IDB_PREFIX)) {
    return { kind: 'idb', src: trimmed };
  }

  if (
    trimmed.startsWith('data:video/') ||
    trimmed.startsWith('blob:') ||
    /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(trimmed)
  ) {
    return { kind: 'native', src: trimmed };
  }

  // YouTube watch, short, shorts, or embed URLs
  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/i
  );
  if (ytMatch?.[1]) {
    return {
      kind: 'iframe',
      src: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0`,
    };
  }

  // Vimeo URLs
  const vimeoMatch = trimmed.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (vimeoMatch?.[1]) {
    return {
      kind: 'iframe',
      src: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
    };
  }

  // Facebook video / reel URLs
  if (/facebook\.com\/.*\/(videos|reel)|fb\.watch\//i.test(trimmed)) {
    return {
      kind: 'iframe',
      src: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(
        trimmed
      )}&show_text=false`,
    };
  }

  return { kind: 'iframe', src: trimmed };
}
