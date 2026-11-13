import type { Metadata } from 'next';
import CineShell from '@/components/cinematic/CineShell';
import ScrollStatement from '@/components/cinematic/ScrollStatement';
import GbHero from './cine/GbHero';
import ProductLines from './cine/ProductLines';
import PlantStrip from './cine/PlantStrip';
import ComplianceCTA from './cine/ComplianceCTA';
import ApplicationMatcher from '@/components/acts/ApplicationMatcher';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
  title: 'Green Boy India | CPCB IV+ Diesel Engines & Gensets, Chennai',
  description:
    'Green Boy India builds CPCB IV+ diesel engines and generator sets, with hybrid power systems and live monitoring. Built near Chennai.',
};

export default function Homepage() {
  return (
    <CineShell reveal={false}>
      <GbHero />
      <ProductLines />
      <ScrollStatement
        eyebrow="▪ Engineering standard"
        text="Every engine and genset we build is sized to its duty cycle, proven on our dynamometer and traceable to the day it ships."
      />
      <PlantStrip />
      <ComplianceCTA />
      <ApplicationMatcher />
    </CineShell>
  );
}
