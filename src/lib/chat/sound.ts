import { useSyncExternalStore } from 'react';
import { idle, onPageHide } from './idle';

export const SOUND_KEY = 'mx-chat-sound';
const SOUND_EVENT = 'mx-chat-sound-change';
const MIN_GAP_MS = 90;
const MAX_ACTIVE = 8;

export type SoundName = 'open' | 'close' | 'send' | 'receive' | 'boop' | 'on';

type Note = { f: number; t: number; d: number; type?: OscillatorType; g?: number; to?: number };

const SOUNDS: Record<SoundName, Note[]> = {
  open: [
    { f: 659, t: 0, d: 0.16, g: 0.09 },
    { f: 880, t: 0.09, d: 0.26, g: 0.09 },
  ],
  close: [
    { f: 784, t: 0, d: 0.12, g: 0.07 },
    { f: 587, t: 0.08, d: 0.2, g: 0.07 },
  ],
  send: [{ f: 620, t: 0, d: 0.09, type: 'triangle', g: 0.09, to: 930 }],
  receive: [
    { f: 523, t: 0, d: 0.1, g: 0.08 },
    { f: 784, t: 0.07, d: 0.18, g: 0.08 },
  ],
  boop: [{ f: 400, t: 0, d: 0.14, type: 'triangle', g: 0.09, to: 720 }],
  on: [{ f: 740, t: 0, d: 0.1, g: 0.08 }],
};

let ctx: AudioContext | null = null;
let active = 0;
let lastPlay = 0;
let muted: boolean | null = null;
let dirty = false;
let cancelIdle: (() => void) | null = null;
let unhook: (() => void) | null = null;

function readStored(): boolean {
  try {
    const raw = localStorage.getItem(SOUND_KEY);
    if (raw === null) return false;
    if (raw === 'off') return true;
    localStorage.removeItem(SOUND_KEY);
  } catch {}
  return false;
}

export function isMuted(): boolean {
  if (typeof window === 'undefined') return false;
  if (muted === null) muted = readStored();
  return muted;
}

function flush() {
  cancelIdle?.();
  cancelIdle = null;
  if (!dirty) return;
  dirty = false;
  try {
    if (muted) localStorage.setItem(SOUND_KEY, 'off');
    else localStorage.removeItem(SOUND_KEY);
  } catch {}
}

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx || ctx.state === 'closed') {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
  return ctx;
}

export function playSound(name: SoundName) {
  if (typeof document === 'undefined' || document.hidden || isMuted()) return;
  const now = performance.now();
  if (now - lastPlay < MIN_GAP_MS) return;
  const notes = SOUNDS[name];
  if (!notes || active + notes.length > MAX_ACTIVE) return;
  const c = audio();
  if (!c) return;
  lastPlay = now;
  const t0 = c.currentTime;
  for (const n of notes) {
    const osc = c.createOscillator();
    const gain = c.createGain();
    const start = t0 + n.t;
    const end = start + n.d;
    osc.type = n.type ?? 'sine';
    osc.frequency.setValueAtTime(n.f, start);
    if (n.to) osc.frequency.exponentialRampToValueAtTime(n.to, end);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(n.g ?? 0.08, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    osc.connect(gain).connect(c.destination);
    active++;
    osc.onended = () => {
      active = Math.max(0, active - 1);
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(start);
    osc.stop(end + 0.02);
  }
}

export function setMuted(next: boolean) {
  muted = next;
  dirty = true;
  window.dispatchEvent(new Event(SOUND_EVENT));
  if (!unhook) unhook = onPageHide(flush);
  cancelIdle?.();
  cancelIdle = idle(flush, 1500);
  if (!next) playSound('on');
}

function subscribe(cb: () => void) {
  const onStorage = () => {
    muted = null;
    cb();
  };
  window.addEventListener(SOUND_EVENT, cb);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(SOUND_EVENT, cb);
    window.removeEventListener('storage', onStorage);
  };
}

export function useSoundMuted(): boolean {
  return useSyncExternalStore(subscribe, isMuted, () => false);
}
