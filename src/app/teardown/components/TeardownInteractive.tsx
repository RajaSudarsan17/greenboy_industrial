'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import ProductViewer3D, { type ViewerControl } from '@/components/three/ProductViewer3D';
import type { ModelKey } from '@/components/three/models';
import { blurInView } from '@/components/cinematic/motion';

type Stage = { title: string; body: string; part: string };

interface Unit {
  key: ModelKey;
  name: string;
  tagline: string;
  kw: number;
  rpm: number;
  stages: Stage[];
}

const UNITS: Unit[] = [
  {
    key: 'canopy',
    name: 'GB-GS500 Canopy Genset',
    tagline: '500 kVA acoustic canopy set',
    kw: 400,
    rpm: 1500,
    stages: [
      {
        title: 'Mains fails, the panel wakes',
        body: 'The controller sees the mains drop and sends the start command in under a second.',
        part: 'control-panel',
      },
      {
        title: 'Fuel from the base tank',
        body: 'The base-frame tank feeds the engine through the day-tank line, giving long unattended runs.',
        part: 'base-tank',
      },
      {
        title: 'Air in through the louvres',
        body: 'Acoustic louvres let cool air in for combustion and the radiator while holding the noise inside.',
        part: 'louvres',
      },
      {
        title: 'Heat out through the rain hood',
        body: 'The radiator fan pushes hot air out through the hooded outlet without letting rain in.',
        part: 'radiator-grille',
      },
      {
        title: 'Service doors',
        body: 'Lockable doors give full access to the engine, alternator and batteries for routine service.',
        part: 'doors',
      },
    ],
  },
  {
    key: 'open',
    name: 'GB-GS Open Skid Genset',
    tagline: 'Open frame for plant rooms',
    kw: 400,
    rpm: 1500,
    stages: [
      {
        title: 'Start',
        body: 'The starting batteries crank the engine and the controller brings it to rated speed.',
        part: 'batteries',
      },
      {
        title: 'Breathe',
        body: 'The air cleaner filters the intake before the turbocharger raises the charge-air pressure.',
        part: 'air-cleaner',
      },
      {
        title: 'Burn',
        body: 'Common-rail injection burns the fuel in all six cylinders and drives the crankshaft.',
        part: 'engine',
      },
      {
        title: 'Exhaust and boost',
        body: 'Hot exhaust spins the turbocharger, giving more power from every litre.',
        part: 'exhaust-turbo',
      },
      {
        title: 'Generate',
        body: 'The brushless alternator turns shaft power into regulated 415 V three-phase electricity.',
        part: 'alternator',
      },
      {
        title: 'Cool',
        body: 'The engine-driven fan pulls air through the radiator and carries the heat out of the room.',
        part: 'radiator',
      },
    ],
  },
  {
    key: 'marine',
    name: 'GB-DG Heavy Duty Engine',
    tagline: 'Turbocharged common-rail diesel',
    kw: 1000,
    rpm: 1500,
    stages: [
      {
        title: 'Foundation',
        body: 'The bedplate carries the engine and isolates vibration from the floor.',
        part: 'bedplate',
      },
      {
        title: 'Block and crankcase',
        body: 'The rigid block holds the cylinders and crankshaft and carries oil to every bearing.',
        part: 'block',
      },
      {
        title: 'Cylinder covers',
        body: 'Each cover seals its cylinder and carries the valves and the injector.',
        part: 'cylinder-heads',
      },
      {
        title: 'Exhaust manifold',
        body: 'The lagged manifold collects exhaust from every cylinder and keeps the heat in for the turbo.',
        part: 'exhaust-manifold',
      },
      {
        title: 'Turbocharger',
        body: 'Exhaust energy spins the turbine and the compressor forces extra air into the cylinders.',
        part: 'turbocharger',
      },
      {
        title: 'Flywheel',
        body: 'The flywheel smooths each power stroke and couples the engine to the driven load.',
        part: 'flywheel',
      },
    ],
  },
];

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

function Gauge({ label, value, unit, frac }: { label: string; value: string; unit: string; frac: number }) {
  return (
    <div className="rounded-[1rem] border border-ink/10 bg-card p-4">
      <p className="text-[11px] uppercase tracking-[0.14em] text-ink/55">{label}</p>
      <p className="mt-1 font-mono text-xl tabular-nums text-ink">
        {value}
        <span className="ml-1 text-xs text-ink/55">{unit}</span>
      </p>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-ink/10">
        <div
          className="h-full rounded-full bg-brand transition-[width] duration-700"
          style={{ width: `${Math.round(clamp(frac) * 100)}%` }}
        />
      </div>
    </div>
  );
}

