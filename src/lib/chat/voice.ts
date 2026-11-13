import { supported } from './voice-prefs';

export const VOICE_CONFIG = {
  VOICE_RATE: 0.97,
  VOICE_PITCH: 1.02,
  VOICE_VOLUME: 0.9,
  PAUSE_MS: [160, 200] as readonly [number, number],
  MAX_SPOKEN: 900,
  MAX_CHUNK: 200,
  VOICE_WAIT_MS: 1500,
  FOLLOW_UP: "If you'd like, we can also look at the related topics below.",
  CONNECTORS: ['On top of that,', 'Also,', 'And'],
  PREFERRED_FEMALE_VOICES: [
    'Microsoft Aria Online (Natural)',
    'Microsoft Jenny Online (Natural)',
    'Microsoft Sonia Online (Natural)',
    'Microsoft Neerja Online (Natural)',
    'Google UK English Female',
    'Google US English',
    'Samantha (Enhanced)',
    'Samantha',
    'Karen',
    'Moira',
    'Victoria',
    'Microsoft Zira',
  ] as readonly string[],
  FEMALE_NAME_HINTS:
    /\b(female|woman|aria|jenny|sonia|neerja|libby|michelle|ava|emma|zira|hazel|heera|susan|samantha|karen|moira|victoria|tessa|fiona|serena|allison|catherine|natasha|clara|mia|joanna|salli|kendra|kimberly|ivy|amy|olivia)\b/i,
  PRONUNCIATION_MAP: [
    [/CO\(NH₂\)₂/g, 'carbonyl diamide'],
    [/\bAUS ?32\b/g, 'A U S thirty-two'],
    [/\bCPCB IV\+/g, 'C P C B 4 plus'],
    [/\bCPCB\b/g, 'C P C B'],
    [/\bIMO Tier III\b/g, 'I M O Tier 3'],
    [/\bStage[- ]?V\b/g, 'Stage 5'],
    [/\bEuro VI\b/g, 'Euro 6'],
    [/\bNOx\b/g, 'N O x'],
    [/NO₂/g, 'N O 2'],
    [/\bPM\b/g, 'P M'],
    [/\bDPF\b/g, 'D P F'],
    [/\bDOC\b/g, 'D O C'],
    [/\bSCR\b/g, 'S C R'],
    [/\bATCU\b/g, 'A T C U'],
    [/\bRECD\b/g, 'R E C D'],
    [/\bCNG\b/g, 'C N G'],
    [/\bICAT\b/g, 'I C A T'],
    [/\bOEMs?\b/g, 'O E M'],
    [/\bCAQM\b/g, 'C A Q M'],
    [/g\/kWh/g, 'grams per kilowatt-hour'],
    [/L\/h/g, 'litres per hour'],
    [/mg\/Nm³/g, 'milligrams per normal cubic metre'],
    [/\b(\d+(?:\.\d+)?)\s*(?:hp|bhp|HP)\b/g, '$1 horsepower'],
    [/\bkVA\b/g, 'kilovolt-amps'],
    [/\bkW\b/g, 'kilowatts'],
    [/\bMW\b/g, 'megawatts'],
    [/\bmbar\b/g, 'millibar'],
    [/\bvs\.?(?=\s)/gi, 'versus'],
    [/\be\.g\./gi, 'for example'],
    [/\bi\.e\./gi, 'that is'],
    [/≥/g, 'at least '],
    [/°C/g, ' degrees Celsius'],
    [/%/g, ' percent'],
    [/&/g, ' and '],
  ] as readonly (readonly [RegExp, string])[],
};

const C = VOICE_CONFIG;

