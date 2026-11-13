'use client';

import { useRef, type ReactNode } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import EnergyField from './EnergyField';
import BlurText from './BlurText';
import { blurIn } from './motion';
import CountUp from './CountUp';
import HeroMedia from '@/components/cinematic/HeroMedia';

export interface HeroStat {
  value: string;
  label: string;
}

interface PageHeroProps {
  eyebrow: string;
  badge?: string;
  title: string;
  description: string;
  stats?: HeroStat[];
  children?: ReactNode;
  footer?: ReactNode;
  image?: string;
  emphasis?: string[];
}

export default function PageHero({
  eyebrow,
  badge,
  title,
  description,
  stats,
  children,
  footer,
  image,
  emphasis = [],
}: PageHeroProps) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const mediaY = useTransform(scrollYProgress, [0, 1], ['0%', reduce ? '0%' : '18%']);
  const copyY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -60]);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.85], [1, reduce ? 1 : 0.2]);
  const copyZ = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 280]);
  const mediaScale = useTransform(scrollYProgress, [0, 1], [1, reduce ? 1 : 1.14]);
  return (
    <section
      ref={ref}
      data-no-reveal
      className="relative overflow-hidden min-h-[78svh] flex flex-col"
      style={{ perspective: 1200 }}
    >
      {image && (
        <motion.div aria-hidden="true" className="absolute inset-0 z-0" style={{ y: mediaY, scale: mediaScale }}>
          <HeroMedia src={image} />
        </motion.div>
      )}
      <EnergyField variant="hero" className="absolute inset-0 h-full w-full z-0" />
      <div
        className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-b from-transparent to-canvas z-0"
        aria-hidden="true"
      />
      <div className="page-hero-veil absolute inset-0 z-0" aria-hidden="true" />
      <motion.div
        initial={reduce ? false : { scale: 0.86 }}
        animate={{ scale: 1 }}
        transition={{ duration: 1.1, ease: [0.22, 0.61, 0.36, 1] }}
        style={{ y: copyY, opacity: copyOpacity, z: copyZ }}
        className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 pt-32 pb-16 text-center"
      >
        <motion.div
          {...blurIn(0.2)}
          className="liquid-glass rounded-full flex items-center gap-2.5 pl-1.5 pr-4 py-1.5"
        >
          {badge && (
            <span className="rounded-full bg-brand px-2.5 py-0.5 text-xs font-semibold text-canvas">
              {badge}
            </span>
          )}
          <span className={`text-sm text-ink/90 ${badge ? '' : 'pl-2.5'}`}>{eyebrow}</span>
        </motion.div>
        <div className="mt-6 max-w-4xl">
          <BlurText
            as="h1"
            text={title}
            emphasis={emphasis}
            className="text-[clamp(2.75rem,5.5vw,5.25rem)] font-instrument text-ink leading-[0.95] tracking-[-0.035em]"
          />
        </div>
        <motion.p
          {...blurIn(0.7)}
          className="mt-5 max-w-2xl text-sm md:text-base text-ink/85 font-light leading-relaxed"
        >
          {description}
        </motion.p>
        {children && (
          <motion.div
            {...blurIn(0.95)}
            className="mt-8 flex flex-wrap items-center justify-center gap-4"
          >
            {children}
          </motion.div>
        )}
        {stats && stats.length > 0 && (
          <motion.div
            {...blurIn(1.15)}
            className="mt-10 grid w-full max-w-4xl grid-cols-2 md:grid-cols-4 gap-3"
          >
            {stats.map((s) => (
              <div key={s.label} className="liquid-glass rounded-[1.1rem] px-4 py-4 text-left">
                <div className="font-instrument text-3xl md:text-4xl leading-none text-ink">
                  <CountUp value={s.value} />
                </div>
                <div className="mt-2 text-[11px] uppercase tracking-[0.14em] text-ink/60">
                  {s.label}
                </div>
              </div>
            ))}
          </motion.div>
        )}
        {footer}
      </motion.div>
    </section>
  );
}

export const heroBtnPrimary =
  'cine-press rounded-full bg-[#6ed536] px-6 py-3 flex items-center gap-2 text-sm font-semibold text-[#071305] hover:bg-[#76ca52]';
export const heroBtnGlass =
  'cine-press liquid-glass-strong rounded-full px-5 py-3 flex items-center gap-2 text-sm font-medium text-ink';
