'use client';

import { useEffect, useRef } from 'react';

export default function CustomCursor() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const dot = ref.current;
    if (!dot) return;
    let x = -100;
    let y = -100;
    let raf = 0;
    let on = false;
    let wide = false;
    let label = '';

    const paint = () => {
      raf = 0;
      dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      x = e.clientX;
      y = e.clientY;
      if (!on) {
        on = true;
        dot.classList.add('on');
        paint();
        return;
      }
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const onOver = (e: PointerEvent) => {
      const t = e.target as Element | null;
      const next = !!t?.closest?.('a, button, [data-cursor], input, select, textarea, label');
      const tag = t?.closest?.('[data-cursor-label]')?.getAttribute('data-cursor-label') ?? '';
      if (tag !== label) {
        label = tag;
        if (tag) dot.setAttribute('data-label', tag);
        else dot.removeAttribute('data-label');
      }
      const wideNow = next && !tag;
      if (wideNow !== wide) {
        wide = wideNow;
        dot.classList.toggle('wide', wideNow);
      }
    };
    const onLeave = () => {
      on = false;
      dot.classList.remove('on');
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerover', onOver, { passive: true });
    document.documentElement.addEventListener('mouseleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerover', onOver);
      document.documentElement.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  return <div ref={ref} className="cine-dot" aria-hidden="true" />;
}
