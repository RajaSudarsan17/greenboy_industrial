import type { ReactNode } from 'react';
import '@/styles/cinematic.css';
import '@/styles/contact.css';
import '@/styles/editorial.css';
import '@/styles/light.css';
import { cineFontVars } from './fonts';
import CustomCursor from './CustomCursor';
import CineNav from './CineNav';
import CineFooter from './CineFooter';
import ScrollReveal from './ScrollReveal';
import CardSpotlight from './CardSpotlight';
import ScrollProgress from './ScrollProgress';
import SmoothScroll from './SmoothScroll';
import DockLoader from '@/components/contact/DockLoader';
import CookieNoticeLoader from '@/components/common/CookieNoticeLoader';
import AssetWarmup from './AssetWarmup';
import EngineeringHud from '@/components/hud/EngineeringHud';
import EyebrowDecode from '@/components/scroll/EyebrowDecode';

export default function CineShell({
  children,
  splash,
  reveal = true,
}: {
  children: ReactNode;
  splash?: ReactNode;
  reveal?: boolean;
}) {
  return (
    <div className={`cine ${cineFontVars}`}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[1000] focus:rounded-full focus:bg-primary focus:px-5 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:shadow-lg"
      >
        Skip to content
      </a>
      {splash}
      <SmoothScroll />
      <ScrollProgress />
      <CustomCursor />
      <CineNav />
      <EngineeringHud />
      <EyebrowDecode />
      <CardSpotlight />
      <AssetWarmup />
      {reveal && <ScrollReveal />}
      <main id="main" tabIndex={-1} className="font-barlow outline-none">
        {children}
      </main>
      <CineFooter />
      <DockLoader />
      <CookieNoticeLoader />
    </div>
  );
}
