import { COMPANY } from '@/components/cinematic/data';

export type ChatAction =
  | { kind: 'link'; label: string; href: string }
  | { kind: 'whatsapp'; label: string; text?: string }
  | { kind: 'call'; label: string }
  | { kind: 'callback'; label: string }
  | { kind: 'datasheets'; label: string };

export interface ChatReply {
  text: string;
  topic?: string;
  next?: string[];
  actions?: ChatAction[];
}

export interface ChatNode extends ChatReply {
  id: string;
  label: string;
  keywords: string[];
}

const human: ChatAction[] = [
  { kind: 'callback', label: 'Request a call back' },
  { kind: 'whatsapp', label: 'Chat on WhatsApp' },
];

export const NODES: ChatNode[] = [
  {
    id: 'products',
    label: 'Products',
    keywords: [
      'product',
      'products',
      'range',
      'catalog',
      'catalogue',
      'offer',
      'sell',
      'make',
      'build',
    ],
    text: 'Green Boy builds diesel engines, diesel generator sets and custom hybrid power systems at our plant near Chennai. Which are you looking at?',
    next: ['engines', 'gensets', 'hybrid', 'monitoring'],
    actions: [{ kind: 'link', label: 'Open the catalogue', href: '/products' }],
  },
  {
    id: 'engines',
    label: 'Diesel engines',
    keywords: [
      'engine',
      'engines',
      'dg750',
      'dg1000',
      'torque',
      'common rail',
      'displacement',
      'heavy duty',
    ],
    text: 'The GB-DG750 is a 12.5 L six-cylinder common-rail engine rated 750 kW (BS-VI). The GB-DG1000 is an 18 L V8 heavy-duty engine rated 1000 kW with electronic control and extended service intervals. Both are liquid cooled and certified through ICAT.',
    next: ['gensets', 'quote'],
    actions: [{ kind: 'link', label: 'View engines in 3D', href: '/3d-explorer?model=marine' }],
  },
  {
    id: 'gensets',
    label: 'Generator sets',
    keywords: [
      'genset',
      'gensets',
      'generator',
      'dg set',
      'gs500',
      'gs1250',
      'kva',
      'canopy',
      'prime power',
      'standby',
    ],
    text: 'The GB-GS500 is a 500 kVA canopy set (415 V, 50 Hz, 1000 L tank, digital auto-start, RS485 Modbus). The GB-GS1250 is a 1250 kVA prime set with PLC control and IoT cloud monitoring over Ethernet and 4G. Open-skid builds are available for plant rooms.',
    next: ['hybrid', 'monitoring', 'quote'],
    actions: [{ kind: 'link', label: 'View a genset in 3D', href: '/3d-explorer?model=canopy' }],
  },
  {
    id: 'hybrid',
    label: 'Hybrid systems',
    keywords: ['hybrid', 'solar', 'battery', 'storage', 'renewable', 'save fuel'],
    text: 'Our custom hybrid system pairs a 500 kW diesel genset with up to 200 kWp of solar and 250 kWh of battery storage, switching between grid, diesel, battery and hybrid modes in under 50 ms, with remote control from a mobile app or web portal.',
    next: ['gensets', 'quote'],
  },
  {
    id: 'compliance',
    label: 'CPCB IV+ & norms',
    keywords: [
      'cpcb',
      'iv+',
      'norm',
      'norms',
      'emission',
      'bs-vi',
      'bs vi',
      'compliance',
      'complaint',
      'regulation',
      'icat',
      'arai',
      'certified',
      'certification',
    ],
    text: 'Our engines and gensets are built to CPCB IV+ and BS-VI, with Euro-V and Tier-4 variants for specific markets, and we hold ICAT, ARAI and ISO 9001 approvals. Read the CPCB IV+ guide for the limits by power band.',
    next: ['gensets', 'quote'],
    actions: [{ kind: 'link', label: 'CPCB IV+ guide', href: '/genset-fit#cpcb-iv-plus' }],
  },
  {
    id: 'fitment',
    label: 'Fitment Studio',
    keywords: [
      'fitment',
      'fit',
      'fitting',
      'install',
      'installation',
      'mount',
      'studio',
      'how long',
    ],
    text: 'In the Fitment Studio you choose a genset from 15 to 1500 kVA and an enclosure, then watch it fitted on site step by step in 3D with its footprint, weight, fuel autonomy and live readings.',
    next: ['gensets', 'quote'],
    actions: [{ kind: 'link', label: 'Open the Fitment Studio', href: '/genset-fit' }],
  },
  {
    id: 'explorer',
    label: '3D Explorer & Teardown',
    keywords: [
      '3d',
      'explorer',
      'explode',
      'exploded',
      'teardown',
      'tear down',
      'model',
      'inside',
      'anatomy',
      'factory world',
    ],
    text: 'Turn any Green Boy product in 3D, explode it into parts and read what each does in the 3D Explorer, take a product apart in the Teardown, or walk the production line in Factory World.',
    next: ['products', 'quote'],
    actions: [
      { kind: 'link', label: '3D Explorer', href: '/3d-explorer' },
      { kind: 'link', label: 'Teardown', href: '/teardown' },
      { kind: 'link', label: 'Factory World', href: '/factory-world' },
    ],
  },
  {
    id: 'service',
    label: 'Service & spares',
    keywords: ['service', 'spares', 'spare', 'maintenance', 'amc', 'support', 'repair', 'warranty'],
    text: 'We provide commissioning, preventive maintenance, spares and field support for Green Boy engines and gensets. Request a call back and an engineer will plan it with you.',
    next: ['contact', 'quote'],
    actions: human,
  },
  {
    id: 'monitoring',
    label: 'Remote monitoring',
    keywords: ['monitoring', 'monitor', 'iot', 'remote', 'telemetry', 'modbus', 'scada', '4g'],
    text: 'Prime gensets include IoT cloud monitoring over Ethernet and 4G LTE. The standard panel provides RS485 Modbus, and the hybrid system is BMS and SCADA compatible.',
    next: ['gensets', 'hybrid'],
  },
  {
    id: 'oem',
    label: 'OEM & export',
    keywords: [
      'oem',
      'export',
      'distributor',
      'dealer',
      'partner',
      'partnership',
      'bulk',
      'international',
    ],
    text: 'We supply engines to OEMs and ship gensets to export customers. Share your requirement and volume and our sales team will respond.',
    next: ['quote', 'contact'],
    actions: human,
  },
  {
    id: 'sizing',
    label: 'Size my system',
    keywords: ['size', 'sizing', 'which', 'recommend', 'suggest', 'select', 'choose', 'right one'],
    text: 'Tell me the size (kVA, kW or HP) and whether it is a new set, an engine only or a hybrid system, and I will suggest a configuration. You can also use the power matcher on the home page.',
    next: ['gensets', 'hybrid', 'quote'],
  },
  {
    id: 'quote',
    label: 'Get a quotation',
    keywords: ['quote', 'quotation', 'price', 'pricing', 'cost', 'rfq', 'buy', 'order', 'rate'],
    text: 'To quote we need the size, application and target norm. Send the request through the contact form and an engineer will respond with a configuration and price.',
    next: ['contact', 'sizing'],
    actions: [
      {
        kind: 'link',
        label: 'Request a quotation',
        href: '/contact?department=sales&inquiry=quotation#inquiry',
      },
      ...human,
    ],
  },

  {
    id: 'contact',
    label: 'Talk to someone',
    keywords: [
      'contact',
      'call',
      'phone',
      'email',
      'talk',
      'human',
      'person',
      'whatsapp',
      'number',
      'reach',
    ],
    text: `Email ${COMPANY.email}, message us on WhatsApp, or use the Contact page to reach the right team. Hours: ${COMPANY.hours}.`,
    actions: [{ kind: 'link', label: 'Contact page', href: '/contact' }, ...human],
  },
  {
    id: 'privacy',
    label: 'Privacy & your data',
    keywords: [
      'privacy',
      'my data',
      'your data',
      'personal data',
      'gdpr',
      'dpdp',
      'cookie',
      'cookies',
      'terms',
      'policy',
      'policies',
      'legal',
      'disclaimer',
      'consent',
      'unsubscribe',
    ],
    text: 'We use your details only to answer your enquiry, and this site sets no tracking or advertising cookies. On your device it stores: mx-theme (your light or dark choice), mx-consent (your map choice), mx-read-announcements (announcements you have read), mx-chat-sound and mx-chat-voice (your sound and voice choices), all kept until you clear site data; mx-chat (this conversation), cleared on New chat or when the tab closes; and short-lived mx-splash-seen, mx-bot-hint and mx-sent-* items, cleared when the tab closes. You can read the full policies below, ask us to correct or delete your details at any time, and change your map and cookie choice from the footer.',
    next: ['contact'],
    actions: [
      { kind: 'link', label: 'Privacy Policy', href: '/privacy' },
      { kind: 'link', label: 'Terms of Use', href: '/terms' },
      { kind: 'link', label: 'Cookie Policy', href: '/cookies' },
    ],
  },
  {
    id: 'location',
    label: 'Visit the facility',
    keywords: [
      'location',
      'located',
      'address',
      'visit',
      'plant',
      'factory',
      'facility',
      'directions',
      'map',
      'chennai',
      'where are you',
    ],
    text: `We are at ${COMPANY.address}. Hours: ${COMPANY.hours}. Facility visits are by prior scheduled appointment only, and are subject to on-site safety protocols, PPE requirements and visitor registration or NDA rules.`,
    next: ['contact', 'quote'],
    actions: [
      { kind: 'callback', label: 'Request an appointment' },
      { kind: 'link', label: 'See the map', href: '/contact#plant' },
      { kind: 'call', label: 'Call us' },
    ],
  },
  {
    id: 'commitments',
    label: 'Warranty & contracts',
    keywords: [
      'warranty',
      'guarantee',
      'guaranteed',
      'delivery date',
      'deliver by',
      'contract',
      'binding',
      'liability',
      'legal advice',
      'discount',
      'payment terms',
      'penalty',
      'refund',
    ],
    text: "I don't want to guess on that one. I can't confirm prices, delivery dates, warranty, guarantees, contract terms or legal and compliance commitments. Those are agreed in writing by our team for your project. I can arrange a call back so an engineer can confirm them properly.",
    next: ['quote', 'contact'],
    actions: human,
  },
];

