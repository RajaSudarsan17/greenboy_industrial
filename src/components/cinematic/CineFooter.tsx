import Link from 'next/link';
import CookieSettingsButton from '@/components/common/CookieSettingsButton';
import { COMPANY, LOGO, MENU_GROUPS } from './data';

const SECTIONS = (() => {
  const grouped = MENU_GROUPS.filter((g) => g.items).map((g) => ({
    title: g.label,
    items: [...(g.items ?? [])],
  }));
  const solo = MENU_GROUPS.filter((g) => g.href && g.label !== 'Home').map((g) => ({
    label: g.label,
    href: g.href as string,
  }));
  const fitment = grouped.find((g) => g.title === 'Fitment');
  if (fitment) fitment.items.push(...solo);
  const company = grouped.find((g) => g.title === 'Company');
  if (company) company.items.unshift({ label: 'Home', href: '/' });
  return grouped;
})();

export default function CineFooter() {
  return (
    <footer className="relative border-t border-ink/10 bg-canvas px-6 md:px-16 lg:px-20 pt-16 pb-36 md:pb-32 font-barlow">
      <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-[1fr_2.4fr_1fr]">
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <img src={LOGO} alt="Green Boy India logo" className="h-12 w-12 object-contain" />
            <span className="font-instrument italic text-3xl tracking-[-1px]">
              Green Boy India
            </span>
          </div>
          <p className="max-w-[40ch] text-sm font-light leading-relaxed text-ink/70">
            Diesel engines, generator sets and hybrid power systems for CPCB IV+, designed and built
            in Chennai, Tamil Nadu.
          </p>
        </div>
        <nav aria-label="Explore the site">
          <p className="mb-5 text-xs uppercase tracking-[0.22em] text-ink/60">Explore</p>
          <div className="grid grid-cols-2 gap-x-8 gap-y-8 lg:grid-cols-3">
            {SECTIONS.map((s) => (
              <div key={s.title}>
                <p className="mb-2 border-b border-ink/10 pb-2 text-[13px] font-semibold text-ink">
                  {s.title}
                </p>
                <ul>
                  {s.items.map((l) => (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        className="group/link relative inline-flex min-h-[44px] whitespace-nowrap items-center rounded-sm text-[15px] text-ink/80 transition-colors duration-200 hover:text-brand focus-visible:text-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand motion-reduce:transition-none md:min-h-[36px]"
                      >
                        {l.label}
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-0 bottom-[7px] h-px origin-left scale-x-0 bg-brand transition-transform duration-300 ease-out group-hover/link:scale-x-100 group-focus-visible/link:scale-x-100 motion-reduce:transition-none md:bottom-[4px]"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </nav>
        <div className="text-sm text-ink/80 leading-relaxed">
          <p className="mb-4 text-xs uppercase tracking-[0.22em] text-ink/60">Plant</p>
          <p className="max-w-[36ch] text-ink/70">{COMPANY.address}</p>
          <p className="mt-3">
            <a href={`mailto:${COMPANY.email}`} className="hover:text-brand transition-colors">
              {COMPANY.email}
            </a>
          </p>
        </div>
      </div>
      <div className="mt-14 flex flex-col sm:flex-row justify-between gap-2 text-xs text-ink/60">
        <p>
          &copy; {new Date().getFullYear()} {COMPANY.name}. All rights reserved.
        </p>
        <p className="flex flex-wrap gap-x-4 gap-y-1">
          <Link href="/privacy" className="hover:text-brand transition-colors">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-brand transition-colors">
            Terms
          </Link>
          <Link href="/cookies" className="hover:text-brand transition-colors">
            Cookies
          </Link>
          <Link href="/disclaimer" className="hover:text-brand transition-colors">
            Disclaimer
          </Link>
          <CookieSettingsButton className="hover:text-brand transition-colors" />
        </p>
      </div>
    </footer>
  );
}
