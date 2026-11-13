'use client';

import { useEffect } from 'react';
import { getGrade } from '@/components/hud/gradeLive';

export default function CardSpotlight() {
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    let current: HTMLElement | null = null;
    const onMove = (e: PointerEvent) => {
      const card = (e.target as Element | null)?.closest?.<HTMLElement>(
        '.cine .bg-card, .cine .liquid-glass'
      );
      if (current && current !== card) current.classList.remove('spot-on');
      current = card ?? null;
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
      card.classList.add('spot-on');
      const grade = getGrade();
      if (grade && card.style.getPropertyValue('--grade-rgb') !== grade)
        card.style.setProperty('--grade-rgb', grade);
    };
    const onLeave = () => current?.classList.remove('spot-on');
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('mouseleave', onLeave);
    };
  }, []);
  return null;
}
