'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Magnet from '@/components/cinematic/Magnet';
import { scrollToY } from '@/components/cinematic/SmoothScroll';
import { DEFAULT_PAGE, PAGE_CHAPTERS, type Chapter } from './chapters';
import { DATASHEETS_EVENT, openDatasheets } from './hud-events';
import { GRADE_TARGETS, setGrade } from './gradeLive';
import { openDock, toggleDockMenu } from '@/components/contact/dock-events';
import {
  DEFAULT_STOPS,
  GRADE_STOPS,
  ZONE_RGB,
  ZONE_RGB_LIGHT,
  gradeAt,
} from './grade';

const DatasheetDrawer = dynamic(() => import('./DatasheetDrawer'), { ssr: false });

const pad = (n: number) => String(n).padStart(2, '0');

function anchorTop(target: string, at = 0) {
  if (target === 'top') return 0;
  const el = document.getElementById(target);
  if (!el) return Number.POSITIVE_INFINITY;
  const top = el.getBoundingClientRect().top + window.scrollY;
  return at ? top + Math.max(0, el.offsetHeight - window.innerHeight) * at : top;
}

function chapterTop(c: Chapter) {
  return anchorTop(c.target, c.at);
}

export default function EngineeringHud() {
  const pathname = usePathname();
  const page = PAGE_CHAPTERS[pathname] ?? DEFAULT_PAGE;
  const { chapters } = page;
  const [active, setActive] = useState(0);
  const [listOpen, setListOpen] = useState(false);
  const [drawer, setDrawer] = useState<{ open: boolean; id?: string } | null>(null);
  const fills = useRef<(HTMLSpanElement | null)[]>([]);
  const noxRef = useRef<HTMLSpanElement>(null);
  const pmRef = useRef<HTMLSpanElement>(null);
  const egtRef = useRef<HTMLSpanElement>(null);
  const inRef = useRef<HTMLSpanElement>(null);
  const cleanRef = useRef<HTMLSpanElement>(null);
  const readyRef = useRef(false);
  const dockRef = useRef<HTMLDivElement>(null);

  const syncHash = useCallback(
    (idx: number) => {
      const c = chapters[idx];
      if (!c) return;
      const url =
        idx === 0 && c.target === 'top'
          ? window.location.pathname + window.location.search
          : `#${c.hash}`;
      const current = window.location.hash;
      if ((url.startsWith('#') ? url : '') === current) return;
      window.history.replaceState(window.history.state, '', url);
    },
    [chapters]
  );

  const jump = useCallback(
    (idx: number) => {
      const c = chapters[idx];
      if (!c) return;
      const top = chapterTop(c);
      if (!Number.isFinite(top)) return;
      scrollToY(Math.max(0, idx === 0 ? top : top - 72), 0.8);
      readyRef.current = true;
      syncHash(idx);
      setListOpen(false);
    },
    [chapters, syncHash]
  );

  useEffect(() => {
    let raf = 0;
    let current = -1;
    readyRef.current = false;
    let gradeKey = '';
    const gradeStops = GRADE_STOPS[pathname] ?? DEFAULT_STOPS;
    const readyTimer = window.setTimeout(() => (readyRef.current = true), 1200);

    let stopTops: { y: number; zone: (typeof gradeStops)[number][1] }[] = [];
    let tops: number[] = [];
    let max = 1;
    let vh = window.innerHeight;
    let measured = false;
    let lastGrade = 0;
    let gradeTimer = 0;
    const paintGrade = () => {
      if (!gradeKey) return;
      setGrade(gradeKey);
      document
        .querySelectorAll<HTMLElement>(GRADE_TARGETS)
        .forEach((el) => el.style.setProperty('--grade-rgb', gradeKey));
    };
    const measure = () => {
      vh = window.innerHeight;
      max = Math.max(1, document.documentElement.scrollHeight - vh);
      stopTops = gradeStops
        .map(([target, zone, at]) => ({ y: anchorTop(target, at), zone }))
        .filter((s) => Number.isFinite(s.y));
      tops = chapters.map(chapterTop);
      measured = true;
    };
    const put = (el: HTMLElement | null, s: string) => {
      if (el && el.textContent !== s) el.textContent = s;
    };
    let lastText = 0;
    let textTimer = 0;
    let idle = '';
    const fillsDone: string[] = [];
    const paintText = (y: number) => {
      lastText = performance.now();
      const p = Math.min(1, Math.max(0, y / max));
      const eased = 1 - (1 - p) * (1 - p);
      put(noxRef.current, (95 * eased).toFixed(1));
      put(pmRef.current, (99 * eased).toFixed(1));
      put(egtRef.current, String(Math.round(180 + 240 * p)));
      put(inRef.current, String(Math.round(100 * (1 - eased))));
      put(cleanRef.current, String(Math.round(100 * eased)));
    };
    const update = () => {
      raf = 0;
      if (!measured) measure();
      const y = window.scrollY;
      window.clearTimeout(textTimer);
      if (performance.now() - lastText > 100) paintText(y);
      else textTimer = window.setTimeout(() => paintText(window.scrollY), 110);
      const nextIdle = y < 160 ? 'true' : 'false';
      if (nextIdle !== idle) {
        idle = nextIdle;
        dockRef.current?.setAttribute('data-idle', idle);
      }
      const stops = stopTops;
      const table =
        document.documentElement.dataset.theme === 'light' ? ZONE_RGB_LIGHT : ZONE_RGB;
      const key = gradeAt(stops, y + vh * 0.5, vh * 0.6, table)
        .map((v) => Math.min(255, Math.round(v / 10) * 10))
        .join(' ');
      if (key !== gradeKey) {
        const now = performance.now();
        window.clearTimeout(gradeTimer);
        const apply = () => {
          gradeKey = key;
          lastGrade = performance.now();
          paintGrade();
        };
        if (now - lastGrade > 140) apply();
        else gradeTimer = window.setTimeout(apply, 140);
      }
      if (!chapters.length) return;
      const probe = y + vh * 0.4;
      let idx = 0;
      tops.forEach((t, i) => {
        if (t <= probe) idx = i;
      });
      tops.forEach((t, i) => {
        const el = fills.current[i];
        if (!el) return;
        const next = i + 1 < tops.length ? tops[i + 1] : max + vh * 0.4;
        const f = Number.isFinite(t)
          ? Math.min(1, Math.max(0, (probe - t) / Math.max(1, next - t)))
          : 0;
        const tf = `scaleX(${f.toFixed(3)})`;
        if (fillsDone[i] !== tf) {
          fillsDone[i] = tf;
          el.style.transform = tf;
        }
      });
      if (idx !== current) {
        current = idx;
        setActive(idx);
        if (readyRef.current) syncHash(idx);
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    const landing = window.location.hash.slice(1);
    const match = chapters.findIndex((c) => c.hash === landing && c.target !== landing);
    const landTimer = match >= 0 ? window.setTimeout(() => jump(match), 450) : 0;

    let measureTimer = 0;
    const remeasure = () => {
      window.clearTimeout(measureTimer);
      measureTimer = window.setTimeout(() => {
        measure();
        paintGrade();
        onScroll();
      }, 120);
    };
    const ro = new ResizeObserver(remeasure);
    ro.observe(document.body);
    const settle = window.setTimeout(remeasure, 2500);
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', remeasure);
    window.addEventListener('load', remeasure);
    return () => {
      ro.disconnect();
      window.clearTimeout(measureTimer);
      window.clearTimeout(settle);
      window.clearTimeout(gradeTimer);
      window.clearTimeout(textTimer);
      window.removeEventListener('load', remeasure);
      window.removeEventListener('resize', remeasure);
      cancelAnimationFrame(raf);
      window.clearTimeout(readyTimer);
      window.clearTimeout(landTimer);
      window.removeEventListener('scroll', onScroll);
    };
  }, [chapters, jump, syncHash, pathname]);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const id = (e as CustomEvent<{ productId?: string }>).detail?.productId;
      setDrawer({ open: true, id });
    };
    window.addEventListener(DATASHEETS_EVENT, onOpen);
    return () => window.removeEventListener(DATASHEETS_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!listOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setListOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [listOpen]);

  const label = chapters[active]?.label ?? page.title;
  const engageInPage = page.engage.startsWith('#');

  return (
    <>
      <div aria-hidden="true" className="mx-lens" />
      <div
        aria-hidden="true"
        className="mx-hud pointer-events-none fixed inset-0 z-[35] hidden lg:block"
      >
        <span className="mx-hud-corner mx-hud-tl" />
        <span className="mx-hud-corner mx-hud-tr" />
        <span className="mx-hud-corner mx-hud-bl" />
        <span className="mx-hud-corner mx-hud-br" />
        <p className="mx-hud-stage">
          <span className="text-brand">SYS.{pad(active + 1)}</span>
          <span className="text-ink/35"> · </span>
          <span>{label}</span>
        </p>
        <p className="mx-hud-telemetry">
          <span className="text-ink/40">GREEN BOY · </span>CPCB IV+ · BS-VI
        </p>
      </div>

      <div ref={dockRef} className="mx-hud-dock" data-idle="true">
        {chapters.length > 1 && listOpen && (
          <nav aria-label="Page chapters" className="mx-hud-list mx-hud-mobile liquid-glass">
            {chapters.map((c, i) => (
              <button
                key={c.hash}
                type="button"
                onClick={() => jump(i)}
                aria-current={i === active ? 'true' : undefined}
                className={i === active ? 'is-active' : ''}
              >
                <span className="text-ink/40">{pad(i + 1)}</span> {c.label}
              </button>
            ))}
          </nav>
        )}

        {chapters.length > 1 && (
          <nav aria-label="Page chapters" className="mx-hud-chapters mx-hud-desktop liquid-glass">
            <p className="mx-hud-chapter-label" aria-hidden="true">
              <span className="text-brand">{pad(active + 1)}</span>
              <span className="text-ink/35"> / {pad(chapters.length)} </span>
              {label}
            </p>
            <div className="flex items-center gap-1.5">
              {chapters.map((c, i) => (
                <button
                  key={c.hash}
                  type="button"
                  onClick={() => jump(i)}
                  aria-label={`Jump to ${c.label}`}
                  aria-current={i === active ? 'true' : undefined}
                  data-cursor-label="Jump"
                  className="mx-hud-seg"
                >
                  <span className="mx-hud-track">
                    <span
                      ref={(el) => {
                        fills.current[i] = el;
                      }}
                      className="mx-hud-fill"
                    />
                  </span>
                </button>
              ))}
            </div>
          </nav>
        )}

        <p className="mx-dock-tele" aria-hidden="true">
          Exhaust <span ref={inRef} className="text-thermal">100</span>%
          <span className="text-ink/35"> → </span>
          Clean <span ref={cleanRef} className="text-compliant">0</span>%
        </p>

        <div className="mx-hud-actions">
          {chapters.length > 1 && (
            <button
              type="button"
              onClick={() => setListOpen((v) => !v)}
              aria-expanded={listOpen}
              className="mx-hud-btn mx-hud-mobile liquid-glass"
            >
              <span className="text-brand">{pad(active + 1)}</span>/{pad(chapters.length)}
            </button>
          )}
          <button
            type="button"
            onClick={() => openDatasheets()}
            aria-haspopup="dialog"
            aria-label="Technical datasheets"
            data-cursor-label="Open specs"
            className="mx-hud-btn liquid-glass"
          >
            <span className="mx-hud-short">Specs</span>
            <span className="mx-hud-long">Datasheets</span>
          </button>
          <button
            type="button"
            onClick={() => openDock('chat')}
            aria-label="Open the Green Boy assistant"
            data-cursor-label="Ask"
            className="mx-hud-btn mx-dock-only liquid-glass"
          >
            <span className="mx-dock-dot" aria-hidden="true" />
            Assistant
          </button>
          <button
            type="button"
            onClick={toggleDockMenu}
            aria-label="Contact options"
            aria-controls="mx-dock-menu"
            className="mx-hud-btn mx-dock-only liquid-glass"
          >
            Contact
          </button>
          <Magnet strength={0.25} reach={15} className="hidden lg:inline-flex">
            {engageInPage ? (
              <button
                type="button"
                onClick={() => {
                  const idx = chapters.findIndex((c) => `#${c.target}` === page.engage);
                  if (idx >= 0) jump(idx);
                  else
                    document
                      .getElementById(page.engage.slice(1))
                      ?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="mx-hud-btn mx-hud-engage"
              >
                Engage engineering
              </button>
            ) : (
              <Link href={page.engage} className="mx-hud-btn mx-hud-engage">
                Engage engineering
              </Link>
            )}
          </Magnet>
        </div>
      </div>

      {drawer && (
        <DatasheetDrawer
          open={drawer.open}
          initialId={drawer.id}
          onClose={() => setDrawer((d) => (d ? { ...d, open: false } : d))}
        />
      )}
    </>
  );
}
