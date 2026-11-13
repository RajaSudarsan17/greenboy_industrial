'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { COMPANY, whatsappLink } from '@/components/cinematic/data';
import { CloseIcon, SendIcon, WhatsAppIcon } from '@/components/cinematic/icons';
import { openDatasheets } from '@/components/hud/hud-events';
import {
  converse,
  getNode,
  greeting,
  typingDelay,
  warmIndex,
  SAMPLE_QUESTIONS,
  START,
  TAPS_BEFORE_TYPING,
  type ChatAction,
  type ChatReply,
} from '@/lib/chat/knowledge';
import { cleanMessages, isSafePath, MAX_INPUT, MAX_STORED } from '@/lib/chat/safe';
import { idle, onPageHide } from '@/lib/chat/idle';
import { isMuted, playSound, setMuted, useSoundMuted } from '@/lib/chat/sound';
import {
  DEFAULT_PREFS,
  readPrefs,
  savePrefs,
  supported as voiceSupported,
  type VoicePrefs,
} from '@/lib/chat/voice-prefs';
import { openDock } from './dock-events';
import { botReact } from './bot-events';
import GreenBot from './GreenBot';

interface Msg extends ChatReply {
  id: number;
  from: 'bot' | 'user';
  live?: boolean;
}

const GREETING: ChatReply = {
  text: `Hi! I'm Gus, the Green Boy automated assistant, not a live person. Pick a topic or type your question.`,
  next: START,
};

const CHAT_KEY = 'mx-chat';
const KEEP = 30;
const WORD_MS = 38;
const talkTime = (text: string) => Math.min(4200, text.split(' ').length * WORD_MS + 300);

function LiveText({ text, onDone }: { text: string; onDone: () => void }) {
  const words = text.split(' ');
  const [n, setN] = useState(0);
  useEffect(() => {
    if (n >= words.length) {
      onDone();
      return;
    }
    const t = window.setTimeout(() => setN((v) => v + 1), WORD_MS);
    return () => window.clearTimeout(t);
  }, [n, words.length, onDone]);
  return (
    <p>
      {words.slice(0, n).join(' ')}
      {n < words.length && <span className="mx-caret" aria-hidden="true" />}
    </p>
  );
}

let seq = 0;

function restore(): Msg[] | null {
  try {
    const raw = sessionStorage.getItem(CHAT_KEY);
    if (!raw) return null;
    if (raw.length > MAX_STORED) throw new Error('too large');
    const list = cleanMessages(JSON.parse(raw));
    if (!list) throw new Error('malformed');
    seq = Math.max(seq, ...list.map((m) => m.id));
    return list.map((m) => ({ ...m, live: false }));
  } catch {
    try {
      sessionStorage.removeItem(CHAT_KEY);
    } catch {}
    return null;
  }
}

function write(msgs: Msg[]) {
  try {
    if (msgs.length < 2) sessionStorage.removeItem(CHAT_KEY);
    else
      sessionStorage.setItem(
        CHAT_KEY,
        JSON.stringify(
          msgs.slice(-KEEP).map((m) => ({
            id: m.id,
            from: m.from,
            text: m.text,
            topic: m.topic,
            next: m.next,
            actions: m.actions,
          }))
        )
      );
  } catch {}
}

let pending: Msg[] | null = null;
let cancelPersist: (() => void) | null = null;

function flushPersist() {
  cancelPersist?.();
  cancelPersist = null;
  if (pending) {
    const m = pending;
    pending = null;
    write(m);
  }
}

function persist(msgs: Msg[]) {
  pending = msgs;
  if (!cancelPersist) cancelPersist = idle(flushPersist, 1500);
}

function clearPersist() {
  cancelPersist?.();
  cancelPersist = null;
  pending = null;
  try {
    sessionStorage.removeItem(CHAT_KEY);
  } catch {}
}

const bot = (r: ChatReply): Msg => ({ ...r, id: ++seq, from: 'bot' });
const user = (text: string): Msg => ({ text, id: ++seq, from: 'user' });

