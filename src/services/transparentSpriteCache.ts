import { useEffect, useState } from 'react';

export interface WhiteBgRemovalOptions {
  /** Also remove enclosed pure-white regions (useful for text logos like O, A, D, P). Keep false for characters! */
  removeInteriorPureWhite?: boolean;
  /** Auto-trim empty transparent padding around the cut-out sprite */
  autoTrim?: boolean;
}

export type SpriteLoadStatus = 'loading' | 'ready' | 'fallback';

const IDB_NAME = 'anime_quiz_sprite_cache_v1';
const IDB_STORE = 'sprites';
const IDB_MAX_ENTRIES = 260;

interface CachedSpriteRecord {
  key: string;
  blob: Blob;
  updatedAt: number;
}

const processedUrlCache = new Map<string, string>();
const inFlightCache = new Map<string, Promise<string | null>>();
const failedUrlCache = new Set<string>();
const loadedRawImageCache = new Set<string>();
const inFlightRawCache = new Map<string, Promise<boolean>>();

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openSpriteDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          const store = db.createObjectStore(IDB_STORE, { keyPath: 'key' });
          store.createIndex('updatedAt', 'updatedAt', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  return dbPromise;
}

async function readBlobFromIdb(key: string): Promise<Blob | null> {
  const db = await openSpriteDb();
  if (!db) return null;
  return new Promise<Blob | null>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(key);
      req.onsuccess = () => {
        const record = req.result as CachedSpriteRecord | undefined;
        resolve(record?.blob instanceof Blob ? record.blob : null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

let writeCountSincePrune = 0;

async function writeBlobToIdb(key: string, blob: Blob): Promise<void> {
  const db = await openSpriteDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      const record: CachedSpriteRecord = { key, blob, updatedAt: Date.now() };
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });

  writeCountSincePrune += 1;
  if (writeCountSincePrune >= 25) {
    writeCountSincePrune = 0;
    void pruneIdbIfNeeded(db);
  }
}

async function pruneIdbIfNeeded(db: IDBDatabase): Promise<void> {
  try {
    const count = await new Promise<number>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).count();
      req.onsuccess = () => resolve(req.result || 0);
      req.onerror = () => resolve(0);
    });
    if (count <= IDB_MAX_ENTRIES) return;

    const toDelete = count - Math.floor(IDB_MAX_ENTRIES * 0.85);
    await new Promise<void>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const index = tx.objectStore(IDB_STORE).index('updatedAt');
      let deleted = 0;
      const cursorReq = index.openCursor();
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (!cursor || deleted >= toDelete) return;
        cursor.delete();
        deleted += 1;
        cursor.continue();
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore cleanup failures
  }
}

export function resetFailedImageCache(): void {
  failedUrlCache.clear();
}

export async function clearAllSpriteCaches(): Promise<void> {
  processedUrlCache.forEach((val) => {
    if (val.startsWith('blob:')) {
      try {
        URL.revokeObjectURL(val);
      } catch {
        // ignore
      }
    }
  });
  processedUrlCache.clear();
  inFlightCache.clear();
  failedUrlCache.clear();
  loadedRawImageCache.clear();
  inFlightRawCache.clear();

  const db = await openSpriteDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function getCacheKey(url: string, opts: WhiteBgRemovalOptions): string {
  return `v3:${opts.removeInteriorPureWhite ? '1' : '0'}:${opts.autoTrim === false ? '0' : '1'}:${url}`;
}

export function isSpriteCachedInRam(url: string, opts: WhiteBgRemovalOptions = {}): boolean {
  return processedUrlCache.has(getCacheKey(url, opts));
}

export function isRawImageLoaded(url: string): boolean {
  return loadedRawImageCache.has(url);
}

/**
 * Tải trước & giải mã ảnh thô (dùng cho ảnh nền, bản đồ, Boss Cut-In) để hiển thị tức thì 0ms.
 */
export function preloadRawImage(url: string): Promise<boolean> {
  if (!url || typeof window === 'undefined') return Promise.resolve(false);
  if (loadedRawImageCache.has(url)) return Promise.resolve(true);
  if (failedUrlCache.has(url)) return Promise.resolve(false);

  const pending = inFlightRawCache.get(url);
  if (pending) return pending;

  const task = new Promise<boolean>((resolve) => {
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.decoding = 'async';
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img
          .decode()
          .catch(() => undefined)
          .finally(() => {
            loadedRawImageCache.add(url);
            inFlightRawCache.delete(url);
            resolve(true);
          });
      } else {
        loadedRawImageCache.add(url);
        inFlightRawCache.delete(url);
        resolve(true);
      }
    };
    img.onerror = () => {
      failedUrlCache.add(url);
      inFlightRawCache.delete(url);
      resolve(false);
    };
    img.src = url;
  });

  inFlightRawCache.set(url, task);
  return task;
}

