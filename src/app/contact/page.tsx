import type { Metadata } from 'next';
import CineShell from '@/components/cinematic/CineShell';
import JsonLd, { breadcrumb } from '@/components/seo/JsonLd';
import ContactCine from './cine/ContactCine';
import ServicesSection from '../services/ServicesSection';
import CompanyOverview from '../about/components/CompanyOverview';
import FaqSection from '../faq/FaqSection';

export const metadata: Metadata = {
  alternates: { canonical: '/contact' },
  title: 'Contact Green Boy | Engines & Gensets, Chennai, India',
  description:
    'Request a quotation for a diesel engine, genset or hybrid power system, or talk to us about OEM supply, service and export. Chennai, India.',
};

export default function ContactPage() {
  return (
    <CineShell>
      <JsonLd data={breadcrumb([{ name: 'Contact & company', path: '/contact' }])} />
      <div data-no-reveal>
        <ContactCine />
      </div>
      <ServicesSection />
      <div id="about" className="scroll-mt-24">
        <CompanyOverview />
      </div>
      <FaqSection />
    </CineShell>
  );
}
