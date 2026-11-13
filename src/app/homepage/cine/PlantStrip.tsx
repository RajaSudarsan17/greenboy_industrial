'use client';

import { motion } from 'motion/react';
import SmartImg from '@/components/ui/SmartImg';
import { blurInView } from '@/components/cinematic/motion';

const SHOTS = [
  {
    src: '/media/gb/plant-floor.webp',
    title: 'Production floor',
    note: 'Automated assembly lines at the SIPCOT Industrial Park facility near Chennai.',
  },
  {
    src: '/media/gb/dyno.webp',
    title: 'Dynamometer bay',
    note: 'Full-load performance runs before any unit leaves the plant.',
  },
  {
    src: '/media/gb/emission-lab.webp',
    title: 'Emission test lab',
    note: 'Gas analysers verify every engine family against CPCB and BS-VI limits.',
  },
  {
    src: '/media/gb/load-bank.webp',
    title: 'Load bank testing',
    note: 'Load banks prove genset capacity and transient response under real conditions.',
  },
];

export default function PlantStrip() {
  return (
    <section id="plant" className="relative px-6 md:px-16 lg:px-20 py-24">
      <motion.header {...blurInView()}>
        <p className="text-sm font-barlow text-ink/80 mb-6">{'▪ Built and proven in-house'}</p>
        <h2 className="font-instrument italic text-5xl md:text-6xl leading-[0.92] tracking-[-2px] max-w-[16ch]">
          Every unit tested before it ships
        </h2>
      </motion.header>
      <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {SHOTS.map((s, i) => (
          <motion.figure
            key={s.title}
            {...blurInView(0.08 * i)}
            className="liquid-glass overflow-hidden rounded-[1.25rem]"
          >
            <div className="aspect-[4/3] overflow-hidden">
              <SmartImg src={s.src} alt={s.title} className="h-full w-full object-cover" />
            </div>
            <figcaption className="p-5">
              <h3 className="text-lg font-semibold text-ink">{s.title}</h3>
              <p className="mt-2 text-sm font-light leading-relaxed text-ink/75">{s.note}</p>
            </figcaption>
          </motion.figure>
        ))}
      </div>
    </section>
  );
}