function loadImageWithCors(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
    img.src = url;
  });
}

function isBorderWhiteOrLightGray(r: number, g: number, b: number, a: number): boolean {
  if (a < 20) return true;
  const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
  const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
  const sat = maxC - minC;
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;

  if (minC >= 200 && sat <= 24) return true;
  if (lum >= 224 && sat <= 36) return true;
  if (lum >= 238 && sat <= 48) return true;
  return false;
}

function isBorderDarkOrBlackSample(r: number, g: number, b: number, a: number): boolean {
  if (a < 20) return false;
  const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
  const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
  const sat = maxC - minC;
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  return lum <= 58 && maxC <= 82 && sat <= 52;
}

function isDarkBackdropPixel(
  r: number,
  g: number,
  b: number,
  a: number,
  bgR: number,
  bgG: number,
  bgB: number
): boolean {
  if (a < 20) return true;
  const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
  const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
  const sat = maxC - minC;
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  if (lum <= 28 && sat <= 30) return true;
  const dr = r - bgR;
  const dg = g - bgG;
  const db = b - bgB;
  const distSq = dr * dr + dg * dg + db * db;
  if (distSq <= 54 * 54 && lum <= 64 && sat <= 52) return true;
  if (lum <= 46 && sat <= 36 && maxC <= 64) return true;
  return false;
}

function isSoftHaloPixel(r: number, g: number, b: number, a: number): boolean {
  if (a < 15) return false;
  const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
  const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
  const sat = maxC - minC;
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  return lum >= 186 && sat <= 46;
}

function encodeCanvasCompactBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob(
      (webpBlob) => {
        if (webpBlob && webpBlob.size > 0) {
          resolve(webpBlob);
          return;
        }
        canvas.toBlob((pngBlob) => resolve(pngBlob), 'image/png');
      },
      'image/webp',
      0.92
    );
  });
}