export default function ChatPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const id = useId();
  const [msgs, setMsgs] = useState<Msg[]>(() => [bot(GREETING)]);
  const [taps, setTaps] = useState(0);
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState('');
  const muted = useSoundMuted();
  const [prefs, setPrefs] = useState<VoicePrefs>(DEFAULT_PREFS);
  const [voiceNote, setVoiceNote] = useState('');
  const [canSpeak, setCanSpeak] = useState(false);
  const [speakingId, setSpeakingId] = useState<number | null>(null);
  const prefsRef = useRef<VoicePrefs>(DEFAULT_PREFS);
  const voiceMod = useRef<typeof import('@/lib/chat/voice') | null>(null);
  const speakTimer = useRef(0);
  const lastSend = useRef(0);
  const wasOpen = useRef(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef(0);
  const canType = taps >= TAPS_BEFORE_TYPING;

  useEffect(() => {
    const el = listRef.current;
    if (el && (msgs.length > 1 || typing))
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [msgs, typing]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    const saved = restore();
    setMsgs((m) => saved ?? (m.length === 1 ? [bot(greeting())] : m));
  }, []);

  useEffect(() => {
    if (msgs.length > 1) persist(msgs);
  }, [msgs]);

  useEffect(() => {
    const off = onPageHide(flushPersist);
    return () => {
      off();
      flushPersist();
    };
  }, []);

  useEffect(() => idle(warmIndex, 2000), []);

  const loadVoice = async () => {
    if (!voiceMod.current) voiceMod.current = await import('@/lib/chat/voice');
    return voiceMod.current;
  };

  const updatePrefs = (p: VoicePrefs) => {
    prefsRef.current = p;
    setPrefs(p);
    savePrefs(p);
  };

  const stopVoice = () => {
    window.clearTimeout(speakTimer.current);
    voiceMod.current?.stop();
    setSpeakingId(null);
    botReact({ speaking: false });
  };

  const say = async (text: string, msgId: number | null, followUp = false) => {
    if (isMuted()) {
      setVoiceNote('Sound is muted. Use the speaker button to unmute and hear replies.');
      return;
    }
    const v = await loadVoice();
    if (isMuted()) return;
    setVoiceNote('');
    setSpeakingId(msgId);
    const res = await v.speak(text, {
      followUp,
      onStart: () => botReact({ speaking: true }),
      onEnd: () => {
        setSpeakingId((c) => (c === msgId ? null : c));
        botReact({ speaking: false });
      },
    });
    if (res === 'no-voice') {
      setSpeakingId(null);
      updatePrefs({ on: false });
      setVoiceNote(
        'No natural female English voice was found on this device, so voice is unavailable here.'
      );
    } else if (res === 'empty') setSpeakingId(null);
  };

  const toggleVoice = async () => {
    const on = !prefsRef.current.on;
    updatePrefs({ on });
    setVoiceNote('');
    if (on) await say("Voice is on. I'll read my answers out loud, nice and easy.", null);
    else stopVoice();
  };

  const listen = (m: Msg) => {
    if (speakingId === m.id) stopVoice();
    else void say(m.text, m.id, !!m.next?.length);
  };

  useEffect(() => {
    setCanSpeak(voiceSupported());
    const p = readPrefs();
    prefsRef.current = p;
    setPrefs(p);
  }, []);

  useEffect(() => {
    const stopAll = () => voiceMod.current?.stop();
    window.addEventListener('pagehide', stopAll);
    window.addEventListener('beforeunload', stopAll);
    return () => {
      window.removeEventListener('pagehide', stopAll);
      window.removeEventListener('beforeunload', stopAll);
      stopAll();
    };
  }, []);

  useEffect(() => {
    if (muted) stopVoice();
  }, [muted]);

  useEffect(() => {
    if (!open) stopVoice();
  }, [open]);

  useEffect(() => {
    if (open !== wasOpen.current) {
      if (wasOpen.current || open) playSound(open ? 'open' : 'close');
      wasOpen.current = open;
    }
  }, [open]);

  const reply = (question: string, answer: ChatReply) => {
    const now = performance.now();
    if (typing || now - lastSend.current < 700) return;
    lastSend.current = now;
    stopVoice();
    setMsgs((m) => [...m, user(question)]);
    playSound('send');
    setTaps((t) => t + 1);
    setTyping(true);
    botReact({ mood: 'thinking', gesture: 'nod', ms: 900 });
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(
      () => {
        setTyping(false);
        playSound('receive');
        const b = { ...bot(answer), live: !reduce };
        setMsgs((m) => [...m, b]);
        if (prefsRef.current.on && !isMuted()) {
          window.clearTimeout(speakTimer.current);
          speakTimer.current = window.setTimeout(
            () => void say(b.text, b.id, !!b.next?.length),
            180
          );
        }
        botReact({ mood: 'talking', gesture: null, ms: reduce ? 900 : talkTime(answer.text) });
      },
      reduce ? 0 : typingDelay(answer.text)
    );
  };

  const choose = (nodeId: string) => {
    const n = getNode(nodeId);
    if (n) reply(n.label, { ...n, topic: n.id });
  };

  const ask = (q: string) => {
    const text = q.trim().slice(0, MAX_INPUT);
    if (text) {
      const lastBot = [...msgs].reverse().find((m) => m.from === 'bot' && m.topic);
      reply(text, converse(text, lastBot?.topic));
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!canType || !draft.trim()) return;
    ask(draft);
    setDraft('');
  };

  const restart = () => {
    window.clearTimeout(timer.current);
    setTyping(false);
    stopVoice();
    clearPersist();
    setMsgs([bot(greeting())]);
  };

  const last = msgs[msgs.length - 1];

  return (
    <section
      className="mx-chat font-barlow"
      data-open={open || undefined}
      aria-hidden={!open}
      aria-labelledby={`${id}-t`}
      role="dialog"
    >
      <header className="mx-chat-head">
        <span className="mx-chat-avatar" aria-hidden="true">
          <GreenBot mini active={open} onBoop={() => playSound('boop')} />
        </span>
        <div className="min-w-0 flex-1">
          <h2
            id={`${id}-t`}
            className="font-barlow whitespace-nowrap text-[13px] font-semibold text-ink"
          >
            Gus — Automated Assistant
          </h2>
          <p className="truncate text-[11px] text-ink/70">Not a live person · instant answers</p>
        </div>
        <button
          type="button"
          className="mx-icon-btn"
          onClick={restart}
          aria-label="New chat"
          title="New chat"
        >
          <NewChatIcon className="h-5 w-5" />
        </button>
        <button
          type="button"
          className="mx-icon-btn mx-sound-btn"
          onClick={() => {
            if (!muted) stopVoice();
            setMuted(!muted);
          }}
          aria-pressed={muted}
          aria-label={muted ? 'Unmute sound and voice' : 'Mute sound and voice'}
          title={muted ? 'Sound off. Click to turn on' : 'Sound on. Click to mute'}
        >
          <SoundIcon muted={muted} className="h-5 w-5" />
        </button>
        <button
          type="button"
          className="mx-icon-btn"
          onClick={onClose}
          aria-label="Close assistant"
        >
          <CloseIcon className="h-5 w-5" />
        </button>
      </header>

      <div ref={listRef} className="mx-chat-list" aria-live="polite">
        {msgs.map((m) => (
          <div key={m.id} className={`mx-msg ${m.from === 'user' ? 'is-user' : ''}`}>
            {m.live ? (
              <LiveText
                text={m.text}
                onDone={() =>
                  setMsgs((all) => all.map((x) => (x.id === m.id ? { ...x, live: false } : x)))
                }
              />
            ) : (
              <p>{m.text}</p>
            )}
            {m.from === 'bot' && !m.live && canSpeak && (
              <button
                type="button"
                className="mx-listen"
                onClick={() => listen(m)}
                aria-label={speakingId === m.id ? 'Stop listening' : 'Listen to this reply'}
              >
                <SoundIcon muted={false} className="h-3.5 w-3.5" />
                {speakingId === m.id ? 'Stop' : 'Listen'}
              </button>
            )}
            {m.from === 'bot' && !m.live && m.actions && (
              <div className="mt-2 flex flex-wrap gap-2">
                {m.actions.map((a) => (
                  <ActionButton key={a.label} action={a} onNavigate={onClose} />
                ))}
              </div>
            )}
          </div>
        ))}
        {typing && (
          <div className="mx-msg mx-typing" aria-label="Assistant is typing">
            <i />
            <i />
            <i />
          </div>
        )}

        {!typing && last.from === 'bot' && !last.live && last.next && (
          <div className="mx-choices" role="group" aria-label="Choose a topic">
            {last.next.map((nid) => {
              const n = getNode(nid);
              return n ? (
                <button key={nid} type="button" className="mx-chip" onClick={() => choose(nid)}>
                  {n.label}
                </button>
              ) : null;
            })}
          </div>
        )}
        {!typing && msgs.length === 1 && (
          <div className="mx-samples">
            <p className="mx-label">Popular questions</p>
            {SAMPLE_QUESTIONS.map((q) => (
              <button key={q} type="button" className="mx-sample" onClick={() => ask(q)}>
                {q}
              </button>
            ))}
          </div>
        )}
      </div>

      {canSpeak && (
        <div className="mx-voice" role="group" aria-label="Voice replies">
          <button
            type="button"
            className="mx-voice-toggle"
            aria-pressed={prefs.on}
            onClick={() => void toggleVoice()}
          >
            <SoundIcon muted={!prefs.on} className="h-4 w-4" />
            Voice replies {prefs.on ? 'on' : 'off'}
          </button>
          {voiceNote && (
            <span className="mx-voice-note" role="status">
              {voiceNote}
            </span>
          )}
        </div>
      )}

      <form className="mx-chat-input" onSubmit={submit}>
        <input
          ref={inputRef}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value.slice(0, MAX_INPUT));
            botReact({ mood: 'listening', ms: 1200 });
          }}
          disabled={!canType}
          maxLength={300}
          placeholder={
            canType
              ? 'Type your question…'
              : `Pick ${TAPS_BEFORE_TYPING - taps} more option${TAPS_BEFORE_TYPING - taps === 1 ? '' : 's'} to start typing`
          }
          aria-label="Your question"
        />
        <button
          type="submit"
          className="mx-icon-btn mx-send"
          disabled={!canType || !draft.trim()}
          aria-label="Send"
        >
          <SendIcon className="h-5 w-5" />
        </button>
      </form>
      <p className="mx-disclaimer">
        Gus is an automated assistant providing general product information only. Responses do not
        constitute formal engineering certification, system sizing guarantees, or binding
        warranties.
      </p>
    </section>
  );
}

