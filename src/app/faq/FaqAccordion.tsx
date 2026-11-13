'use client';

import { useState } from 'react';
import { motion } from 'motion/react';

export type FaqItem = { q: string; a: string; cat: string };

const CATS = ['All', 'Product', 'Compliance', 'Service', 'Company'];

export default function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [cat, setCat] = useState('All');
  const [open, setOpen] = useState<string | null>(null);
  const shown = items.filter((f) => cat === 'All' || f.cat === cat);
  return (
    <>
      <div
        role="group"
        aria-label="Filter questions"
        className="mx-auto mb-6 flex max-w-3xl flex-wrap gap-2"
      >
        {CATS.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={cat === c}
            onClick={() => setCat(c)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              cat === c ? 'bg-ink text-canvas' : 'liquid-glass text-ink/80 hover:text-ink'
            }`}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="mx-auto flex max-w-3xl flex-col gap-3">
        {shown.map((f, i) => {
          const isOpen = open === f.q;
          const id = `faq-${i}-${cat}`;
          return (
            <motion.div
              key={f.q}
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: i * 0.03 }}
              className="liquid-glass rounded-[1.1rem]"
            >
              <h3>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={id}
                  onClick={() => setOpen(isOpen ? null : f.q)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-base text-ink md:text-lg"
                >
                  <span className="flex items-baseline gap-3">
                    <span className="font-mono text-[11px] text-ink/45">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    {f.q}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`shrink-0 text-2xl leading-none text-brand transition-transform duration-300 ${isOpen ? 'rotate-45' : ''}`}
                  >
                    +
                  </span>
                </button>
              </h3>
              <div id={id} role="region" className="mx-accordion" data-open={isOpen || undefined}>
                <div>
                  <p className="px-5 pb-5 text-sm leading-relaxed text-ink/80 md:text-base">
                    {f.a}
                  </p>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </>
  );
}