async function processWhiteBackgroundRemoval(
  url: string,
  cacheKey: string,
  opts: WhiteBgRemovalOptions
): Promise<string | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return url;

  // Tier 2: Check persistent IndexedDB cache first (~3-8ms offline!)
  const cachedBlob = await readBlobFromIdb(cacheKey);
  if (cachedBlob) {
    return URL.createObjectURL(cachedBlob);
  }

  const img = await loadImageWithCors(url);
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (!srcW || !srcH) return null;

  // Keep working resolution sharp yet super fast
  const MAX_DIM = 768;
  const scale = Math.min(1, MAX_DIM / Math.max(srcW, srcH));
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return url;

  ctx.drawImage(img, 0, 0, w, h);

  let imgData: ImageData;
  try {
    imgData = ctx.getImageData(0, 0, w, h);
  } catch {
    // Tainted canvas (no CORS header on this host) -> return raw URL safely
    loadedRawImageCache.add(url);
    return url;
  }

  const data = imgData.data;
  const totalPixels = w * h;

  // 1. Fast perimeter analysis: detect Transparent vs White/Light-Gray vs Black/Dark-Navy backdrop
  let borderSamples = 0;
  let alreadyTransparentBorder = 0;
  let whiteBorderCount = 0;
  let darkBorderCount = 0;
  let darkSumR = 0;
  let darkSumG = 0;
  let darkSumB = 0;

  const sampleBorderPixel = (idx: number) => {
    borderSamples += 1;
    const p = idx * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const a = data[p + 3];
    if (a < 20) {
      alreadyTransparentBorder += 1;
      return;
    }
    if (isBorderWhiteOrLightGray(r, g, b, a)) {
      whiteBorderCount += 1;
    } else if (isBorderDarkOrBlackSample(r, g, b, a)) {
      darkBorderCount += 1;
      darkSumR += r;
      darkSumG += g;
      darkSumB += b;
    }
  };

  const stepX = Math.max(1, Math.floor(w / 32));
  const stepY = Math.max(1, Math.floor(h / 32));
  for (let x = 0; x < w; x += stepX) {
    sampleBorderPixel(x);
    sampleBorderPixel((h - 1) * w + x);
  }
  for (let y = 0; y < h; y += stepY) {
    sampleBorderPixel(y * w);
    sampleBorderPixel(y * w + (w - 1));
  }

  const isAlreadyTransparent =
    borderSamples > 0 && alreadyTransparentBorder / borderSamples >= 0.65;
  const opaqueBorderSamples = Math.max(1, borderSamples - alreadyTransparentBorder);
  const bgMode: 'none' | 'white' | 'dark' = isAlreadyTransparent
    ? 'none'
    : whiteBorderCount / opaqueBorderSamples >= 0.42
      ? 'white'
      : darkBorderCount / opaqueBorderSamples >= 0.42
        ? 'dark'
        : 'none';

  let finalCanvas = canvas;

  if (bgMode === 'white') {
    // 2A. Edge-connected 4-neighbor BFS flood-fill for white/near-white background
    const bgMask = new Uint8Array(totalPixels);
    const queue = new Int32Array(totalPixels);
    let head = 0;
    let tail = 0;

    const trySeed = (idx: number) => {
      if (bgMask[idx] !== 0) return;
      const p = idx * 4;
      if (isBorderWhiteOrLightGray(data[p], data[p + 1], data[p + 2], data[p + 3])) {
        bgMask[idx] = 1;
        queue[tail++] = idx;
      }
    };

    for (let x = 0; x < w; x++) {
      trySeed(x);
      trySeed((h - 1) * w + x);
    }
    for (let y = 1; y < h - 1; y++) {
      trySeed(y * w);
      trySeed(y * w + (w - 1));
    }

    if (tail > 0) {
      while (head < tail) {
        const idx = queue[head++];
        const x = idx % w;
        const y = (idx - x) / w;

        if (x > 0) {
          const n = idx - 1;
          if (bgMask[n] === 0) {
            const p = n * 4;
            if (isBorderWhiteOrLightGray(data[p], data[p + 1], data[p + 2], data[p + 3])) {
              bgMask[n] = 1;
              queue[tail++] = n;
            }
          }
        }
        if (x < w - 1) {
          const n = idx + 1;
          if (bgMask[n] === 0) {
            const p = n * 4;
            if (isBorderWhiteOrLightGray(data[p], data[p + 1], data[p + 2], data[p + 3])) {
              bgMask[n] = 1;
              queue[tail++] = n;
            }
          }
        }
        if (y > 0) {
          const n = idx - w;
          if (bgMask[n] === 0) {
            const p = n * 4;
            if (isBorderWhiteOrLightGray(data[p], data[p + 1], data[p + 2], data[p + 3])) {
              bgMask[n] = 1;
              queue[tail++] = n;
            }
          }
        }
        if (y < h - 1) {
          const n = idx + w;
          if (bgMask[n] === 0) {
            const p = n * 4;
            if (isBorderWhiteOrLightGray(data[p], data[p + 1], data[p + 2], data[p + 3])) {
              bgMask[n] = 1;
              queue[tail++] = n;
            }
          }
        }
      }

      if (opts.removeInteriorPureWhite) {
        for (let idx = 0; idx < totalPixels; idx++) {
          if (bgMask[idx] === 1) continue;
          const p = idx * 4;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
          const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
          if (minC >= 240 && maxC - minC <= 14) {
            bgMask[idx] = 1;
          }
        }
      }

      for (let idx = 0; idx < totalPixels; idx++) {
        if (bgMask[idx] === 1) {
          data[idx * 4 + 3] = 0;
        }
      }

      // Two-pass anti-aliased white-edge halo defringing
      const fringe1 = new Uint8Array(totalPixels);
      for (let y = 1; y < h - 1; y++) {
        const row = y * w;
        for (let x = 1; x < w - 1; x++) {
          const idx = row + x;
          if (bgMask[idx] === 1) continue;
          if (
            bgMask[idx - 1] === 1 ||
            bgMask[idx + 1] === 1 ||
            bgMask[idx - w] === 1 ||
            bgMask[idx + w] === 1 ||
            bgMask[idx - w - 1] === 1 ||
            bgMask[idx - w + 1] === 1 ||
            bgMask[idx + w - 1] === 1 ||
            bgMask[idx + w + 1] === 1
          ) {
            const p = idx * 4;
            const r = data[p];
            const g = data[p + 1];
            const b = data[p + 2];
            const a = data[p + 3];
            if (isSoftHaloPixel(r, g, b, a)) {
              const lum = 0.299 * r + 0.587 * g + 0.114 * b;
              const keep = Math.max(0, Math.min(1, (236 - lum) / 56));
              data[p + 3] = Math.round(a * keep * keep);
              if (keep > 0.08 && keep < 0.95) {
                data[p] = Math.max(0, Math.min(255, Math.round((r - (1 - keep) * 255) / keep)));
                data[p + 1] = Math.max(0, Math.min(255, Math.round((g - (1 - keep) * 255) / keep)));
                data[p + 2] = Math.max(0, Math.min(255, Math.round((b - (1 - keep) * 255) / keep)));
              }
              fringe1[idx] = 1;
            }
          }
        }
      }

      for (let y = 1; y < h - 1; y++) {
        const row = y * w;
        for (let x = 1; x < w - 1; x++) {
          const idx = row + x;
          if (bgMask[idx] === 1 || fringe1[idx] === 1) continue;
          if (
            fringe1[idx - 1] === 1 ||
            fringe1[idx + 1] === 1 ||
            fringe1[idx - w] === 1 ||
            fringe1[idx + w] === 1
          ) {
            const p = idx * 4;
            const r = data[p];
            const g = data[p + 1];
            const b = data[p + 2];
            const a = data[p + 3];
            const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
            const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
            const lum = 0.299 * r + 0.587 * g + 0.114 * b;
            if (lum >= 218 && maxC - minC <= 28) {
              const keep = Math.max(0, Math.min(1, (242 - lum) / 36));
              data[p + 3] = Math.round(a * keep);
            }
          }
        }
      }

      ctx.putImageData(imgData, 0, 0);
    }
  } else if (bgMode === 'dark' && darkBorderCount > 0) {
    // 2B. Edge-connected 4-neighbor BFS flood-fill for Black / Dark-Navy backgrounds (orbs, items, glow sprites)
    const bgR = Math.round(darkSumR / darkBorderCount);
    const bgG = Math.round(darkSumG / darkBorderCount);
    const bgB = Math.round(darkSumB / darkBorderCount);

    const bgMask = new Uint8Array(totalPixels);
    const queue = new Int32Array(totalPixels);
    let head = 0;
    let tail = 0;

    const trySeedDark = (idx: number) => {
      if (bgMask[idx] !== 0) return;
      const p = idx * 4;
      if (isDarkBackdropPixel(data[p], data[p + 1], data[p + 2], data[p + 3], bgR, bgG, bgB)) {
        bgMask[idx] = 1;
        queue[tail++] = idx;
      }
    };

    for (let x = 0; x < w; x++) {
      trySeedDark(x);
      trySeedDark((h - 1) * w + x);
    }
    for (let y = 1; y < h - 1; y++) {
      trySeedDark(y * w);
      trySeedDark(y * w + (w - 1));
    }

    if (tail > 0) {
      while (head < tail) {
        const idx = queue[head++];
        const x = idx % w;
        const y = (idx - x) / w;

        if (x > 0) {
          const n = idx - 1;
          if (bgMask[n] === 0) {
            const p = n * 4;
            if (isDarkBackdropPixel(data[p], data[p + 1], data[p + 2], data[p + 3], bgR, bgG, bgB)) {
              bgMask[n] = 1;
              queue[tail++] = n;
            }
          }
        }
        if (x < w - 1) {
          const n = idx + 1;
          if (bgMask[n] === 0) {
            const p = n * 4;
            if (isDarkBackdropPixel(data[p], data[p + 1], data[p + 2], data[p + 3], bgR, bgG, bgB)) {
              bgMask[n] = 1;
              queue[tail++] = n;
            }
          }
        }
        if (y > 0) {
          const n = idx - w;
          if (bgMask[n] === 0) {
            const p = n * 4;
            if (isDarkBackdropPixel(data[p], data[p + 1], data[p + 2], data[p + 3], bgR, bgG, bgB)) {
              bgMask[n] = 1;
              queue[tail++] = n;
            }
          }
        }
        if (y < h - 1) {
          const n = idx + w;
          if (bgMask[n] === 0) {
            const p = n * 4;
            if (isDarkBackdropPixel(data[p], data[p + 1], data[p + 2], data[p + 3], bgR, bgG, bgB)) {
              bgMask[n] = 1;
              queue[tail++] = n;
            }
          }
        }
      }

      for (let idx = 0; idx < totalPixels; idx++) {
        if (bgMask[idx] === 1) {
          data[idx * 4 + 3] = 0;
        }
      }

      // Three-ring luminous halo un-premultiplication for seamless glowing orb/item edges
      const fringe1 = new Uint8Array(totalPixels);
      for (let y = 1; y < h - 1; y++) {
        const row = y * w;
        for (let x = 1; x < w - 1; x++) {
          const idx = row + x;
          if (bgMask[idx] === 1) continue;
          if (
            bgMask[idx - 1] === 1 ||
            bgMask[idx + 1] === 1 ||
            bgMask[idx - w] === 1 ||
            bgMask[idx + w] === 1 ||
            bgMask[idx - w - 1] === 1 ||
            bgMask[idx - w + 1] === 1 ||
            bgMask[idx + w - 1] === 1 ||
            bgMask[idx + w + 1] === 1
          ) {
            const p = idx * 4;
            const r = data[p];
            const g = data[p + 1];
            const b = data[p + 2];
            const a = data[p + 3];
            const diffR = Math.max(0, r - bgR);
            const diffG = Math.max(0, g - bgG);
            const diffB = Math.max(0, b - bgB);
            const signal = diffR > diffG ? (diffR > diffB ? diffR : diffB) : diffG > diffB ? diffG : diffB;
            if (signal < 110) {
              const keep = Math.max(0, Math.min(1, (signal - 10) / 96));
              const alphaKeep = keep * (0.45 + 0.55 * keep);
              data[p + 3] = Math.round(a * alphaKeep);
              if (keep > 0.08 && keep < 0.98) {
                const denom = Math.max(0.24, keep);
                data[p] = Math.min(255, Math.round(diffR / denom));
                data[p + 1] = Math.min(255, Math.round(diffG / denom));
                data[p + 2] = Math.min(255, Math.round(diffB / denom));
              }
              fringe1[idx] = 1;
            }
          }
        }
      }

      const fringe2 = new Uint8Array(totalPixels);
      for (let y = 1; y < h - 1; y++) {
        const row = y * w;
        for (let x = 1; x < w - 1; x++) {
          const idx = row + x;
          if (bgMask[idx] === 1 || fringe1[idx] === 1) continue;
          if (
            fringe1[idx - 1] === 1 ||
            fringe1[idx + 1] === 1 ||
            fringe1[idx - w] === 1 ||
            fringe1[idx + w] === 1
          ) {
            const p = idx * 4;
            const r = data[p];
            const g = data[p + 1];
            const b = data[p + 2];
            const a = data[p + 3];
            const diffR = Math.max(0, r - bgR);
            const diffG = Math.max(0, g - bgG);
            const diffB = Math.max(0, b - bgB);
            const signal = diffR > diffG ? (diffR > diffB ? diffR : diffB) : diffG > diffB ? diffG : diffB;
            if (signal < 82) {
              const keep = Math.max(0, Math.min(1, (signal - 6) / 76));
              data[p + 3] = Math.round(a * (0.25 + 0.75 * keep));
              const denom = Math.max(0.42, keep);
              data[p] = Math.min(255, Math.round(diffR / denom));
              data[p + 1] = Math.min(255, Math.round(diffG / denom));
              data[p + 2] = Math.min(255, Math.round(diffB / denom));
              fringe2[idx] = 1;
            }
          }
        }
      }

      for (let y = 1; y < h - 1; y++) {
        const row = y * w;
        for (let x = 1; x < w - 1; x++) {
          const idx = row + x;
          if (bgMask[idx] === 1 || fringe1[idx] === 1 || fringe2[idx] === 1) continue;
          if (
            fringe2[idx - 1] === 1 ||
            fringe2[idx + 1] === 1 ||
            fringe2[idx - w] === 1 ||
            fringe2[idx + w] === 1
          ) {
            const p = idx * 4;
            const r = data[p];
            const g = data[p + 1];
            const b = data[p + 2];
            const a = data[p + 3];
            const diffR = Math.max(0, r - bgR);
            const diffG = Math.max(0, g - bgG);
            const diffB = Math.max(0, b - bgB);
            const signal = diffR > diffG ? (diffR > diffB ? diffR : diffB) : diffG > diffB ? diffG : diffB;
            if (signal < 56) {
              const keep = Math.max(0, Math.min(1, signal / 56));
              data[p + 3] = Math.round(a * (0.45 + 0.55 * keep));
            }
          }
        }
      }

      ctx.putImageData(imgData, 0, 0);
    }
  }

  // Optional auto-trim excess transparent margin (applies cleanly to both cutout and pre-transparent PNGs)
  if (opts.autoTrim !== false) {
    let minX = w;
    let minY = h;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < h; y++) {
      const row = y * w;
      for (let x = 0; x < w; x++) {
        if (data[(row + x) * 4 + 3] > 24) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX > minX && maxY > minY) {
      const contentW = maxX - minX + 1;
      const contentH = maxY - minY + 1;
      if (contentW < w * 0.94 || contentH < h * 0.94) {
        const pad = Math.round(Math.max(contentW, contentH) * 0.03);
        const outCanvas = document.createElement('canvas');
        outCanvas.width = contentW + pad * 2;
        outCanvas.height = contentH + pad * 2;
        const outCtx = outCanvas.getContext('2d');
        if (outCtx) {
          outCtx.drawImage(
            canvas,
            minX,
            minY,
            contentW,
            contentH,
            pad,
            pad,
            contentW,
            contentH
          );
          finalCanvas = outCanvas;
        }
      }
    }
  }

  const blob = await encodeCanvasCompactBlob(finalCanvas);
  if (blob) {
    // Persist asynchronously to IndexedDB so reloads are near-instant!
    void writeBlobToIdb(cacheKey, blob);
    return URL.createObjectURL(blob);
  }

  return finalCanvas.toDataURL('image/png');
}

