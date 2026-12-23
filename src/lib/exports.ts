// WAVELORD MIDNIGHT MARKET - Reusable Director Studio - Free, No Login, No Server - Inspired by @syntaix.ai
import {
  DirectorBlockId,
  MarketState,
  ROOF_COLOR_MAP,
  VOICE_MOOD_PRESETS,
  getExportStallName,
} from '../types';
import { STORY } from '../story';
import { MusicMood, renderMusicWavBlob } from './audioEngine';

export interface FilmSegment {
  id: DirectorBlockId;
  start: number;
  end: number;
  title: string;
  subtitle: string;
  narration: string;
}

export function buildFilmSegments(state: MarketState, forDisplay = true): FilmSegment[] {
  const stallName = getExportStallName(state.stallName);
  const shownName = forDisplay
    ? stallName.charAt(0).toUpperCase() + stallName.slice(1)
    : stallName;
  const totalStart = Math.min(state.trimStart, state.trimEnd - 1);
  const totalEnd = Math.max(state.trimEnd, totalStart + 1);
  const totalDuration = totalEnd - totalStart;
  const count = state.directorOrder.length || 5;
  const perSeg = totalDuration / count;

  const endingLine =
    state.ending === 'share' ? STORY.endingB.text : STORY.endingA.text;

  const dishesText =
    state.selectedDishes.length > 0 ? state.selectedDishes.join(', ') : 'Soup, Roti, Juice';

  const contentMap: Record<DirectorBlockId, Omit<FilmSegment, 'id' | 'start' | 'end'>> = {
    scene: {
      title: `${shownName} · Midnight`,
      subtitle: `Welcome to ${shownName}.`,
      narration: `Welcome to ${shownName}. Midnight. The market is waking up.`,
    },
    voice: {
      title: "The Old Owner's Letter",
      subtitle: STORY.voiceNote,
      narration: STORY.voiceNote,
    },
    recipe: {
      title: 'The Secret Circle',
      subtitle: `${STORY.recipeSecret} Menu: ${dishesText}.`,
      narration: `Math became cooking. ${STORY.recipeSecret}`,
    },
    music: {
      title: 'Warm Street Melody',
      subtitle: `${shownName} glows (${state.lanternsOn ? 'Lanterns ON' : 'Candlelight'}) · ${state.timeOfDay === 'dawn' ? 'Dawn' : 'Midnight'}.`,
      narration: `The roof shines ${ROOF_COLOR_MAP[state.roofColor].label.toLowerCase()} as warm music fills the street.`,
    },
    ending: {
      title: state.ending === 'share' ? STORY.endingB.title : STORY.endingA.title,
      subtitle: endingLine,
      narration: endingLine,
    },
  };

  return state.directorOrder.map((id, idx) => ({
    id,
    start: totalStart + idx * perSeg,
    end: totalStart + (idx + 1) * perSeg,
    ...contentMap[id],
  }));
}

function formatSrtTime(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = Math.floor(clamped % 60);
  const ms = Math.round((clamped - Math.floor(clamped)) * 1000);
  const p2 = (n: number) => String(n).padStart(2, '0');
  const p3 = (n: number) => String(n).padStart(3, '0');
  return `${p2(hrs)}:${p2(mins)}:${p2(secs)},${p3(ms)}`;
}

/** Valid SRT: index, 00:00:00,000 --> 00:00:03,500, text, blank line. Subtitle 1 always welcomes stall name. */
export function generateSrtText(state: MarketState): string {
  const stallName = getExportStallName(state.stallName);
  const segments = buildFilmSegments(state, false);
  const cues: string[] = [];

  segments.forEach((seg, i) => {
    const relStart = seg.start - state.trimStart;
    const relEnd = seg.end - state.trimStart;
    const text = i === 0 ? `Welcome to ${stallName}.` : seg.subtitle;
    cues.push(`${i + 1}\n${formatSrtTime(relStart)} --> ${formatSrtTime(relEnd)}\n${text}`);
  });

  return cues.join('\n\n') + '\n\n';
}

