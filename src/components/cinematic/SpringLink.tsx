'use client';

import type { ComponentProps } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';

const MotionLink = motion.create(Link);

export default function SpringLink(props: ComponentProps<typeof MotionLink>) {
  return (
    <MotionLink
      whileHover={{ y: -2, scale: 1.03 }}
      whileTap={{ scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 420, damping: 24 }}
      {...props}
    />
  );
}