export function getTransparentSpriteUrl(
  url: string,
  opts: WhiteBgRemovalOptions = {}
): Promise<string | null> {
  if (!url || failedUrlCache.has(url)) return Promise.resolve(null);

  const key = getCacheKey(url, opts);
  const cached = processedUrlCache.get(key);
  if (cached) return Promise.resolve(cached);

  const pending = inFlightCache.get(key);
  if (pending) return pending;

  const task = processWhiteBackgroundRemoval(url, key, opts)
    .then((result) => {
      inFlightCache.delete(key);
      if (result) {
        processedUrlCache.set(key, result);
      } else {
        failedUrlCache.add(url);
      }
      return result;
    })
    .catch(() => {
      inFlightCache.delete(key);
      failedUrlCache.add(url);
      return null;
    });

  inFlightCache.set(key, task);
  return task;
}

/**
 * Tìm nhanh candidate đầu tiên chưa bị ghi nhận lỗi 404.
 */
function findFirstViableIndex(candidates: string[], startAt = 0): number {
  for (let i = startAt; i < candidates.length; i++) {
    if (candidates[i] && !failedUrlCache.has(candidates[i])) {
      return i;
    }
  }
  return candidates.length;
}

/**
 * React hook 3 trạng thái ('loading' | 'ready' | 'fallback') chống nháy SVG dự phòng:
 * - Tra RAM cache đồng bộ 0ms -> nếu có sẵn trả ngay 'ready' không chờ 1 khung hình nào!
 * - Đang tải / đọc IndexedDB -> trả 'loading' để hiển thị hào quang năng lượng mượt mà.
 * - Chỉ trả 'fallback' khi đã xác nhận toàn bộ nguồn ảnh đều không tồn tại (và ghi nhớ âm tính).
 */
