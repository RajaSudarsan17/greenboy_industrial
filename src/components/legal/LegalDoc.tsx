import type { ReactNode } from 'react';
import CineShell from '@/components/cinematic/CineShell';
import PageHero from '@/components/cinematic/PageHero';

export type LegalSection = {
  title: string;
  paragraphs?: ReactNode[];
  items?: ReactNode[];
  after?: ReactNode[];
  table?: { head: string[]; rows: string[][] };
};

interface LegalDocProps {
  updated: string;
  title: string;
  description: string;
  sections: LegalSection[];
}

export default function LegalDoc({ updated, title, description, sections }: LegalDocProps) {
  return (
    <CineShell>
      <PageHero
        eyebrow={`Last updated ${updated}`}
        badge="Legal"
        title={title}
        description={description}
      />
      <section className="px-6 md:px-16 lg:px-20 py-20">
        <div className="mx-auto max-w-3xl flex flex-col gap-10">
          {sections.map((s) => (
            <div key={s.title}>
              <h2 className="font-instrument italic text-3xl md:text-4xl tracking-[-1px]">
                {s.title}
              </h2>
              {s.paragraphs?.map((p, i) => (
                <p
                  key={i}
                  className="mt-3 text-sm md:text-base text-ink/80 font-light leading-relaxed"
                >
                  {p}
                </p>
              ))}
              {s.items && (
                <ul className="mt-3 list-disc pl-5 space-y-1.5 text-sm md:text-base text-ink/80 font-light leading-relaxed">
                  {s.items.map((it, i) => (
                    <li key={i}>{it}</li>
                  ))}
                </ul>
              )}
              {s.after?.map((p, i) => (
                <p
                  key={i}
                  className="mt-3 text-sm md:text-base text-ink/80 font-light leading-relaxed"
                >
                  {p}
                </p>
              ))}
              {s.table && (
                <div className="mt-4 overflow-x-auto rounded-xl border border-ink/12">
                  <table className="w-full min-w-[34rem] text-left text-sm">
                    <thead className="bg-ink/[0.04] text-ink">
                      <tr>
                        {s.table.head.map((h) => (
                          <th key={h} scope="col" className="px-4 py-3 font-semibold">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="text-ink/80 font-light">
                      {s.table.rows.map((r) => (
                        <tr key={r[0]} className="border-t border-ink/10 align-top">
                          {r.map((c, i) => (
                            <td
                              key={i}
                              className={i === 0 ? 'px-4 py-3 font-mono text-[13px]' : 'px-4 py-3'}
                            >
                              {c}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </CineShell>
  );
}
