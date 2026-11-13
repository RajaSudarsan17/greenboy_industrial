import type { Metadata } from 'next';
import Link from 'next/link';
import LegalDoc, { type LegalSection } from '@/components/legal/LegalDoc';
import { COMPANY } from '@/components/cinematic/data';

export const metadata: Metadata = {
  alternates: { canonical: '/privacy' },
  title: 'Privacy Policy — Green Boy India',
  description:
    'How Green Boy India collects, uses, shares and protects personal information submitted through this website, and the rights you have over it.',
};

const SECTIONS: LegalSection[] = [
  {
    title: 'Who we are',
    paragraphs: [
      `${COMPANY.name} ("Green Boy", "we", "us"), CIN ${COMPANY.cin}, ${COMPANY.address}. We decide why and how the personal information described here is used, which makes us the data fiduciary under India's Digital Personal Data Protection Act, 2023, and the controller under similar laws elsewhere.`,
    ],
  },
  {
    title: 'What we collect',
    items: [
      'Information you send us: when you use a contact, request-for-quote, call-back, service, consultation, document-request or newsletter form we receive what you enter, such as name, organisation, email, phone number, location and your message.',
      'Technical information: our hosting provider records standard server logs (IP address, browser type, pages requested, date and time) to run and protect the site, and we limit repeated form submissions from the same source to prevent abuse.',
      'Anonymous performance data: the site measures page speed and web-vitals through Vercel Speed Insights. This does not use cookies and is not used to identify you.',
      'Messages you send by email or WhatsApp, which are handled by those services under their own terms.',
    ],
    after: [
      'We do not collect payment card details, government identity numbers or sensitive personal data on this website, and we ask that you do not send them in a message.',
    ],
  },
  {
    title: 'Why we use it and our basis',
    items: [
      'To answer your enquiry, prepare quotations and proposals, share documents you request and arrange service. Basis: you gave us the information for this purpose.',
      'To send occasional product and compliance updates if you subscribe. Basis: your consent, which you can withdraw at any time.',
      'To keep the website secure, prevent misuse and meet legal and accounting obligations. Basis: uses permitted by law and our legal duties.',
    ],
    after: [
      'We do not sell or rent personal information, and we do not use it for automated decisions about you.',
    ],
  },
  {
    title: 'Cookies and similar technologies',
    paragraphs: [
      <>
        This site sets no advertising or tracking cookies. It stores a few preferences in your
        browser so it works as you left it, and loads Google Maps only if you allow it. The full
        list is in our{' '}
        <Link href="/cookies" className="underline underline-offset-2 hover:text-brand">
          Cookie Policy
        </Link>
        , where you can also change your choice at any time.
      </>,
    ],
  },
  {
    title: 'Who we share it with',
    paragraphs: [
      'We share personal information only with service providers who help us run the website and handle enquiries, and only as needed for that purpose:',
    ],
    items: [
      'our database and form-handling provider (Supabase), which stores form submissions;',
      'our hosting and delivery provider (Vercel), which serves the site and processes server logs and anonymous performance data;',
      'our email delivery provider, which sends enquiry notifications and documents you request;',
      'Google, only when you choose to load a map.',
    ],
    after: [
      'We may also disclose information where the law, a court or a government authority requires it.',
    ],
  },
  {
    title: 'Storage outside India',
    paragraphs: [
      'Some of these providers store or process data in other countries. Where that happens we rely on the safeguards the providers offer and on the transfers that applicable law permits.',
    ],
  },
  {
    title: 'How long we keep it',
    paragraphs: [
      'We keep enquiry records for as long as needed to respond, to follow up on any business relationship that results, and to meet legal, tax and accounting duties. When that purpose ends we delete or anonymise the information. Newsletter details are kept until you unsubscribe. You can ask us to delete your information sooner, and we will do so unless the law requires us to keep it.',
    ],
  },
  {
    title: 'How we protect it',
    paragraphs: [
      'The site is served only over HTTPS, form submissions go to a secured database with restricted access, and we apply security headers, input validation and rate limiting. No online service can promise absolute security. If a breach affects your personal information we will notify you and the authorities as the law requires.',
    ],
  },
  {
    title: 'Your rights',
    paragraphs: ['You may, at any time:'],
    items: [
      'ask for a summary of the personal information we hold about you and how it is used;',
      'ask us to correct, complete or update it;',
      'ask us to erase it;',
      'withdraw a consent you have given, for example to updates, without affecting what we did before;',
      'nominate another person to exercise these rights for you if you are unable to;',
      'make a complaint about how we handle your information.',
    ],
  },
  {
    title: 'Accounts for our business app',
    paragraphs: [
      'Employees and authorised partners who sign in to our business app at app.greenboy.co.in have an account with a name, username and role. We store passwords only as salted, one-way hashes and use a secure session cookie to keep you signed in. By signing in or holding an account you acknowledge that we process these details lawfully to authenticate you and keep the app secure. Signing out ends the session on our server and clears the cookie and the tab data kept for it.',
    ],
  },
  {
    title: 'Grievance Officer and data requests',
    paragraphs: [
      'Use the contact below to ask for access to, correction of, or erasure of your personal data, to withdraw a consent, to close a business-app account, or to make a complaint. The same contact handles requests about business-app accounts.',
    ],
    items: [
      `Role: ${COMPANY.grievance.role}`,
      ...(COMPANY.grievance.name ? [`Name: ${COMPANY.grievance.name}`] : []),
      `Email: ${COMPANY.grievance.email}`,
      `Address: ${COMPANY.name}, ${COMPANY.address}`,
      `Response time: we acknowledge requests within ${COMPANY.grievance.acknowledgeDays} days and aim to resolve them within ${COMPANY.grievance.resolveDays} days, or sooner where the law requires.`,
    ],
    after: [
      'If you are not satisfied with our response you may approach the Data Protection Board of India once it is constituted, or the data protection authority in your own country.',
    ],
  },
  {
    title: "Children's information",
    paragraphs: [
      'This website is for businesses and professionals and is not directed at children. We do not knowingly collect personal information from anyone under 18. If you believe a child has sent us information, tell us and we will delete it.',
    ],
  },
  {
    title: 'Changes to this policy',
    paragraphs: [
      'We will update this page when our practices change and show the date of the latest update at the top.',
    ],
  },
];

export default function PrivacyPage() {
  return (
    <LegalDoc
      updated="October 2026"
      title="Privacy Policy"
      description="What we collect through this website, why, who sees it, and how you stay in control of it."
      sections={SECTIONS}
    />
  );
}
