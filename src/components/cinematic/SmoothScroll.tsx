'use client';

import { useEffect } from 'react';
import 'lenis/dist/lenis.css';

const NATIVE_SCROLL = '[role="dialog"], .mx-modal-card, .mx-chat-list, .mx-announce-list';
const NESTED_SCROLL = '.overflow-y-auto, .overflow-auto';

let active: import('lenis').default | null = null;
const lenisListeners = new Set<(lenis: import('lenis').default) => void>();

export function onLenis(cb: (lenis: import('lenis').default) => void) {
  if (active) cb(active);
  lenisListeners.add(cb);
  return () => {
    lenisListeners.delete(cb);
  };
}

export function scrollToY(y: number, duration = 0.8) {
  if (active) active.scrollTo(y, { duration, force: true });
  else window.scrollTo({ top: y, behavior: 'smooth' });
}

export function scrollToCenter(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  const target = Math.max(
    0,
    window.scrollY + r.top - Math.max(72, (window.innerHeight - r.height) / 2)
  );
  if (active) active.scrollTo(target, { duration: 1.1, force: true });
  else el.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;

    let cancelled = false;
    let lenis: import('lenis').default | null = null;
    let mo: MutationObserver | null = null;
    let raf = 0;
    let rest = 0;
    const loop = (t: number) => {
      if (!lenis) return;
      lenis.raf(t);
      rest = lenis.isScrolling ? 0 : rest + 1;
      raf = rest > 3 ? 0 : requestAnimationFrame(loop);
    };
    const wake = () => {
      rest = 0;
      if (raf || !lenis) return;
      lenis.time = 0;
      raf = requestAnimationFrame(loop);
    };
    const WAKE = ['wheel', 'pointerdown', 'click', 'keydown', 'scroll'] as const;

    import('lenis').then(({ default: Lenis }) => {
      if (cancelled) return;
      lenis = new Lenis({
        lerp: 0.08,
        wheelMultiplier: 1,
        autoRaf: false,
        anchors: { offset: -96 },
        stopInertiaOnNavigate: true,
        prevent: (node) => {
          if (node.matches?.(NATIVE_SCROLL)) return true;
          if (!node.matches?.(NESTED_SCROLL) || lenis?.isScrolling === 'smooth') return false;
          return node.scrollHeight > node.clientHeight + 1;
        },
      });
      active = lenis;
      lenisListeners.forEach((cb) => cb(lenis!));
      const html = document.documentElement;
      const sync = () => (html.style.overflow === 'hidden' ? lenis?.stop() : lenis?.start());
      mo = new MutationObserver(sync);
      mo.observe(html, { attributes: true, attributeFilter: ['style'] });
      sync();
      WAKE.forEach((ev) => window.addEventListener(ev, wake, { capture: true, passive: true }));
      wake();
    });

    return () => {
      cancelled = true;
      active = null;
      cancelAnimationFrame(raf);
      WAKE.forEach((ev) => window.removeEventListener(ev, wake, { capture: true }));
      mo?.disconnect();
      lenis?.destroy();
    };
  }, []);

  return null;
}
