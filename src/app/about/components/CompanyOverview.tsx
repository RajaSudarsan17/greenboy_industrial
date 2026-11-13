import SmartImg from '@/components/ui/SmartImg';
import { COMPANY } from '@/components/cinematic/data';

const PILLARS = [
  {
    title: 'Diesel engines',
    body: 'Industrial common-rail engines from 10 kW to 1000 kW, tuned for fuel economy, long service intervals and CPCB IV+ and BS-VI compliance.',
    image: '/media/gb/engine-series.webp',
  },
  {
    title: 'Generator sets',
    body: 'Canopy, open-skid and prime sets from 25 kVA to 1250 kVA with digital control, load management and remote monitoring.',
    image: '/media/gb/genset-line.webp',
  },
  {
    title: 'Prime & standby power',
    body: 'Prime sets up to 1250 kVA with PLC control, load management and IoT monitoring for plants that cannot go dark.',
    image: '/media/gb/genset-gs1250.webp',
  },
  {
    title: 'Hybrid systems',
    body: 'Diesel, solar and battery power engineered around your load profile to cut fuel use without risking uptime.',
    image: '/media/gb/hybrid.webp',
  },
];

const COMMITMENTS = [
  'Every engine and genset is run on our dynamometer or load bank before it ships.',
  'Emission performance is measured, not assumed, and documented for each family.',
  'One team supports the product from commissioning through spares and service.',
];

export default function CompanyOverview() {
  return (
    <section id="company" className="relative px-6 md:px-16 lg:px-20 py-24">
      <p className="text-sm text-ink/70">▪ About {COMPANY.short}</p>
      <h2 className="mt-4 max-w-3xl font-instrument italic text-[clamp(2.4rem,5vw,4.5rem)] leading-[0.95] tracking-[-2px] text-ink">
        Engines and gensets, built in Chennai
      </h2>
      <p className="mt-6 max-w-3xl text-base font-light leading-relaxed text-ink/80">
        {COMPANY.short} designs and builds industrial diesel engines, generator sets and hybrid power
        systems at {COMPANY.address}. We build power that stays on, and keeps the
        air cleaner while it runs.
      </p>
      <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {PILLARS.map((p) => (
          <article key={p.title} className="liquid-glass overflow-hidden rounded-[1.25rem]">
            <div className="aspect-[4/3] overflow-hidden">
              <SmartImg src={p.image} alt={p.title} className="h-full w-full object-cover" />
            </div>
            <div className="p-5">
              <h3 className="text-lg font-semibold text-ink">{p.title}</h3>
              <p className="mt-2 text-sm font-light leading-relaxed text-ink/75">{p.body}</p>
            </div>
          </article>
        ))}
      </div>
      <ul className="mt-12 grid gap-4 md:grid-cols-3">
        {COMMITMENTS.map((c) => (
          <li key={c} className="liquid-glass rounded-[1.1rem] p-5 text-sm text-ink/85">
            {c}
          </li>
        ))}
      </ul>
    </section>
  );
}
