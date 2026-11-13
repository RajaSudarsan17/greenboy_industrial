'use client';

import { useState, type CSSProperties } from 'react';
import { useConsent } from '@/lib/consent';

interface ConsentMapProps {
  title: string;
  src: string;
  href: string;
  className?: string;
  frameClassName?: string;
  frameStyle?: CSSProperties;
}

export default function ConsentMap({
  title,
  src,
  href,
  className = '',
  frameClassName = '',
  frameStyle,
}: ConsentMapProps) {
  const consent = useConsent();
  const [once, setOnce] = useState(false);

  if (consent?.maps || once) {
    return (
      <iframe
        title={title}
        src={src}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        className={frameClassName}
        style={frameStyle}
      />
    );
  }

  return (
    <div
      className={`flex h-full w-full flex-col items-center justify-center gap-3 bg-ink/[0.04] p-6 text-center ${className}`}
    >
      <p className="max-w-xs text-sm text-ink/80">
        This map is provided by Google. Loading it shares your IP address with Google and may set
        Google cookies.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setOnce(true)}
          className="rounded-full bg-ink px-4 py-2 text-[13px] font-semibold text-canvas transition-opacity hover:opacity-85"
        >
          Load map
        </button>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-full border border-ink/25 px-4 py-2 text-[13px] font-semibold transition-colors hover:border-ink/50"
        >
          Open in Google Maps
        </a>
      </div>
    </div>
  );
}
