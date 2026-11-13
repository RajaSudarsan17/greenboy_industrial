'use client';

import Link from 'next/link';
import DepthDeck from '@/components/acts/DepthDeck';
import SmartImg from '@/components/ui/SmartImg';

const INDUSTRIES = [
  {
    id: 'factories',
    band: '25–1250 kVA',
    image: '/media/gb/plant-floor.webp',
    name: 'Factories & process industry',
    norm: 'CPCB IV+',
    need: 'Prime and standby power for plants where an outage stops the line and every hour of fuel counts.',
    fit: ['GB-GS500 and GB-GS1250 gensets', 'Load management and remote monitoring', 'Acoustic canopy or open skid'],
  },
  {
    id: 'data',
    band: '250–1250 kVA',
    image: '/media/gb/control-room.webp',
    name: 'Data centres & critical facilities',
    norm: 'CPCB IV+',
    need: 'Standby sets that start on demand, hold voltage and frequency, and report their health continuously.',
    fit: ['PLC-controlled prime gensets', 'IoT cloud monitoring over 4G', 'Acoustic canopies under 75 dB'],
  },
  {
    id: 'construction',
    band: '100–1000 kW',
    image: '/media/gb/engine-dg1000.webp',
    name: 'Construction & infrastructure',
    norm: 'BS-VI',
    need: 'Heavy-duty engines and sets that keep running on dusty, demanding sites.',
    fit: ['GB-DG1000 heavy-duty engine', 'Extended service intervals', 'Open-skid and containerised builds'],
  },
  {
    id: 'oem',
    band: '10–1000 kW',
    image: '/media/gb/engine-series.webp',
    name: 'OEMs & equipment makers',
    norm: 'CPCB IV+ · BS-VI',
    need: 'Engines supplied to equipment builders who need a compliant, supportable power source.',
    fit: ['GB-DG750 and GB-DG1000 engines', 'Common-rail, ICAT-certified families', 'Engineering support for integration'],
  },
  {
    id: 'hybrid',
    band: '500 kW + 250 kWh',
    image: '/media/gb/hybrid.webp',
    name: 'Hybrid & solar-backed sites',
    norm: 'BS-VI',
    need: 'Sites that want to cut diesel use by pairing a genset with solar and battery storage.',
    fit: ['GB custom hybrid system', 'Bi-directional grid sync', 'Switchover under 50 ms'],
  },
];

type Industry = (typeof INDUSTRIES)[number];

function Head() {
  return (
    <header>
      <p className="text-sm text-ink/70">▪ Industries</p>
      <h2 className="mt-4 text-[clamp(2.2rem,4.4vw,4rem)] leading-[0.95] text-ink">
        Where our power <em>runs</em>
      </h2>
    </header>
  );
}

function Fit({ ind }: { ind: Industry }) {
  return (
    <ul className="mt-5 space-y-2 text-sm">
      {ind.fit.map((f) => (
        <li key={f} className="flex gap-2">
          <span aria-hidden="true" className="mt-[7px] h-1.5 w-1.5 shrink-0 bg-brand" />
          <span className="text-ink/85">{f}</span>
        </li>
      ))}
    </ul>
  );
}

function Tags({ ind }: { ind: Industry }) {
  return (
    <div className="flex flex-wrap gap-2">
      <span className="rounded-full bg-ink text-canvas px-3 py-1 font-mono text-[11px]">
        {ind.band}
      </span>
      <span className="rounded-full border border-ink/20 px-3 py-1 font-mono text-[11px] text-ink/80">
        {ind.norm}
      </span>
    </div>
  );
}

function Portal({ ind }: { ind: Industry }) {
  return (
    <article
      id={ind.id}
      className="liquid-glass grid w-full max-w-[1040px] overflow-hidden rounded-[1.5rem] md:grid-cols-[1.05fr_1fr] scroll-mt-24"
    >
      <div className="relative min-h-[200px] md:min-h-[min(54vh,440px)]">
        <SmartImg
          src={ind.image}
          alt={ind.name}
          width={1080}
          loading="eager"
          className="absolute inset-0 h-full w-full object-cover"
        />
      </div>
      <div className="flex flex-col p-6 md:p-9">
        <Tags ind={ind} />
        <h3 className="mt-4 font-instrument text-3xl md:text-[2.5rem] leading-[1]">{ind.name}</h3>
        <p className="mt-4 text-sm leading-relaxed text-ink/75">{ind.need}</p>
        <Fit ind={ind} />
        <Link href="/products" className="mt-auto pt-6 text-sm text-brand hover:underline">
          Matching products →
        </Link>
      </div>
    </article>
  );
}

function Grid() {
  return (
    <div className="px-6 md:px-16 lg:px-20 py-20">
      <Head />
      <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {INDUSTRIES.map((ind) => (
          <article
            id={ind.id}
            key={ind.id}
            className="liquid-glass rounded-[1.25rem] overflow-hidden flex flex-col scroll-mt-24"
          >
            <div className="relative aspect-[4/3] overflow-hidden">
              <SmartImg
                src={ind.image}
                alt={ind.name}
                width={640}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>
            <div className="p-6 flex flex-1 flex-col">
              <Tags ind={ind} />
              <h3 className="mt-3 font-instrument text-3xl leading-none">{ind.name}</h3>
              <p className="mt-4 text-sm text-ink/80 leading-relaxed">{ind.need}</p>
              <Fit ind={ind} />
              <Link href="/products" className="mt-auto pt-6 text-sm text-brand hover:underline">
                Matching products →
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export default function IndustriesSection() {
  return (
    <DepthDeck
      id="industries"
      label="Industries"
      head={<Head />}
      fallback={<Grid />}
      items={INDUSTRIES.map((ind) => ({
        id: ind.id,
        label: ind.name,
        node: <Portal ind={ind} />,
      }))}
    />
  );
}
