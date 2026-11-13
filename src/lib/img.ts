const OPTIMISED_HOSTS = new Set(['img.rocket.new']);

export type ImgWidth = 256 | 384 | 640 | 750 | 828 | 1080 | 1200 | 1920;

export const FALLBACK_IMG = '/assets/images/mx-fallback.svg';

export function optimizedSrc(src: string, width: ImgWidth = 828, quality = 75): string {
  if (!src) return FALLBACK_IMG;
  if (src.startsWith('/media/') && src.endsWith('.webp')) {
    if (width <= 640) return src.replace('/media/', '/media/640/');
    if (width <= 1080) return src.replace('/media/', '/media/1080/');
    return src;
  }
  try {
    const u = new URL(src);
    if (!OPTIMISED_HOSTS.has(u.hostname)) return src;
  } catch {
    return src;
  }
  return `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=${quality}`;
}

const WIDTHS: ImgWidth[] = [256, 384, 640, 750, 828, 1080, 1200, 1920];

export function widthFor(px?: number, fallback: ImgWidth = 1080): ImgWidth {
  if (!px) return fallback;
  return WIDTHS.find((w) => w >= px * 2) ?? 1920;
}
