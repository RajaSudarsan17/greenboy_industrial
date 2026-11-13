import SpringLink from './SpringLink';
import { ArrowUpRight } from './icons';

const SHOTS = [
  { src: '/media/gb/genset-gs500.webp', alt: 'GB-GS500 canopy genset' },
  { src: '/media/gb/engine-dg750.webp', alt: 'GB-DG750 diesel engine' },
  { src: '/media/gb/genset-gs1250.webp', alt: 'GB-GS1250 prime genset' },
  { src: '/media/gb/hybrid.webp', alt: 'Green Boy hybrid power system' },
];

const CHIPS: [string, string][] = [
  ['canopy', 'Canopy genset'],
  ['open', 'Open-skid genset'],
  ['marine', 'Heavy-duty engine'],
];

export default function ExplorerTeaser() {
  return (
    <section className="px-6 md:px-16 lg:px-20 py-24">
      <div className="grid items-center gap-10 overflow-hidden rounded-[1.5rem] border border-ink/10 bg-card p-6 md:p-10 lg:grid-cols-[1fr_1.2fr] lg:gap-14">
        <div>
          <p className="text-sm text-ink/70">▪ Explore in 3D</p>
          <h2 className="mt-4 font-instrument text-4xl italic leading-[0.95] tracking-[-1.5px] text-ink md:text-5xl">
            Take every product apart
          </h2>
          <p className="mt-5 max-w-md text-sm font-light leading-relaxed text-ink/80 md:text-base">
            Green Boy gensets and engines in full 3D. Zoom into any part, pull the assembly apart into its exploded view and read what each component does.
          </p>
          <SpringLink
            href="/3d-explorer"
            className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#6ed536] px-6 py-3 text-sm font-semibold text-[#071305]"
          >
            Open the 3D Explorer
            <ArrowUpRight className="h-4 w-4" />
          </SpringLink>
          <ul className="mt-7 flex flex-wrap gap-2" aria-label="Products in the 3D Explorer">
            {CHIPS.map(([key, label]) => (
              <li key={key}>
                <a
                  href={`/3d-explorer?model=${key}`}
                  className="inline-flex items-center rounded-full border border-ink/15 px-3 py-1 text-xs [@media(pointer:coarse)]:min-h-10 text-ink/80 transition-colors hover:border-[#6ed536] hover:text-brand"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {SHOTS.map((s) => (
            <img
              key={s.src}
              src={s.src}
              alt={s.alt}
              width={1400}
              height={781}
              loading="lazy"
              decoding="async"
              className="aspect-[4/3] w-full rounded-[1rem] bg-[#d9dfd7] object-cover"
            />
          ))}
        </div>
      </div>
    </section>
  );
}
