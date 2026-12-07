import { useEffect, useState } from 'react';

export interface WhiteBgRemovalOptions {
  /** Also remove enclosed pure-white regions (useful for text logos like O, A, D, P). Keep false for characters! */
  removeInteriorPureWhite?: boolean;
  /** Auto-trim empty transparent padding around the cut-out sprite */
  autoTrim?: boolean;
}

const processedUrlCache = new Map<string, string>();
const inFlightCache = new Map<string, Promise<string | null>>();

function getCacheKey(url: string, opts: WhiteBgRemovalOptions): string {
  return `${opts.removeInteriorPureWhite ? '1' : '0'}:${opts.autoTrim === false ? '0' : '1'}:${url}`;
}

function loadImageWithCors(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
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

  // Solid white, off-white, JPEG near-white, or light neutral gray/checkerboard (#CCCCCC - #FFFFFF)
  if (minC >= 200 && sat <= 24) return true;
  if (lum >= 224 && sat <= 36) return true;
  if (lum >= 238 && sat <= 48) return true;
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

async function processWhiteBackgroundRemoval(
  url: string,
  opts: WhiteBgRemovalOptions
): Promise<string | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return url;

  const img = await loadImageWithCors(url);
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (!srcW || !srcH) return null;

  // Keep working resolution sharp yet super fast (~20ms)
  const MAX_DIM = 800;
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
    return url;
  }

  const data = imgData.data;
  const totalPixels = w * h;

  // 1. Check if perimeter is already transparent -> skip processing!
  let borderSamples = 0;
  let alreadyTransparentBorder = 0;
  const stepX = Math.max(1, Math.floor(w / 40));
  const stepY = Math.max(1, Math.floor(h / 40));
  for (let x = 0; x < w; x += stepX) {
    borderSamples += 2;
    if (data[x * 4 + 3] < 20) alreadyTransparentBorder++;
    if (data[((h - 1) * w + x) * 4 + 3] < 20) alreadyTransparentBorder++;
  }
  for (let y = 0; y < h; y += stepY) {
    borderSamples += 2;
    if (data[(y * w) * 4 + 3] < 20) alreadyTransparentBorder++;
    if (data[(y * w + (w - 1)) * 4 + 3] < 20) alreadyTransparentBorder++;
  }
  if (borderSamples > 0 && alreadyTransparentBorder / borderSamples >= 0.65) {
    return url;
  }

  // 2. Edge-connected 4-neighbor BFS flood-fill for white/near-white background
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

  // If no white background was detected along the edges, return original untouched
  if (tail === 0) {
    return url;
  }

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

  // Optional: remove enclosed pure-white holes (for Game Logo lettering like O, A, D, P, R)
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

  // Clear all detected background pixels to alpha = 0
  for (let idx = 0; idx < totalPixels; idx++) {
    if (bgMask[idx] === 1) {
      data[idx * 4 + 3] = 0;
    }
  }

  // 3. Two-pass anti-aliased edge halo defringing (removes 1-2px white outline glow on dark stages)
  const fringe1 = new Uint8Array(totalPixels);
  for (let y = 1; y < h - 1; y++) {
    const row = y * w;
    for (let x = 1; x < w - 1; x++) {
      const idx = row + x;
      if (bgMask[idx] === 1) continue;
      // Touches any 8-connected background pixel?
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
            // Un-blend white contamination from edge color
            data[p] = Math.max(0, Math.min(255, Math.round((r - (1 - keep) * 255) / keep)));
            data[p + 1] = Math.max(0, Math.min(255, Math.round((g - (1 - keep) * 255) / keep)));
            data[p + 2] = Math.max(0, Math.min(255, Math.round((b - (1 - keep) * 255) / keep)));
          }
          fringe1[idx] = 1;
        }
      }
    }
  }

  // Pass 2: soften immediate inner ring if still very pale white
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

  // 4. Optional auto-trim excess transparent margin so characters & items fill their stage box crisply
  let finalCanvas = canvas;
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
      // Only crop if removing meaningful padding (>6%)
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

  return await new Promise<string>((resolve) => {
    finalCanvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(URL.createObjectURL(blob));
        } else {
          resolve(finalCanvas.toDataURL('image/png'));
        }
      },
      'image/png'
    );
  });
}

export function getTransparentSpriteUrl(
  url: string,
  opts: WhiteBgRemovalOptions = {}
): Promise<string | null> {
  const key = getCacheKey(url, opts);
  const cached = processedUrlCache.get(key);
  if (cached) return Promise.resolve(cached);

  const pending = inFlightCache.get(key);
  if (pending) return pending;

  const task = processWhiteBackgroundRemoval(url, opts)
    .then((result) => {
      inFlightCache.delete(key);
      if (result) {
        processedUrlCache.set(key, result);
      }
      return result;
    })
    .catch(() => {
      inFlightCache.delete(key);
      return null;
    });

  inFlightCache.set(key, task);
  return task;
}

/**
 * React hook tự động tải ảnh từ danh sách candidate URLs và xóa nền trắng bằng Canvas (có cache).
 * - Nếu URL hiện tại tải lỗi -> tự động thử URL dự phòng tiếp theo.
 * - Nếu tất cả URL lỗi -> trả về src = undefined để component tự fallback sang đồ họa SVG Anime!
 */
export function useTransparentSprite(
  candidates: string[],
  options: WhiteBgRemovalOptions = {}
): { src: string | undefined; isProcessing: boolean; handleError: () => void } {
  const removeInteriorPureWhite = Boolean(options.removeInteriorPureWhite);
  const autoTrim = options.autoTrim !== false;
  const candidatesKey = candidates.join('|');

  const [idx, setIdx] = useState(0);
  const [resolvedUrl, setResolvedUrl] = useState<string | undefined>(() => {
    const first = candidates[0];
    if (!first) return undefined;
    return processedUrlCache.get(
      getCacheKey(first, { removeInteriorPureWhite, autoTrim })
    );
  });
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  useEffect(() => {
    setIdx(0);
  }, [candidatesKey]);

  const currentCandidate = candidates[idx];

  useEffect(() => {
    let cancelled = false;
    if (!currentCandidate) {
      setResolvedUrl(undefined);
      setIsProcessing(false);
      return;
    }

    const opts: WhiteBgRemovalOptions = { removeInteriorPureWhite, autoTrim };
    const cached = processedUrlCache.get(getCacheKey(currentCandidate, opts));
    if (cached) {
      setResolvedUrl(cached);
      setIsProcessing(false);
      return;
    }

    setIsProcessing(true);
    getTransparentSpriteUrl(currentCandidate, opts).then((cleanUrl) => {
      if (cancelled) return;
      setIsProcessing(false);
      if (cleanUrl) {
        setResolvedUrl(cleanUrl);
      } else {
        // Current candidate failed to load -> advance to next fallback candidate
        setIdx((prev) => prev + 1);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [autoTrim, currentCandidate, removeInteriorPureWhite]);

  return {
    src: resolvedUrl,
    isProcessing,
    handleError: () => setIdx((prev) => prev + 1),
  };
}
