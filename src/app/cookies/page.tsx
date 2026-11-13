import type { Metadata } from 'next';
import Link from 'next/link';
import CookieSettingsButton from '@/components/common/CookieSettingsButton';
import LegalDoc, { type LegalSection } from '@/components/legal/LegalDoc';

export const metadata: Metadata = {
  alternates: { canonical: '/cookies' },
  title: 'Cookie Policy — Green Boy India',
  description:
    'The exact cookies and browser storage used by the Green Boy India website and business app, why they are used and how long they last.',
};

const SECTIONS: LegalSection[] = [
  {
    title: 'What this means in short',
    paragraphs: [
      'This website sets no cookies at all, and no advertising, tracking or analytics items. It keeps a few small items in your browser storage so that it remembers your choices and works smoothly. The only optional third-party content is Google Maps, which loads only if you allow it.',
    ],
  },
  {
    title: 'Everything the website stores on your device',
    paragraphs: [
      'This is the complete list. Nothing here is sent to us or to anyone else. "Strictly necessary" items make the site work and do not need consent. "User-initiated functional" items are created only when you use the feature named, such as choosing a theme, muting the assistant, turning on voice or chatting.',
    ],
    table: {
      head: ['Name', 'Where', 'What it does', 'Type', 'Kept for'],
      rows: [
        [
          'mx-theme',
          'Local storage',
          'Remembers the light or dark theme you chose.',
          'User-initiated functional',
          'Until you clear site data',
        ],
        [
          'mx-consent',
          'Local storage',
          'Remembers your choice on the cookie notice.',
          'Strictly necessary',
          'Until you clear site data or change it',
        ],
        [
          'mx-read-announcements',
          'Local storage',
          'Remembers which announcements you have read.',
          'User-initiated functional',
          'Until you clear site data',
        ],
        [
          'mx-chat-sound',
          'Local storage',
          'Remembers that you muted the assistant sound and voice. It exists only while muted.',
          'User-initiated functional',
          'Until you unmute or clear site data',
        ],
        [
          'mx-chat-voice',
          'Local storage',
          'Remembers whether you turned on voice replies.',
          'User-initiated functional',
          'Until you clear site data',
        ],
        [
          'mx-chat',
          'Session storage',
          'Keeps your conversation with the assistant so a reload does not lose it.',
          'User-initiated functional',
          'Cleared on New chat or when the tab closes',
        ],
        [
          'mx-splash-seen',
          'Session storage',
          'Stops the welcome animation repeating within a visit.',
          'Strictly necessary',
          'Cleared when the tab closes',
        ],
        [
          'mx-bot-hint',
          'Session storage',
          'Stops the assistant hint reappearing within a visit.',
          'Strictly necessary',
          'Cleared when the tab closes',
        ],
        [
          'mx-sent-*',
          'Session storage',
          'Notes when you last sent a form, to prevent accidental duplicates and spam.',
          'Strictly necessary',
          'Cleared when the tab closes',
        ],
      ],
    },
  },
  {
    title: 'Business app (app.greenboy.co.in)',
    paragraphs: [
      'Staff and authorised partners who sign in to the business app get one cookie and some interface preferences. Signing out ends the session on our server, deletes the cookie, empties the tab storage and removes the saved preferences, except two "already seen" markers (mmw.tour.v1 and mmw.help.seen) that stop the welcome tour replaying at every sign-in.',
    ],
    table: {
      head: ['Name', 'Where', 'What it does', 'Type', 'Kept for'],
      rows: [
        [
          '__Host-mmw',
          'Cookie (HttpOnly, Secure, SameSite=Strict)',
          'Keeps you signed in. Only a hash of its value is stored on our server.',
          'Strictly necessary',
          'Until you sign out, after 1 hour of inactivity, or 8 hours at most',
        ],
        [
          'mmw.nav.v1, mmw.tour.v1, mmw.help.seen, mmw.easy, mmw.fy, mmw.chart.*, mmw.cc.open.*',
          'Local storage',
          'Remember interface choices such as the guided tour, menu state and chart settings.',
          'User-initiated functional',
          'Until you sign out or clear site data (mmw.tour.v1 and mmw.help.seen stay after sign-out)',
        ],
      ],
    },
  },
  {
    title: 'Third parties and your IP address',
    paragraphs: [
      'The website loads no analytics or advertising pixels and no external fonts or scripts of its own. Fonts and code come from our own domain. There are two exceptions. Our host, Vercel, handles your IP address in its server logs to deliver the site, and its Speed Insights measures page speed anonymously without cookies. And Google Maps contacts Google only if you allow it, as explained below. Links to other sites, such as regulators and partners, leave this website and follow their own policies.',
    ],
  },
  {
    title: 'Google Maps, only if you allow it',
    paragraphs: [
      'Our location maps are provided by Google. Before you choose, the site shows a placeholder and does not contact Google. When you allow maps, your browser connects to Google, which receives your IP address and may set its own cookies under its own privacy policy. You can always open the location in Google Maps in a new tab instead.',
    ],
  },
  {
    title: 'Assistant sound and voice',
    paragraphs: [
      "The assistant's sound effects are short tones made on your device, play only while you use the assistant, and are controlled by the speaker button in its header, which also silences voice replies. Voice replies are off until you turn them on. They use one gentle female English voice from your browser's built-in speech feature, so nothing is downloaded from us, and the voice code loads only when you ask for it. Some browsers offer online voices run by the browser's maker, and the assistant prefers voices that run on your own device where it can.",
    ],
  },
  {
    title: 'Your choices',
    paragraphs: [
      'You can change your choice about maps at any time. You can also clear the items above through your browser settings, which resets the site to its defaults.',
    ],
    after: [
      <CookieSettingsButton
        key="settings"
        className="rounded-full border border-ink/25 px-4 py-2 text-[13px] font-semibold transition-colors hover:border-ink/50"
      />,
      <>
        More about how we handle personal information is in our{' '}
        <Link href="/privacy" className="underline underline-offset-2 hover:text-brand">
          Privacy Policy
        </Link>
        .
      </>,
    ],
  },
];

export default function CookiesPage() {
  return (
    <LegalDoc
      updated="October 2026"
      title="Cookie Policy"
      description="What this website keeps in your browser, why, and how long it lasts."
      sections={SECTIONS}
    />
  );
}
