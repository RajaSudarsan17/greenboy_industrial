'use client';

import { useEffect, useState } from 'react';

const ZONE = 'Asia/Kolkata';

function plantState(now: Date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: ZONE,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  const day = get('weekday');
  const h = Number(get('hour'));
  const m = Number(get('minute'));
  const mins = h * 60 + m;
  const open =
    day === 'Sun' ? false : day === 'Sat' ? mins >= 540 && mins < 840 : mins >= 540 && mins < 1080;
  return { clock: `${get('hour')}:${get('minute')}:${get('second')}`, day, open };
}

export default function PlantTelemetry() {
  const [state, setState] = useState<ReturnType<typeof plantState> | null>(null);
  useEffect(() => {
    const tick = () => setState(plantState(new Date()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);
  const rows: [string, string][] = [
    ['Location', '12.97° N · 79.94° E'],
    ['Zone', 'SIPCOT Phase II'],
    ['Test cell', 'Engine dyno'],
    ['Quality', 'ISO 9001:2015'],
  ];
  return (
    <div className="liquid-glass rounded-[1.25rem] p-6">
      <div className="flex items-center justify-between gap-4">
        <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink/55">
          Sriperumbudur plant
        </span>
        <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em]">
          <span
            aria-hidden="true"
            className={`h-2 w-2 rounded-full ${state?.open ? 'bg-compliant animate-pulse' : 'bg-ink/30'}`}
          />
          <span className={state?.open ? 'text-compliant' : 'text-ink/60'}>
            {state ? (state.open ? 'Office open' : 'Office closed') : '—'}
          </span>
        </span>
      </div>
      <p className="mt-4 font-mono text-4xl font-medium tabular-nums text-ink">
        {state?.clock ?? '--:--:--'}
        <span className="ml-2 text-sm text-ink/55">IST</span>
      </p>
      <dl className="mt-5 grid grid-cols-2 gap-3">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt className="text-[10.5px] uppercase tracking-[0.14em] text-ink/50">{k}</dt>
            <dd className="mt-0.5 font-mono text-xs text-ink/90">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
