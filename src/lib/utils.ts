import type { Attachment } from 'svelte/attachments';
import { on } from 'svelte/events';
import { MediaQuery } from 'svelte/reactivity';
import DEFAULT_ICON from '../assets/globe.svg';

export const isHoverable = new MediaQuery('(hover: hover) and (pointer: fine)');
export const isDesktop = new MediaQuery('(width >= 768px)');

export const promoteToTopLayer: Attachment<HTMLElement> = (element) => {
  element.showPopover();
};

export const normalizeHttpUrl = (rawUrl: string): string => {
  const trimmed = rawUrl.trim();
  return trimmed && !/^[a-z][a-z\d+\-.]*:\/\//i.test(trimmed) ? `https://${trimmed}` : trimmed;
};

export const isValidHttpUrl = (rawUrl: string): boolean => {
  if (!URL.canParse(rawUrl)) return false;
  const { protocol } = new URL(rawUrl);
  return protocol === 'http:' || protocol === 'https:';
};

export const getDomain = (url: string): string => new URL(url).hostname.replace(/^www\./, '');

const PRIVATE_HOST_SUFFIX =
  /\.(?:local|lan|internal|localhost|arpa|localdomain|intranet|corp|home|test|example|invalid|onion)$/i;

const getPublicHostname = (url: string): string | null => {
  if (!isValidHttpUrl(url)) return null;
  const { hostname } = new URL(url);
  if (!/\.[a-z]{2,}$/i.test(hostname) || PRIVATE_HOST_SUFFIX.test(hostname)) return null;
  return hostname;
};

let sampleCtx: OffscreenCanvasRenderingContext2D | null = null;

// Detects dark monochrome transparent icons that would blend into dark surfaces.
function isDarkTransparentIcon(img: HTMLImageElement): boolean {
  const size = 16;
  sampleCtx ??= new OffscreenCanvas(size, size).getContext('2d', {
    willReadFrequently: true
  });
  if (!sampleCtx) return false;

  sampleCtx.clearRect(0, 0, size, size);
  sampleCtx.drawImage(img, 0, 0, size, size);
  const { data } = sampleCtx.getImageData(0, 0, size, size);

  let transparent = 0;
  let visible = 0;
  let bright = 0;
  let lumaSum = 0;

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 128) {
      transparent++;
      continue;
    }
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    if (Math.max(r, g, b) - Math.min(r, g, b) > 64) return false;
    const luma = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    if (luma >= 0.44) bright++;
    visible++;
    lumaSum += luma;
  }

  return visible > 0 && transparent > 16 && bright / visible < 0.3 && lumaSum / visible < 0.44;
}

const darkIconCache = new Map<string, Promise<boolean>>();

// Probes contrast via a CORS-enabled PNG copy so icons from non-CORS hosts can still auto-invert.
function isDarkIconHost(hostname: string): Promise<boolean> {
  const cached = darkIconCache.get(hostname);
  if (cached) return cached;

  const pending = new Promise<boolean>((resolve) => {
    const probe = new Image();
    probe.crossOrigin = 'anonymous';
    probe.referrerPolicy = 'no-referrer';
    probe.onload = () => resolve(probe.naturalWidth > 1 && isDarkTransparentIcon(probe));
    probe.onerror = () => resolve(false);
    const fallback = encodeURIComponent(`https://favicon.yandex.net/favicon/${hostname}?size=32`);
    probe.src = `https://wsrv.nl/?url=a.favicon.im/${hostname}%3Flarger%3Dtrue&w=16&h=16&output=webp&default=${fallback}`;
  });
  darkIconCache.set(hostname, pending);
  return pending;
}

const DARK_ICON_CLASSES = ['dark:invert', 'dark:hue-rotate-180'] as const;

/** Sets the favicon `src`, adapts dark monochrome icons, and falls back to `DEFAULT_ICON` on error. */
export function siteIcon(url: string): Attachment<HTMLImageElement> {
  const hostname = getPublicHostname(url);
  const src = hostname ? `https://a.favicon.im/${hostname}?larger=true` : DEFAULT_ICON;

  return (img) => {
    img.referrerPolicy = 'no-referrer';
    img.classList.remove(...DARK_ICON_CLASSES);
    if (img.getAttribute('src') !== src) img.src = src;
    if (!hostname) return;

    let cancelled = false;
    const updateContrast = () => {
      isDarkIconHost(hostname).then((isDark) => {
        if (!cancelled && isDark) img.classList.add(...DARK_ICON_CLASSES);
      });
    };

    if (img.complete && img.naturalWidth > 0) {
      updateContrast();
      return () => {
        cancelled = true;
      };
    }

    const offLoad = on(img, 'load', updateContrast, { once: true });
    const offError = on(
      img,
      'error',
      () => {
        offLoad();
        img.src = DEFAULT_ICON;
      },
      { once: true }
    );

    return () => {
      cancelled = true;
      offLoad();
      offError();
    };
  };
}
