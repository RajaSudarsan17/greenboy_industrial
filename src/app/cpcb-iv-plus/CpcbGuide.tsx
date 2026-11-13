import Link from 'next/link';
import EmissionDrop from './EmissionDrop';

const LIMITS = [
  {
    band: 'P ≤ 8',
    nox: '–',
    hc: '–',
    noxhc: '7.5',
    co: '3.5',
    pm: '0.30',
    tech: 'DOC, optional DPF',
  },
  {
    band: '8 < P ≤ 19',
    nox: '–',
    hc: '–',
    noxhc: '4.7',
    co: '3.5',
    pm: '0.30',
    tech: 'DOC, EGR or urea-less SCR',
  },
  {
    band: '19 < P ≤ 56',
    nox: '–',
    hc: '–',
    noxhc: '4.7',
    co: '3.5',
    pm: '0.03',
    tech: 'DOC + DPF, urea-less SCR',
  },
  {
    band: '56 < P ≤ 560',
    nox: '0.40',
    hc: '0.19',
    noxhc: '–',
    co: '3.5',
    pm: '0.02',
    tech: 'DOC + DPF + Urea SCR + ASC',
  },
  {
    band: '560 < P ≤ 800',
    nox: '0.67',
    hc: '0.19',
    noxhc: '–',
    co: '3.5',
    pm: '0.03',
    tech: 'DOC + DPF + Urea SCR + ASC',
  },
];

const STEPS = [
  {
    t: 'New gensets: type approval',
    b: 'Every engine for genset use up to 800 kW made, assembled or imported in India needs type approval and conformity-of-production certification from ARAI, ICAT or IIP before it can be sold or used.',
  },
  {
    t: 'Conformity of production',
    b: 'Production units are re-tested every COP year (1 July to 30 June) against the same limits, including deterioration factors, so aftertreatment must hold its performance over time.',
  },
  {
    t: 'Choosing a compliant set',
    b: 'Buy a set that carries valid type approval for its power band, and keep the approval and conformity documents on file. Older sets are not covered by CPCB IV+ and may face local restrictions.',
  },
  {
    t: 'Local tightening',
    b: 'CPCB, CAQM and state boards may set stricter local norms. Delhi NCR and several states already restrict DG set operation to compliant sets.',
  },
];

const SOURCES = [
  {
    label: 'GSR 804(E), MoEFCC, 3 November 2022 (via ARAI)',
    href: 'https://www.araiindia.com/MediaFiles/1_GSR_804_Dated%2003-11-20222_11914.pdf',
  },
  {
    label: 'Emission limits, applicability, test cycle and requirements (ARAI)',
    href: 'https://www.araiindia.com/MediaFiles/3_Emission%20Limits%20Applicability%20Test%20cycle%20and%20Rquirements_11916.pdf',
  },
  {
    label: 'CPCB system and procedure for genset engines up to 800 kW, 28 March 2023 (via ARAI)',
    href: 'https://www.araiindia.com/certification/certification/genset',
  },
  {
    label: 'CPCB system and procedure for emission compliance of DG sets (CPCB II limits)',
    href: 'https://cpcb.nic.in/uploads/Standerds/Generator-Set/divisionsofheadoffice/Sys_Prod_for_Emiss_Comp_of_DGSets.pdf',
  },
  { label: 'Commission for Air Quality Management directions', href: 'https://caqm.nic.in/' },
];

const ARTICLE_LD = {
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: 'CPCB IV+ emission norms for diesel generator sets',
  about: 'CPCB IV+ emission limits for genset engines up to 800 kW in India',
  author: { '@type': 'Organization', name: 'Green Boy India Private Limited' },
  publisher: { '@type': 'Organization', name: 'Green Boy India Private Limited' },
  dateModified: '2026-10-09',
  mainEntityOfPage: 'https://www.greenboy.co.in/cpcb-iv-plus',
};

