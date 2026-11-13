'use client';

import { onLenis } from '@/components/cinematic/SmoothScroll';

type GsapModule = typeof import('gsap').gsap;
type ScrollTriggerModule = typeof import('gsap/ScrollTrigger').ScrollTrigger;

export type ScrollEngine = {
  gsap: GsapModule;
  ScrollTrigger: ScrollTriggerModule;
};

let loading: Promise<ScrollEngine> | null = null;
let refreshTimer = 0;

export function scheduleRefresh(delay = 200) {
  if (typeof window === 'undefined' || !loading) return;
  window.clearTimeout(refreshTimer);
  refreshTimer = window.setTimeout(() => {
    void loading?.then(({ ScrollTrigger }) => ScrollTrigger.refresh());
  }, delay);
}

export function loadScrollEngine() {
  loading ??= Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([core, plugin]) => {
    const { gsap } = core;
    const { ScrollTrigger } = plugin;
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    gsap.ticker.lagSmoothing(500, 33);
    onLenis((lenis) => {
      lenis.on('scroll', ScrollTrigger.update);
    });
    const refresh = () => scheduleRefresh();
    void document.fonts?.ready.then(refresh);
    window.addEventListener('load', refresh, { once: true });
    window.addEventListener('orientationchange', refresh);
    return { gsap, ScrollTrigger };
  });
  return loading;
}
