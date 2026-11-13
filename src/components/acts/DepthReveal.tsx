'use client';

import { useRef, type ReactNode } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';

export default function DepthReveal({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'start 0.3'] });
  const scale = useTransform(scrollYProgress, [0, 1], reduce ? [1, 1] : [0.9, 1]);
  const rotateX = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [10, 0]);
  const opacity = useTransform(scrollYProgress, [0, 0.6], reduce ? [1, 1] : [0.35, 1]);
  return (
    <div ref={ref} className="mx-depth-reveal">
      <motion.div style={{ scale, rotateX, opacity, transformOrigin: '50% 0%' }}>
        {children}
      </motion.div>
    </div>
  );
}
