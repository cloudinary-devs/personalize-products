/**
 * In-memory cache of preview URLs that have been downloaded and decoded.
 *
 * Every distinct name/number/colour combination is a separate Cloudinary
 * derivative. The browser's HTTP cache already avoids re-downloading them, but
 * the UI still needs to know *synchronously* whether a URL is ready so that
 * revisiting a combination (e.g. toggling back to a previous colour) swaps
 * instantly instead of flashing a loading state.
 *
 * The map is kept in insertion order and trimmed from the oldest entry, so it
 * behaves as a small LRU.
 */
const MAX_ENTRIES = 60;

interface Entry {
  promise: Promise<void>;
  loaded: boolean;
}

const cache = new Map<string, Entry>();

function remember(url: string, entry: Entry) {
  cache.delete(url);
  cache.set(url, entry);
  while (cache.size > MAX_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest === undefined) break;
    cache.delete(oldest);
  }
}

export function isImageReady(url: string): boolean {
  return cache.get(url)?.loaded ?? false;
}

/** Downloads and decodes `url` once; concurrent callers share the same promise. */
export function preloadImage(url: string): Promise<void> {
  const existing = cache.get(url);
  if (existing) {
    remember(url, existing);
    return existing.promise;
  }

  const entry: Entry = { loaded: false, promise: Promise.resolve() };
  entry.promise = new Promise<void>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      // decode() keeps the swap jank-free; if it is unsupported or fails, onload is enough.
      img
        .decode()
        .catch(() => undefined)
        .then(() => {
          entry.loaded = true;
          resolve();
        });
    };
    img.onerror = () => {
      cache.delete(url); // allow a retry later
      reject(new Error('Failed to load preview image'));
    };
    img.src = url;
  });

  remember(url, entry);
  return entry.promise;
}
