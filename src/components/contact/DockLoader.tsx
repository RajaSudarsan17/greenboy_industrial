'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';

const ContactDock = dynamic(() => import('./ContactDock'), { ssr: false });

export default function DockLoader() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const start = () => setReady(true);
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(start, { timeout: 2500 });
      return () => window.cancelIdleCallback(id);
    }
    const t = setTimeout(start, 1200);
    return () => clearTimeout(t);
  }, []);
  return ready ? <ContactDock /> : null;
}