export function generateSingleNameSrtPreview(rawName: string): string {
  const name = getExportStallName(rawName);
  return `1\n00:00:00,000 --> 00:00:03,500\nWelcome to ${name}.\n\n2\n00:00:03,500 --> 00:00:07,000\nThe midnight lanterns are lit for you.\n`;
}

export function generateScriptText(state: MarketState): string {
  const stallName = getExportStallName(state.stallName);
  const moodLabel = VOICE_MOOD_PRESETS[state.voiceMood].label;
  const roofLabel = ROOF_COLOR_MAP[state.roofColor].label;
  const endingTitle =
    state.ending === 'share'
      ? `${STORY.endingB.code}: ${STORY.endingB.title}`
      : `${STORY.endingA.code}: ${STORY.endingA.title}`;
  const dishes = state.selectedDishes.length > 0 ? state.selectedDishes.join(', ') : 'None picked yet';
  const wish = state.wishText.trim() || 'No wish written';
  const segments = buildFilmSegments(state, false);

  const lines = [
    STORY.title,
    'Free In-Browser Film Script',
    '========================================',
    `Stall Name: ${stallName}`,
    `Roof Colour: ${roofLabel}`,
    `Time of Day: ${state.timeOfDay === 'dawn' ? 'Dawn' : 'Midnight'}`,
    `Lanterns: ${state.lanternsOn ? 'ON' : 'OFF'}`,
    `Lantern Wish: ${wish}`,
    `Menu Dishes (3): ${dishes}`,
    `Recipe Secret: ${STORY.recipeSecret}`,
    `Voice Mood: ${moodLabel} (Speed ${state.voiceRate.toFixed(2)}x, Pitch ${state.voicePitch.toFixed(2)})`,
    `Ending Choice: ${endingTitle}`,
    `Trim Window: ${state.trimStart.toFixed(1)}s to ${state.trimEnd.toFixed(1)}s`,
    '',
    'DIRECTOR BOARD ORDER',
    '----------------------------------------',
    state.directorOrder.map((b, i) => `${i + 1}. ${b.toUpperCase()}`).join(' -> '),
    '',
    'SCENES',
    '----------------------------------------',
    ...segments.flatMap((seg, i) => [
      `[${i + 1}] ${seg.title.toUpperCase()} (${seg.start.toFixed(1)}s - ${seg.end.toFixed(1)}s)`,
      `Subtitle: ${i === 0 ? `Welcome to ${stallName}.` : seg.subtitle}`,
      `Narration: "${seg.narration}"`,
      '',
    ]),
    'PRIVACY',
    '----------------------------------------',
    STORY.privacyNote,
    '',
    'CREDIT',
    '----------------------------------------',
    STORY.footer,
    '',
  ];

  return lines.join('\n');
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Reusable export functions (exact requested filenames) */
export function exportScript(state: MarketState): void {
  const blob = new Blob([generateScriptText(state)], { type: 'text/plain;charset=utf-8' });
  triggerBlobDownload(blob, 'midnight-market-script.txt');
}

export function exportSubtitles(state: MarketState): void {
  const blob = new Blob([generateSrtText(state)], { type: 'text/plain;charset=utf-8' });
  triggerBlobDownload(blob, 'midnight-market-subtitles.srt');
}

export async function exportMusic(state: MarketState): Promise<void> {
  const duration = Math.max(4, Math.min(20, state.trimEnd - state.trimStart));
  const mood: MusicMood = state.ending === 'share' ? 'Tender' : 'Happy';
  const blob = await renderMusicWavBlob(mood, duration);
  triggerBlobDownload(blob, 'midnight-market-music.wav');
}

export function exportVideo(blob: Blob): void {
  triggerBlobDownload(blob, 'midnight-market-film.webm');
}
