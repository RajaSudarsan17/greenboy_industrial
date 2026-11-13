'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { motion } from 'motion/react';
import { blurInView } from '@/components/cinematic/motion';
import { scrollToCenter } from '@/components/cinematic/SmoothScroll';
import { FS_ICON, useFullscreen } from '@/hooks/useFullscreen';
import SmartImg from '@/components/ui/SmartImg';
import type { FitState } from '@/components/three/GensetFitScene';

const GensetFitScene = dynamic(() => import('@/components/three/GensetFitScene'), { ssr: false });

interface Size {
  kva: number;
  L: number;
  W: number;
  H: number;
  product: string;
  band: string;
}

const SIZES: Size[] = [
  { kva: 15, L: 1.6, W: 0.85, H: 1.1, product: 'GB-GS series, compact', band: 'CPCB IV+ · up to 19 kW' },
  { kva: 62.5, L: 2.2, W: 0.95, H: 1.35, product: 'GB-GS series', band: 'CPCB IV+ · 19 to 56 kW' },
  { kva: 125, L: 2.9, W: 1.1, H: 1.6, product: 'GB-GS series', band: 'CPCB IV+ · 56 to 560 kW' },
  { kva: 250, L: 3.5, W: 1.3, H: 1.85, product: 'GB-GS series', band: 'CPCB IV+ · 56 to 560 kW' },
  { kva: 500, L: 4.5, W: 1.6, H: 2.15, product: 'GB-GS500', band: 'CPCB IV+ · 56 to 560 kW' },
  { kva: 750, L: 5.3, W: 1.9, H: 2.35, product: 'GB-GS series, large', band: 'CPCB IV+ · 560 to 800 kW' },
  { kva: 1010, L: 6.0, W: 2.2, H: 2.5, product: 'GB-GS1250 class', band: 'Above 800 kW · stack norms' },
  { kva: 1250, L: 6.4, W: 2.3, H: 2.6, product: 'GB-GS1250', band: 'Above 800 kW · stack norms' },
];

const STEPS = [
  { t: 'Site ready', p: 0.08, d: 'The foundation pad is cast and levelled, with a cable route and a fuel line marked out.' },
  { t: 'Lift', p: 0.4, d: 'The set is lifted by crane from its lifting points and lowered towards the pad.' },
  { t: 'Position', p: 0.62, d: 'The set is set down on its anti-vibration mounts and aligned with the plant-room wall.' },
  { t: 'Connect', p: 0.82, d: 'Power cable, fuel line and control wiring are run to the panel and the day tank.' },
  { t: 'Commission', p: 1, d: 'The set is started, load-tested and handed over with its commissioning report.' },
];

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const fmt = (n: number, d = 1) => n.toFixed(d);

function Metric({ k, v, f }: { k: string; v: string; f: number }) {
  return (
    <div className="rounded-[1rem] border border-ink/10 bg-card p-4">
      <p className="text-[11px] uppercase tracking-[0.14em] text-ink/55">{k}</p>
      <p className="mt-1 font-mono text-xl tabular-nums text-ink">{v}</p>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-ink/10">
        <div
          className="h-full rounded-full bg-brand transition-[width] duration-500"
          style={{ width: `${Math.round(clamp(f) * 100)}%` }}
        />
      </div>
    </div>
  );
}