function SoundIcon({ muted, className }: { muted: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z" />
      {muted ? (
        <path d="m16 9.5 4 5m0-5-4 5" />
      ) : (
        <>
          <path d="M15.5 9a4.2 4.2 0 0 1 0 6" />
          <path d="M18 6.5a8 8 0 0 1 0 11" />
        </>
      )}
    </svg>
  );
}

function NewChatIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M20 11a8 8 0 1 0-2.3 5.7" />
      <path d="M20 4v7h-7" />
    </svg>
  );
}

function DatasheetsButton({ label, onNavigate }: { label: string; onNavigate: () => void }) {
  useEffect(() => {
    void import('@/components/hud/DatasheetDrawer');
  }, []);
  return (
    <button
      type="button"
      className="mx-chip is-action"
      onClick={() => {
        onNavigate();
        openDatasheets();
      }}
    >
      {label} →
    </button>
  );
}

function ActionButton({ action: a, onNavigate }: { action: ChatAction; onNavigate: () => void }) {
  if (a.kind === 'datasheets') return <DatasheetsButton label={a.label} onNavigate={onNavigate} />;
  if (a.kind === 'link' && !isSafePath(a.href)) return null;
  if (a.kind === 'link')
    return (
      <Link href={a.href} className="mx-chip is-action" onClick={onNavigate}>
        {a.label} →
      </Link>
    );
  if (a.kind === 'whatsapp')
    return (
      <a
        className="mx-chip is-wa"
        href={whatsappLink(a.text)}
        target="_blank"
        rel="noopener noreferrer"
      >
        <WhatsAppIcon className="h-4 w-4" /> {a.label}
      </a>
    );
  if (a.kind === 'call')
    return (
      <a className="mx-chip is-action" href="/contact">
        {a.label}
      </a>
    );
  return (
    <button type="button" className="mx-chip is-action" onClick={() => openDock('callback')}>
      {a.label}
    </button>
  );
}
