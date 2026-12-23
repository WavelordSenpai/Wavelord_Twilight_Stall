// WAVELORD MIDNIGHT MARKET - Reusable Director Studio - Free, No Login, No Server - Inspired by @syntaix.ai
import { MenuDish, STORY } from './story';

export type Stage = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type VoiceMood = 'mysterious' | 'warm' | 'dramatic';

export type RoofColor = 'red' | 'teal' | 'gold';

export type TimeOfDay = 'midnight' | 'dawn';

export type EndingChoice = 'open' | 'share' | null;

export type DirectorBlockId = 'scene' | 'voice' | 'recipe' | 'music' | 'ending';

export interface MarketState {
  stage: Stage;
  visitedStages: Stage[];
  voiceMood: VoiceMood;
  voiceURI: string;
  voiceRate: number;
  voicePitch: number;
  roofColor: RoofColor;
  stallName: string; // Kept verbatim as user typed (original preserved for exports)
  lanternsOn: boolean;
  timeOfDay: TimeOfDay;
  wishText: string;
  recipeTaps: number; // 0..5, unlocks at r = 3.6 (tap 4)
  selectedDishes: MenuDish[];
  ending: EndingChoice;
  directorOrder: DirectorBlockId[];
  trimStart: number;
  trimEnd: number;
  filmEdited: boolean;
  musicEnabled: boolean;
  voiceEnabled: boolean;
  hasSavedNight: boolean;
}

export const STAGE_LABELS: { stage: Stage; label: string }[] = [
  { stage: 1, label: 'Lanterns' },
  { stage: 2, label: 'Voice' },
  { stage: 3, label: 'Stall' },
  { stage: 4, label: 'Recipe' },
  { stage: 5, label: 'Your Name' },
  { stage: 6, label: 'Ending' },
  { stage: 7, label: 'Film' },
];

export const DEFAULT_DIRECTOR_ORDER: DirectorBlockId[] = [
  'scene',
  'voice',
  'recipe',
  'music',
  'ending',
];

export const DIRECTOR_BLOCK_META: Record<
  DirectorBlockId,
  { title: string; subtitle: string; toolIdea: string }
> = {
  scene: {
    title: 'Scene',
    subtitle: 'Midnight street wakes up',
    toolIdea: 'Wan 2.2 · Three.js',
  },
  voice: {
    title: 'Voice',
    subtitle: "The old owner's note",
    toolIdea: 'Fish Speech · Chatterbox',
  },
  recipe: {
    title: 'Recipe',
    subtitle: 'The circle reveals the secret',
    toolIdea: 'Manim',
  },
  music: {
    title: 'Music',
    subtitle: 'Warm street melody rises',
    toolIdea: 'AudioCraft · Web Audio',
  },
  ending: {
    title: 'Ending',
    subtitle: 'Your final choice plays out',
    toolIdea: 'ComfyUI · MoviePy',
  },
};

export const CREDIT_TOOLS: string[] = [
  'Wan 2.2',
  'Manim',
  'Blender MCP',
  'Three.js',
  'ComfyUI',
  'FFmpeg',
  'MoviePy',
  'LosslessCut',
  'WhisperX',
  'Fish Speech',
  'Chatterbox',
  'AudioCraft',
];

export const VOICE_NOTE_TEXT = STORY.voiceNote;
export const RECIPE_SECRET_TEXT = STORY.recipeSecret;

export const VOICE_MOOD_PRESETS: Record<
  VoiceMood,
  { label: string; rate: number; pitch: number; note: string }
> = {
  mysterious: {
    label: 'Mysterious',
    rate: 0.86,
    pitch: 0.78,
    note: 'Hushed, unhurried, like a secret shared after midnight.',
  },
  warm: {
    label: 'Warm',
    rate: 0.96,
    pitch: 1.0,
    note: 'Kind and steady, like an old friend across the counter.',
  },
  dramatic: {
    label: 'Dramatic',
    rate: 0.82,
    pitch: 0.9,
    note: 'Measured and resonant, ready for the opening shot.',
  },
};

export const ROOF_COLOR_MAP: Record<
  RoofColor,
  { label: string; hex: string; darkHex: string; trimHex: string; swatch: string }
> = {
  red: {
    label: 'Red',
    hex: '#b93f32',
    darkHex: '#7d261d',
    trimHex: '#ffd778',
    swatch: '#c94a38',
  },
  teal: {
    label: 'Teal',
    hex: '#1c7c76',
    darkHex: '#114d49',
    trimHex: '#f4d380',
    swatch: '#1f7a75',
  },
  gold: {
    label: 'Gold',
    hex: '#c98e27',
    darkHex: '#8a5d14',
    trimHex: '#fff0c4',
    swatch: '#f4b942',
  },
};

export const INITIAL_STATE: MarketState = {
  stage: 0,
  visitedStages: [],
  voiceMood: 'warm',
  voiceURI: '',
  voiceRate: 0.96,
  voicePitch: 1.0,
  roofColor: 'red',
  stallName: 'Golden Bowl',
  lanternsOn: true,
  timeOfDay: 'midnight',
  wishText: '',
  recipeTaps: 0,
  selectedDishes: ['Soup', 'Roti', 'Juice'],
  ending: null,
  directorOrder: [...DEFAULT_DIRECTOR_ORDER],
  trimStart: 0,
  trimEnd: 15,
  filmEdited: false,
  musicEnabled: true,
  voiceEnabled: true,
  hasSavedNight: false,
};

export const STORAGE_KEY = 'wavelord_midnight_market_v2';

/** Display helper: trims whitespace, falls back to "Golden Bowl", capitalizes first letter only. */
export function getDisplayStallName(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return 'Golden Bowl';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

/** Export helper: keeps exact original spelling, falls back to "Golden Bowl" only if empty. */
export function getExportStallName(raw: string): string {
  const trimmed = (raw || '').trim();
  return trimmed || 'Golden Bowl';
}

/** Recipe puzzle math helper: starts at r=1.0, grows +0.8 per tap, caps at r=3.6 (Area=40.7). */
export function getRecipeMetrics(taps: number): {
  r: number;
  area: number;
  unlocked: boolean;
  clampedTaps: number;
} {
  const clampedTaps = Math.max(0, Math.min(5, taps));
  const r = Math.min(3.6, Number((1.0 + clampedTaps * 0.8).toFixed(1)));
  const area = Number((Math.PI * r * r).toFixed(1));
  return { r, area, unlocked: r >= 3.6, clampedTaps };
}
