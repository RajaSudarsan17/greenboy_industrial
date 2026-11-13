'use client';

import { useEffect, useRef, useState } from 'react';

export default function HeroBgVideo({ src, className = '' }: { src: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (
      conn?.saveData ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !window.matchMedia('(min-width: 768px)').matches
    )
      return;
    let timer = 0;
    const onPlaying = () => setPlaying(true);
    const start = () => {
      timer = window.setTimeout(() => {
        v.src = src;
        v.play().catch(() => {});
      }, 300);
    };
    v.addEventListener('playing', onPlaying);
    const io = new IntersectionObserver(([e]) => {
      if (!v.src) return;
      if (e.isIntersecting) v.play().catch(() => {});
      else v.pause();
    });
    io.observe(v);
    let gate = 0;
    const begin = () => {
      window.clearTimeout(gate);
      window.removeEventListener('mx-hero-3d', begin);
      if (document.readyState === 'complete') start();
      else window.addEventListener('load', start, { once: true });
    };
    window.addEventListener('mx-hero-3d', begin, { once: true });
    gate = window.setTimeout(begin, 4000);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(gate);
      window.removeEventListener('mx-hero-3d', begin);
      window.removeEventListener('load', start);
      v.removeEventListener('playing', onPlaying);
      io.disconnect();
    };
  }, [src]);

  return (
    <video
      ref={ref}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden="true"
      className={`transition-opacity duration-700 ${className}`}
      style={playing ? undefined : { opacity: 0 }}
    />
  );
}
