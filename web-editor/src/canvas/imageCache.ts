import { useEffect, useState } from 'react';

const cache = new Map<string, HTMLImageElement>();
const pending = new Map<string, Promise<HTMLImageElement>>();

export function loadKonvaImage(url: string): Promise<HTMLImageElement> {
  const cached = cache.get(url);
  if (cached) return Promise.resolve(cached);

  const existing = pending.get(url);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      cache.set(url, image);
      pending.delete(url);
      resolve(image);
    };
    image.onerror = () => {
      pending.delete(url);
      reject(new Error(`IMAGE_LOAD_FAILED: ${url.slice(0, 64)}`));
    };
    image.src = url;
  });

  pending.set(url, promise);
  return promise;
}

export function getCachedImage(url: string | null): HTMLImageElement | undefined {
  if (!url) return undefined;
  return cache.get(url);
}

export function useKonvaImage(url: string | null): HTMLImageElement | undefined {
  const [image, setImage] = useState<HTMLImageElement | undefined>(() =>
    getCachedImage(url),
  );

  useEffect(() => {
    if (!url) {
      setImage(undefined);
      return;
    }
    const cached = getCachedImage(url);
    if (cached) {
      setImage(cached);
      return;
    }
    let cancelled = false;
    loadKonvaImage(url)
      .then((loaded) => {
        if (!cancelled) setImage(loaded);
      })
      .catch(() => {
        if (!cancelled) setImage(undefined);
      });
    return () => {
      cancelled = true;
    };
  }, [url]);

  return image;
}
