'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { readMotionProfile } from './motionProfile';

const GLYPHS = '01X#/_-';
const PIP = '▪ ';

function scramble(node: Text, text: string) {
  const chars = Array.from(text);
  const duration = 700;
  let start = 0;
  let last = 0;
  const frame = (now: number) => {
    if (!start) start = now;
    const t = now - start;
    if (t >= duration) {
      node.nodeValue = text;
      return;
    }
    if (now - last >= 40) {
      last = now;
      let out = '';
      for (let i = 0; i < chars.length; i++) {
        const c = chars[i];
        const at = (i / Math.max(1, chars.length - 1)) * duration * 0.75;
        out +=
          c === ' ' || c === '/' || c === '—' || t >= at
            ? c
            : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      node.nodeValue = out;
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

export default function EyebrowDecode() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    if (/^\/(genset-fit|3d-explorer)(\/|$)/.test(pathname)) root.dataset.route = 'studio';
    else delete root.dataset.route;
  }, [pathname]);

  useEffect(() => {
    const main = document.getElementById('main');
    if (!main) return;
    const targets = Array.from(main.querySelectorAll<HTMLElement>('p, span')).filter((el) => {
      if (el.childNodes.length !== 1 || el.firstChild?.nodeType !== Node.TEXT_NODE) return false;
      const text = el.textContent?.trim() ?? '';
      return (
        (text.startsWith('// ') || text.startsWith(PIP) || el.dataset.index !== undefined) &&
        text.length < 64 &&
        !el.closest('[role="dialog"], form')
      );
    });
    const originals = new Map(targets.map((el) => [el, el.textContent ?? '']));
    let chapter = 0;
    targets.forEach((el) => {
      el.classList.add('mx-eyebrow');
      const text = el.textContent?.trim() ?? '';
      if (el.dataset.index !== undefined) return;
      if (!text.startsWith(PIP)) return;
      chapter += 1;
      const label = text.slice(PIP.length).trim();
      el.dataset.index = String(chapter).padStart(2, '0');
      el.classList.add('mx-index');
      el.textContent = `${el.dataset.index} — ${label}`;
    });
    if (readMotionProfile().reduced) return;
    const texts = new Map(targets.map((el) => [el, el.textContent ?? '']));
    let wait = 0;
    const io = new IntersectionObserver(
      (entries) => {
        if (document.querySelector('.cine-splash')) return;
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          io.unobserve(e.target);
          const el = e.target as HTMLElement;
          const node = el.firstChild;
          if (node?.nodeType === Node.TEXT_NODE) scramble(node as Text, texts.get(el) ?? '');
        });
      },
      { threshold: 0.6 }
    );
    const observe = () => {
      if (document.querySelector('.cine-splash')) {
        wait = window.setTimeout(observe, 300);
        return;
      }
      targets.forEach((el) => io.observe(el));
    };
    observe();
    return () => {
      window.clearTimeout(wait);
      io.disconnect();
      originals.forEach((text, el) => {
        delete el.dataset.index;
        el.classList.remove('mx-index');
        if (el.firstChild?.nodeType === Node.TEXT_NODE) el.firstChild.nodeValue = text;
      });
    };
  }, [pathname]);

  return null;
}
