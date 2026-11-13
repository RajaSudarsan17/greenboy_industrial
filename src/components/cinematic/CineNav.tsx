'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import ThemeToggle from './ThemeToggle';
import Magnet from './Magnet';
import AnnouncementBell from '@/components/announce/AnnouncementBell';
import { ArrowUpRight } from './icons';
import { COMPANY, LOGO, MENU_GROUPS, NAV_LINKS } from './data';

let appWarmed = false;

function warmApp() {
  if (appWarmed) return;
  appWarmed = true;
  for (const rel of ['preconnect', 'dns-prefetch']) {
    const link = document.createElement('link');
    link.rel = rel;
    link.href = 'https://app.greenboy.co.in';
    document.head.appendChild(link);
  }
}

export default function CineNav() {
  const [open, setOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const pathname = usePathname();
  const scrimRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scrim = scrimRef.current;
    if (!scrim) return;
    let raf = 0;
    const sync = () => {
      raf = 0;
      scrim.toggleAttribute('data-top', window.scrollY < 24);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(sync);
    };
    sync();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.documentElement.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <>
      <div ref={scrimRef} aria-hidden="true" className="mx-nav-scrim" data-top="" />
      <nav className="fixed top-4 left-0 right-0 z-50 flex items-center justify-between px-5 sm:px-8 lg:px-16">
        <Link
          href="/"
          aria-label="Green Boy India home"
          className="liquid-glass h-12 w-12 rounded-full flex items-center justify-center"
        >
          <img src={LOGO} alt="" className="h-9 w-9 object-contain" />
        </Link>

        <div className="liquid-glass rounded-full px-1.5 py-1.5 hidden lg:flex items-center">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={`relative whitespace-nowrap px-2.5 xl:px-3 py-2 text-sm font-medium text-ink/90 font-barlow hover:text-ink transition-colors ${'wideOnly' in link && link.wideOnly ? 'hidden xl:block' : ''}`}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active"
                    className="absolute inset-0 -z-0 rounded-full bg-ink/10"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  />
                )}
                <span className="relative">{link.label}</span>
              </Link>
            );
          })}
          <Magnet strength={0.2} reach={24} className="ml-1">
            <Link
              href="/contact"
              className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#6ed536] px-4 py-2 text-sm font-semibold text-[#071305] font-barlow hover:bg-[#76ca52] transition-colors"
            >
              {pathname === '/contact' ? 'Call Sales' : 'Request a Quote'}
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </Magnet>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="https://app.greenboy.co.in"
            onPointerEnter={warmApp}
            onFocus={warmApp}
            onTouchStart={warmApp}
            aria-label="Log in to the Green Boy business app"
            className="liquid-glass h-12 rounded-full px-3.5 sm:px-4 flex items-center justify-center gap-1.5 text-sm font-semibold text-ink/90 font-barlow hover:text-ink transition-colors"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
              <path d="M10 17l5-5-5-5" />
              <path d="M15 12H3" />
            </svg>
            <span className="hidden sm:inline">Login</span>
          </a>
          <AnnouncementBell />
          <ThemeToggle />
          <motion.button
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 400, damping: 22 }}
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="cine-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className={`cine-menu-btn liquid-glass h-12 w-12 rounded-full flex items-center justify-center ${open ? 'is-open' : ''}`}
          >
            <span className="bars" aria-hidden="true">
              <i />
              <i />
            </span>
          </motion.button>
        </div>
      </nav>

      <div id="cine-menu" className={`cine-menu ${open ? 'is-open' : ''}`} aria-hidden={!open}>
        <nav aria-label="Site" className="flex flex-col items-center gap-0.5 text-center pt-16">
          <AnimatePresence>
            {open &&
              MENU_GROUPS.map((group, i) => {
                const active = group.href
                  ? pathname === group.href
                  : !!group.items?.some((it) => pathname === it.href.split(/[?#]/)[0]);
                const expanded = openGroup === group.label;
                const rowClass = `group relative inline-flex items-baseline gap-3 py-1 font-instrument italic text-[clamp(22px,2.4vw,30px)] leading-[1.25] tracking-[-0.5px] transition-[opacity,color] duration-300 hover:opacity-100 focus-visible:opacity-100 ${
                  active || expanded ? 'opacity-100 text-brand' : 'opacity-75 hover:text-brand'
                }`;
                const label = (
                  <>
                    <span
                      aria-hidden="true"
                      className="font-barlow not-italic text-[11px] tracking-[0.2em] text-ink/75 tabular-nums"
                    >
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="inline-block transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-2">
                      {group.label}
                    </span>
                  </>
                );
                return (
                  <motion.div
                    key={group.label}
                    initial={{ opacity: 0, y: 28, filter: 'blur(8px)' }}
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    exit={{ opacity: 0, y: -12, transition: { duration: 0.15 } }}
                    transition={{
                      delay: 0.12 + i * 0.05,
                      duration: 0.5,
                      ease: [0.22, 0.61, 0.36, 1],
                    }}
                    className="flex flex-col items-center"
                  >
                    {group.href ? (
                      <Link
                        href={group.href}
                        onClick={() => setOpen(false)}
                        aria-current={active ? 'page' : undefined}
                        className={rowClass}
                      >
                        {label}
                        <ArrowUpRight
                          aria-hidden="true"
                          className="h-5 w-5 self-center -translate-x-2 opacity-0 transition-[opacity,transform] duration-500 group-hover:translate-x-0 group-hover:opacity-100"
                        />
                      </Link>
                    ) : (
                      <button
                        type="button"
                        aria-expanded={expanded}
                        aria-controls={`menu-${i}`}
                        onClick={() => setOpenGroup(expanded ? null : group.label)}
                        className={rowClass}
                      >
                        {label}
                        <span
                          aria-hidden="true"
                          className={`self-center font-barlow not-italic text-base transition-transform duration-300 ${expanded ? 'rotate-45' : ''}`}
                        >
                          +
                        </span>
                      </button>
                    )}
                    <AnimatePresence initial={false}>
                      {expanded && group.items && (
                        <motion.ul
                          id={`menu-${i}`}
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden flex flex-wrap justify-center gap-2 max-w-[34rem] pb-2"
                        >
                          {group.items.map((it) => (
                            <li key={it.href}>
                              <Link
                                href={it.href}
                                onClick={() => setOpen(false)}
                                aria-current={pathname === it.href ? 'page' : undefined}
                                className={`liquid-glass inline-flex rounded-full px-4 py-1.5 font-barlow text-sm transition-colors ${
                                  pathname === it.href
                                    ? 'text-brand'
                                    : 'text-ink/80 hover:text-brand'
                                }`}
                              >
                                {it.label}
                              </Link>
                            </li>
                          ))}
                        </motion.ul>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
          </AnimatePresence>
        </nav>
        <div className="absolute left-6 right-6 bottom-6 flex flex-col sm:flex-row sm:justify-between gap-2 text-[12.5px] leading-[1.7] text-ink/55 font-barlow">
          <span className="max-w-[46ch]">{COMPANY.address}</span>
          <span>{COMPANY.email}</span>
        </div>
      </div>
    </>
  );
}
