'use client';

import { useEffect, useRef, type ReactNode } from 'react';

export default function Magnet({
  children,
  strength = 0.3,
  reach = 40,
  className = '',
}: {
  children: ReactNode;
  strength?: number;
  reach?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (
      !window.matchMedia('(hover: hover) and (pointer: fine)').matches ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return;
    const inner = el.firstElementChild as HTMLElement | null;
    if (!inner) return;
    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    let raf = 0;
    let last = 0;

    const loop = (t: number) => {
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60;
      last = t;
      const k = 1 - Math.exp(-dt * 14);
      x += (tx - x) * k;
      y += (ty - y) * k;
      inner.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
      if (Math.abs(tx - x) + Math.abs(ty - y) > 0.05) raf = requestAnimationFrame(loop);
      else {
        raf = 0;
        last = 0;
      }
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };
    let rect: DOMRect | null = null;
    let visible = true;
    const dirty = () => (rect = null);
    const onMove = (e: PointerEvent) => {
      if (!visible) return;
      if (!rect) rect = el.getBoundingClientRect();
      const r = rect;
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const inside = Math.abs(dx) < r.width / 2 + reach && Math.abs(dy) < r.height / 2 + reach;
      tx = inside ? dx * strength : 0;
      ty = inside ? dy * strength : 0;
      kick();
    };
    const onLeave = () => {
      tx = 0;
      ty = 0;
      kick();
    };
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      rect = null;
      if (!visible) onLeave();
    });
    io.observe(el);
    window.addEventListener('scroll', dirty, { passive: true });
    window.addEventListener('resize', dirty);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', dirty);
      window.removeEventListener('resize', dirty);
      io.disconnect();
      document.documentElement.removeEventListener('mouseleave', onLeave);
      inner.style.transform = '';
    };
  }, [strength, reach]);

  return (
    <span ref={ref} className={`inline-flex ${className}`}>
      {children}
    </span>
  );
}
