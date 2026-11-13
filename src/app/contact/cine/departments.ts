export const DEPARTMENTS = [
  {
    id: 'sales',
    name: 'Sales & OEM Partnerships',
    description:
      'Quotations for engines, gensets and hybrid systems, OEM supply and partnership discussions.',
    email: 'support@greenboy.co.in',
    availability: 'Mon–Sat · 9:00 AM–6:00 PM IST',
    response: '4–6 business hours',
  },
  {
    id: 'technical',
    name: 'Technical Engineering',
    description:
      'Genset and engine sizing, specifications, drawings and technical documentation.',
    email: 'support@greenboy.co.in',
    availability: 'Mon–Sat · 9:00 AM–6:00 PM IST',
    response: '24–48 business hours',
  },
  {
    id: 'compliance',
    name: 'Compliance & Testing',
    description:
      'CPCB IV+ and BS-VI queries, test scheduling, certification copies and audits.',
    email: 'support@greenboy.co.in',
    availability: 'Mon–Fri · 9:00 AM–5:30 PM IST',
    response: '24–48 business hours',
  },
  {
    id: 'operations',
    name: 'Field Service',
    description:
      'Site surveys, commissioning, preventive maintenance, service and spares for installed sets.',
    email: 'support@greenboy.co.in',
    availability: 'Mon–Sat · 8:00 AM–7:00 PM IST',
    response: '6–8 business hours',
  },
  {
    id: 'support',
    name: 'Customer Support',
    description: 'Product support, warranty claims, service and replacement parts.',
    email: 'support@greenboy.co.in',
    availability: 'Mon–Sat · field support on call',
    response: '2–4 hours (urgent)',
  },
  {
    id: 'export',
    name: 'Export & International',
    description:
      'International orders, export documentation and global partnerships.',
    email: 'support@greenboy.co.in',
    availability: 'Mon–Sat · 9:00 AM–6:00 PM IST',
    response: '48–72 business hours',
  },
];

export const INQUIRY_TYPES = [
  { value: 'product_inquiry', label: 'Product Inquiry' },
  { value: 'quotation', label: 'Quotation Request' },
  { value: 'partnership', label: 'Partnership Opportunity' },
  { value: 'compliance', label: 'Compliance Documentation' },
  { value: 'technical', label: 'Technical Consultation' },
  { value: 'support', label: 'Product Support' },
  { value: 'export', label: 'Export Inquiry' },
  { value: 'other', label: 'Other' },
];

export const ORGANIZATION_TYPES = [
  { value: 'government', label: 'Government / Public Sector' },
  { value: 'oem', label: 'OEM / Manufacturing Partner' },
  { value: 'distributor', label: 'Distributor / Dealer' },
  { value: 'end_user', label: 'End User / Corporate' },
  { value: 'export', label: 'International Buyer' },
  { value: 'consultant', label: 'Consultant / Auditor' },
  { value: 'other', label: 'Other' },
];

export const HOURS = [
  { day: 'Monday – Friday', hours: '9:00 AM – 6:00 PM IST' },
  { day: 'Saturday', hours: '9:00 AM – 2:00 PM IST' },
  { day: 'Sunday', hours: 'Closed' },
];

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function istNow(d = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return {
    day: DAY.indexOf(get('weekday')),
    mins: Number(get('hour')) * 60 + Number(get('minute')),
  };
}

const toMins = (t: string) => {
  const m = t.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!m) return null;
  let h = Number(m[1]) % 12;
  if (m[3].toUpperCase() === 'PM') h += 12;
  return h * 60 + Number(m[2]);
};

export function isOpen(availability: string, now = istNow()) {
  if (/on call/i.test(availability)) return true;
  const last = /Mon–Fri/.test(availability) ? 5 : 6;
  if (now.day < 1 || now.day > last) return false;
  const times = availability.match(/\d{1,2}:\d{2}\s*(AM|PM)/gi);
  if (!times || times.length < 2) return false;
  const a = toMins(times[0]);
  const b = toMins(times[1]);
  return a !== null && b !== null && now.mins >= a && now.mins < b;
}
