'use client';

import { useRef, type PointerEvent, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export default function TiltCard({
  children,
  className = '',
  index = 0,
  max = 8,
}: {
  children: ReactNode;
  className?: string;
  index?: number;
  max?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || reduce || e.pointerType !== 'mouse') return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(1000px) rotateX(${(-y * max * 0.8).toFixed(2)}deg) rotateY(${(x * max).toFixed(2)}deg) translateZ(8px)`;
    el.style.setProperty('--gx', `${((x + 0.5) * 100).toFixed(1)}%`);
    el.style.setProperty('--gy', `${((y + 0.5) * 100).toFixed(1)}%`);
  };
  const onLeave = () => {
    if (ref.current) ref.current.style.transform = '';
  };
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 36, rotateX: 9 }}
      whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.7, delay: (index % 3) * 0.08, ease: [0.22, 0.61, 0.36, 1] }}
      style={{ transformPerspective: 1000 }}
      className="h-full"
    >
      <div
        ref={ref}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        className={`mx-tilt mx-tilt-sheen h-full ${className}`}
      >
        {children}
      </div>
    </motion.div>
  );
}
