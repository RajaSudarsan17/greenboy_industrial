import type { Metadata } from 'next';
import Link from 'next/link';
import LegalDoc, { type LegalSection } from '@/components/legal/LegalDoc';
import { COMPANY } from '@/components/cinematic/data';

export const metadata: Metadata = {
  alternates: { canonical: '/terms' },
  title: 'Terms of Use — Green Boy India',
  description: 'Terms that apply to the use of the Green Boy India website and its content.',
};

const SECTIONS: LegalSection[] = [
  {
    title: 'About these terms',
    paragraphs: [
      `This website is operated by ${COMPANY.name}, CIN ${COMPANY.cin}, ${COMPANY.address}. By using the site you agree to these terms. If you do not agree, please do not use it.`,
    ],
  },
  {
    title: 'Using the website',
    paragraphs: ['You agree to use the site lawfully and not to:'],
    items: [
      'attempt to gain unauthorised access to the site, its servers or its data, or probe or test its security;',
      'send automated requests that burden the site, scrape it in bulk, or interfere with how it works;',
      'upload or transmit malicious code, or use the forms to send spam, false enquiries or unlawful content;',
      'copy, extract or reverse-engineer the 3D models, simulations or software on the site.',
    ],
    after: ['We may block access that we reasonably believe breaches these terms.'],
  },
  {
    title: 'Automated assistant',
    paragraphs: [
      'Gus is an automated assistant that gives general product information. Its replies are not formal engineering certification, system sizing guarantees, quotations or binding warranties, and nothing it says creates a contract. Always confirm important details in writing with a Green Boy engineer.',
    ],
  },
  {
    title: 'Information on this site',
    paragraphs: [
      'Product descriptions, specifications, performance figures and 3D models are provided for general information. Final specifications, compliance scope and performance are confirmed in a written proposal for each application.',
    ],
  },
  {
    title: 'Emission and performance figures',
    paragraphs: [
      'Conversion, filtration and compliance figures shown on this site are typical or design values. Real results depend on the engine, fuel quality, duty cycle, installation, maintenance and the test method used. Nothing on this site is a certificate of compliance, and it is not legal or regulatory advice. Compliance with a standard for your engine is confirmed only by the tests and documents agreed in your order.',
    ],
  },
  {
    title: 'Quotations and orders',
    paragraphs: [
      'Nothing on this site, including prices, ratings and availability statements, is an offer capable of acceptance. Submitting an enquiry or request for quote does not create a contract. A contract is formed only when we accept your written purchase order, on the terms stated in our quotation or order confirmation.',
    ],
  },
  {
    title: '3D models and imagery',
    paragraphs: [
      'Interactive 3D models and rendered images are representative illustrations built from published specifications. Proportions and details are indicative and may differ from delivered hardware.',
    ],
  },
  {
    title: 'Documents and datasheets',
    paragraphs: [
      'Datasheets, certificates and other documents shared with you are for evaluation of Green Boy products only. They may not be republished or altered without written permission.',
    ],
  },
  {
    title: 'Copyright, trademarks and intellectual property',
    paragraphs: [
      'Copyright in the text, diagrams, drawings, datasheets, imagery, software, 3D models and assistant content on this site belongs to Green Boy India Private Limited or its licensors, and Green Boy and its logos and product names are our trademarks or trade names. Third-party names and logos belong to their respective owners and appear only to identify them. No right to use any of them is granted except as these terms allow.',
    ],
  },
  {
    title: 'No scraping, copying or reverse engineering',
    paragraphs: [
      "You may not copy, republish, scrape, harvest or mine the site, its datasheets, diagrams, brand assets or the assistant's knowledge base, whether by hand or by automated tools, and you may not reverse engineer, decompile or extract the 3D models, simulations or code. Content may be used for personal, internal evaluation of Green Boy products only.",
    ],
  },
  {
    title: 'Export control and sanctions',
    paragraphs: [
      'All OEM enquiries, technical datasheets, software and products are subject to applicable Indian and international export control and sanctions laws. We do not offer them to sanctioned persons or entities or to restricted jurisdictions, and we may decline or cancel any enquiry or order where we believe these laws would be breached.',
    ],
  },
  {
    title: 'Third-party content and links',
    paragraphs: [
      'The site may show content from, or link to, services we do not control, such as Google Maps, WhatsApp and our technology partners. We are not responsible for their content or practices, and their own terms apply when you use them.',
    ],
  },
  {
    title: 'Availability and changes',
    paragraphs: [
      'We aim to keep the site available and accurate, but we may change, suspend or withdraw any part of it, or show a maintenance page, at any time without notice.',
    ],
  },
  {
    title: 'Disclaimer and limitation of liability',
    paragraphs: [
      'This website and all information on it are provided "AS IS" and "AS AVAILABLE". To the fullest extent permitted by law, Green Boy excludes all warranties, express or implied, that are not set out in a written agreement with you, including accuracy, fitness for a particular purpose and uninterrupted availability.',
      'To the fullest extent permitted by law, Green Boy is not liable for any indirect, incidental, special or consequential loss, loss of profit or data, or for decisions made solely on the basis of website content without a confirmed written proposal. Our total liability arising from your use of this website is limited to the amount, if any, that you paid to Green Boy for access to it. Nothing in these terms limits liability that cannot lawfully be limited.',
    ],
  },
  {
    title: 'Privacy and cookies',
    paragraphs: [
      <>
        How we handle personal information is explained in our{' '}
        <Link href="/privacy" className="underline underline-offset-2 hover:text-brand">
          Privacy Policy
        </Link>{' '}
        and{' '}
        <Link href="/cookies" className="underline underline-offset-2 hover:text-brand">
          Cookie Policy
        </Link>
        .
      </>,
    ],
  },
  {
    title: 'Changes to these terms',
    paragraphs: [
      'We may update these terms from time to time. The date of the latest update is shown at the top of this page, and continued use of the site after a change means you accept the updated terms.',
    ],
  },
  {
    title: 'Governing law',
    paragraphs: [
      `These terms are governed by the laws of India. The courts at ${COMPANY.jurisdiction} have exclusive jurisdiction over any dispute arising from them. If any part of these terms is found unenforceable, the rest continues to apply. Questions: ${COMPANY.email}.`,
    ],
  },
];

export default function TermsPage() {
  return (
    <LegalDoc
      updated="October 2026"
      title="Terms of Use"
      description="The ground rules for using this website, its documents and its 3D content."
      sections={SECTIONS}
    />
  );
}