const byId = new Map(NODES.map((n) => [n.id, n]));
export const getNode = (id: string) => byId.get(id);

export const START = ['products', 'fitment', 'compliance', 'explorer', 'quote', 'contact'];

export const SAMPLE_QUESTIONS = [
  'Which genset suits a 250 kVA load?',
  'What is CPCB IV+?',
  'What is the difference between GS500 and GS1250?',
  'Which engine is rated 1000 kW?',
  'Can I add solar to my genset?',
  'How long does a genset take to commission?',
];

export const TAPS_BEFORE_TYPING = 0;

const LIMIT = 300;
const MAX_TOKENS = 60;
const MAX_TOKEN_LEN = 40;

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9+.\s-]/g, ' ');

const stem = (w: string) =>
  w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w;

function nearlyEqual(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (a.length < b.length) j++;
    else {
      i++;
      j++;
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

interface NearEntry {
  k: string;
  n: ChatNode;
}

interface Index {
  words: Map<string, ChatNode[]>;
  phrases: { k: string; n: ChatNode }[];
  near: Map<number, NearEntry[]>;
}

let index: Index | null = null;

function buildIndex(): Index {
  const words = new Map<string, ChatNode[]>();
  const phrases: { k: string; n: ChatNode }[] = [];
  const near = new Map<number, NearEntry[]>();
  for (const n of NODES) {
    for (const k of n.keywords) {
      if (k.includes(' ')) {
        phrases.push({ k, n });
        continue;
      }
      const w = stem(k);
      const list = words.get(w);
      if (list) list.push(n);
      else words.set(w, [n]);
      if (k.length >= 5) {
        const bucket = near.get(w.length);
        if (bucket) bucket.push({ k: w, n });
        else near.set(w.length, [{ k: w, n }]);
      }
    }
  }
  return { words, phrases, near };
}

export function warmIndex() {
  index ||= buildIndex();
}

function bestNode(text: string, tokens: string[]): ChatNode | null {
  warmIndex();
  const ix = index as Index;
  const scores = new Map<ChatNode, number>();
  const add = (n: ChatNode, v: number) => scores.set(n, (scores.get(n) ?? 0) + v);
  const uniq = new Set(tokens);
  for (const t of uniq) {
    const hit = ix.words.get(t);
    if (hit) for (const n of hit) add(n, 10);
  }
  for (const p of ix.phrases) if (text.includes(p.k)) add(p.n, 20);
  const credited = new Set<NearEntry>();
  for (const t of uniq) {
    if (t.length < 4) continue;
    for (let len = t.length - 1; len <= t.length + 1; len++) {
      const bucket = ix.near.get(len);
      if (!bucket) continue;
      for (const e of bucket) {
        if (!credited.has(e) && !uniq.has(e.k) && nearlyEqual(t, e.k)) {
          credited.add(e);
          add(e.n, 8);
        }
      }
    }
  }
  let best: ChatNode | null = null;
  let bestScore = 0;
  for (const n of NODES) {
    const score = scores.get(n) ?? 0;
    if (score > bestScore) {
      best = n;
      bestScore = score;
    }
  }
  return best;
}

export function answerFreeText(q: string): ChatReply {
  const text = ` ${norm(q.slice(0, LIMIT))} `;
  const tokens = text
    .split(/\s+/)
    .filter((w) => w && w.length <= MAX_TOKEN_LEN)
    .slice(0, MAX_TOKENS)
    .map(stem);
  const best = bestNode(text, tokens);
  if (best) return { ...best, topic: best.id };
  return {
    text: "I don't have a ready answer for that yet. Our team can help directly — request a call back or message us on WhatsApp and include your question.",
    actions: human,
    next: ['products', 'quote'],
  };
}

const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];

export function greeting(): ChatReply {
  const h = new Date().getHours();
  const part = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  return {
    text: `${part}! I'm Gus, the Green Boy automated assistant (not a live person). Ask me about our engines, gensets, hybrid systems or CPCB IV+, or tell me your genset size and I'll suggest a fit.`,
    next: START,
  };
}

const SMALL: { re: RegExp; reply: () => ChatReply }[] = [
  {
    re: /^(hi|hii+|hello|hey|hai|namaste|vanakkam|good (morning|afternoon|evening))\b/,
    reply: () => ({
      text: pick([
        'Hello! What are you working on: a new genset, an engine or a hybrid system?',
        'Hi there! Tell me the engine or genset size and what you need, and I will point you to the right product.',
      ]),
      next: ['sizing', 'fitment', 'products'],
    }),
  },
  {
    re: /\b(thanks|thank you|thx|great|awesome|perfect|helpful)\b/,
    reply: () => ({
      text: pick([
        "You're welcome! Anything else I can help with?",
        'Glad that helped. If you want exact sizing, an engineer can call you back.',
      ]),
      next: ['quote', 'products'],
      actions: human,
    }),
  },
  {
    re: /\b(bye|goodbye|see you|that's all|thats all)\b/,
    reply: () => ({
      text: 'Thanks for stopping by. Our team is a message away whenever you need us.',
      actions: human,
    }),
  },
  {
    re: /\b(are you (a )?(bot|human|real|person|ai)|who are you|your name)\b/,
    reply: () => ({
      text: "I'm Gus, a virtual assistant trained on Green Boy's products and services. For anything I can't answer, a real engineer from our Chennai team will help.",
      next: ['contact', 'products'],
      actions: human,
    }),
  },
  {
    re: /\b(how are you|how r u|what's up|whats up)\b/,
    reply: () => ({
      text: 'Doing well, thanks for asking! What can I help you with today?',
      next: START,
    }),
  },
];

const OPENERS = [
  'Sure.',
  'Good question.',
  'Happy to help.',
  'Here is the short answer.',
  'Of course.',
];

function sizeReply(q: string): ChatReply | null {
  const m = q.match(/(\d+(?:\.\d+)?)\s*(kva|kw|mw|bhp|hp)\b/);
  if (!m) return null;
  const v = parseFloat(m[1]);
  if (!Number.isFinite(v) || v <= 0 || v > 1e7) return null;
  const unit = m[2];
  const kva =
    unit === 'kva'
      ? v
      : unit === 'kw'
        ? v / 0.8
        : unit === 'mw'
          ? (v * 1000) / 0.8
          : (v * 0.7457) / 0.8;
  const label = `${m[1]} ${unit === 'kva' ? 'kVA' : unit === 'mw' ? 'MW' : unit === 'kw' ? 'kW' : 'HP'}`;
  const engineOnly = /\b(engine|motor)\b/.test(q) && !/\b(genset|generator|dg)\b/.test(q);
  let text: string;
  if (engineOnly)
    text = `For ${label} as an engine, the GB-DG750 (750 kW) and GB-DG1000 (1000 kW) are our industrial and heavy-duty common-rail engines.`;
  else if (kva <= 625)
    text = `At about ${Math.round(kva)} kVA, the GB-GS500 canopy genset (500 kVA class) is the usual starting point, built to CPCB IV+.`;
  else if (kva <= 1300)
    text = `At about ${Math.round(kva)} kVA, the GB-GS1250 prime genset (1250 kVA) is the usual fit, with remote monitoring as standard.`;
  else
    text = `Above 1250 kVA we engineer the set to your load, often as parallel GB-GS1250 units or a hybrid system.`;
  return {
    topic: 'sizing',
    text: `${text} This is an indicative suggestion only, subject to load profile and site conditions. An engineer can confirm the sizing in writing.`,
    next: ['quote'],
    actions: [{ kind: 'link', label: 'See it fitted', href: '/genset-fit' }, ...human],
  };
}

const MORE =
  /^(more|tell me more|more details?|details?|go on|explain|explain more|why|how|and)\??$/;
const YES = /^(yes|yeah|yep|ok|okay|sure|please|go ahead)\b/;

export function converse(input: string, topic?: string): ChatReply {
  const q = input.slice(0, LIMIT);
  const t = norm(q).trim().replace(/\s+/g, ' ');
  const sized = sizeReply(t);
  if (sized) return sized;
  for (const s of SMALL) if (s.re.test(t)) return s.reply();
  const current = topic ? byId.get(topic) : undefined;
  if (current && MORE.test(t))
    return {
      topic: current.id,
      text: 'Happy to go deeper. Which part would you like me to expand on, or I can bring in an engineer?',
      next: current.next ?? START,
      actions: [...(current.actions ?? []), ...human],
    };
  if (current && YES.test(t))
    return {
      topic: current.id,
      text: 'Great. Tell me the engine or genset size (kVA, kW, HP or MW) and where it runs, and I will suggest a fit, or an engineer can call you.',
      next: ['sizing', 'quote'],
      actions: human,
    };
  const r = answerFreeText(q);
  if (r.text.startsWith("I don't have"))
    return {
      ...r,
      text: "Hmm, I don't want to guess on that one. Could you tell me a bit more, like the engine size or the norm you need to meet? Or I can have an engineer call you.",
    };
  return { ...r, text: `${pick(OPENERS)} ${r.text}` };
}

export const typingDelay = (text: string) =>
  Math.min(1600, 350 + text.length * 6 + Math.random() * 250);