function stripSymbols(text: string): string {
  return String(text)
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/(\d)\s*[–—-]\s*(\d)/g, '$1 to $2')
    .replace(/\s+[–—-]\s+/g, ', ')
    .replace(/[*_`#>~|^]+/g, '')
    .replace(/[·•]/g, ',')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'");
}

function friendly(text: string, followUp: boolean): string {
  let t = text
    .replace(/(^|[.!?]\s+)Short version:\s*/i, "$1Here's the short version. ")
    .replace(/(^|[.!?]\s+)Roughly:\s*/i, '$1Roughly speaking, ')
    .replace(/(^|[.!?]\s+)Quick answer:\s*/i, "$1Here's the quick answer. ")
    .replace(
      /(version\. |answer\. )([a-z])/g,
      (_m, lead: string, c: string) => lead + c.toUpperCase()
    );
  let n = 0;
  t = t.replace(/;\s+(?=[A-Za-z])/g, () => `. ${C.CONNECTORS[n++ % C.CONNECTORS.length]} `);
  if (followUp && t.length < 600) t = `${t.replace(/\s+$/, '')} ${C.FOLLOW_UP}`;
  return t;
}

export function toSpoken(text: string, followUp = false): string {
  let t = friendly(stripSymbols(text.slice(0, C.MAX_SPOKEN * 2)), followUp);
  for (const [re, to] of C.PRONUNCIATION_MAP) t = t.replace(re, to);
  t = t
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.!?])/g, '$1')
    .trim();
  if (t.length > C.MAX_SPOKEN) {
    const cut = t.slice(0, C.MAX_SPOKEN);
    const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
    t = end > 200 ? cut.slice(0, end + 1) : cut;
  }
  return t;
}

export function toChunks(spoken: string): string[] {
  const sentences = spoken
    .replace(/([.!?])(["')\]]*)\s+(?=[A-Z0-9(])/g, '$1$2\u0001')
    .split('\u0001')
    .map((s) => s.trim())
    .filter(Boolean);
  const out: string[] = [];
  for (const s of sentences) {
    if (s.length <= C.MAX_CHUNK) {
      out.push(s);
      continue;
    }
    let cur = '';
    for (const part of s.match(/[^,]+,?\s*/g) ?? [s]) {
      if (cur && (cur + part).length > C.MAX_CHUNK) {
        out.push(cur.trim());
        cur = part;
      } else cur += part;
    }
    if (cur.trim()) out.push(cur.trim());
  }
  return out;
}

const langRank = (v: SpeechSynthesisVoice) => {
  const l = v.lang.toLowerCase().replace('_', '-');
  return l === 'en-in' ? 0 : l === 'en-gb' ? 1 : l === 'en-us' ? 2 : 3;
};

function rankVoice(v: SpeechSynthesisVoice): number {
  const name = v.name.toLowerCase();
  const i = C.PREFERRED_FEMALE_VOICES.findIndex((p) => name.includes(p.toLowerCase()));
  if (i >= 0) return i;
  if (C.FEMALE_NAME_HINTS.test(v.name))
    return C.PREFERRED_FEMALE_VOICES.length + (v.localService ? 1 : 0);
  return -1;
}

function pickVoice(): SpeechSynthesisVoice | null {
  const ranked = window.speechSynthesis
    .getVoices()
    .filter((v) => v.lang.toLowerCase().startsWith('en'))
    .map((v) => ({ v, r: rankVoice(v) }))
    .filter((x) => x.r >= 0)
    .sort((a, b) => a.r - b.r || langRank(a.v) - langRank(b.v) || a.v.name.localeCompare(b.v.name));
  return ranked[0]?.v ?? null;
}

let locked: SpeechSynthesisVoice | null = null;
let spokenOnce = false;
let session = 0;
let timer = 0;

function ready(): Promise<void> {
  return new Promise((resolve) => {
    const synth = window.speechSynthesis;
    if (synth.getVoices().length) return resolve();
    const done = () => {
      synth.removeEventListener('voiceschanged', done);
      window.clearTimeout(t);
      resolve();
    };
    const t = window.setTimeout(done, C.VOICE_WAIT_MS);
    synth.addEventListener('voiceschanged', done);
  });
}

function lockVoice(): SpeechSynthesisVoice | null {
  const live = window.speechSynthesis.getVoices();
  if (locked && live.some((v) => v.voiceURI === locked!.voiceURI)) {
    if (!spokenOnce) {
      const better = pickVoice();
      if (better && rankVoice(better) < rankVoice(locked)) locked = better;
    }
    return locked;
  }
  locked = pickVoice();
  return locked;
}

export function stop() {
  session++;
  window.clearTimeout(timer);
  if (supported()) window.speechSynthesis.cancel();
}

export interface SpeakOptions {
  followUp?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
}

export async function speak(
  text: string,
  opts: SpeakOptions = {}
): Promise<'ok' | 'no-voice' | 'empty'> {
  if (!supported()) return 'no-voice';
  const before = session;
  await ready();
  if (session !== before) return 'empty';
  const voice = lockVoice();
  if (!voice) return 'no-voice';
  const chunks = toChunks(toSpoken(text, !!opts.followUp));
  if (!chunks.length) return 'empty';
  const synth = window.speechSynthesis;
  stop();
  const id = session;
  let i = 0;
  let started = false;
  const pause = (n: number) => C.PAUSE_MS[n % 2];
  const next = () => {
    if (id !== session) return;
    if (i >= chunks.length) return opts.onEnd?.();
    const u = new SpeechSynthesisUtterance(chunks[i]);
    const at = i++;
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = C.VOICE_RATE;
    u.pitch = C.VOICE_PITCH;
    u.volume = C.VOICE_VOLUME;
    u.onstart = () => {
      if (id === session && !started) {
        started = true;
        spokenOnce = true;
        opts.onStart?.();
      }
    };
    u.onend = () => {
      if (id !== session) return;
      if (i >= chunks.length) opts.onEnd?.();
      else timer = window.setTimeout(next, pause(at));
    };
    u.onerror = (e) => {
      if (id !== session) return;
      if (e.error === 'interrupted' || e.error === 'canceled') return;
      opts.onEnd?.();
    };
    synth.speak(u);
  };
  next();
  return 'ok';
}
