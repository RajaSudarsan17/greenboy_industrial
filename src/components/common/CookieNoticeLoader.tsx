'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';

const CookieNotice = dynamic(() => import('./CookieNotice'), { ssr: false });

export default function CookieNoticeLoader() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const start = () => setReady(true);
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(start, { timeout: 3000 });
      return () => window.cancelIdleCallback(id);
    }
    const t = setTimeout(start, 1500);
    return () => clearTimeout(t);
  }, []);
  return ready ? <CookieNotice /> : null;
}
