import Link from 'next/link';

const ITEMS = [
  {
    title: 'Industries',
    text: 'Gensets, data centres, construction, farm machinery, industrial engines and ships.',
    href: '/industries#industries',
  },
  {
    title: 'Certifications',
    text: 'ICAT-certified engine families and CPCB IV+ compliance.',
    href: '/industries#certifications',
  },
  {
    title: 'Testing',
    text: 'Flow, leak and backpressure tested before every dispatch.',
    href: '/industries#testing',
  },
];

export default function IndustriesTeaser() {
  return (
    <section className="relative px-6 md:px-16 lg:px-20 pb-24">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <h2 className="font-instrument italic text-4xl md:text-5xl leading-[0.95] tracking-[-1.5px]">
            Industries &amp; quality
          </h2>
          <Link
            href="/industries"
            className="text-sm font-semibold text-brand hover:underline underline-offset-4"
          >
            Open the page →
          </Link>
        </div>
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {ITEMS.map((it) => (
            <li key={it.title}>
              <Link
                href={it.href}
                className="liquid-glass group flex h-full flex-col rounded-[1.25rem] p-6 transition-transform duration-300 hover:-translate-y-1"
              >
                <span className="font-instrument text-2xl text-ink group-hover:text-brand">
                  {it.title}
                </span>
                <span className="mt-2 text-sm leading-relaxed text-ink/70">{it.text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
