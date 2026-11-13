'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { PRODUCTS } from '@/app/products/productData';
import Magnet from '@/components/cinematic/Magnet';
import DecodeText from '@/components/scroll/DecodeText';
import { openDatasheets } from '@/components/hud/hud-events';

const BANDS = [
  { id: 'lt100', label: 'Up to 100 kVA' },
  { id: '100-500', label: '100–500 kVA' },
  { id: '500-1000', label: '500–1000 kVA' },
  { id: 'gt1000', label: '1000 kVA and above' },
] as const;

const APPS = [
  { id: 'new', label: 'New genset' },
  { id: 'engine', label: 'Engine for OEM / own build' },
  { id: 'hybrid', label: 'Hybrid with solar / battery' },
] as const;

const NORMS = ['CPCB IV+', 'BS-VI', 'Euro-V'] as const;

type Band = (typeof BANDS)[number]['id'];
type App = (typeof APPS)[number]['id'];
type Norm = (typeof NORMS)[number];

type Pick = { id: string; role: string };

function recommend(band: Band, app: App, norm: Norm): { picks: Pick[]; note: string } {
  const picks: Pick[] = [];
  if (app === 'new') {
    if (band === 'gt1000') picks.push({ id: 'gb-gs1250', role: 'Prime genset, 1250 kVA' });
    else picks.push({ id: 'gb-gs500', role: 'Canopy genset, 500 kVA class' });
  }
  if (app === 'engine') {
    picks.push(
      band === 'gt1000' || band === '500-1000'
        ? { id: 'gb-dg1000', role: 'Heavy-duty engine, 1000 kW' }
        : { id: 'gb-dg750', role: 'Industrial engine, 750 kW' }
    );
  }
  if (app === 'hybrid') {
    picks.push({ id: 'gb-hybrid', role: 'Diesel, solar and battery system' });
    picks.push({ id: band === 'gt1000' ? 'gb-gs1250' : 'gb-gs500', role: 'Diesel genset' });
  }
  const note =
    band === 'lt100'
      ? 'Below 100 kVA we confirm the set with application engineering before quoting.'
      : 'A starting configuration. Final sizing follows your load profile and site conditions.';
  return { picks: picks.filter((x, i, all) => all.findIndex((y) => y.id === x.id) === i), note };
}

function Choice<T extends string>({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string;
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-3 font-mono text-[10px] uppercase tracking-[0.18em] text-ink/55">
        {legend}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={value === o.id}
            onClick={() => onChange(o.id)}
            className="mx-ds-chip"
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export default function ApplicationMatcher() {
  const [band, setBand] = useState<Band>('100-500');
  const [app, setApp] = useState<App>('new');
  const [norm, setNorm] = useState<Norm>('CPCB IV+');
  const { picks, note } = useMemo(() => recommend(band, app, norm), [band, app, norm]);
  const items = picks
    .map((p) => ({ ...p, product: PRODUCTS.find((x) => x.id === p.id) }))
    .filter((p) => p.product);
  const primary = items[0]?.product;
  const appLabel = APPS.find((a) => a.id === app)?.label ?? '';
  const bandLabel = BANDS.find((b) => b.id === band)?.label ?? '';
  const standard = norm;
  const subject = `RFQ: ${appLabel}, ${bandLabel}, ${standard}`;
  const message = `Application: ${appLabel}\nSize: ${bandLabel}\nTarget standard: ${standard}\nSuggested configuration: ${items
    .map((i) => i.product!.name)
    .join(' + ')}\n\nEngine make and model:\nAnnual volume:\n`;
  const href = `/contact?department=sales&inquiry=quotation&subject=${encodeURIComponent(subject)}&message=${encodeURIComponent(message)}#inquiry`;

  return (
    <section id="application-matcher" className="relative px-6 md:px-16 lg:px-20 pb-28">
      <div className="liquid-glass rounded-[1.5rem] p-6 md:p-10">
        <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-brand">
              Power matcher
            </p>
            <h2 className="mt-3 font-instrument italic text-4xl md:text-5xl leading-[0.95] tracking-[-1.5px]">
              Find your starting configuration
            </h2>
          </div>
          <p className="max-w-md text-sm font-light leading-relaxed text-ink/75">
            Pick the size, what you need and the norm. We suggest a Green Boy product and pre-fill
            the request for our engineers.
          </p>
        </header>

        <div className="mt-10 grid gap-8 lg:grid-cols-[1.1fr_1fr]">
          <div className="flex flex-col gap-7">
            <Choice legend="01 // Size" options={BANDS} value={band} onChange={setBand} />
            <Choice legend="02 // What you need" options={APPS} value={app} onChange={setApp} />
            {
              <Choice
                legend="03 // Target standard"
                options={NORMS.map((n) => ({ id: n, label: n }))}
                value={norm}
                onChange={setNorm}
              />
            }
          </div>

          <div
            className="rounded-[1.1rem] border border-ink/10 bg-canvas/40 p-5 md:p-6"
            aria-live="polite"
          >
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink/55">
              Recommended · {appLabel} · {bandLabel} · {standard}
            </p>
            <ul className="mt-4 flex flex-col gap-3">
              {items.map((i, k) => (
                <li
                  key={i.id}
                  className="flex items-start justify-between gap-4 border-b border-ink/10 pb-3"
                >
                  <div>
                    <p className="font-medium text-ink">
                      {k === 0 ? (
                        <DecodeText
                          key={`${i.id}-${band}-${app}-${norm}`}
                          text={i.product!.name}
                          trigger="mount"
                          duration={500}
                        />
                      ) : (
                        i.product!.name
                      )}
                    </p>
                    <p className="text-xs text-ink/60">{i.role}</p>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-compliant">
                    {i.product!.specifications[0]?.value}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-ink/55">{note}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Magnet strength={0.25} reach={15}>
                <Link
                  href={href}
                  className="rounded-full bg-[#6ed536] px-5 py-2.5 text-sm font-semibold text-[#071305] hover:bg-[#76ca52]"
                >
                  Send to engineering
                </Link>
              </Magnet>
              {primary && (
                <button
                  type="button"
                  onClick={() => openDatasheets(primary.id)}
                  data-cursor-label="Download spec"
                  className="mx-ds-print"
                >
                  Datasheet
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
