'use client';

import { createElement, useEffect, useRef, type ElementType } from 'react';
import { readMotionProfile } from './motionProfile';

const GLYPHS = '01X#/_-';
const HEADINGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6']);

type Props = {
  text: string;
  as?: ElementType;
  className?: string;
  delay?: number;
  duration?: number;
  glyphs?: string;
  trigger?: 'view' | 'mount';
};

export default function DecodeText({
  text,
  as = 'span',
  className = '',
  delay = 0,
  duration = 900,
  glyphs = GLYPHS,
  trigger = 'view',
}: Props) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || readMotionProfile().reduced) return;
    let raf = 0;
    let start = 0;
    let lastSwap = 0;
    let io: IntersectionObserver | null = null;
    const chars = Array.from(text);
    const spread = duration * 0.7;
    const settle = duration - spread;

    const frame = (now: number) => {
      if (!start) start = now;
      const t = now - start - delay;
      if (t < 0) {
        raf = requestAnimationFrame(frame);
        return;
      }
      if (t >= duration) {
        el.textContent = text;
        return;
      }
      if (now - lastSwap >= 40) {
        lastSwap = now;
        let out = '';
        for (let i = 0; i < chars.length; i++) {
          const c = chars[i];
          const revealAt = (i / Math.max(1, chars.length - 1)) * spread + settle * 0.5;
          out += c === ' ' || t >= revealAt ? c : glyphs[(Math.random() * glyphs.length) | 0];
        }
        el.textContent = out;
      }
      raf = requestAnimationFrame(frame);
    };

    const play = () => {
      cancelAnimationFrame(raf);
      start = 0;
      lastSwap = 0;
      raf = requestAnimationFrame(frame);
    };

    let wait = 0;
    const begin = () => {
      if (document.querySelector('.cine-splash')) {
        wait = window.setTimeout(begin, 250);
        return;
      }
      play();
    };

    if (trigger === 'mount') begin();
    else {
      io = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          io?.disconnect();
          begin();
        },
        { threshold: 0.4 }
      );
      io.observe(el);
    }

    return () => {
      io?.disconnect();
      window.clearTimeout(wait);
      cancelAnimationFrame(raf);
      el.textContent = text;
    };
  }, [text, delay, duration, glyphs, trigger]);

  return createElement(
    as,
    {
      ref,
      className: `mx-decode ${className}`,
      'aria-label': typeof as === 'string' && HEADINGS.has(as) ? text : undefined,
    },
    text
  );
}