export default function TeardownInteractive() {
  const [idx, setIdx] = useState(0);
  const [stage, setStage] = useState(0);
  const [tour, setTour] = useState(true);
  const [load, setLoad] = useState(0.7);
  const [t, setT] = useState(0);
  const control = useRef<ViewerControl | null>(null);
  const unit = UNITS[idx];

  const choose = (i: number) => {
    if (i === idx) return;
    control.current?.choose(UNITS[i].key);
    setIdx(i);
    setStage(0);
  };

  useEffect(() => {
    const id = window.setInterval(() => setT((v) => v + 1), 900);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!tour) return;
    const id = window.setInterval(() => {
      setStage((s) => (s + 1) % unit.stages.length);
    }, 4200);
    return () => window.clearInterval(id);
  }, [tour, unit]);

  useEffect(() => {
    const part = unit.stages[stage]?.part;
    if (!part) return;
    const id = window.setTimeout(() => control.current?.select(part), 350);
    return () => window.clearTimeout(id);
  }, [stage, unit]);

  const wob = (a: number, amp: number) => a + Math.sin(t * 1.3 + a) * amp;
  const out = unit.kw * load;
  const fuel = out * 0.26 + unit.kw * 0.01;
  const coolant = 66 + load * 24 + Math.sin(t * 0.7) * 0.6;
  const oil = 4.1 + load * 0.6;
  const boost = 0.4 + load * 1.4;
  const egt = 280 + load * 330 + Math.sin(t) * 6;

  return (
    <>
      <section className="relative overflow-hidden px-6 pb-8 pt-32 md:px-16 md:pt-40 lg:px-20">
        <div aria-hidden="true" className="explorer-glow absolute inset-0" />
        <motion.div {...blurInView()} className="relative z-10 max-w-3xl">
          <p className="text-sm text-ink/70">▪ Product teardown</p>
          <h1 className="mt-5 font-instrument text-5xl italic leading-[0.92] tracking-[-2px] text-ink md:text-6xl lg:text-7xl">
            Take it apart and watch it <em>work</em>
          </h1>
          <p className="mt-6 max-w-2xl text-base font-light leading-relaxed text-ink/80 md:text-lg">
            Pick a Green Boy product, explode it into its parts and follow its working sequence
            stage by stage, with live readings that respond to the load you set.
          </p>
        </motion.div>
        <div
          role="tablist"
          aria-label="Choose a product"
          className="relative z-10 mt-10 grid gap-3 sm:grid-cols-3"
        >
          {UNITS.map((u, i) => (
            <button
              key={u.key}
              type="button"
              role="tab"
              aria-selected={i === idx}
              onClick={() => choose(i)}
              className={`rounded-[1.1rem] border px-4 py-4 text-left transition-[border-color,background-color] duration-300 ${
                i === idx ? 'border-brand bg-brand/10' : 'border-ink/12 hover:border-ink/30'
              }`}
            >
              <span className={`block text-sm font-semibold md:text-base ${i === idx ? 'text-brand' : 'text-ink'}`}>
                {u.name}
              </span>
              <span className="mt-1 block text-xs text-ink/70">{u.tagline}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="px-3 md:px-10 lg:px-14" data-no-reveal>
        <div className="grid gap-4 lg:grid-cols-[1.7fr_1fr]">
          <ProductViewer3D
            studio
            lean
            models={[unit.key]}
            initial="canopy"
            controlRef={control}
            className="explorer-stage liquid-glass rounded-[1.5rem] md:h-[76vh] md:min-h-[560px] md:max-h-[820px]"
          />
          <aside className="flex flex-col gap-4">
            <div className="liquid-glass rounded-[1.5rem] p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] uppercase tracking-[0.16em] text-ink/60">
                  Working sequence
                </p>
                <button
                  type="button"
                  onClick={() => setTour((v) => !v)}
                  aria-pressed={tour}
                  className="min-h-11 rounded-full border border-ink/20 px-4 text-xs text-ink"
                >
                  {tour ? 'Pause tour' : 'Play tour'}
                </button>
              </div>
              <ol className="mt-3 flex flex-col gap-2">
                {unit.stages.map((s, i) => (
                  <li key={s.title}>
                    <button
                      type="button"
                      onClick={() => {
                        setTour(false);
                        setStage(i);
                      }}
                      aria-current={i === stage ? 'step' : undefined}
                      className={`w-full rounded-[0.9rem] border px-3 py-2.5 text-left transition-colors ${
                        i === stage
                          ? 'border-brand bg-brand/10'
                          : 'border-transparent hover:border-ink/15'
                      }`}
                    >
                      <span className="flex items-baseline gap-2 text-sm font-semibold text-ink">
                        <span className="font-mono text-xs text-brand">
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        {s.title}
                      </span>
                      {i === stage && (
                        <span className="mt-1 block text-xs font-light leading-relaxed text-ink/75">
                          {s.body}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          </aside>
        </div>
      </section>

      <section className="px-6 py-14 md:px-16 lg:px-20">
        <div className="flex flex-wrap items-center gap-5">
          <h2 className="font-instrument text-3xl italic text-ink md:text-4xl">Live readings</h2>
          <label className="flex items-center gap-3 text-sm text-ink/80">
            Load
            <input
              type="range"
              min={10}
              max={100}
              value={Math.round(load * 100)}
              onChange={(e) => setLoad(Number(e.target.value) / 100)}
              className="w-44 accent-[#6ed536]"
              aria-label="Load percentage"
            />
            <span className="w-10 font-mono">{Math.round(load * 100)}%</span>
          </label>
          <span className="text-xs text-ink/55">Simulated from the rated figures</span>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          <Gauge label="Speed" value={wob(unit.rpm, 2).toFixed(0)} unit="rpm" frac={unit.rpm / 1800} />
          <Gauge label="Output" value={out.toFixed(0)} unit="kW" frac={load} />
          <Gauge label="Fuel rate" value={fuel.toFixed(1)} unit="L/h" frac={fuel / (unit.kw * 0.3)} />
          <Gauge label="Coolant" value={coolant.toFixed(0)} unit="°C" frac={coolant / 100} />
          <Gauge label="Oil pressure" value={oil.toFixed(1)} unit="bar" frac={oil / 6} />
          <Gauge label="Boost" value={boost.toFixed(2)} unit="bar" frac={boost / 2.2} />
        </div>
        <p className="mt-4 text-xs text-ink/55">
          Exhaust temperature {egt.toFixed(0)} °C at this load. Figures are indicative and not a
          substitute for the product datasheet.
        </p>
      </section>
    </>
  );
}
