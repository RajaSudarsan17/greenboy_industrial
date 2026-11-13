'use client';

import React, { useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import Link from 'next/link';
import AppImage from '@/components/ui/AppImage';
import Icon from '@/components/ui/AppIcon';
import DecodeText from '@/components/scroll/DecodeText';
import { productPath } from '../seo';

interface ProductCardProps {
  product: {
    id: string;
    name: string;
    category: string;
    image: string;
    alt: string;
    power: string;
    emissionNorm: string;
    certifications: string[];
    description: string;
    specifications: {
      label: string;
      value: string;
    }[];
  };
  onCompare: (id: string) => void;
  onViewDetails: (id: string) => void;
  isComparing: boolean;
  index?: number;
}

const MODEL_FOR: Record<string, { key: string; exact: boolean }> = {
  'gb-dg750': { key: 'marine', exact: true },
  'gb-dg1000': { key: 'marine', exact: true },
  'gb-gs500': { key: 'canopy', exact: true },
  'gb-gs1250': { key: 'canopy', exact: true },
  'gb-hybrid': { key: 'open', exact: false },
};

const WINDOW_MAX = 700;

function windowOf(specs: { label: string; value: string }[]) {
  const spec = specs.find((s) => /operating window|regeneration/i.test(s.label));
  const nums = spec?.value.match(/\d+/g)?.map(Number);
  if (!spec || !nums || nums.length < 2 || !spec.value.includes('°C')) return null;
  return { label: spec.label, lo: nums[0], hi: nums[1] };
}

const ProductCard = ({
  product,
  onCompare,
  onViewDetails,
  isComparing,
  index = 0,
}: ProductCardProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const win = windowOf(product.specifications);
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || reduce || e.pointerType !== 'mouse') return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(900px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 9).toFixed(2)}deg) translateZ(6px)`;
  };
  const onLeave = () => {
    if (ref.current) ref.current.style.transform = '';
  };
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 40, rotateX: 10 }}
      whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.7, delay: (index % 3) * 0.09, ease: [0.22, 0.61, 0.36, 1] }}
      style={{ transformPerspective: 1000 }}
    >
      <div
        ref={ref}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        className="mx-tilt liquid-glass rounded-[1.25rem] overflow-hidden h-full flex flex-col"
      >
        <div className="relative h-56 overflow-hidden bg-canvas">
          <AppImage src={product.image} alt={product.alt} className="w-full h-full object-cover" />
          <div className="absolute top-3 right-3 flex gap-2">
            <span className="px-3 py-1 bg-canvas/80 text-ink text-[11px] font-mono rounded-full backdrop-blur-sm">
              {product.emissionNorm}
            </span>
          </div>
        </div>

        <div className="p-5 flex flex-1 flex-col">
          <div className="flex items-start justify-between mb-3">
            <div>
              <span className="text-[11px] font-semibold text-ink/55 uppercase tracking-[0.2em]">
                {product.category}
              </span>
              <h3 className="font-instrument text-xl text-ink leading-tight mt-1.5">
                <Link href={productPath(product.id)} className="hover:text-brand">
                  {product.name}
                </Link>
              </h3>
            </div>
            <button
              onClick={() => onCompare(product.id)}
              className={`p-2 rounded-md transition-colors duration-300 ${
                isComparing
                  ? 'bg-brand text-canvas'
                  : 'bg-ink/5 text-ink/60 hover:bg-brand/10 hover:text-brand'
              }`}
              aria-label={isComparing ? 'Remove from comparison' : 'Add to comparison'}
            >
              <Icon name="ScaleIcon" size={20} />
            </button>
          </div>

          <p className="text-sm text-ink/70 mb-4 line-clamp-2 leading-relaxed">
            {product.description}
          </p>

          <dl className="mb-4 divide-y divide-ink/10 border-y border-ink/10 text-sm">
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 py-2">
              <dt className="whitespace-nowrap text-ink/60">Engine power</dt>
              <dd className="text-right font-mono text-[13px] leading-snug text-ink">
                <DecodeText text={product.power} />
              </dd>
            </div>
            {product.specifications
              .filter((spec) => !win || spec.label !== win.label)
              .slice(0, 2)
              .map((spec, index) => (
                <div
                  key={index}
                  className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 py-2"
                >
                  <dt className="whitespace-nowrap text-[13px] text-ink/60">{spec.label}</dt>
                  <dd className="text-right font-mono text-[13px] leading-snug text-ink">
                    {spec.value}
                  </dd>
                </div>
              ))}
          </dl>

          {win && (
            <div className="mb-4" aria-label={`${win.label} ${win.lo} to ${win.hi} °C`}>
              <div className="flex justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-ink/50">
                <span>{win.label}</span>
                <span className="text-ink/80">
                  {win.lo}–{win.hi} °C
                </span>
              </div>
              <div className="mx-meter mt-1.5">
                <motion.span
                  initial={reduce ? false : { scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 1, delay: 0.2 + (index % 3) * 0.09 }}
                  style={{
                    left: `${(win.lo / WINDOW_MAX) * 100}%`,
                    right: `${100 - (win.hi / WINDOW_MAX) * 100}%`,
                    background:
                      'linear-gradient(90deg, rgb(var(--dosing-rgb)), rgb(var(--brand-rgb)), rgb(var(--thermal-rgb)))',
                  }}
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2 mb-4">
            {product.certifications.map((cert, index) => (
              <span
                key={index}
                className="px-2 py-1 bg-compliant/10 text-compliant text-[11px] font-mono rounded-full"
              >
                {cert}
              </span>
            ))}
          </div>

          <div className="mt-auto grid grid-cols-2 gap-2">
            <button
              onClick={() => onViewDetails(product.id)}
              className="col-span-2 w-full px-4 py-2.5 bg-ink text-canvas text-sm font-semibold rounded-full hover:bg-ink/85 transition-colors duration-300 flex items-center justify-center gap-2"
            >
              <span>View Technical Specs</span>
              <Icon name="ArrowRightIcon" size={16} />
            </button>
            {MODEL_FOR[product.id] && (
              <Link
                href={`/3d-explorer?model=${MODEL_FOR[product.id].key}`}
                aria-label={`${MODEL_FOR[product.id].exact ? 'View' : 'View the related system'} in 3D: ${product.name}`}
                className="w-full px-3 py-2 rounded-full border border-brand text-brand text-[13px] font-semibold flex items-center justify-center gap-1.5 transition-colors duration-200 hover:bg-brand hover:text-canvas active:scale-[0.98]"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Zm0 0v18M4 7.5l8 4.5 8-4.5" />
                </svg>
                <span>{MODEL_FOR[product.id].exact ? 'View in 3D' : 'View system in 3D'}</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default ProductCard;
