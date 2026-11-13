'use client';

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { motionValue, useMotionValueEvent, type MotionValue } from 'motion/react';
import { loadScrollEngine, scheduleRefresh } from './engine';
import { useMotionProfile } from './motionProfile';

type StageState = {
  progress: MotionValue<number>;
  isStatic: boolean;
};

const fallbackProgress = motionValue(0);
const StageContext = createContext<StageState>({ progress: fallbackProgress, isStatic: true });

export function useStage() {
  return useContext(StageContext);
}

export function useStageEffect(cb: (progress: number) => void) {
  const { progress } = useContext(StageContext);
  useMotionValueEvent(progress, 'change', cb);
}

export function StageBridge({
  onProgress,
  onLive,
}: {
  onProgress: (v: number) => void;
  onLive?: (live: boolean) => void;
}) {
  const { isStatic } = useContext(StageContext);
  useStageEffect(onProgress);
  useEffect(() => {
    onLive?.(!isStatic);
  }, [isStatic, onLive]);
  return null;
}

type Props = {
  id?: string;
  span: number;
  scrub?: number;
  className?: string;
  pinClassName?: string;
  label?: string;
  mobile?: boolean;
  children: ReactNode;
};

export default function PinStage({
  id,
  span,
  scrub = 1,
  className = '',
  pinClassName = '',
  label,
  mobile = true,
  children,
}: Props) {
  const ref = useRef<HTMLElement>(null);
  const progressRef = useRef<MotionValue<number> | null>(null);
  progressRef.current ??= motionValue(0);
  const progress = progressRef.current;
  const { reduced, compact, narrow } = useMotionProfile();
  const isStatic = reduced || (!mobile && narrow);

  useEffect(() => {
    const el = ref.current;
    if (!el || isStatic) return;
    let cancelled = false;
    let dispose = () => {};
    void loadScrollEngine().then(({ gsap }) => {
      if (cancelled) return;
      const state = { p: progress.get() };
      const tween = gsap.to(state, {
        p: 1,
        ease: 'none',
        onUpdate: () => progress.set(state.p),
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: 'bottom bottom',
          scrub: scrub * 0.45,
          fastScrollEnd: true,
        },
      });
      dispose = () => {
        tween.scrollTrigger?.kill();
        tween.kill();
      };
      scheduleRefresh();
    });
    return () => {
      cancelled = true;
      dispose();
    };
  }, [isStatic, compact, scrub, progress]);

  const style = {
    '--stage-h': `${span}vh`,
    '--stage-h-compact': `${Math.round(span * 0.6)}vh`,
  } as CSSProperties;

  return (
    <StageContext.Provider value={{ progress, isStatic }}>
      <section
        ref={ref}
        id={id}
        aria-label={label}
        className={`mx-stage ${className}`}
        data-static={isStatic ? 'true' : undefined}
        data-mobile={mobile ? undefined : 'off'}
        data-compact={compact ? 'true' : undefined}
        style={style}
      >
        <div className={`mx-stage-pin ${pinClassName}`}>{children}</div>
      </section>
    </StageContext.Provider>
  );
}
