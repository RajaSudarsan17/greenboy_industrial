'use client';

import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'motion/react';

function Word({
  word,
  range,
  progress,
}: {
  word: string;
  range: [number, number];
  progress: MotionValue<number>;
}) {
  const opacity = useTransform(progress, range, [0.5, 1]);
  const y = useTransform(progress, range, [6, 0]);
  return (
    <>
      <motion.span style={{ opacity, y }} className="word inline-block mr-[0.24em]">
        {word}
      </motion.span>{' '}
    </>
  );
}

export default function ScrollStatement({ eyebrow, text }: { eyebrow: string; text: string }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.45'] });
  const words = text.split(' ');
  return (
    <section ref={ref} data-no-reveal className="relative px-6 md:px-16 lg:px-20 py-28 md:py-40">
      <p className="text-sm text-ink/80 font-barlow mb-8">{eyebrow}</p>
      <p className="font-instrument italic text-[2.2rem] sm:text-5xl md:text-6xl lg:text-[4.6rem] leading-[1.04] tracking-[-1.5px] max-w-6xl">
        {reduce
          ? text
          : words.map((w, i) => (
              <Word
                key={`${w}-${i}`}
                word={w}
                progress={scrollYProgress}
                range={[i / words.length, (i + 1) / words.length]}
              />
            ))}
      </p>
    </section>
  );
}
