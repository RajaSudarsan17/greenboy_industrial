export const VOICE_KEY = 'mx-chat-voice';

export interface VoicePrefs {
  on: boolean;
}

export const DEFAULT_PREFS: VoicePrefs = { on: false };

export function readPrefs(): VoicePrefs {
  try {
    const raw = localStorage.getItem(VOICE_KEY);
    if (!raw) return DEFAULT_PREFS;
    if (raw.length <= 400) {
      const p = JSON.parse(raw) as { on?: unknown };
      if (p && typeof p === 'object' && typeof p.on === 'boolean') return { on: p.on };
    }
    localStorage.removeItem(VOICE_KEY);
  } catch {}
  return DEFAULT_PREFS;
}

export function savePrefs(p: VoicePrefs) {
  try {
    localStorage.setItem(VOICE_KEY, JSON.stringify({ on: p.on }));
  } catch {}
}

export const supported = () =>
  typeof window !== 'undefined' &&
  'speechSynthesis' in window &&
  'SpeechSynthesisUtterance' in window;
