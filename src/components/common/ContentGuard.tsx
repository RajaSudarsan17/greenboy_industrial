'use client';

import { useEffect } from 'react';

const EDITABLE = 'input, textarea, select, [contenteditable="true"], [contenteditable=""]';

const inEditable = (t: EventTarget | null) => !!(t as Element | null)?.closest?.(EDITABLE);

const selectionInEditable = (doc: Document) => {
  const a = doc.activeElement;
  return !!a && !!a.closest?.(EDITABLE);
};

function guard(doc: Document) {
  const onMenu = (e: MouseEvent) => {
    if (inEditable(e.target)) return;
    e.preventDefault();
  };
  const onDrag = (e: DragEvent) => {
    const t = e.target as Element | null;
    if (t?.closest?.('img, video, canvas, picture, svg, a')) e.preventDefault();
  };
  const onCopy = (e: ClipboardEvent) => {
    if (inEditable(e.target) || selectionInEditable(doc)) return;
    e.preventDefault();
  };
  const onSelect = (e: Event) => {
    if (inEditable(e.target)) return;
    e.preventDefault();
  };
  const onKey = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    const mod = e.ctrlKey || e.metaKey;
    if (e.key === 'F12') e.preventDefault();
    else if (mod && e.shiftKey && (k === 'i' || k === 'j' || k === 'c')) e.preventDefault();
    else if (mod && (k === 's' || k === 'u')) e.preventDefault();
    else if (mod && (k === 'c' || k === 'x' || k === 'a') && !inEditable(e.target)) e.preventDefault();
  };
  doc.addEventListener('contextmenu', onMenu);
  doc.addEventListener('dragstart', onDrag);
  doc.addEventListener('copy', onCopy);
  doc.addEventListener('cut', onCopy);
  doc.addEventListener('selectstart', onSelect);
  doc.addEventListener('keydown', onKey);
  doc.documentElement.classList.add('mx-guarded');
  return () => {
    doc.removeEventListener('contextmenu', onMenu);
    doc.removeEventListener('dragstart', onDrag);
    doc.removeEventListener('copy', onCopy);
    doc.removeEventListener('cut', onCopy);
    doc.removeEventListener('selectstart', onSelect);
    doc.removeEventListener('keydown', onKey);
    doc.documentElement.classList.remove('mx-guarded');
  };
}

const NOTICE = '© Green Boy India · greenboy.co.in · All rights reserved';

function shield(top: Document) {
  const root = top.documentElement;
  let on = false;
  let pulse = 0;
  const set = (v: boolean) => {
    if (v === on) return;
    on = v;
    root.classList.toggle('mx-shield', v);
  };
  const check = () =>
    window.setTimeout(() => set(top.visibilityState === 'hidden' || !top.hasFocus()), 40);
  const wake = () => {
    if (on && !pulse && top.hasFocus() && top.visibilityState === 'visible') set(false);
  };
  const capture = (e: KeyboardEvent) => {
    if (e.key !== 'PrintScreen') return;
    set(true);
    window.clearTimeout(pulse);
    pulse = window.setTimeout(() => {
      pulse = 0;
      set(!top.hasFocus());
    }, 1500);
    try {
      void navigator.clipboard?.writeText(NOTICE).catch(() => {});
    } catch {}
  };
  const docs = new Set<Document>();
  const watch = (d: Document) => {
    if (docs.has(d)) return;
    docs.add(d);
    const w = d.defaultView;
    w?.addEventListener('blur', check);
    w?.addEventListener('focus', wake);
    d.addEventListener('keydown', capture, true);
    d.addEventListener('keyup', capture, true);
    d.addEventListener('pointermove', wake, { passive: true });
    d.addEventListener('pointerdown', wake, { passive: true });
  };
  watch(top);
  top.addEventListener('visibilitychange', check);
  const unwatch = () => {
    docs.forEach((d) => {
      const w = d.defaultView;
      w?.removeEventListener('blur', check);
      w?.removeEventListener('focus', wake);
      d.removeEventListener('keydown', capture, true);
      d.removeEventListener('keyup', capture, true);
      d.removeEventListener('pointermove', wake);
      d.removeEventListener('pointerdown', wake);
    });
    top.removeEventListener('visibilitychange', check);
    window.clearTimeout(pulse);
    root.classList.remove('mx-shield');
  };
  return { watch, unwatch };
}

export default function ContentGuard() {
  useEffect(() => {
    const sh = shield(document);
    const offs: (() => void)[] = [guard(document), sh.unwatch];
    const framed = new WeakSet<Document>();
    const attach = (f: HTMLIFrameElement) => {
      try {
        const d = f.contentDocument;
        if (!d || framed.has(d) || d.readyState === 'loading') return;
        framed.add(d);
        const style = d.createElement('style');
        style.textContent =
          'html,body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}input,textarea,select{-webkit-user-select:text;user-select:text}';
        d.head?.appendChild(style);
        offs.push(guard(d));
        sh.watch(d);
      } catch {}
    };
    const scan = () =>
      document.querySelectorAll<HTMLIFrameElement>('iframe').forEach((f) => {
        attach(f);
        if (!f.dataset.mxGuard) {
          f.dataset.mxGuard = '1';
          f.addEventListener('load', () => attach(f));
        }
      });
    scan();
    let queued = 0;
    const mo = new MutationObserver(() => {
      if (!queued) queued = requestAnimationFrame(() => ((queued = 0), scan()));
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(queued);
      mo.disconnect();
      offs.forEach((off) => off());
    };
  }, []);

  return null;
}
