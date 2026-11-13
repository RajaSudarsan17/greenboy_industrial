const MARKS = [
  {
    mark: 'CPCB IV+',
    title: 'Central Pollution Control Board',
    body: 'Emission norms for diesel generator sets. Our engines and gensets are built to CPCB IV+.',
  },
  {
    mark: 'ICAT',
    title: 'International Centre for Automotive Technology',
    body: 'Engine families tested and certified through ICAT.',
  },
  {
    mark: 'ARAI',
    title: 'Automotive Research Association of India',
    body: 'Generator sets verified for performance and emissions with ARAI.',
  },
  {
    mark: 'ISO 9001',
    title: 'Quality management',
    body: 'Certified quality management across design, manufacturing and after-sales.',
  },
];

const LABS = [
  {
    src: '/media/gb/emission-lab.webp',
    title: 'Emission test lab',
    note: 'Gas analysers verify every engine family against CPCB and BS-VI limits.',
  },
  {
    src: '/media/gb/dyno.webp',
    title: 'Dynamometer bay',
    note: 'Full-load performance runs before any unit leaves the plant.',
  },
  {
    src: '/media/gb/load-bank.webp',
    title: 'Load bank testing',
    note: 'Capacity and transient response proven under real conditions.',
  },
  {
    src: '/media/gb/emission-analysis.webp',
    title: 'Emission analysis',
    note: 'Independent emission testing for engine families and customer fleets.',
  },
];

export default function CertificationsInteractive() {
  return (
    <section id="certifications" className="scroll-mt-24 px-6 py-20 md:px-16 lg:px-20">
      <p className="text-sm text-ink/70">▪ Certifications</p>
      <h2 className="mt-4 text-[clamp(2.2rem,4.4vw,4rem)] leading-[0.95] text-ink">
        Approved, tested and <em>documented</em>
      </h2>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {MARKS.map((m) => (
          <article key={m.mark} className="liquid-glass rounded-[1.25rem] p-6">
            <span className="font-instrument text-4xl italic leading-none text-brand">
              {m.mark}
            </span>
            <h3 className="mt-4 font-medium text-ink">{m.title}</h3>
            <p className="mt-2 text-sm font-light leading-relaxed text-ink/75">{m.body}</p>
          </article>
        ))}
      </div>
      <h3 className="mt-20 font-instrument text-3xl italic text-ink md:text-4xl">
        Testing infrastructure
      </h3>
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {LABS.map((l) => (
          <figure key={l.title} className="liquid-glass overflow-hidden rounded-[1.25rem]">
            <div className="aspect-[4/3] overflow-hidden">
              <img
                src={l.src}
                alt={l.title}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </div>
            <figcaption className="p-5">
              <p className="font-semibold text-ink">{l.title}</p>
              <p className="mt-2 text-sm font-light text-ink/75">{l.note}</p>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
