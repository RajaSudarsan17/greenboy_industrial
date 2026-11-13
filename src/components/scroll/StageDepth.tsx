'use client';

import type { ReactNode } from 'react';
import { motion, useTransform } from 'motion/react';
import { useStage } from './PinStage';

export default function StageDepth({
  children,
  className = '',
  enter = 0.08,
  exit = 0.08,
  from = -600,
  to = 300,
}: {
  children: ReactNode;
  className?: string;
  enter?: number;
  exit?: number;
  from?: number;
  to?: number;
}) {
  const { progress, isStatic } = useStage();
  const live = !isStatic;
  const z = useTransform(progress, [0, enter, 1 - exit, 1], live ? [from, 0, 0, to] : [0, 0, 0, 0]);
  const scale = useTransform(progress, [0, enter], live ? [0.85, 1] : [1, 1]);
  const opacity = useTransform(
    progress,
    [0, enter * 0.8, 1 - exit * 0.6, 1],
    live ? [0.15, 1, 1, 0] : [1, 1, 1, 1]
  );
  return (
    <motion.div style={{ z, scale, opacity }} className={className}>
      {children}
    </motion.div>
  );
}
