'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { CONSENT_OPEN_EVENT, saveConsent, useConsent } from '@/lib/consent';

export default function CookieNotice() {
  const consent = useConsent();
  const [ready, setReady] = useState(false);
  const [forced, setForced] = useState(false);
  const firstButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), 800);
    const open = () => {
      setReady(true);
      setForced(true);
    };
    window.addEventListener(CONSENT_OPEN_EVENT, open);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener(CONSENT_OPEN_EVENT, open);
    };
  }, []);

  const visible = ready && (forced || consent === null);

  useEffect(() => {
    if (visible && forced) firstButton.current?.focus();
  }, [visible, forced]);

  if (!visible) return null;

  const choose = (maps: boolean) => {
    saveConsent(maps);
    setForced(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="mx-cookie-title"
      aria-describedby="mx-cookie-body"
      className={`font-barlow fixed left-4 right-4 bottom-[5.5rem] z-[90] rounded-2xl border border-ink/12 bg-canvas p-4 text-ink shadow-[0_18px_50px_-18px_rgb(var(--ink-rgb)/0.45)] sm:right-auto sm:max-w-sm`}
    >
      <h2 id="mx-cookie-title" className="font-barlow text-sm font-semibold">
        Your privacy choices
      </h2>
      <p id="mx-cookie-body" className="mt-1.5 text-[13px] leading-relaxed text-ink/80">
        This site sets no tracking or advertising cookies. It keeps a few preferences on your device
        so it works as you left it. Our location maps are provided by Google, which may set its own
        cookies, so they load only if you allow it.{' '}
        <Link href="/cookies" className="underline underline-offset-2 hover:text-brand">
          Cookie policy
        </Link>
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          ref={firstButton}
          type="button"
          onClick={() => choose(true)}
          className="rounded-full bg-ink px-4 py-2 text-[13px] font-semibold text-canvas transition-opacity hover:opacity-85"
        >
          Allow maps
        </button>
        <button
          type="button"
          onClick={() => choose(false)}
          className="rounded-full border border-ink/25 px-4 py-2 text-[13px] font-semibold transition-colors hover:border-ink/50"
        >
          Essential only
        </button>
      </div>
    </div>
  );
}
