'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';

const ROWS = [
  { label: 'NOx + HC', before: 4.0, after: 0.59, note: '0.40 NOx + 0.19 HC' },
  { label: 'Particulate matter', before: 0.2, after: 0.02, note: '' },
];

function Count({ to, go, digits }: { to: number; go: boolean; digits: number }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!go) return;
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 1400);
      setV(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [go, to]);
  return <>{v.toFixed(digits)}</>;
}

export default function EmissionDrop() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.4 });
  const reduce = useReducedMotion();
  const go = seen || !!reduce;

  return (
    <div ref={ref} className="mt-10 grid gap-5 md:grid-cols-2">
      {ROWS.map((r, i) => {
        const cut = Math.round((1 - r.after / r.before) * 100);
        return (
          <div key={r.label} className="liquid-glass rounded-[1.25rem] p-6 md:p-7">
            <div className="flex items-start justify-between gap-4">
              <p className="text-[11px] uppercase tracking-[0.16em] text-ink/60">{r.label}</p>
              <span className="rounded-full bg-brand/15 px-3 py-1 text-xs font-semibold text-brand">
                −<Count to={cut} go={go} digits={0} />%
              </span>
            </div>
            {[
              { name: 'CPCB II (2014)', val: r.before, tone: 'bg-ink/25', w: 1 },
              { name: 'CPCB IV+ (2023)', val: r.after, tone: 'bg-brand', w: r.after / r.before },
            ].map((b, j) => (
              <div key={b.name} className="mt-5">
                <div className="flex items-baseline justify-between text-sm">
                  <span className="text-ink/75">{b.name}</span>
                  <span className="font-mono text-ink">
                    <Count to={b.val} go={go} digits={2} /> g/kWh
                  </span>
                </div>
                <div className="mt-2 h-2.5 rounded-full bg-ink/10 overflow-hidden">
                  <motion.div
                    className={`h-full origin-left rounded-full ${b.tone}`}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: go ? Math.max(0.02, b.w) : 0 }}
                    transition={{
                      duration: 1.2,
                      delay: 0.15 * (i * 2 + j),
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  />
                </div>
              </div>
            ))}
            {r.note && <p className="mt-3 text-xs text-ink/55">CPCB IV+ value is {r.note}.</p>}
          </div>
        );
      })}
    </div>
  );
}
