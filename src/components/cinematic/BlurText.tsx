'use client';

import { useEffect, useRef, useState, type ElementType } from 'react';
import { motion, useInView } from 'motion/react';

interface BlurTextProps {
  text: string;
  className?: string;
  as?: ElementType;
  delay?: number;
  justify?: 'center' | 'flex-start';
  emphasis?: string[];
}

export default function BlurText({
  text,
  className,
  as: Tag = 'p',
  delay = 0,
  justify = 'center',
  emphasis = [],
}: BlurTextProps) {
  const ref = useRef<HTMLElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.1 });
  const [onScreen, setOnScreen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setOnScreen(true);
        io.disconnect();
      },
      { rootMargin: '0px 0px -5% 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const inView = seen || onScreen;

  const hidden = { filter: 'blur(10px)', opacity: 0, y: 50 };
  const shown = { filter: 'blur(0px)', opacity: 1, y: 0, transitionEnd: { filter: 'none' } };

  return (
    <Tag
      ref={ref}
      className={className}
      style={{ display: 'flex', flexWrap: 'wrap', justifyContent: justify, rowGap: '0.1em' }}
    >
      {text.split(' ').map((word, i, words) => (
        <motion.span
          key={`${word}-${i}`}
          initial={hidden}
          animate={inView ? shown : hidden}
          transition={{ duration: 0.7, delay: delay + i * 0.1, ease: 'easeOut' }}
          style={{ display: 'inline-block', marginRight: '0.28em' }}
        >
          {emphasis.includes(word) ? <em>{word}</em> : word}
          {i < words.length - 1 ? ' ' : ''}
        </motion.span>
      ))}
    </Tag>
  );
}
