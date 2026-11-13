'use client';

import { useEffect, useState } from 'react';
import { canPreload, onPreloadProgress, preloadAll, preloadHeavy } from '@/lib/preload';

type Props = {
  label: string;
  event?: 'mx-3d-settled' | 'mx-fit-ready';
  message?: 'mx-world-ready' | 'mx-anatomy-ready';
  assets?: string[];
  heavy?: boolean;
};

const GATE = 0.8;
const MAX_WAIT = 90000;
const SKIP_AFTER = 15000;

export default function ModelLoader({
  label,
  event,
  message,
  assets,
  heavy = true,
}: Props) {
  const [state, setState] = useState<'show' | 'out' | 'gone'>('show');
  const [progress, setProgress] = useState(0.04);
  const [slow, setSlow] = useState(false);
  const [finishNow, setFinishNow] = useState<(() => void) | null>(null);

  useEffect(() => {
    let finished = false;
    const timers: number[] = [];
    const finish = () => {
      if (finished) return;
      finished = true;
      setProgress(1);
      timers.push(window.setTimeout(() => setState('out'), 260));
      timers.push(window.setTimeout(() => setState('gone'), 820));
    };
    const alreadyReady =
      event === 'mx-fit-ready' && !!(window as Window & { __mxFitReady?: boolean }).__mxFitReady;
    if (alreadyReady) {
      finish();
      return () => timers.forEach(clearTimeout);
    }

    const warm = canPreload();
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const grace = coarse ? 2500 : 6000;
    const list = [...(assets ?? [])];
    let site = warm ? 0 : 1;
    let page = list.length ? 0 : 1;
    let ready = false;
    let readyAt = 0;

    const level = () => (list.length ? (site + page * 2) / 3 : site);
    const update = () => {
      if (finished) return;
      const a = level();
      setProgress((p) => Math.max(p, Math.min(0.97, 0.04 + 0.78 * a + (ready ? 0.15 : 0))));
      if (ready && (event === 'mx-fit-ready' || a >= GATE || performance.now() - readyAt > grace))
        finish();
    };
    const onReady = () => {
      if (ready) return;
      ready = true;
      readyAt = performance.now();
      update();
      timers.push(window.setTimeout(update, grace + 20));
    };

    let off = () => {};
    if (warm) {
      off = onPreloadProgress((r) => {
        site = r;
        update();
      }) as () => void;
      void preloadAll();
      if (heavy) void preloadHeavy();
    }
    if (list.length) {
      const want = new Set(list);
      const seen = new Set<string>();
      const watch = () => {
        if (finished) return;
        const frame = document.querySelector<HTMLIFrameElement>('iframe[src^="/sim/"]');
        try {
          const win = frame?.contentWindow;
          const doc = frame?.contentDocument;
          if (win && doc && doc.readyState !== 'loading') {
            const src = frame!.getAttribute('src') || '';
            if (want.has(src)) seen.add(src);
            win.performance.getEntriesByType('resource').forEach((e) => {
              const u = new URL(e.name);
              const key = u.pathname + u.search;
              if (want.has(key)) seen.add(key);
              else if (want.has(u.pathname)) seen.add(u.pathname);
            });
          }
        } catch {}
        const next = seen.size / want.size;
        if (next !== page) {
          page = next;
          update();
        }
        if (page < 1) timers.push(window.setTimeout(watch, 250));
      };
      watch();
    }

    const onMsg = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.data?.type === message) onReady();
    };
    if (event) window.addEventListener(event, onReady, { once: true });
    if (message) window.addEventListener('message', onMsg);
    if (!event && !message) onReady();
    const creep = window.setInterval(() => {
      if (finished) return window.clearInterval(creep);
      if (level() >= GATE && !ready) setProgress((p) => Math.min(0.94, p + (0.94 - p) * 0.035));
    }, 300);
    timers.push(creep);
    setFinishNow(() => finish);
    timers.push(window.setTimeout(() => setSlow(true), SKIP_AFTER));
    timers.push(window.setTimeout(finish, message ? (coarse ? 8000 : 14000) : MAX_WAIT));
    return () => {
      off();
      if (event) window.removeEventListener(event, onReady);
      if (message) window.removeEventListener('message', onMsg);
      timers.forEach(clearTimeout);
    };
  }, [event, message, assets, heavy]);

  useEffect(() => {
    document.documentElement.style.overflow = state === 'show' ? 'hidden' : '';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [state]);

  if (state === 'gone') return null;
  const pct = Math.round(progress * 100);
  return (
    <div
      className={`mx-model-loader ${state === 'out' ? 'out' : ''}`}
      role="status"
      aria-live="polite"
      aria-label={`${label}: ${pct}%`}
    >
      <div className="mx-ml-card">
        <div className="mx-ml-ring" aria-hidden="true">
          <svg viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="44" className="track" />
            <circle
              cx="50"
              cy="50"
              r="44"
              className="arc"
              style={{ strokeDashoffset: 276.46 * (1 - progress) }}
            />
          </svg>
          <span>{pct}</span>
        </div>
        <p className="mx-ml-title">{label}</p>
        <p className="mx-ml-note">
          Models download in the background, so everything after this opens instantly.
        </p>
        {slow && finishNow && (
          <button type="button" className="mx-ml-skip" onClick={finishNow}>
            Taking long? Continue anyway
          </button>
        )}
      </div>
    </div>
  );
}