export function useTransparentSprite(
  candidates: string[],
  options: WhiteBgRemovalOptions = {}
): {
  src: string | undefined;
  status: SpriteLoadStatus;
  isProcessing: boolean;
  isFromCache: boolean;
  handleError: () => void;
} {
  const removeInteriorPureWhite = Boolean(options.removeInteriorPureWhite);
  const autoTrim = options.autoTrim !== false;
  const candidatesKey = candidates.join('|');
  const opts: WhiteBgRemovalOptions = { removeInteriorPureWhite, autoTrim };

  // Synchronous lookup for instant 0ms RAM hit (zero loading flash!)
  let syncCachedUrl: string | undefined;
  for (const url of candidates) {
    if (!url || failedUrlCache.has(url)) continue;
    const hit = processedUrlCache.get(getCacheKey(url, opts));
    if (hit) {
      syncCachedUrl = hit;
      break;
    }
  }

  const allKnownFailed =
    !syncCachedUrl &&
    (candidates.length === 0 || findFirstViableIndex(candidates, 0) >= candidates.length);

  const [state, setState] = useState<{
    key: string;
    idx: number;
    url: string | undefined;
    status: SpriteLoadStatus;
    fromCache: boolean;
  }>(() => ({
    key: candidatesKey,
    idx: findFirstViableIndex(candidates, 0),
    url: syncCachedUrl,
    status: syncCachedUrl ? 'ready' : allKnownFailed ? 'fallback' : 'loading',
    fromCache: Boolean(syncCachedUrl),
  }));

  // Reset synchronously when candidatesKey changes
  const effectiveIdx =
    state.key === candidatesKey ? state.idx : findFirstViableIndex(candidates, 0);
  const currentCandidate = syncCachedUrl ? undefined : candidates[effectiveIdx];

  useEffect(() => {
    if (syncCachedUrl) {
      setState({
        key: candidatesKey,
        idx: 0,
        url: syncCachedUrl,
        status: 'ready',
        fromCache: true,
      });
      return;
    }

    const startIdx = state.key === candidatesKey ? state.idx : findFirstViableIndex(candidates, 0);
    const targetUrl = candidates[startIdx];

    if (!targetUrl) {
      setState({
        key: candidatesKey,
        idx: candidates.length,
        url: undefined,
        status: 'fallback',
        fromCache: false,
      });
      return;
    }

    let cancelled = false;
    setState({
      key: candidatesKey,
      idx: startIdx,
      url: undefined,
      status: 'loading',
      fromCache: false,
    });

    getTransparentSpriteUrl(targetUrl, { removeInteriorPureWhite, autoTrim }).then((cleanUrl) => {
      if (cancelled) return;
      if (cleanUrl) {
        setState({
          key: candidatesKey,
          idx: startIdx,
          url: cleanUrl,
          status: 'ready',
          fromCache: false,
        });
      } else {
        const nextIdx = findFirstViableIndex(candidates, startIdx + 1);
        setState({
          key: candidatesKey,
          idx: nextIdx,
          url: undefined,
          status: nextIdx >= candidates.length ? 'fallback' : 'loading',
          fromCache: false,
        });
      }
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidatesKey, currentCandidate, removeInteriorPureWhite, autoTrim, syncCachedUrl]);

  const activeUrl = syncCachedUrl ?? (state.key === candidatesKey ? state.url : undefined);
  const activeStatus: SpriteLoadStatus = syncCachedUrl
    ? 'ready'
    : allKnownFailed
      ? 'fallback'
      : state.key === candidatesKey
        ? state.status
        : 'loading';

  return {
    src: activeUrl,
    status: activeStatus,
    isProcessing: activeStatus === 'loading',
    isFromCache: Boolean(syncCachedUrl) || (state.key === candidatesKey && state.fromCache),
    handleError: () => {
      const failedUrl = candidates[effectiveIdx];
      if (failedUrl) failedUrlCache.add(failedUrl);
      const nextIdx = findFirstViableIndex(candidates, effectiveIdx + 1);
      setState({
        key: candidatesKey,
        idx: nextIdx,
        url: undefined,
        status: nextIdx >= candidates.length ? 'fallback' : 'loading',
        fromCache: false,
      });
    },
  };
}
