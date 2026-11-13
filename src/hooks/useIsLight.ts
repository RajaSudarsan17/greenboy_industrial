'use client';

import { useSyncExternalStore } from 'react';
import { getTheme, onThemeChange } from '@/lib/theme';

const subscribe = (cb: () => void) => onThemeChange(cb);
const snapshot = () => getTheme() === 'light';
const serverSnapshot = () => true;

export function useIsLight() {
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot);
}
