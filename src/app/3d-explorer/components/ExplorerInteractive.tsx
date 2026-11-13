'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import ProductViewer3D, { type ViewerControl } from '@/components/three/ProductViewer3D';
import type { ModelKey } from '@/components/three/models';
import SpringLink from '@/components/cinematic/SpringLink';
import { ArrowUpRight } from '@/components/cinematic/icons';
import { blurInView } from '@/components/cinematic/motion';
import { scrollToCenter } from '@/components/cinematic/SmoothScroll';
import { EXPLORER_MODELS, type ExplorerModel, type ExplorerPart } from '../explorerData';


function FsPanel({
  model,
  selected,
  onChoose,
  onFocus,
}: {
  model: ExplorerModel;
  selected: string | null;
  onChoose: (k: ModelKey) => void;
  onFocus: (id: string) => void;
}) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    setStep(0);
    const id = window.setInterval(() => setStep((s) => (s + 1) % model.steps.length), 2600);
    return () => window.clearInterval(id);
  }, [model]);
  const part = model.parts.find((p) => p.id === selected);
  return (
    <aside className="absolute bottom-[236px] left-[76px] top-20 z-20 flex w-[min(340px,calc(100vw-92px))] flex-col gap-4 overflow-y-auto rounded-[1.1rem] border border-ink/10 bg-background/85 p-4 backdrop-blur-md">
      <div>
        <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-ink/60">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-500" />
          Live · 3D Explorer
        </p>
        <h3 className="mt-2 text-xl font-semibold leading-tight text-ink">{model.name}</h3>
        <p className="mt-1 text-xs leading-snug text-ink/65">{model.tagline}</p>
      </div>
      <label className="flex flex-col gap-1.5 text-[11px] uppercase tracking-[0.14em] text-ink/55">
        Product
        <select
          value={model.key}
          onChange={(e) => onChoose(e.target.value as ModelKey)}
          className="rounded-xl border border-ink/15 bg-card px-3 py-2 text-sm normal-case tracking-normal text-ink"
        >
          {EXPLORER_MODELS.map((m) => (
            <option key={m.key} value={m.key}>
              {m.name}
            </option>
          ))}
        </select>
      </label>
      <dl className="grid grid-cols-2 gap-2">
        {model.stats.map((s) => (
          <div key={s.label} className="rounded-xl border border-ink/10 bg-card px-3 py-2.5">
            <dt className="text-[10px] uppercase tracking-wider text-ink/55">{s.label}</dt>
            <dd className="mt-1 font-mono text-sm text-ink">{s.value}</dd>
          </div>
        ))}
      </dl>
      <div>
        <p className="text-[11px] uppercase tracking-[0.14em] text-ink/55">How it works</p>
        <ol className="mt-2 grid gap-1.5">
          {model.steps.map((s, i) => (
            <li
              key={s.title}
              className={`rounded-xl border px-3 py-2 text-xs transition-colors duration-300 ${
                i === step ? 'border-brand bg-brand/10 text-ink' : 'border-ink/10 text-ink/60'
              }`}
            >
              <span className="mr-2 font-mono text-ink/50">{String(i + 1).padStart(2, '0')}</span>
              <b className="font-semibold">{s.title}</b>
              {i === step && <span className="mt-1 block leading-snug text-ink/75">{s.body}</span>}
            </li>
          ))}
        </ol>
      </div>
      <div>
        <p className="text-[11px] uppercase tracking-[0.14em] text-ink/55">Parts · tap to fly in</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {model.parts.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onFocus(p.id)}
              className={`rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                selected === p.id
                  ? 'border-brand bg-brand/15 text-ink'
                  : 'border-ink/15 text-ink/75 hover:text-ink'
              }`}
            >
              {p.title}
            </button>
          ))}
        </div>
        {part && (
          <div className="mt-3 rounded-xl border border-brand/40 bg-brand/[0.06] p-3">
            <p className="text-sm font-semibold text-ink">{part.title}</p>
            <p className="mt-1 text-xs leading-snug text-ink/75">{part.role}</p>
            <ul className="mt-2 grid gap-1">
              {part.points.map((pt) => (
                <li key={pt} className="flex gap-2 text-xs text-ink/80">
                  <span
                    aria-hidden="true"
                    className="mt-[5px] h-1 w-1 shrink-0 rounded-full bg-brand"
                  />
                  {pt}
                </li>
              ))}
            </ul>
            <p className="mt-2 font-mono text-[11px] text-brand">{part.spec}</p>
          </div>
        )}
      </div>
    </aside>
  );
}

