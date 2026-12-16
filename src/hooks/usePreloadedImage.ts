import { useEffect, useState } from 'react';

import { isImageReady, preloadImage } from '../lib/imageCache';

export interface PreloadedImage {
  /** The most recent URL that finished loading; stays on screen while the next one renders. */
  src: string | null;
  /** True while a newer URL than `src` is still being generated or downloaded. */
  isUpdating: boolean;
  error: string | null;
}

/**
 * Keeps the last good preview visible while Cloudinary generates the next one
 * (a gen_recolor derivative can take a few seconds on first request), and
 * ignores responses for URLs that have since been superseded.
 */
export function usePreloadedImage(url: string | null): PreloadedImage {
  const [shown, setShown] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  useEffect(() => {
    if (!url) return;
    if (isImageReady(url)) {
      setShown(url); // remember it as the fallback for the next change
      return;
    }
    let current = true;
    preloadImage(url).then(
      () => {
        if (current) setShown(url);
      },
      () => {
        if (current) setFailed(url);
      }
    );
    return () => {
      current = false;
    };
  }, [url]);

  // A cached URL is shown immediately, without waiting for the effect.
  const src = url && isImageReady(url) ? url : shown;
  const error = url !== null && failed === url ? 'The preview could not be generated. Try again in a moment.' : null;

  return { src, isUpdating: url !== null && src !== url && !error, error };
}
