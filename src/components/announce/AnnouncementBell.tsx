'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BellIcon, CloseIcon } from '@/components/cinematic/icons';
import { ANNOUNCEMENTS, formatDate, type AnnouncementTag } from '@/lib/announcements';

const READ_KEY = 'mx-read-announcements';
const FILTERS: ('All' | AnnouncementTag)[] = ['All', 'Product', 'Compliance', 'Service', 'Company'];

const loadRead = (): Set<string> => {
  try {
    return new Set(JSON.parse(localStorage.getItem(READ_KEY) || '[]'));
  } catch {
    return new Set();
  }
};
const saveRead = (s: Set<string>) => {
  try {
    localStorage.setItem(READ_KEY, JSON.stringify([...s]));
  } catch {}
};

export default function AnnouncementBell() {
  const [open, setOpen] = useState(false);
  const [read, setRead] = useState<Set<string>>(() => new Set(ANNOUNCEMENTS.map((a) => a.id)));
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All');
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => setRead(loadRead()), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  const unread = ANNOUNCEMENTS.filter((a) => !read.has(a.id)).length;
  const list = useMemo(
    () => ANNOUNCEMENTS.filter((a) => filter === 'All' || a.tag === filter),
    [filter]
  );

  const markRead = (ids: string[]) =>
    setRead((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.add(id));
      saveRead(next);
      return next;
    });

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="mx-announce"
        aria-label={unread ? `Announcements, ${unread} unread` : 'Announcements'}
        className="liquid-glass relative h-12 w-12 rounded-full flex items-center justify-center text-ink"
      >
        <BellIcon className={`h-5 w-5 ${unread ? 'mx-bell-ring' : ''}`} />
        {unread > 0 && <span className="mx-badge">{unread}</span>}
      </button>

      <div
        id="mx-announce"
        role="dialog"
        aria-label="Announcements"
        aria-hidden={!open}
        data-open={open || undefined}
        className="mx-announce font-barlow"
      >
        <header className="flex items-center justify-between gap-2 px-4 pt-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-brand">What&apos;s new</p>
            <h2 className="font-instrument text-2xl italic leading-tight text-ink">
              Announcements
            </h2>
          </div>
          <div className="flex items-center gap-1">
            {unread > 0 && (
              <button
                type="button"
                className="mx-chip !py-1 text-[12px]"
                onClick={() => markRead(ANNOUNCEMENTS.map((a) => a.id))}
                tabIndex={open ? 0 : -1}
              >
                Mark all read
              </button>
            )}
            <button
              type="button"
              className="mx-icon-btn"
              onClick={() => setOpen(false)}
              aria-label="Close announcements"
              tabIndex={open ? 0 : -1}
            >
              <CloseIcon className="h-5 w-5" />
            </button>
          </div>
        </header>

        <div className="flex gap-1.5 overflow-x-auto px-4 py-3" role="group" aria-label="Filter">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              className="mx-chip !py-1 text-[12px] whitespace-nowrap"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              tabIndex={open ? 0 : -1}
            >
              {f}
            </button>
          ))}
        </div>

        <ul className="mx-announce-list">
          {list.map((a) => {
            const isNew = !read.has(a.id);
            return (
              <li key={a.id} className={`mx-announce-item ${isNew ? 'is-new' : ''}`}>
                <div className="flex items-center gap-2 text-[11px]">
                  <span className={`mx-tag tag-${a.tag.toLowerCase()}`}>{a.tag}</span>
                  <time dateTime={a.date} className="text-ink/55">
                    {formatDate(a.date)}
                  </time>
                  {isNew && <span className="ml-auto text-brand font-semibold">NEW</span>}
                </div>
                <p className="mt-1.5 text-[15px] font-semibold leading-snug text-ink">{a.title}</p>
                <p className="mt-1 text-[13px] leading-relaxed text-ink/70">{a.body}</p>
                {a.href && (
                  <Link
                    href={a.href}
                    className="mt-2 inline-block text-[13px] text-brand hover:underline underline-offset-2"
                    onClick={() => {
                      markRead([a.id]);
                      setOpen(false);
                    }}
                    tabIndex={open ? 0 : -1}
                  >
                    {a.cta ?? 'Learn more'} →
                  </Link>
                )}
              </li>
            );
          })}
          {list.length === 0 && (
            <li className="px-4 py-8 text-center text-sm text-ink/60">Nothing here yet.</li>
          )}
        </ul>
      </div>
    </div>
  );
}