function PartCard({
  part,
  index,
  active,
  onFocus,
}: {
  part: ExplorerPart;
  index: number;
  active: boolean;
  onFocus: () => void;
}) {
  const [closeUp, setCloseUp] = useState(false);
  const src = closeUp && part.detail ? part.detail : part.image;
  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-[1.25rem] border bg-card transition-[border-color,box-shadow] duration-300 ${
        active
          ? 'border-brand shadow-[0_18px_48px_-24px_rgb(var(--brand-rgb)/0.75)]'
          : 'border-ink/10 hover:border-ink/25'
      }`}
    >
      <div className="relative aspect-square overflow-hidden bg-[#d9dfd7]">
        <img
          key={src}
          src={src}
          alt={`${part.title}${closeUp ? ' close-up' : ''}`}
          width={1024}
          height={1024}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
        />
        <span className="absolute left-3 top-3 rounded-full bg-[#0f1f0c]/80 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-[#fff]">
          {String(index + 1).padStart(2, '0')}
        </span>
        {part.detail && (
          <button
            type="button"
            onClick={() => setCloseUp((v) => !v)}
            aria-pressed={closeUp}
            className="absolute right-3 top-3 rounded-full bg-[#0f1f0c]/80 px-3 py-1 text-[11px] font-medium text-[#fff] transition-colors hover:bg-[#6ed536]"
          >
            {closeUp ? 'Full part' : 'Close-up'}
          </button>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-semibold leading-snug text-ink">{part.title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-ink/75">{part.role}</p>
        <ul className="mt-4 space-y-2">
          {part.points.map((p) => (
            <li key={p} className="flex gap-2.5 text-sm leading-snug text-ink/85">
              <span
                aria-hidden="true"
                className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-brand"
              />
              {p}
            </li>
          ))}
        </ul>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
          <span className="rounded-full border border-ink/15 px-3 py-1 text-xs text-ink/80">
            {part.spec}
          </span>
          <button
            type="button"
            onClick={onFocus}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#6ed536] px-3.5 py-1.5 text-xs font-semibold text-[#071305] transition-transform hover:-translate-y-0.5"
          >
            View in 3D
            <svg
              viewBox="0 0 24 24"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Zm0 0v18M4 7.5l8 4.5 8-4.5" />
            </svg>
          </button>
        </div>
      </div>
    </article>
  );
}

export default function ExplorerInteractive() {
  const [key, setKey] = useState<ModelKey>('canopy');
    const [selected, setSelected] = useState<string | null>(null);
  const [view, setView] = useState(0);
  const control = useRef<ViewerControl | null>(null);
  const viewerRef = useRef<HTMLDivElement>(null);
  const model = EXPLORER_MODELS.find((m) => m.key === key) ?? EXPLORER_MODELS[0];

  const choose = (k: ModelKey) => {
    if (k === key) return;
    control.current?.choose(k);
    setKey(k);
    setView(0);
    setSelected(null);
    const el = viewerRef.current;
    if (el && !document.fullscreenElement) {
      const r = el.getBoundingClientRect();
      if (r.top < 60 || r.bottom > window.innerHeight) scrollToCenter(el);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const want = params.get('model');
    const m = EXPLORER_MODELS.find((x) => x.key === want);
    if (!m || m.key === 'canopy') return;
    control.current?.choose(m.key);
    setKey(m.key);
  }, []);

  const focusPart = (id: string) => {
    control.current?.select(id);
    if (!document.fullscreenElement)
      viewerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <>
      <section className="relative overflow-hidden px-6 pb-10 pt-32 md:px-16 md:pt-40 lg:px-20">
        <div aria-hidden="true" className="explorer-glow absolute inset-0" />
        <motion.div {...blurInView()} className="relative z-10 max-w-3xl">
          <p className="text-sm text-ink/70">// 3D Explorer</p>
          <h1 className="mt-5 font-instrument text-5xl italic leading-[0.92] tracking-[-2px] text-ink md:text-6xl lg:text-7xl">
            Look inside every Green Boy system
          </h1>
          <p className="mt-6 max-w-2xl text-base font-light leading-relaxed text-ink/80 md:text-lg">
            Turn each product in full 3D, zoom right into the welds, clamps and sensors, and click
            any part for what it does.
          </p>
        </motion.div>

        <div
          role="tablist"
          aria-label="Choose a product"
          className="relative z-10 mt-10 grid grid-cols-2 gap-3 lg:grid-cols-4"
        >
          {EXPLORER_MODELS.map((m) => (
            <button
              key={m.key}
              type="button"
              role="tab"
              aria-selected={m.key === key}
              onClick={() => choose(m.key)}
              className={`rounded-[1.1rem] border px-4 py-4 text-left transition-[border-color,background-color] duration-300 ${
                m.key === key
                  ? 'border-brand bg-brand/10'
                  : 'border-ink/10 bg-card hover:border-ink/25'
              }`}
            >
              <span
                className={`block text-sm font-semibold md:text-base ${m.key === key ? 'text-brand' : 'text-ink'}`}
              >
                {m.name}
              </span>
              <span className="mt-1 block text-xs leading-snug text-ink/70">{m.tagline}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="px-3 md:px-10 lg:px-14" data-no-reveal>
        <div ref={viewerRef} className="scroll-mt-24">
          <ProductViewer3D
            studio
            lean
            models={[key]}
            initial="canopy"
            controlRef={control}
            onModelChange={setKey}
            onSelect={setSelected}
            fsOverlay={
              <FsPanel model={model} selected={selected} onChoose={choose} onFocus={focusPart} />
            }
            className="explorer-stage liquid-glass rounded-[1.5rem] md:h-[82vh] md:min-h-[600px] md:max-h-[900px]"
          />
        </div>
        <div className="mt-3 flex flex-col gap-2 px-3 md:flex-row md:items-center md:justify-between">
          <p className="text-xs text-ink/60">
            Drag to rotate · scroll or pinch to zoom · click any part to fly in · double-click to
            reset. Models are representative and built from published specifications.
          </p>
        </div>
      </section>

      <section className="px-6 py-20 md:px-16 lg:px-20">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-14">
          <motion.div {...blurInView()}>
            <p className="text-sm text-ink/70">// {model.tagline}</p>
            <h2 className="mt-4 font-instrument text-4xl italic leading-[0.95] tracking-[-1.5px] text-ink md:text-5xl">
              {model.name}
            </h2>
            <p className="mt-5 text-base font-light leading-relaxed text-ink/80">
              {model.overview}
            </p>
            <dl className="mt-8 grid grid-cols-2 gap-3">
              {model.stats.map((s) => (
                <div key={s.label} className="rounded-[1rem] border border-ink/10 bg-card p-4">
                  <dt className="text-xs leading-snug text-ink/70">{s.label}</dt>
                  <dd className="mt-2 font-instrument text-3xl italic leading-none tracking-[-0.5px] text-ink">
                    {s.value}
                  </dd>
                </div>
              ))}
            </dl>
          </motion.div>
          <motion.div {...blurInView(0.1)}>
            {
              <div className="mb-3 flex flex-wrap gap-2" role="tablist" aria-label="Reference view">
                {model.views.map((v, i) => (
                  <button
                    key={v.label}
                    type="button"
                    role="tab"
                    aria-selected={view === i}
                    onClick={() => setView(i)}
                    className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                      view === i
                        ? 'bg-[#6ed536] text-[#071305]'
                        : 'border border-ink/15 text-ink/80'
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            }
            {(
              <div className="overflow-hidden rounded-[1.25rem] border border-ink/10 bg-[#d9dfd7]">
                <img
                  key={model.views[view]?.image}
                  src={model.views[view]?.image}
                  alt={`${model.name} ${model.views[view]?.label.toLowerCase()} view`}
                  width={1400}
                  height={781}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[1400/781] w-full object-cover"
                />
              </div>
            )}
          </motion.div>
        </div>
      </section>

      <section className="px-6 pb-20 md:px-16 lg:px-20">
        <motion.header {...blurInView()} className="max-w-2xl">
          <p className="text-sm text-ink/70">▪ How it works</p>
          <h2 className="mt-4 font-instrument text-4xl italic leading-[0.95] tracking-[-1.5px] text-ink md:text-5xl">
            Four stages, one clean result
          </h2>
        </motion.header>
        <ol className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {model.steps.map((s, i) => (
            <li key={s.title} className="rounded-[1.25rem] border border-ink/10 bg-card p-6">
              <span className="font-instrument text-4xl italic leading-none text-brand">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className="mt-4 text-lg font-semibold text-ink">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink/75">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="px-6 pb-24 md:px-16 lg:px-20">
        <motion.header
          {...blurInView()}
          className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between"
        >
          <div>
            <p className="text-sm text-ink/70">// {model.parts.length} parts, explained</p>
            <h2 className="mt-4 font-instrument text-4xl italic leading-[0.95] tracking-[-1.5px] text-ink md:text-5xl">
              What every part does
            </h2>
          </div>
          <p className="max-w-md text-sm font-light leading-relaxed text-ink/75">
            Each card shows the real component. Press View in 3D and the camera flies to that part
            in the model above.
          </p>
        </motion.header>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {model.parts.map((p, i) => (
            <PartCard
              key={`${model.key}-${p.id}`}
              part={p}
              index={i}
              active={selected === p.id}
              onFocus={() => focusPart(p.id)}
            />
          ))}
        </div>
      </section>

      <section className="px-6 pb-28 md:px-16 lg:px-20">
        <div className="liquid-glass flex flex-col items-start gap-6 rounded-[1.5rem] p-8 md:flex-row md:items-center md:justify-between md:p-12">
          <div className="max-w-xl">
            <h2 className="font-instrument text-3xl italic leading-tight tracking-[-1px] text-ink md:text-4xl">
              Need this sized for your engine?
            </h2>
            <p className="mt-3 text-sm font-light leading-relaxed text-ink/80">
              Share your engine model, duty cycle and site layout. Our engineers will specify the
              catalyst volumes, dosing and mounting, and walk you through it in 3D.
            </p>
          </div>
          <SpringLink
            href="/contact"
            className="inline-flex items-center gap-2 rounded-full bg-[#6ed536] px-6 py-3 text-sm font-semibold text-[#071305]"
          >
            Talk to engineering
            <ArrowUpRight className="h-4 w-4" />
          </SpringLink>
        </div>
      </section>
    </>
  );
}
