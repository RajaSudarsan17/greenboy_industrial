'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { BOT_EVENT, type BotGesture, type BotMood, type BotReaction } from './bot-events';

const IDLE_GESTURES: Exclude<BotGesture, null>[] = ['wave', 'thumbs', 'peace', 'look', 'hop'];
const SLEEP_AFTER = 30000;

export default function GreenBot({
  active = false,
  mini = false,
  onBoop,
}: {
  active?: boolean;
  mini?: boolean;
  onBoop?: () => void;
}) {
  const boop = useRef(onBoop);
  boop.current = onBoop;
  const ref = useRef<SVGSVGElement>(null);
  const uid = useId().replace(/:/g, '');
  const [mood, setMood] = useState<BotMood>('idle');
  const [gesture, setGesture] = useState<BotGesture>(null);
  const [speaking, setSpeaking] = useState(false);
  const moodRef = useRef<BotMood>('idle');
  const busyUntil = useRef(0);
  const timers = useRef<{ mood?: number; gesture?: number }>({});
  moodRef.current = mood;

  const react = useRef((r: BotReaction) => {
    if (r.speaking !== undefined) {
      setSpeaking(r.speaking);
      if (r.mood === undefined && r.gesture === undefined) return;
    }
    const ms = r.ms ?? 1800;
    const t = timers.current;
    if (r.mood) {
      window.clearTimeout(t.mood);
      setMood(r.mood);
      if (r.mood !== 'idle') t.mood = window.setTimeout(() => setMood('idle'), ms);
    }
    if (r.gesture !== undefined) {
      window.clearTimeout(t.gesture);
      setGesture(r.gesture);
      if (r.gesture) t.gesture = window.setTimeout(() => setGesture(null), Math.min(ms, 2200));
    }
    busyUntil.current = performance.now() + ms;
  }).current;

  useEffect(() => {
    const on = (e: Event) => react((e as CustomEvent<BotReaction>).detail);
    window.addEventListener(BOT_EVENT, on);
    return () => window.removeEventListener(BOT_EVENT, on);
  }, [react]);

  useEffect(() => {
    if (active && !mini) react({ mood: 'happy', gesture: 'wave', ms: 1600 });
  }, [active, mini, react]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = timers.current;
    let raf = 0;
    let lookX = 0;
    let lookY = 0;
    let tilt = 0;
    let lastY = window.scrollY;
    let scrollNow = lastY;
    let wroteX = '';
    let wroteY = '';
    let wroteTilt = '';
    let scrolled = false;
    let settle = 0;
    let near = false;
    let lastActivity = performance.now();
    let idleTimer = 0;
    let sleepTimer = 0;
    let glanceTimer = 0;
    let lastPointer = 0;

    const write = () => {
      raf = 0;
      if (scrolled) {
        scrolled = false;
        const y = scrollNow;
        const dy = y - lastY;
        tilt = Math.max(-14, Math.min(14, dy * 0.6));
        lastY = y;
        if (Math.abs(dy) > 160 && performance.now() > busyUntil.current)
          react({ mood: 'surprised', ms: 900 });
      }
      const sx = lookX.toFixed(2);
      const sy = lookY.toFixed(2);
      const st = `${tilt.toFixed(1)}deg`;
      if (sx !== wroteX) el.style.setProperty('--look-x', (wroteX = sx));
      if (sy !== wroteY) el.style.setProperty('--look-y', (wroteY = sy));
      if (st !== wroteTilt) el.style.setProperty('--tilt', (wroteTilt = st));
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(write);
    };

    const wake = () => {
      lastActivity = performance.now();
      if (moodRef.current === 'sleepy') react({ mood: 'surprised', gesture: 'wave', ms: 1400 });
      window.clearTimeout(sleepTimer);
      sleepTimer = window.setTimeout(sleep, SLEEP_AFTER);
    };
    const sleep = () => {
      if (performance.now() - lastActivity >= SLEEP_AFTER - 50 && !reduce)
        react({ mood: 'sleepy', gesture: null, ms: 10 * 60 * 1000 });
    };

    const onPointer = (e: PointerEvent) => {
      wake();
      lastPointer = performance.now();
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height * 0.4);
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 260);
      lookX = (dx / d) * k;
      lookY = (dy / d) * k;
      queue();
      const isNear = d < 150;
      if (isNear !== near) {
        near = isNear;
        if (near && moodRef.current === 'idle') react({ mood: 'happy', ms: 1400 });
      }
    };
    const onScroll = () => {
      wake();
      scrollNow = window.scrollY;
      scrolled = true;
      queue();
      window.clearTimeout(settle);
      settle = window.setTimeout(() => {
        tilt = 0;
        queue();
      }, 140);
    };
    const onClick = () => {
      if (mini) boop.current?.();
      react({ mood: 'happy', gesture: 'hop', ms: 1200 });
    };

    const glance = () => {
      glanceTimer = window.setTimeout(
        () => {
          if (performance.now() - lastPointer > 2500 && moodRef.current !== 'sleepy') {
            lookX = Math.random() * 1.4 - 0.7;
            lookY = Math.random() * 0.9 - 0.45;
            queue();
          }
          glance();
        },
        1400 + Math.random() * 2200
      );
    };

    const scheduleIdle = () => {
      idleTimer = window.setTimeout(
        () => {
          const quiet = performance.now() > busyUntil.current && moodRef.current === 'idle';
          if (quiet && !document.hidden) {
            const g = IDLE_GESTURES[Math.floor(Math.random() * IDLE_GESTURES.length)];
            react({
              gesture: g,
              mood: g === 'thumbs' || g === 'peace' ? 'happy' : undefined,
              ms: 1800,
            });
          }
          scheduleIdle();
        },
        7000 + Math.random() * 7000
      );
    };

    window.addEventListener('keydown', wake, { passive: true });
    el.addEventListener('pointerdown', onClick);
    if (!reduce) {
      window.addEventListener('pointermove', onPointer, { passive: true });
      glance();
      if (!mini) {
        window.addEventListener('scroll', onScroll, { passive: true });
        t.gesture = window.setTimeout(
          () => react({ mood: 'happy', gesture: 'wave', ms: 2200 }),
          2600
        );
        scheduleIdle();
        sleepTimer = window.setTimeout(sleep, SLEEP_AFTER);
      }
    }
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(settle);
      window.clearTimeout(idleTimer);
      window.clearTimeout(sleepTimer);
      window.clearTimeout(glanceTimer);
      window.clearTimeout(t.mood);
      window.clearTimeout(t.gesture);
      window.removeEventListener('keydown', wake);
      el.removeEventListener('pointerdown', onClick);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('scroll', onScroll);
    };
  }, [react, mini]);

  return (
    <svg
      ref={ref}
      viewBox="0 0 120 132"
      className={`mx-bot ${active ? 'is-active' : ''} ${mini ? 'is-mini' : ''}`}
      data-mood={mood}
      data-gesture={gesture ?? undefined}
      data-speaking={speaking || undefined}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`gbBotBody${uid}`} cx="36%" cy="26%" r="82%">
          <stop offset="0" stopColor="#abee8d" />
          <stop offset="0.42" stopColor="#6fd248" />
          <stop offset="0.8" stopColor="#409225" />
          <stop offset="1" stopColor="#286617" />
        </radialGradient>
        <linearGradient id={`gbBotArm${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#87de62" />
          <stop offset="0.55" stopColor="#4ea032" />
          <stop offset="1" stopColor="#34761d" />
        </linearGradient>
        <radialGradient id={`gbBotPod${uid}`} cx="40%" cy="32%" r="78%">
          <stop offset="0" stopColor="#e3fdd8" />
          <stop offset="0.5" stopColor="#92de70" />
          <stop offset="1" stopColor="#3f8826" />
        </radialGradient>
        <radialGradient id={`gbBotEye${uid}`} cx="44%" cy="38%" r="68%">
          <stop offset="0" stopColor="#f5feef" />
          <stop offset="0.55" stopColor="#b6f896" />
          <stop offset="1" stopColor="#7fdd53" />
        </radialGradient>
        <linearGradient id={`gbBotSheen${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.75" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`gbBotVisor${uid}`} cx="50%" cy="35%" r="70%">
          <stop offset="0" stopColor="#20341c" />
          <stop offset="1" stopColor="#081206" />
        </radialGradient>
        <radialGradient id={`gbBotGlow${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#abf788" stopOpacity="0.9" />
          <stop offset="1" stopColor="#abf788" stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse className="mx-bot-shadow" cx="60" cy="126" rx="26" ry="4.5" fill="#000" />

      <g className="mx-bot-float">
        <g className="mx-bot-hop">
          <g className="mx-bot-lean">
            <ellipse
              className="mx-bot-thrust"
              cx="60"
              cy="112"
              rx="14"
              ry="7"
              fill={`url(#gbBotGlow${uid})`}
            />

            <path d="M60 22 V10" stroke="#32701c" strokeWidth="3" strokeLinecap="round" />
            <circle className="mx-bot-bulb" cx="60" cy="8" r="5" fill="#bdf9a2" />

            <g className="mx-bot-arm-l">
              <rect x="10" y="68" width="14" height="24" rx="7" fill={`url(#gbBotArm${uid})`} />
              <g className="mx-hand mx-hand-point">
                <circle cx="17" cy="94" r="5.5" fill="#6bc744" />
                <rect x="15" y="97" width="4" height="10" rx="2" fill="#94e371" />
              </g>
            </g>

            <g className="mx-bot-arm-r">
              <rect x="96" y="68" width="14" height="24" rx="7" fill={`url(#gbBotArm${uid})`} />
              <g className="mx-hand mx-hand-thumbs">
                <circle cx="103" cy="95" r="6" fill="#6bc744" />
                <rect x="100.5" y="98" width="5" height="9" rx="2.5" fill="#94e371" />
              </g>
              <g className="mx-hand mx-hand-peace">
                <circle cx="103" cy="94" r="5.5" fill="#6bc744" />
                <rect
                  x="98.5"
                  y="96"
                  width="4"
                  height="10"
                  rx="2"
                  fill="#94e371"
                  transform="rotate(14 100.5 96)"
                />
                <rect
                  x="103.5"
                  y="96"
                  width="4"
                  height="10"
                  rx="2"
                  fill="#94e371"
                  transform="rotate(-14 105.5 96)"
                />
              </g>
            </g>

            <g className="mx-bot-pods">
              <circle cx="16" cy="56" r="7" fill={`url(#gbBotPod${uid})`} />
              <circle cx="16" cy="56" r="3" fill="#286617" fillOpacity="0.55" />
              <circle cx="104" cy="56" r="7" fill={`url(#gbBotPod${uid})`} />
              <circle cx="104" cy="56" r="3" fill="#286617" fillOpacity="0.55" />
            </g>

            <path
              className="mx-bot-body"
              d="M60 20c13 0 22 8 23 18 11 1 19 10 19 22v26c0 15-12 26-27 26H45c-15 0-27-11-27-26V60c0-12 8-21 19-22 1-10 10-18 23-18Z"
              fill={`url(#gbBotBody${uid})`}
            />
            <ellipse
              cx="46"
              cy="34"
              rx="15"
              ry="5.5"
              fill={`url(#gbBotSheen${uid})`}
              opacity="0.45"
              transform="rotate(-22 46 34)"
            />
            <path
              d="M83 38c11 1 19 10 19 22v26c0 11-6 20-15 24"
              stroke="#defcce"
              strokeOpacity="0.5"
              strokeWidth="2"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M36 106Q60 112 84 106"
              stroke="#e24a32"
              strokeOpacity="0.9"
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M37 42c2-9 10-15 20-15"
              stroke="#d5fbc4"
              strokeOpacity="0.6"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
            />

            <rect
              x="30"
              y="46"
              width="60"
              height="30"
              rx="15"
              fill={`url(#gbBotVisor${uid})`}
              stroke="#b1ef92"
              strokeOpacity="0.4"
              strokeWidth="1"
            />
            <path
              d="M36 53c9-3.5 27-4.5 40-1.5l-5 9c-10-2.2-23-2.2-34 .8Z"
              fill={`url(#gbBotSheen${uid})`}
              opacity="0.2"
            />

            <g className="mx-bot-eyes">
              <g className="mx-eyes mx-eyes-normal">
                <g className="mx-bot-eye">
                  <ellipse cx="47" cy="61" rx="6" ry="7" fill={`url(#gbBotEye${uid})`} />
                  <circle cx="45" cy="58.5" r="1.7" fill="#fff" fillOpacity="0.9" />
                </g>
                <g className="mx-bot-eye">
                  <ellipse cx="73" cy="61" rx="6" ry="7" fill={`url(#gbBotEye${uid})`} />
                  <circle cx="71" cy="58.5" r="1.7" fill="#fff" fillOpacity="0.9" />
                </g>
              </g>
              <g
                className="mx-eyes mx-eyes-happy"
                fill="none"
                stroke="#abf788"
                strokeWidth="3.5"
                strokeLinecap="round"
              >
                <path d="M41 63q6-8 12 0M67 63q6-8 12 0" />
              </g>
              <g className="mx-eyes mx-eyes-wide">
                <circle cx="47" cy="61" r="8" fill="#d3fbc1" />
                <circle cx="73" cy="61" r="8" fill="#d3fbc1" />
                <circle cx="47" cy="61" r="3" fill="#081206" />
                <circle cx="73" cy="61" r="3" fill="#081206" />
              </g>
              <g
                className="mx-eyes mx-eyes-sleep"
                stroke="#abf788"
                strokeWidth="3"
                strokeLinecap="round"
              >
                <path d="M41 62h12M67 62h12" />
              </g>
              <g className="mx-eyes mx-eyes-love" fill="#ff7a9a">
                <path d="M47 67l-6-6a3.4 3.4 0 0 1 6-4 3.4 3.4 0 0 1 6 4Z" />
                <path d="M73 67l-6-6a3.4 3.4 0 0 1 6-4 3.4 3.4 0 0 1 6 4Z" />
              </g>
              <g className="mx-eyes mx-eyes-think">
                <ellipse cx="44" cy="57" rx="5" ry="6" fill="#abf788" />
                <ellipse cx="70" cy="57" rx="5" ry="6" fill="#abf788" />
              </g>
            </g>

            <g className="mx-mouth mx-mouth-smile">
              <path
                d="M46 86c8 7 20 7 28 0"
                stroke="#1b3d0f"
                strokeWidth="4"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M44 85l-2-3M76 85l2-3"
                stroke="#1b3d0f"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </g>
            <ellipse
              className="mx-mouth mx-mouth-open"
              cx="60"
              cy="89"
              rx="7"
              ry="5"
              fill="#1b3d0f"
            />
            <circle className="mx-mouth mx-mouth-o" cx="60" cy="89" r="4" fill="#1b3d0f" />
            <path
              className="mx-mouth mx-mouth-flat"
              d="M52 89h16"
              stroke="#1b3d0f"
              strokeWidth="4"
              strokeLinecap="round"
            />

            <g className="mx-bot-chest">
              <path
                d="M59.4 103.5 C57 99 53.5 96.5 52 97.6 C51 98.6 53.2 103.8 59.4 103.5Z"
                fill="#bdf9a2"
              />
              <path
                d="M60.6 103.5 C63 99 66.5 96.5 68 97.6 C69 98.6 66.8 103.8 60.6 103.5Z"
                fill="#e6fddb"
              />
            </g>
          </g>
        </g>
      </g>

      <g transform="translate(94 14)">
        <g className="mx-emote">
          <circle r="11" fill="rgb(255 255 255 / 0.92)" />
          <path
            className="mx-emote-i mx-emote-heart"
            d="M0 5l-5.5-5.5a3.2 3.2 0 0 1 5.5-3.3 3.2 3.2 0 0 1 5.5 3.3Z"
            fill="#ff5c85"
          />
          <g className="mx-emote-i mx-emote-q" fill="#32701c">
            <path
              d="M-3.2-2.4a3.2 3.2 0 1 1 4.6 2.9c-1.1.5-1.4 1.1-1.4 2.2"
              fill="none"
              stroke="#32701c"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <circle cy="5.8" r="1.5" />
          </g>
          <g className="mx-emote-i mx-emote-x" fill="#e0653a">
            <path d="M0-6V1.6" stroke="#e0653a" strokeWidth="2.8" strokeLinecap="round" />
            <circle cy="5.4" r="1.6" />
          </g>
          <path
            className="mx-emote-i mx-emote-z"
            d="M-6.5-1.5h4.6l-4.6 5h4.6M1.9-1.5h4.6l-4.6 5h4.6"
            fill="none"
            stroke="#32701c"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            className="mx-emote-i mx-emote-spark"
            d="M0-6l1.6 4.4L6 0l-4.4 1.6L0 6l-1.6-4.4L-6 0l4.4-1.6Z"
            fill="#e8b520"
          />
        </g>
      </g>
    </svg>
  );
}
