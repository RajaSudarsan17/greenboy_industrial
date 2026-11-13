export function idle(fn: () => void, timeout = 1000): () => void {
  if (typeof window === 'undefined') return () => {};
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(fn, { timeout });
    return () => window.cancelIdleCallback(id);
  }
  const t = window.setTimeout(fn, 200);
  return () => window.clearTimeout(t);
}

export function onPageHide(fn: () => void): () => void {
  const hide = () => {
    if (document.visibilityState === 'hidden') fn();
  };
  window.addEventListener('pagehide', fn);
  document.addEventListener('visibilitychange', hide);
  return () => {
    window.removeEventListener('pagehide', fn);
    document.removeEventListener('visibilitychange', hide);
  };
}
