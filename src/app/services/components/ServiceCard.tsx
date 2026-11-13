'use client';

import { motion, useReducedMotion } from 'motion/react';
import Icon from '@/components/ui/AppIcon';
import TiltCard from '@/components/ui/TiltCard';

interface ServiceCardProps {
  icon: string;
  title: string;
  description: string;
  features: string[];
  slaTime: string;
  onInquire: () => void;
  index?: number;
}

const SCALE = 12;

export default function ServiceCard({
  icon,
  title,
  description,
  features,
  slaTime,
  onInquire,
  index = 0,
}: ServiceCardProps) {
  const reduce = useReducedMotion();
  const [lo, hi] = (slaTime.match(/\d+/g) ?? ['0', '0']).map(Number);
  return (
    <TiltCard index={index} className="liquid-glass rounded-[1.4rem] p-6 md:p-7 flex flex-col">
      <div className="flex items-start gap-4">
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand/12">
          <Icon name={icon as any} size={24} className="text-brand" />
        </div>
        <div className="min-w-0">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-ink/50">
            Service {String(index + 1).padStart(2, '0')}
          </p>
          <h3 className="mt-1 font-instrument text-2xl leading-tight text-ink">{title}</h3>
        </div>
      </div>
      <p className="mt-4 text-sm leading-relaxed text-ink/75">{description}</p>

      <ul className="mt-5 grid gap-2.5">
        {features.map((feature) => (
          <li key={feature} className="flex items-start gap-2.5 text-sm text-ink/85">
            <span aria-hidden="true" className="mt-[7px] h-1.5 w-1.5 shrink-0 bg-brand" />
            {feature}
          </li>
        ))}
      </ul>

      <div className="mt-6 border-t border-ink/10 pt-5">
        <div className="flex items-center justify-between font-mono text-[10.5px] uppercase tracking-[0.14em] text-ink/55">
          <span className="flex items-center gap-2">
            <Icon name="ClockIcon" size={14} />
            SLA
          </span>
          <span className="text-ink">{slaTime}</span>
        </div>
        <div className="mx-meter mt-2" aria-label={`Typical lead time ${slaTime}`}>
          <motion.span
            initial={reduce ? false : { scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1, delay: 0.25 + index * 0.06 }}
            style={{
              left: `${(lo / SCALE) * 100}%`,
              right: `${100 - (hi / SCALE) * 100}%`,
              background: 'linear-gradient(90deg, rgb(var(--dosing-rgb)), rgb(var(--brand-rgb)))',
            }}
          />
        </div>
        <div className="mt-1 flex justify-between font-mono text-[10px] text-ink/40">
          <span>0</span>
          <span>6 wk</span>
          <span>12 wk</span>
        </div>
        <button
          type="button"
          onClick={onInquire}
          className="mt-5 w-full rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-canvas transition-opacity hover:opacity-85"
        >
          Request service
        </button>
      </div>
    </TiltCard>
  );
}
