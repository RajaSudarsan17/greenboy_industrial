'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { canPreload, preloadAll } from '@/lib/preload';

export default function AssetWarmup() {
  const router = useRouter();
  useEffect(() => {
    if (!canPreload()) return;
    let t = 0;
    const start = () => {
      t = window.setTimeout(() => {
        ['/', '/products', '/industries', '/genset-fit', '/3d-explorer', '/contact'].forEach(
          (r) => {
            try {
              router.prefetch(r);
            } catch {}
          }
        );
        void preloadAll({ gentle: true });
      }, 150);
    };
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('load', start);
    };
  }, [router]);
  return null;
}
