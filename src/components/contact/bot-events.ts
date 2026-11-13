export type BotMood =
  'idle' | 'happy' | 'thinking' | 'talking' | 'listening' | 'surprised' | 'sleepy' | 'love';
export type BotGesture = 'wave' | 'thumbs' | 'peace' | 'point' | 'hop' | 'nod' | 'look' | null;

export interface BotReaction {
  mood?: BotMood;
  gesture?: BotGesture;
  ms?: number;
  speaking?: boolean;
}

export const BOT_EVENT = 'gb:bot';

export const botReact = (r: BotReaction) =>
  window.dispatchEvent(new CustomEvent<BotReaction>(BOT_EVENT, { detail: r }));