export default function CpcbGuide() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(ARTICLE_LD) }}
      />
      <section id="cpcb-iv-plus" className="scroll-mt-24 px-6 md:px-16 lg:px-20 py-20">
        <p className="text-sm text-ink/80 mb-6">{'▪ The limits'}</p>
        <h2 className="font-instrument italic text-5xl md:text-6xl leading-[0.92] tracking-[-2px] max-w-[18ch]">
          Emission limits for genset CI engines up to 800 kW
        </h2>
        <p className="mt-5 max-w-3xl text-sm md:text-base text-ink/75 font-light leading-relaxed">
          Values in g/kWh on the constant-speed or variable-speed test cycle, after deterioration
          and adjustment factors. Smoke is limited to 0.7 m⁻¹ at every load point. HC is total
          hydrocarbons for diesel engines.
        </p>
        <div className="mt-10 overflow-x-auto liquid-glass rounded-[1.25rem]">
          <table className="w-full min-w-[720px] text-left text-sm">
            <caption className="sr-only">CPCB IV+ emission limits by engine power</caption>
            <thead>
              <tr className="border-b border-ink/10 text-[11px] uppercase tracking-[0.14em] text-ink/60">
                <th scope="col" className="px-5 py-4">
                  Power, kW
                </th>
                <th scope="col" className="px-5 py-4">
                  NOx
                </th>
                <th scope="col" className="px-5 py-4">
                  HC
                </th>
                <th scope="col" className="px-5 py-4">
                  NOx + HC
                </th>
                <th scope="col" className="px-5 py-4">
                  CO
                </th>
                <th scope="col" className="px-5 py-4">
                  PM
                </th>
                <th scope="col" className="px-5 py-4">
                  Typical control technology
                </th>
              </tr>
            </thead>
            <tbody>
              {LIMITS.map((r) => (
                <tr key={r.band} className="border-b border-ink/5 last:border-0">
                  <th scope="row" className="px-5 py-4 font-mono font-medium text-ink">
                    {r.band}
                  </th>
                  <td className="px-5 py-4 font-mono">{r.nox}</td>
                  <td className="px-5 py-4 font-mono">{r.hc}</td>
                  <td className="px-5 py-4 font-mono">{r.noxhc}</td>
                  <td className="px-5 py-4 font-mono">{r.co}</td>
                  <td className="px-5 py-4 font-mono">{r.pm}</td>
                  <td className="px-5 py-4 text-ink/80">{r.tech}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-ink/55">
          Technology column is general engineering guidance, not part of the notification. The
          right package depends on the engine-out emissions and duty cycle.
        </p>
      </section>

      <section className="px-6 md:px-16 lg:px-20 py-20">
        <p className="text-sm text-ink/80 mb-6">{'▪ How far the limits moved'}</p>
        <h2 className="font-instrument italic text-5xl md:text-6xl leading-[0.92] tracking-[-2px] max-w-[18ch]">
          A 200 kW genset must now emit up to 90 % less
        </h2>
        <p className="mt-5 max-w-3xl text-sm md:text-base text-ink/75 font-light leading-relaxed">
          CPCB II limits for 75 to 800 kW engines (GSR 771(E), from 1 July 2014) compared with CPCB
          IV+ limits for 56 to 560 kW engines (GSR 804(E), from 1 July 2023). Carbon monoxide stays
          at 3.5 g/kWh in both.
        </p>
        <EmissionDrop />
      </section>

      <section className="px-6 md:px-16 lg:px-20 py-20">
        <p className="text-sm text-ink/80 mb-6">{'▪ What it means'}</p>
        <h2 className="font-instrument italic text-5xl md:text-6xl leading-[0.92] tracking-[-2px] max-w-[18ch]">
          Above 56 kW, CPCB IV+ means SCR and DPF
        </h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            {
              h: 'Up to 56 kW',
              p: 'A combined NOx + HC limit of 4.7 g/kWh and, from 19 kW, a PM limit of 0.03 g/kWh. A DOC + DPF handles particulates; where NOx margin is tight, our urea-less Urea-Free SCR avoids an AUS 32 tank on small sets.',
              l: '/products',
            },
            {
              h: '56 to 560 kW',
              p: 'NOx falls to 0.40 g/kWh and PM to 0.02 g/kWh. In practice that needs urea SCR with an ammonia-slip catalyst plus a wall-flow DPF, as in the Urea SCR platform with closed-loop dosing.',
              l: '/products',
            },
            {
              h: '560 to 800 kW',
              p: 'NOx 0.67 g/kWh and PM 0.03 g/kWh. Large SCR volumes, careful mixing and thermal management keep conversion high on low-load standby duty.',
              l: '/contact#services',
            },
          ].map((c) => (
            <div key={c.h} className="liquid-glass rounded-[1.25rem] p-6">
              <p className="font-instrument italic text-3xl leading-none text-brand">{c.h}</p>
              <p className="mt-4 text-sm text-ink/80 font-light leading-relaxed">{c.p}</p>
              <Link href={c.l} className="mt-4 inline-block text-sm text-brand hover:underline">
                Learn more →
              </Link>
            </div>
          ))}
        </div>
      </section>

      <section className="px-6 md:px-16 lg:px-20 py-20">
        <p className="text-sm text-ink/80 mb-6">{'▪ Compliance path'}</p>
        <h2 className="font-instrument italic text-5xl md:text-6xl leading-[0.92] tracking-[-2px] max-w-[18ch]">
          New sets, installed sets and local rules
        </h2>
        <ol className="mt-10 grid gap-5 md:grid-cols-2">
          {STEPS.map((s, i) => (
            <li key={s.t} className="liquid-glass rounded-[1.25rem] p-6">
              <p className="font-mono text-xs text-ink/55">0{i + 1}</p>
              <p className="mt-2 font-instrument italic text-3xl leading-none">{s.t}</p>
              <p className="mt-3 text-sm text-ink/80 font-light leading-relaxed">{s.b}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="px-6 md:px-16 lg:px-20 pb-24">
        <div className="liquid-glass rounded-[1.25rem] p-6 md:p-8">
          <p className="text-[11px] uppercase tracking-[0.14em] text-ink/55">Sources</p>
          <ul className="mt-3 space-y-2 text-sm">
            {SOURCES.map((s) => (
              <li key={s.href}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-ink/80 underline-offset-2 hover:text-brand hover:underline"
                >
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-ink/55">
            This page summarises public notifications for general guidance and is not legal advice.
            Confirm requirements for your site with the certifying agency or your pollution control
            board.
          </p>
        </div>
      </section>
    </>
  );
}
