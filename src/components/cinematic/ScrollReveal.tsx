'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export default function ScrollReveal() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const targets = Array.from(
      document.querySelectorAll<HTMLElement>(
        '.cine main section:not([data-no-reveal]), .cine main [data-reveal]'
      )
    ).filter(
      (el) =>
        !el.closest('[data-no-reveal]') &&
        !el.parentElement?.closest('section:not([data-no-reveal])')
    );

    const vh = window.innerHeight;
    const pending = targets.filter((el) => el.getBoundingClientRect().top > vh * 0.9);
    pending.forEach((el) => el.classList.add('reveal-init'));

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const el = e.target as HTMLElement;
          io.unobserve(el);
          el.classList.add('reveal-in');
          const done = (ev?: Event) => {
            if (ev && ev.target !== el) return;
            el.classList.remove('reveal-init', 'reveal-in');
            el.removeEventListener('transitionend', done);
          };
          el.addEventListener('transitionend', done);
          setTimeout(done, 1600);
        });
      },
      { threshold: 0.06, rootMargin: '0px 0px -6% 0px' }
    );
    pending.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname]);

  return null;
}