export default function GensetFitInteractive() {
  const [size, setSize] = useState(4);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(4);
  const [playing, setPlaying] = useState(false);
  const [load, setLoad] = useState(0.75);
  const [running, setRunning] = useState(true);
  const [tick, setTick] = useState(0);
  const spec = SIZES[size];
  const rootRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const fs = useFullscreen(rootRef);
  const timers = useRef<number[]>([]);

  const stateRef = useRef<FitState>({
    spec: { L: spec.L, W: spec.W, H: spec.H },
    open,
    phase: 1,
    running,
    load,
  });
  stateRef.current.spec = { L: spec.L, W: spec.W, H: spec.H };
  stateRef.current.open = open;
  stateRef.current.running = running;
  stateRef.current.load = load;

  useEffect(() => {
    const id = window.setTimeout(() => window.dispatchEvent(new Event('mx-fit-ready')), 700);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 1200);
    return () => window.clearInterval(id);
  }, []);

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  const goStep = useCallback((i: number) => {
    setStep(i);
    stateRef.current.phase = STEPS[i].p;
  }, []);

  const autoFit = useCallback(() => {
    clearTimers();
    setPlaying(true);
    stateRef.current.phase = 0;
    setStep(0);
    const el = viewRef.current;
    if (el && !document.fullscreenElement) {
      const r = el.getBoundingClientRect();
      if (r.top < 60 || r.bottom > window.innerHeight) scrollToCenter(el);
    }
    STEPS.forEach((s, i) => {
      timers.current.push(
        window.setTimeout(
          () => {
            goStep(i);
            if (i === STEPS.length - 1) setPlaying(false);
          },
          500 + i * 2200
        )
      );
    });
  }, [goStep]);

  useEffect(() => clearTimers, []);

  const choose = (i: number) => {
    setSize(i);
    autoFit();
  };

  const kw = spec.kva * 0.8;
  const out = kw * load * (running && step === 4 ? 1 : 0);
  const fuelRate = out * 0.26 + (running && step === 4 ? kw * 0.01 : 0);
  const tank = spec.kva * 2;
  const hours = fuelRate > 0 ? tank / fuelRate : 0;
  const weight = Math.round((spec.kva * (open ? 7.6 : 9.4) + 420) / 10) * 10;
  const noise = open ? 92 + Math.min(8, spec.kva / 250) : 68 + Math.min(7, spec.kva / 250);
  const jitter = (a: number) => a + Math.sin(tick * 1.7 + a) * a * 0.004;
  const volts = running && step === 4 ? jitter(415) : 0;
  const hz = running && step === 4 ? 50 + Math.sin(tick * 2.3) * 0.08 : 0;
  const coolant = running && step === 4 ? 68 + load * 22 + Math.sin(tick) * 0.6 : 28;
  const oil = running && step === 4 ? 4.2 + load * 0.5 : 0;

  return (
    <>
      <section className="relative overflow-hidden px-6 pb-10 pt-32 md:px-16 md:pt-40 lg:px-20">
        <div aria-hidden="true" className="explorer-glow absolute inset-0" />
        <motion.div {...blurInView()} className="relative z-10 max-w-3xl">
          <p className="text-sm text-ink/70">▪ Fitment studio</p>
          <h1 className="mt-5 font-instrument text-5xl italic leading-[0.92] tracking-[-2px] text-ink md:text-6xl lg:text-7xl">
            See a Green Boy genset fitted on <em>your site</em>
          </h1>
          <p className="mt-6 max-w-2xl text-base font-light leading-relaxed text-ink/80 md:text-lg">
            Choose a genset from 15 to 1250 kVA and an enclosure, then watch it lifted, positioned and
            connected in 3D, with its footprint, weight, fuel autonomy and live readings.
          </p>
        </motion.div>
      </section>

      <section className="px-6 pb-6 md:px-16 lg:px-20">
        <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Genset rating">
          {SIZES.map((s, i) => (
            <button
              key={s.kva}
              type="button"
              role="radio"
              aria-checked={size === i}
              onClick={() => choose(i)}
              className={`min-h-11 rounded-full border px-4 text-sm transition-colors ${
                size === i
                  ? 'border-brand bg-brand/15 text-ink'
                  : 'border-ink/15 text-ink/70 hover:text-ink'
              }`}
            >
              {s.kva} kVA
            </button>
          ))}
          <span className="mx-2 hidden h-6 w-px bg-ink/15 md:block" />
          {[
            { id: false, label: 'Acoustic canopy' },
            { id: true, label: 'Open skid' },
          ].map((e) => (
            <button
              key={e.label}
              type="button"
              aria-pressed={open === e.id}
              onClick={() => {
                setOpen(e.id);
                autoFit();
              }}
              className={`min-h-11 rounded-full border px-4 text-sm transition-colors ${
                open === e.id
                  ? 'border-brand bg-brand/15 text-ink'
                  : 'border-ink/15 text-ink/70 hover:text-ink'
              }`}
            >
              {e.label}
            </button>
          ))}
        </div>
      </section>

      <section className="px-3 md:px-10 lg:px-14" data-no-reveal>
        <div ref={viewRef} className="scroll-mt-24">
          <div
            ref={rootRef}
            className="mx-fs liquid-glass relative overflow-hidden rounded-[1.5rem]"
          >
            <GensetFitScene
              stateRef={stateRef}
              className="h-[380px] w-full md:h-[560px] lg:h-[640px]"
            />
            <button
              type="button"
              onClick={fs.toggle}
              aria-label={fs.active ? 'Exit full screen' : 'Full screen'}
              className="absolute left-3 top-3 z-20 grid h-11 w-11 place-items-center rounded-full bg-card/80 backdrop-blur"
            >
              {fs.active ? FS_ICON.exit : FS_ICON.enter}
            </button>
            <div className="absolute bottom-3 left-3 right-3 z-20 flex flex-wrap items-center gap-2">
              {STEPS.map((s, i) => (
                <button
                  key={s.t}
                  type="button"
                  onClick={() => {
                    clearTimers();
                    setPlaying(false);
                    goStep(i);
                  }}
                  aria-pressed={step === i}
                  className={`min-h-11 rounded-full px-4 text-xs backdrop-blur transition-colors md:text-sm ${
                    step === i ? 'bg-brand text-canvas' : 'bg-card/80 text-ink/80 hover:text-ink'
                  }`}
                >
                  {i + 1}. {s.t}
                </button>
              ))}
              <button
                type="button"
                onClick={autoFit}
                className="ml-auto min-h-11 rounded-full bg-ink px-4 text-xs font-semibold text-canvas md:text-sm"
              >
                {playing ? 'Fitting…' : 'Replay fitting'}
              </button>
            </div>
          </div>
        </div>
        <p className="mt-3 px-3 text-xs text-ink/60">
          Drag to rotate · scroll to zoom. Dimensions, weight and fuel figures are indicative and
          confirmed in the quotation.
        </p>
      </section>

      <section className="px-6 py-14 md:px-16 lg:px-20">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
          <motion.div {...blurInView()}>
            <p className="text-sm text-ink/70">▪ {spec.product}</p>
            <h2 className="mt-3 font-instrument text-4xl italic leading-[0.95] tracking-[-1.5px] text-ink md:text-5xl">
              {spec.kva} kVA, {open ? 'open skid' : 'acoustic canopy'}
            </h2>
            <p className="mt-4 text-sm font-light leading-relaxed text-ink/80">{STEPS[step].d}</p>
            <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
              {[
                ['Footprint', `${fmt(spec.L)} × ${fmt(spec.W)} m`],
                ['Height', `${fmt(spec.H, 2)} m`],
                ['Dry weight', `${weight.toLocaleString('en-IN')} kg`],
                ['Fuel tank', `${Math.round(tank)} L`],
                ['Prime power', `${fmt(kw, 0)} kW`],
                ['Noise at 1 m', `${Math.round(noise)} dB(A)`],
                ['Norm', spec.band],
                ['Frequency', '50 Hz · 415 V'],
              ].map(([k, v]) => (
                <div key={k} className="border-b border-ink/10 pb-2">
                  <dt className="text-[11px] uppercase tracking-[0.14em] text-ink/55">{k}</dt>
                  <dd className="mt-1 font-mono text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href={`/contact?department=sales&inquiry=quotation&subject=${encodeURIComponent(`${spec.kva} kVA ${open ? 'open skid' : 'canopy'} genset`)}#inquiry`}
                className="rounded-full bg-[#6ed536] px-5 py-2.5 text-sm font-semibold text-[#071305]"
              >
                Request a quotation
              </Link>
              <Link
                href="/3d-explorer?model=canopy"
                className="rounded-full border border-ink/20 px-5 py-2.5 text-sm font-medium text-ink"
              >
                Open in 3D Explorer
              </Link>
            </div>
          </motion.div>

          <motion.div {...blurInView(0.1)}>
            <div className="mb-4 flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-3 text-sm text-ink/80">
                Load
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={Math.round(load * 100)}
                  onChange={(e) => setLoad(Number(e.target.value) / 100)}
                  className="w-40 accent-[#6ed536]"
                  aria-label="Load percentage"
                />
                <span className="w-10 font-mono">{Math.round(load * 100)}%</span>
              </label>
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                aria-pressed={running}
                className="min-h-11 rounded-full border border-ink/20 px-4 text-sm text-ink"
              >
                {running ? 'Stop set' : 'Start set'}
              </button>
              <span className="text-xs text-ink/55">
                {step === 4 ? 'Live readings (simulated)' : 'Readings start once the set is commissioned'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              <Metric k="Output" v={`${fmt(out, 0)} kW`} f={out / kw} />
              <Metric k="Voltage" v={`${fmt(volts, 0)} V`} f={volts / 450} />
              <Metric k="Frequency" v={`${fmt(hz, 2)} Hz`} f={hz / 52} />
              <Metric k="Fuel rate" v={`${fmt(fuelRate, 1)} L/h`} f={fuelRate / (kw * 0.3)} />
              <Metric
                k="Autonomy"
                v={hours > 0 ? `${fmt(hours, 1)} h` : '–'}
                f={hours / 40}
              />
              <Metric k="Coolant" v={`${fmt(coolant, 0)} °C`} f={coolant / 100} />
              <Metric k="Oil pressure" v={`${fmt(oil, 1)} bar`} f={oil / 6} />
            </div>
          </motion.div>
        </div>
      </section>

      <section className="px-6 pb-20 md:px-16 lg:px-20">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { src: '/media/gb/genset-gs500.webp', t: 'GB-GS500 canopy genset' },
            { src: '/media/gb/genset-gs1250.webp', t: 'GB-GS1250 prime genset' },
            { src: '/media/gb/genset-line.webp', t: 'Industrial genset line' },
            { src: '/media/gb/load-bank.webp', t: 'Load-bank test before dispatch' },
          ].map((g) => (
            <figure key={g.t} className="liquid-glass overflow-hidden rounded-[1.25rem]">
              <div className="aspect-[4/3] overflow-hidden">
                <SmartImg src={g.src} alt={g.t} className="h-full w-full object-cover" />
              </div>
              <figcaption className="p-4 text-sm text-ink/80">{g.t}</figcaption>
            </figure>
          ))}
        </div>
      </section>
    </>
  );
}
