'use client';

import { useEffect, useState } from 'react';

export type MotionProfile = {
  reduced: boolean;
  compact: boolean;
  narrow: boolean;
};

type NetworkInfo = { saveData?: boolean; effectiveType?: string };

const STATIC_PROFILE: MotionProfile = { reduced: false, compact: false, narrow: false };

export function readMotionProfile(): MotionProfile {
  if (typeof window === 'undefined') return STATIC_PROFILE;
  const conn = (navigator as Navigator & { connection?: NetworkInfo }).connection;
  const slowNet = Boolean(conn?.saveData) || /(^|-)(2g|3g)$/.test(conn?.effectiveType ?? '');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches || slowNet;
  const cores = navigator.hardwareConcurrency || 8;
  const narrow = window.matchMedia('(max-width: 767px)').matches;
  const compact = narrow || cores <= 4;
  return { reduced, compact, narrow };
}

export function useMotionProfile() {
  const [profile, setProfile] = useState<MotionProfile>(STATIC_PROFILE);

  useEffect(() => {
    const update = () =>
      setProfile((prev) => {
        const next = readMotionProfile();
        return prev.reduced === next.reduced &&
          prev.compact === next.compact &&
          prev.narrow === next.narrow
          ? prev
          : next;
      });
    update();
    const queries = ['(prefers-reduced-motion: reduce)', '(max-width: 767px)'].map((q) =>
      window.matchMedia(q)
    );
    queries.forEach((q) => q.addEventListener('change', update));
    return () => queries.forEach((q) => q.removeEventListener('change', update));
  }, []);

  return profile;
}
