import Link from 'next/link';
import { ANNOUNCEMENTS, formatDate } from '@/lib/announcements';

export default function Announcements({ compact = false }: { compact?: boolean }) {
  const pinned = ANNOUNCEMENTS.find((a) => a.pinned) ?? ANNOUNCEMENTS[0];
  const rest = ANNOUNCEMENTS.filter((a) => a !== pinned).slice(0, compact ? 2 : 4);
  return (
    <section
      id={compact ? undefined : 'announcements'}
      aria-labelledby={compact ? undefined : 'announcements-title'}
      aria-label={compact ? "What's new at Green Boy" : undefined}
      className={`relative px-6 md:px-16 lg:px-20 font-barlow scroll-mt-24 ${compact ? 'py-0' : 'py-20'}`}
    >
      <p className="text-sm text-ink/80 mb-4">{'▪ Announcements'}</p>
      <h2
        id={compact ? undefined : 'announcements-title'}
        className="font-instrument text-4xl md:text-[clamp(2.4rem,4.4vw,4rem)] leading-[0.95] text-ink"
      >
        What&apos;s <em>new</em> at Green Boy
      </h2>

      <div className={`grid gap-5 lg:grid-cols-[1.15fr_1fr] ${compact ? 'mt-6' : 'mt-10'}`}>
        <article className="mx-news-pinned liquid-glass rounded-[1.5rem] p-7 md:p-9 flex flex-col">
          <div className="flex items-center gap-2 text-xs">
            <span className={`mx-tag tag-${pinned.tag.toLowerCase()}`}>{pinned.tag}</span>
            <span className="mx-tag tag-pinned">Pinned</span>
            <time dateTime={pinned.date} className="text-ink/60">
              {formatDate(pinned.date)}
            </time>
          </div>
          <h3 className="mt-5 font-instrument italic text-3xl md:text-4xl leading-tight text-ink">
            {pinned.title}
          </h3>
          <p className="mt-3 mb-8 text-ink/75 leading-relaxed max-w-xl">{pinned.body}</p>
          {pinned.href && (
            <Link href={pinned.href} className="mx-btn mx-btn-brand mt-auto self-start">
              {pinned.cta ?? 'Learn more'} →
            </Link>
          )}
        </article>

        <ul className="grid gap-3">
          {rest.map((a) => (
            <li key={a.id}>
              <Link
                href={a.href ?? '#announcements'}
                className="mx-news-row liquid-glass rounded-[1.1rem] p-5 flex gap-4 items-start"
              >
                <time
                  dateTime={a.date}
                  className="shrink-0 w-14 text-center font-instrument italic text-ink/80 leading-none"
                >
                  <span className="block text-3xl">{a.date.slice(8, 10)}</span>
                  <span className="block mt-1 text-[11px] not-italic font-barlow uppercase tracking-[0.14em] text-ink/55">
                    {formatDate(a.date).split(' ')[1]}
                  </span>
                </time>
                <span className="min-w-0">
                  <span className={`mx-tag tag-${a.tag.toLowerCase()} text-[11px]`}>{a.tag}</span>
                  <span className="mt-1.5 block font-semibold text-ink leading-snug">
                    {a.title}
                  </span>
                  <span className="mt-1 block text-sm text-ink/65 line-clamp-2">{a.body}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
