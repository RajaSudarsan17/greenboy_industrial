'use client';

import { useState, type ReactNode } from 'react';
import { motion, useMotionValueEvent, useTransform, type MotionValue } from 'motion/react';
import PinStage, { useStage } from '@/components/scroll/PinStage';
import StageBoundary from '@/components/scroll/StageBoundary';

type Item = { id: string; label: string; node: ReactNode };

function Card({
  index,
  count,
  progress,
  children,
}: {
  index: number;
  count: number;
  progress: MotionValue<number>;
  children: ReactNode;
}) {
  const slot = 1 / count;
  const a = index * slot;
  const b = a + slot * 0.35;
  const c = a + slot * 0.75;
  const d = a + slot;
  const last = index === count - 1;
  const z = useTransform(
    progress,
    last ? [a, b] : [a, b, c, d],
    last ? [-900, 0] : [-900, 0, 0, 380]
  );
  const opacity = useTransform(
    progress,
    last ? [a, a + slot * 0.25] : [a, a + slot * 0.25, c, d],
    last ? [0, 1] : [0, 1, 1, 0]
  );
  const rotateX = useTransform(progress, [a, b], [12, 0]);
  const events = useTransform(opacity, (v) => (v > 0.6 ? 'auto' : 'none'));
  return (
    <motion.div
      style={{ z, opacity, rotateX, pointerEvents: events }}
      className="absolute inset-0 grid place-items-center px-4 md:px-0"
    >
      {children}
    </motion.div>
  );
}

function Deck({ head, items, fallback }: { head: ReactNode; items: Item[]; fallback: ReactNode }) {
  const { progress, isStatic } = useStage();
  const [active, setActive] = useState(0);
  useMotionValueEvent(progress, 'change', (v) => {
    const i = Math.min(items.length - 1, Math.floor(v * items.length));
    setActive((p) => (p === i ? p : i));
  });
  if (isStatic) return <>{fallback}</>;
  return (
    <div className="flex h-full flex-col px-6 pt-32 pb-8 md:px-16 lg:px-20">
      {head}
      <div className="relative mt-6 flex flex-1 min-h-0 gap-8">
        <ol
          className="hidden lg:flex w-56 shrink-0 flex-col justify-center gap-3"
          aria-hidden="true"
        >
          {items.map((it, i) => (
            <li
              key={it.id}
              className={`flex items-center gap-3 text-sm transition-colors duration-300 ${
                i === active ? 'text-ink' : 'text-ink/35'
              }`}
            >
              <span
                className={`h-[7px] w-[7px] shrink-0 transition-colors ${i === active ? 'bg-brand' : 'bg-ink/20'}`}
              />
              <span className="font-mono text-[11px]">{String(i + 1).padStart(2, '0')}</span>
              {it.label}
            </li>
          ))}
        </ol>
        <div
          className="relative flex-1"
          style={{ perspective: 1200, transformStyle: 'preserve-3d' }}
        >
          {items.map((it, i) => (
            <Card key={it.id} index={i} count={items.length} progress={progress}>
              {it.node}
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function DepthDeck({
  id,
  label,
  head,
  items,
  fallback,
  span,
}: {
  id?: string;
  label: string;
  head: ReactNode;
  items: Item[];
  fallback: ReactNode;
  span?: number;
}) {
  return (
    <section id={id} data-no-reveal className="relative scroll-mt-24">
      <StageBoundary fallback={fallback}>
        <PinStage span={span ?? 100 + items.length * 75} scrub={0.8} mobile={false} label={label}>
          <Deck head={head} items={items} fallback={fallback} />
        </PinStage>
      </StageBoundary>
    </section>
  );
}
