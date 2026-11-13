export type Theme = 'light' | 'dark';

export const THEME_KEY = 'mx-theme';
export const THEME_EVENT = 'mx-theme-change';

export const THEME_COLOR: Record<Theme, string> = { light: '#f2f7ef', dark: '#070c05' };

export const themeBootScript = `(function(){var t='light';try{var s=localStorage.getItem('${THEME_KEY}');if(s==='light'||s==='dark')t=s;}catch(e){}var d=document.documentElement;d.dataset.theme=t;var c=t==='light'?'${THEME_COLOR.light}':'${THEME_COLOR.dark}';var f=function(){var m=document.querySelectorAll('meta[name="theme-color"]');for(var i=0;i<m.length;i++)m[i].setAttribute('content',c);};f();document.addEventListener('DOMContentLoaded',f);try{var p=location.pathname;if(p.indexOf('/genset-fit')===0||p.indexOf('/3d-explorer')===0)d.dataset.route='studio';}catch(e){}})();`;

export function getTheme(): Theme {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

export function onThemeChange(cb: (t: Theme) => void): () => void {
  const handler = () => cb(getTheme());
  window.addEventListener(THEME_EVENT, handler);
  return () => window.removeEventListener(THEME_EVENT, handler);
}

export function applyTheme(t: Theme, persist = true) {
  document.documentElement.dataset.theme = t;
  document
    .querySelectorAll('meta[name="theme-color"]')
    .forEach((meta) => meta.setAttribute('content', THEME_COLOR[t]));
  if (persist) {
    try {
      localStorage.setItem(THEME_KEY, t);
    } catch {}
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}

export const themedSrc = (src: string, light: boolean) =>
  light && src.startsWith('/media/') && !src.startsWith('/media/light/')
    ? src.replace('/media/', '/media/light/')
    : src;
