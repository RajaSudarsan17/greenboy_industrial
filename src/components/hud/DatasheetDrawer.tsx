'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { PRODUCTS, type Product } from '@/app/products/productData';
import { COMPANY, LOGO } from '@/components/cinematic/data';
import { cineFontVars } from '@/components/cinematic/fonts';

const ALL = 'All';

const specOf = (p: Product, key: RegExp) => p.specifications.find((s) => key.test(s.label))?.value;

function SpecSheet({ product }: { product: Product }) {
  const date = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  return (
    <article className="mx-print-sheet">
      <header>
        <img src={LOGO} alt="" width={40} height={40} />
        <div>
          <p className="mx-print-kicker">Technical datasheet · {product.category}</p>
          <h1>{product.name}</h1>
        </div>
        <p className="mx-print-date">Rev. {date}</p>
      </header>
      <p className="mx-print-lede">{product.description}</p>
      <table>
        <tbody>
          <tr>
            <th scope="row">Category</th>
            <td>{product.category}</td>
          </tr>
          <tr>
            <th scope="row">Power range</th>
            <td>{product.power}</td>
          </tr>
          <tr>
            <th scope="row">Emission norm</th>
            <td>{product.emissionNorm}</td>
          </tr>
          <tr>
            <th scope="row">Certifications</th>
            <td>{product.certifications.join(' · ')}</td>
          </tr>
          {product.specifications.map((s) => (
            <tr key={s.label}>
              <th scope="row">{s.label}</th>
              <td>{s.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mx-print-grid">
        {product.technicalDetails.map((d) => (
          <section key={d.section}>
            <h2>{d.section}</h2>
            <dl>
              {d.items.map((it) => (
                <div key={it.label}>
                  <dt>{it.label}</dt>
                  <dd>{it.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
      <footer>
        <p>
          {COMPANY.name} · {COMPANY.address}
        </p>
        <p>{COMPANY.email} · www.greenboy.co.in</p>
        <p>
          Specifications are for reference only and subject to change without prior notice. Final
          OEM/project specifications must be confirmed in writing by an authorized company engineer.
        </p>
      </footer>
    </article>
  );
}

export default function DatasheetDrawer({
  open,
  initialId,
  onClose,
}: {
  open: boolean;
  initialId?: string;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(ALL);
  const [printing, setPrinting] = useState<Product | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const categories = useMemo(
    () => [ALL, ...Array.from(new Set(PRODUCTS.map((p) => p.category)))],
    []
  );

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PRODUCTS.filter(
      (p) =>
        (category === ALL || p.category === category) &&
        (!q ||
          `${p.id} ${p.name} ${p.category} ${p.power} ${p.certifications.join(' ')}`
            .toLowerCase()
            .includes(q))
    );
  }, [query, category]);

  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    const prevFocus = document.activeElement as HTMLElement | null;
    html.style.overflow = 'hidden';
    closeRef.current?.focus();
    if (initialId) document.getElementById(`ds-${initialId}`)?.scrollIntoView({ block: 'center' });
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      html.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
      prevFocus?.focus?.();
    };
  }, [open, initialId, onClose]);

  useEffect(() => {
    if (!printing) return;
    const done = () => setPrinting(null);
    window.addEventListener('afterprint', done);
    const t = window.setTimeout(() => window.print(), 250);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('afterprint', done);
    };
  }, [printing]);

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            key="ds"
            className="fixed inset-0 z-[200]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <button
              type="button"
              aria-label="Close datasheets"
              tabIndex={-1}
              onClick={onClose}
              className="absolute inset-0 bg-[#040a02]/70 backdrop-blur-[2px]"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="ds-title"
              className="mx-ds-panel"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="mx-ds-head">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.2em] text-brand uppercase">
                    Quick spec · {PRODUCTS.length} systems
                  </p>
                  <h2
                    id="ds-title"
                    className="font-instrument italic text-3xl md:text-4xl leading-none mt-2"
                  >
                    Technical datasheets
                  </h2>
                </div>
                <button
                  ref={closeRef}
                  type="button"
                  onClick={onClose}
                  className="mx-hud-btn liquid-glass"
                >
                  Close
                </button>
              </div>

              <div className="mx-ds-filters">
                <label className="sr-only" htmlFor="ds-search">
                  Search systems
                </label>
                <input
                  id="ds-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search GB-GS500, 500 kVA, CPCB IV+…"
                  className="mx-ds-search"
                />
                <div
                  className="flex flex-wrap gap-1.5"
                  role="group"
                  aria-label="Filter by category"
                >
                  {categories.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCategory(c)}
                      aria-pressed={category === c}
                      className="mx-ds-chip"
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mx-ds-body overflow-auto">
                <table className="mx-ds-table">
                  <caption className="sr-only">Green Boy system comparison</caption>
                  <thead>
                    <tr>
                      <th scope="col">System</th>
                      <th scope="col">Power</th>
                      <th scope="col">Norm</th>
                      <th scope="col">Headline</th>
                      <th scope="col">Window</th>
                      <th scope="col">
                        <span className="sr-only">Spec sheet</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((p) => (
                      <tr
                        key={p.id}
                        id={`ds-${p.id}`}
                        data-focus={p.id === initialId ? 'true' : undefined}
                      >
                        <th scope="row">
                          <span className="block font-medium text-ink">{p.name}</span>
                          <span className="block text-[11px] text-ink/50">{p.category}</span>
                        </th>
                        <td data-label="Power" className="font-mono">
                          {p.power}
                        </td>
                        <td data-label="Norm" className="font-mono">
                          {p.certifications.join(' · ')}
                        </td>
                        <td data-label="Headline">
                          <span className="text-ink/50">{p.specifications[0]?.label}</span>
                          <span className="block font-mono text-compliant">
                            {p.specifications[0]?.value}
                          </span>
                        </td>
                        <td data-label="Window" className="font-mono">
                          {specOf(p, /window|temp/i) ?? '—'}
                        </td>
                        <td className="mx-ds-action">
                          <button
                            type="button"
                            onClick={() => setPrinting(p)}
                            data-cursor-label="Download spec"
                            className="mx-ds-print"
                            aria-label={`Print or save ${p.name} spec sheet as PDF`}
                          >
                            Spec PDF
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {rows.length === 0 && (
                  <p className="px-2 py-10 text-center text-sm text-ink/60">
                    No system matches that search.
                  </p>
                )}
              </div>
              <p className="mx-ds-legal">
                Specifications are for reference only and subject to change without prior notice.
                Final OEM/project specifications must be confirmed in writing by an authorized
                company engineer.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {printing &&
        createPortal(
          <div className={`mx-print-root ${cineFontVars}`}>
            <SpecSheet product={printing} />
          </div>,
          document.body
        )}
    </>
  );
}
