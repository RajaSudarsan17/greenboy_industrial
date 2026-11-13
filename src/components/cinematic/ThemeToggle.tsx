'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { applyTheme, getTheme, onThemeChange, type Theme } from '@/lib/theme';

type ViewTransitionDoc = Document & {
  startViewTransition?: (cb: () => void) => { ready: Promise<void> };
};

export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>('light');
  const [ready, setReady] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setTheme(getTheme());
    setReady(true);
    return onThemeChange(setTheme);
  }, []);

  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const doc = document as ViewTransitionDoc;
    const swap = () => {
      applyTheme(next);
      setTheme(next);
    };

    if (!reduce && doc.startViewTransition && btn.current) {
      const r = btn.current.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      const radius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );
      const vt = doc.startViewTransition(swap);
      vt.ready
        .then(() => {
          document.documentElement.animate(
            { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
            {
              duration: 520,
              easing: 'cubic-bezier(.22,.61,.36,1)',
              pseudoElement: '::view-transition-new(root)',
            }
          );
        })
        .catch(() => {});
      return;
    }
    if (!reduce) {
      document.documentElement.classList.add('theme-fade');
      window.setTimeout(() => document.documentElement.classList.remove('theme-fade'), 400);
    }
    swap();
  };

  const toLight = theme === 'dark';
  return (
    <motion.button
      ref={btn}
      type="button"
      onClick={toggle}
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.92 }}
      transition={{ type: 'spring', stiffness: 400, damping: 22 }}
      aria-label={toLight ? 'Switch to light theme' : 'Switch to dark theme'}
      title={toLight ? 'Light theme' : 'Dark theme'}
      className="liquid-glass h-12 w-12 rounded-full flex items-center justify-center text-ink"
    >
      <AnimatePresence mode="wait" initial={false}>
        {ready && (
          <motion.svg
            key={theme}
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            initial={{ rotate: -90, scale: 0.4, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: 90, scale: 0.4, opacity: 0 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
          >
            {toLight ? (
              <>
                <circle cx="12" cy="12" r="4.2" />
                <path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6" />
              </>
            ) : (
              <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z" />
            )}
          </motion.svg>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
