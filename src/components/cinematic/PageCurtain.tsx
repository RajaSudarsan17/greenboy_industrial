'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { motion, useReducedMotion } from 'motion/react';
import { LOGO } from './data';

let firstLoad = true;

export default function PageCurtain() {
  const reduce = useReducedMotion();
  const pathname = usePathname();
  const [show, setShow] = useState(() => !firstLoad);
  const [stamp] = useState(() =>
    new Date().toLocaleTimeString('en-GB', { hour12: false, timeZone: 'Asia/Kolkata' })
  );
  useEffect(() => {
    firstLoad = false;
  }, []);
  if (reduce || !show) return null;
  return (
    <motion.div
      onAnimationComplete={() => setShow(false)}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[240] flex items-center justify-center bg-canvas"
      initial={{ clipPath: 'inset(0% 0% 0% 0%)' }}
      animate={{ clipPath: 'inset(0% 0% 100% 0%)' }}
      transition={{ duration: 0.5, ease: [0.76, 0, 0.24, 1], delay: 0.02 }}
    >
      <motion.div
        className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#6ed536]"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        style={{ originX: 0 }}
      />
      <motion.img
        src={LOGO}
        alt=""
        className="h-16 w-16 object-contain"
        initial={{ opacity: 1, scale: 1 }}
        animate={{ opacity: 0, scale: 0.85 }}
        transition={{ duration: 0.25, delay: 0.04 }}
      />
      <motion.p
        className="absolute bottom-6 left-6 font-mono text-[10px] uppercase tracking-[0.18em] text-ink/55"
        initial={{ opacity: 1 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 0.25, delay: 0.12 }}
      >
        <span className="text-brand">ROUTE</span> //{' '}
        {pathname === '/' ? '/HOMEPAGE' : pathname.toUpperCase()}
        <span className="text-ink/35"> · </span>
        {stamp} IST
      </motion.p>
    </motion.div>
  );
}
