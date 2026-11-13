'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { motion, useReducedMotion } from 'motion/react';
import SpringLink from '@/components/cinematic/SpringLink';
import BlurText from '@/components/cinematic/BlurText';
import CountUp from '@/components/cinematic/CountUp';
import EnergyField from '@/components/cinematic/EnergyField';
import { blurIn } from '@/components/cinematic/motion';
import { ArrowUpRight } from '@/components/cinematic/icons';
import { heroBtnGlass, heroBtnPrimary } from '@/components/cinematic/PageHero';
import type { ModelKey } from '@/components/three/models';
import type { ViewerControl } from '@/components/three/ProductViewer3D';

const ProductViewer3D = dynamic(() => import('@/components/three/ProductViewer3D'), {
  ssr: false,
});

const SHOW: { key: ModelKey; name: string; tag: string }[] = [
  { key: 'canopy', name: 'GB-GS500 Canopy Genset', tag: '500 kVA · CPCB IV+' },
  { key: 'marine', name: 'GB-DG Heavy Duty Engine', tag: '750–1000 kW · common rail' },
  { key: 'open', name: 'GB-GS Open Skid Genset', tag: '25–1250 kVA · plant rooms' },
];

const STATS = [
  { value: '1250', label: 'kVA largest genset' },
  { value: '1000', label: 'kW heavy-duty engine' },
  { value: '92%', label: 'Hybrid system efficiency' },
  { value: 'CPCB IV+', label: 'Emission norm' },
];

export default function GbHero() {
  const reduce = useReducedMotion();
  const control = useRef<ViewerControl | null>(null);
  const [index, setIndex] = useState(0);
  const timer = useRef(0);

  useEffect(() => {
    if (reduce) return;
    let cur = 0;
    timer.current = window.setInterval(() => {
      cur = (cur + 1) % SHOW.length;
      control.current?.choose(SHOW[cur].key);
      setIndex(cur);
    }, 7000);
    return () => window.clearInterval(timer.current);
  }, [reduce]);

  const pick = (i: number) => {
    window.clearInterval(timer.current);
    setIndex(i);
    control.current?.choose(SHOW[i].key);
  };

  return (
    <section
      id="overview"
      data-no-reveal
      className="relative min-h-[100svh] overflow-hidden pt-28 md:pt-32"
    >
      <EnergyField variant="hero" className="absolute inset-0 z-0 h-full w-full" />
      <div className="page-hero-veil absolute inset-0 z-0" aria-hidden="true" />
      <div className="relative z-10 mx-auto grid max-w-[1500px] items-center gap-6 px-6 md:px-12 lg:grid-cols-[1fr_1.15fr] lg:px-16">
        <div className="flex flex-col items-start">
          <motion.div
            {...blurIn(0.2)}
            className="liquid-glass flex items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-4"
          >
            <span className="rounded-full bg-brand px-2.5 py-0.5 text-xs font-semibold text-canvas">
              Green Boy India
            </span>
            <span className="text-sm text-ink/90">Engines · Gensets · Hybrid</span>
          </motion.div>
          <div className="mt-6 max-w-2xl">
            <BlurText
              as="h1"
              text="Power that runs clean"
              emphasis={['clean']}
              className="font-instrument text-[clamp(2.9rem,6vw,5.5rem)] leading-[0.95] tracking-[-0.035em] text-ink"
            />
          </div>
          <motion.p
            {...blurIn(0.7)}
            className="mt-5 max-w-xl text-sm font-light leading-relaxed text-ink/85 md:text-base"
          >
            Diesel engines, generator sets and hybrid power built near Chennai,
            engineered for CPCB IV+ and proven on our own dynamometer.
          </motion.p>
          <motion.div {...blurIn(0.95)} className="mt-8 flex flex-wrap items-center gap-4">
            <SpringLink href="/products" className={heroBtnPrimary}>
              View products
              <ArrowUpRight className="h-4 w-4" />
            </SpringLink>
            <SpringLink href="/3d-explorer" className={heroBtnGlass}>
              Explore in 3D
            </SpringLink>
          </motion.div>
        </div>

        <motion.div {...blurIn(0.5)} className="relative">
          <div className="relative h-[52svh] min-h-[340px] w-full md:h-[64svh] lg:h-[72svh]">
            <ProductViewer3D
              models={SHOW.map((s) => s.key)}
              initial="canopy"
              variant="hero"
              studio
              lean
              controlRef={control}
              className="h-full w-full"
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            {SHOW.map((s, i) => (
              <button
                key={s.key}
                type="button"
                onClick={() => pick(i)}
                aria-pressed={index === i}
                className={`min-h-11 rounded-full border px-4 py-2 text-left text-xs transition-colors md:text-sm ${
                  index === i
                    ? 'border-brand bg-brand/15 text-ink'
                    : 'border-ink/15 text-ink/70 hover:text-ink'
                }`}
              >
                <span className="block font-semibold">{s.name}</span>
                <span className="block text-[11px] text-ink/60">{s.tag}</span>
              </button>
            ))}
          </div>
        </motion.div>
      </div>

      <motion.div
        {...blurIn(1.15)}
        className="relative z-10 mx-auto mt-10 grid max-w-5xl grid-cols-2 gap-3 px-6 pb-14 md:grid-cols-4"
      >
        {STATS.map((s) => (
          <div key={s.label} className="liquid-glass rounded-[1.1rem] px-4 py-4 text-left">
            <div className="font-instrument text-3xl leading-none text-ink md:text-4xl">
              <CountUp value={s.value} />
            </div>
            <div className="mt-2 text-[11px] uppercase tracking-[0.14em] text-ink/60">
              {s.label}
            </div>
          </div>
        ))}
      </motion.div>
    </section>
  );
}
