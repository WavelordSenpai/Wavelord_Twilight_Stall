// WAVELORD MIDNIGHT MARKET - Reusable Director Studio - Free, No Login, No Server - Inspired by @syntaix.ai
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Copy,
  Download,
  Film,
  Image as ImageIcon,
  Mic,
  MicOff,
  Music,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  Shuffle,
  Sparkles,
  Square,
  Subtitles,
  Sun,
  Moon,
  Trash2,
  Volume2,
  VolumeX,
  Check,
} from 'lucide-react';
import {
  INITIAL_STATE,
  MarketState,
  ROOF_COLOR_MAP,
  RoofColor,
  STORAGE_KEY,
  Stage,
  VOICE_MOOD_PRESETS,
  VoiceMood,
  getDisplayStallName,
  getRecipeMetrics,
} from './types';
import {
  MENU_DISHES,
  MenuDish,
  RANDOM_STALL_NAMES,
  RANDOM_WISHES,
  STORY,
} from './story';
import { MarketAudioEngine } from './lib/audioEngine';
import {
  exportMusic,
  exportScript,
  exportSubtitles,
  exportVideo,
  generateSingleNameSrtPreview,
  generateSrtText,
  triggerBlobDownload,
} from './lib/exports';
import { createPosterPngBlob } from './lib/posterMaker';
import {
  isSpeechRecognitionSupported,
  loadSpeechVoices,
  pauseSpeaking,
  resumeSpeaking,
  speakText,
  startListeningForName,
  stopSpeaking,
} from './lib/speech';
import { MarketStreetCanvas } from './components/MarketStreetCanvas';
import { StallViewport } from './components/StallViewport';
import { RecipeCircleCanvas } from './components/RecipeCircleCanvas';
import { FilmPreviewCanvas, FilmPreviewHandle } from './components/FilmPreviewCanvas';
import { DirectorBoard } from './components/DirectorBoard';
import { ProgressBar } from './components/ProgressBar';

function loadSavedState(): { state: MarketState; hasSave: boolean } {
  if (typeof window === 'undefined') return { state: INITIAL_STATE, hasSave: false };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { state: INITIAL_STATE, hasSave: false };
    const parsed = JSON.parse(raw) as Partial<MarketState>;
    return {
      hasSave: true,
      state: {
        ...INITIAL_STATE,
        ...parsed,
        stage: 0, // Always start cleanly on Cover so no audio auto-plays before START
        hasSavedNight: true,
        visitedStages: Array.isArray(parsed.visitedStages) ? parsed.visitedStages : [],
        selectedDishes:
          Array.isArray(parsed.selectedDishes) && parsed.selectedDishes.length > 0
            ? parsed.selectedDishes.slice(0, 3)
            : [...INITIAL_STATE.selectedDishes],
        directorOrder:
          Array.isArray(parsed.directorOrder) && parsed.directorOrder.length === 5
            ? parsed.directorOrder
            : [...INITIAL_STATE.directorOrder],
      },
    };
  } catch {
    return { state: INITIAL_STATE, hasSave: false };
  }
}

export default function App() {
  const initialLoaded = useMemo(() => loadSavedState(), []);
  const [state, setState] = useState<MarketState>(initialLoaded.state);
  const [hasSavedNight, setHasSavedNight] = useState(initialLoaded.hasSave);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [autoPlayPaused, setAutoPlayPaused] = useState(false);

  // Loaded SpeechSynthesis voices (waits for voiceschanged)
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voicesReady, setVoicesReady] = useState(false);
  const [voicePlaying, setVoicePlaying] = useState(false);
  const [voicePaused, setVoicePaused] = useState(false);
  const cancelSpeechRef = useRef<(() => void) | null>(null);

  // Stage 1 countdown & lanterns
  const [stage1Progress, setStage1Progress] = useState(0);
  const [litLanternCols, setLitLanternCols] = useState(0);

  // Stage 5 SpeechRecognition with alternatives & brand fix
  const speechSupported = useMemo(() => isSpeechRecognitionSupported(), []);
  const [listening, setListening] = useState(false);
  const [micMessage, setMicMessage] = useState('');
  const [micAlternatives, setMicAlternatives] = useState<string[]>([]);
  const stopListenRef = useRef<(() => void) | null>(null);

  // Copy feedback
  const [srtCopied, setSrtCopied] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  // Stage 7 studio & export state
  const [autoEditStep, setAutoEditStep] = useState<string | null>(null);
  const [autoEditPct, setAutoEditPct] = useState(0);
  const [recording, setRecording] = useState(false);
  const [recordPct, setRecordPct] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [exportNotice, setExportNotice] = useState('');
  const [wavBusy, setWavBusy] = useState(false);
  const [posterBusy, setPosterBusy] = useState(false);

  const audioRef = useRef<MarketAudioEngine | null>(null);
  if (!audioRef.current) {
    audioRef.current = new MarketAudioEngine();
  }
  const filmRef = useRef<FilmPreviewHandle | null>(null);
  const stageAdvanceTimerRef = useRef<number | null>(null);

  const recipeMetrics = getRecipeMetrics(state.recipeTaps);
  const displayStallName = getDisplayStallName(state.stallName);

  // Sync /midnight-market path
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.pathname === '/') {
      try {
        window.history.replaceState(null, '', '/midnight-market');
      } catch {
        // Ignore restricted history in sandboxed frames
      }
    }
  }, []);

  // Load voices reliably (waits for voiceschanged on Android Chrome)
  useEffect(() => {
    let active = true;
    void loadSpeechVoices().then((loaded) => {
      if (!active) return;
      setVoices(loaded);
      setVoicesReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Keep audio engine mute synced with musicEnabled
  useEffect(() => {
    audioRef.current?.setMuted(!state.musicEnabled);
  }, [state.musicEnabled]);

  // Auto-save to localStorage only (no server, no login)
  useEffect(() => {
    try {
      const payload = { ...state, hasSavedNight: true };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  // Clean up when leaving page / unmounting
  useEffect(() => {
    const onHide = () => {
      if (document.hidden) {
        audioRef.current?.stop();
        stopSpeaking();
      }
    };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      if (stageAdvanceTimerRef.current) window.clearTimeout(stageAdvanceTimerRef.current);
      cancelSpeechRef.current?.();
      stopListenRef.current?.();
      stopSpeaking();
      audioRef.current?.dispose();
    };
  }, []);

  const clearAutoTimer = () => {
    if (stageAdvanceTimerRef.current !== null) {
      window.clearTimeout(stageAdvanceTimerRef.current);
      stageAdvanceTimerRef.current = null;
    }
  };

  const pauseAutoBecauseInteracted = () => {
    clearAutoTimer();
    setAutoPlayPaused(true);
  };

  const stopAllAudio = useCallback(() => {
    clearAutoTimer();
    cancelSpeechRef.current?.();
    cancelSpeechRef.current = null;
    stopSpeaking();
    audioRef.current?.stop();
    setVoicePlaying(false);
    setVoicePaused(false);
  }, []);

  const goToStage = useCallback(
    (next: Stage, resetAuto = false) => {
      clearAutoTimer();
      cancelSpeechRef.current?.();
      cancelSpeechRef.current = null;
      stopListenRef.current?.();
      stopListenRef.current = null;
      stopSpeaking();
      setListening(false);
      setVoicePlaying(false);
      setVoicePaused(false);

      // Stop music cleanly when returning to Cover
      if (next === 0) {
        audioRef.current?.stop();
      }
      if (resetAuto) setAutoPlayPaused(false);
      setState((prev) => ({
        ...prev,
        stage: next,
        hasSavedNight: next > 0 || prev.hasSavedNight,
        visitedStages:
          next > 0 && !prev.visitedStages.includes(next)
            ? [...prev.visitedStages, next]
            : prev.visitedStages,
      }));
      if (next > 0) setHasSavedNight(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  // Desktop keyboard shortcuts: Enter = Next stage, Space = Play/Pause preview
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'button') return;

      if (e.key === 'Enter' && state.stage < 7) {
        e.preventDefault();
        goToStage((state.stage + 1) as Stage);
      } else if (e.key === ' ' && state.stage === 7) {
        e.preventDefault();
        filmRef.current?.togglePlayPause();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.stage, goToStage]);

  const toggleMusic = () => {
    setState((prev) => {
      const next = !prev.musicEnabled;
      audioRef.current?.setMuted(!next);
      if (next && prev.stage > 0) {
        audioRef.current?.start(prev.ending === 'share' ? 'Tender' : prev.ending === 'open' ? 'Happy' : 'Cinematic');
      } else {
        audioRef.current?.stop();
      }
      return { ...prev, musicEnabled: next };
    });
  };

  const toggleVoice = () => {
    setState((prev) => {
      const next = !prev.voiceEnabled;
      if (!next) {
        stopSpeaking();
        setVoicePlaying(false);
        setVoicePaused(false);
      }
      return { ...prev, voiceEnabled: next };
    });
  };

  const handleStart = () => {
    setAutoPlayPaused(false);
    setStage1Progress(0);
    setLitLanternCols(0);
    if (state.musicEnabled) {
      audioRef.current?.start('Cinematic');
      audioRef.current?.playChime('lantern');
    }
    goToStage(1, true);
  };

  const handleContinueLastNight = () => {
    if (state.musicEnabled) {
      audioRef.current?.start(state.ending === 'share' ? 'Tender' : 'Warm');
    }
    const resumeStage = state.ending ? 7 : state.recipeTaps >= 4 ? 5 : 3;
    goToStage(resumeStage as Stage, true);
  };

  const handleSurpriseMe = () => {
    const randomName = RANDOM_STALL_NAMES[Math.floor(Math.random() * RANDOM_STALL_NAMES.length)];
    const colors: RoofColor[] = ['red', 'teal', 'gold'];
    const randomRoof = colors[Math.floor(Math.random() * colors.length)];
    const randomEnding = Math.random() > 0.5 ? 'open' : 'share';
    const randomWish = RANDOM_WISHES[Math.floor(Math.random() * RANDOM_WISHES.length)];
    const shuffledDishes = [...MENU_DISHES].sort(() => Math.random() - 0.5).slice(0, 3);

    setState((prev) => ({
      ...prev,
      stallName: randomName,
      roofColor: randomRoof,
      lanternsOn: true,
      wishText: randomWish,
      recipeTaps: 4,
      selectedDishes: shuffledDishes,
      ending: randomEnding,
      stage: 7,
      hasSavedNight: true,
      visitedStages: [1, 2, 3, 4, 5, 6, 7],
    }));
    setHasSavedNight(true);
    if (state.musicEnabled) {
      audioRef.current?.start(randomEnding === 'share' ? 'Tender' : 'Happy');
      audioRef.current?.playChime('unlock');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Stage 1: Auto-advance after 6s unless user starts typing a wish
  useEffect(() => {
    if (state.stage !== 1) return;
    if (state.musicEnabled) audioRef.current?.start('Cinematic');
    if (autoPlayPaused) return;
    const duration = 6000;
    const startMs = performance.now();
    setStage1Progress(0);
    const interval = window.setInterval(() => {
      const pct = Math.min(100, ((performance.now() - startMs) / duration) * 100);
      setStage1Progress(pct);
    }, 80);
    const timer = window.setTimeout(() => goToStage(2), duration);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(timer);
    };
  }, [state.stage, state.musicEnabled, autoPlayPaused, goToStage]);

  const playVoiceNote = useCallback(
    (autoAdvanceWhenDone: boolean, moodOverride?: VoiceMood) => {
      const mood = moodOverride ?? state.voiceMood;
      const preset = VOICE_MOOD_PRESETS[mood];
      const rate = moodOverride ? preset.rate : state.voiceRate;
      const pitch = moodOverride ? preset.pitch : state.voicePitch;
      if (state.musicEnabled) {
        audioRef.current?.start(mood === 'mysterious' ? 'Scary' : mood === 'dramatic' ? 'Cinematic' : 'Warm');
      }
      if (!state.voiceEnabled) {
        if (autoAdvanceWhenDone) {
          stageAdvanceTimerRef.current = window.setTimeout(() => goToStage(3), 2500);
        }
        return;
      }

      cancelSpeechRef.current?.();
      setVoicePlaying(true);
      setVoicePaused(false);
      cancelSpeechRef.current = speakText({
        text: STORY.voiceNote,
        rate,
        pitch,
        voiceURI: state.voiceURI,
        onStart: () => {
          setVoicePlaying(true);
          setVoicePaused(false);
        },
        onEnd: () => {
          setVoicePlaying(false);
          setVoicePaused(false);
          if (autoAdvanceWhenDone) {
            stageAdvanceTimerRef.current = window.setTimeout(() => goToStage(3), 700);
          }
        },
      });
    },
    [goToStage, state.voiceMood, state.voicePitch, state.voiceRate, state.voiceURI, state.voiceEnabled, state.musicEnabled]
  );

  // Stage 2: Start voice note once automatically if not paused
  useEffect(() => {
    if (state.stage !== 2) return;
    if (!autoPlayPaused) {
      const delay = window.setTimeout(() => playVoiceNote(true), 450);
      return () => {
        window.clearTimeout(delay);
        clearAutoTimer();
      };
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.stage]);

  // Stage 4: Recipe puzzle grow handler (r starts at 1.0, +0.8 per tap, caps at r=3.6 / Area=40.7)
  const handleGrowCircle = () => {
    pauseAutoBecauseInteracted();
    setState((prev) => {
      if (prev.recipeTaps >= 5 || getRecipeMetrics(prev.recipeTaps).unlocked) {
        return prev;
      }
      const next = Math.min(5, prev.recipeTaps + 1);
      const nowUnlocked = getRecipeMetrics(next).unlocked;
      if (prev.musicEnabled) {
        audioRef.current?.playChime(nowUnlocked ? 'unlock' : 'lantern');
      }
      return { ...prev, recipeTaps: next };
    });
  };

  const toggleDish = (dish: MenuDish) => {
    setState((prev) => {
      const exists = prev.selectedDishes.includes(dish);
      if (exists) {
        return { ...prev, selectedDishes: prev.selectedDishes.filter((d) => d !== dish) };
      }
      if (prev.selectedDishes.length >= 3) {
        return { ...prev, selectedDishes: [...prev.selectedDishes.slice(1), dish] };
      }
      return { ...prev, selectedDishes: [...prev.selectedDishes, dish] };
    });
  };

  // Stage 5: Better SpeechRecognition with alternatives & Wavelord brand fix
  const handleSpeakStallName = () => {
    pauseAutoBecauseInteracted();
    setMicMessage('');
    setMicAlternatives([]);
    if (listening) {
      stopListenRef.current?.();
      setListening(false);
      return;
    }
    if (!speechSupported) {
      setMicMessage('Your browser does not support live listening. Type it instead.');
      return;
    }
    setListening(true);
    stopListenRef.current = startListeningForName({
      onInterim: (interim) => setMicMessage(`Listening: "${interim}"...`),
      onTranscript: (spoken, alternatives, correctedBrand) => {
        setState((prev) => ({ ...prev, stallName: spoken }));
        setMicAlternatives(alternatives);
        setMicMessage(
          correctedBrand
            ? `Recognized brand name: "${spoken}". Tap an option below if you meant something else.`
            : `Heard: "${spoken}".`
        );
        if (state.musicEnabled) audioRef.current?.playChime('lantern');
      },
      onError: (msg) => setMicMessage(msg),
      onEnd: () => setListening(false),
    });
  };

  const handleCopySrt = async () => {
    const srt = state.stage === 5 ? generateSingleNameSrtPreview(state.stallName) : generateSrtText(state);
    try {
      await navigator.clipboard.writeText(srt);
      setSrtCopied(true);
      window.setTimeout(() => setSrtCopied(false), 2000);
    } catch {
      setExportNotice('Could not copy automatically. Use Download Subtitles .srt.');
    }
  };

  const handleCopyShareText = async () => {
    try {
      await navigator.clipboard.writeText(STORY.shareText);
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 2000);
    } catch {
      setExportNotice('Could not copy share text on this browser.');
    }
  };

  // Stage 6: Ending 3-second hover/tap music preview
  const previewEndingMusic = (choice: 'open' | 'share') => {
    if (!state.musicEnabled) return;
    audioRef.current?.preview(choice === 'open' ? 'Happy' : 'Tender', 3000);
  };

  const handlePickEnding = (choice: 'open' | 'share') => {
    setState((prev) => ({
      ...prev,
      ending: choice,
      voiceMood: choice === 'open' ? 'warm' : 'dramatic',
    }));
    if (state.musicEnabled) {
      audioRef.current?.start(choice === 'open' ? 'Happy' : 'Tender');
      audioRef.current?.playChime('choice');
    }
    if (state.voiceEnabled) {
      const line = choice === 'open' ? STORY.endingA.text : STORY.endingB.text;
      cancelSpeechRef.current?.();
      cancelSpeechRef.current = speakText({
        text: line,
        rate: choice === 'open' ? 1.02 : 0.88,
        pitch: choice === 'open' ? 1.04 : 0.9,
        voiceURI: state.voiceURI,
      });
    }
  };

  const moveBlock = (index: number, delta: -1 | 1) => {
    setState((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.directorOrder.length) return prev;
      const copy = [...prev.directorOrder];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return { ...prev, directorOrder: copy };
    });
  };

  const runAutoEdit = () => {
    const steps = ['Cutting...', 'Adding Titles...', 'Mixing Music...', 'Adding Subtitles...'];
    setAutoEditPct(8);
    setAutoEditStep(steps[0]);
    steps.forEach((label, idx) => {
      window.setTimeout(() => {
        setAutoEditStep(label);
        setAutoEditPct(((idx + 1) / steps.length) * 95);
      }, idx * 850);
    });
    window.setTimeout(() => {
      setAutoEditStep('Film Ready!');
      setAutoEditPct(100);
      setState((prev) => ({ ...prev, filmEdited: true }));
      if (state.musicEnabled) audioRef.current?.playChime('unlock');
    }, steps.length * 850);
  };

  const handleRecord = async () => {
    setExportNotice('');
    const blob = await filmRef.current?.recordFilm();
    if (blob) {
      setRecordedBlob(blob);
      exportVideo(blob);
      setExportNotice('Video recorded and downloaded: midnight-market-film.webm');
    }
  };

  const handleDownloadWav = async () => {
    setWavBusy(true);
    setExportNotice('Rendering music (midnight-market-music.wav)...');
    try {
      await exportMusic(state);
      setExportNotice('Downloaded: midnight-market-music.wav');
    } catch {
      setExportNotice('Could not export WAV music on this browser.');
    } finally {
      setWavBusy(false);
    }
  };

  const handleMakePoster = async () => {
    setPosterBusy(true);
    setExportNotice('Creating 1080×1920 story poster...');
    try {
      const blob = await createPosterPngBlob(state);
      triggerBlobDownload(blob, 'midnight-market-poster.png');
      setExportNotice('Downloaded: midnight-market-poster.png');
    } catch {
      setExportNotice('Could not generate poster PNG on this browser.');
    } finally {
      setPosterBusy(false);
    }
  };

  const handleConfirmClearAll = () => {
    stopAllAudio();
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    setRecordedBlob(null);
    setAutoEditStep(null);
    setAutoEditPct(0);
    setExportNotice('');
    setMicMessage('');
    setMicAlternatives([]);
    setAutoPlayPaused(false);
    setHasSavedNight(false);
    setConfirmClearOpen(false);
    setState({ ...INITIAL_STATE, directorOrder: [...INITIAL_STATE.directorOrder] });
  };

  return (
    <div
      className="min-h-dvh flex flex-col bg-[#081418] text-[#f5efe2] text-base"
      style={{ paddingBottom: 'calc(90px + env(safe-area-inset-bottom))' }}
    >
      {/* Fixed 60px Header — solid surface, clean touch targets, Music & Voice toggles */}
      <header className="fixed top-0 left-0 right-0 z-40 h-[60px] border-b border-[#f5efe2]/15 bg-[#081418] safe-pt">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-2 px-3 sm:px-4">
          <button
            type="button"
            onClick={() => goToStage(0)}
            aria-label="Return to cover page"
            className="min-h-[44px] font-display text-base sm:text-lg font-bold tracking-tight text-[#ffd778] whitespace-nowrap shrink-0 px-1"
          >
            WAVELORD
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleMusic}
              aria-label={state.musicEnabled ? 'Turn music off' : 'Turn music on'}
              aria-pressed={state.musicEnabled}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-2.5 sm:px-3 text-sm font-medium whitespace-nowrap shrink-0 ${
                state.musicEnabled
                  ? 'border-[#f4b942]/50 bg-[#142b31] text-[#ffd778]'
                  : 'border-[#f5efe2]/20 bg-[#081418] text-[#f5efe2]/65'
              }`}
            >
              <Music className="w-4 h-4" />
              <span className="hidden sm:inline">Music</span>
              <span>{state.musicEnabled ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={toggleVoice}
              aria-label={state.voiceEnabled ? 'Turn voice off' : 'Turn voice on'}
              aria-pressed={state.voiceEnabled}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-2.5 sm:px-3 text-sm font-medium whitespace-nowrap shrink-0 ${
                state.voiceEnabled
                  ? 'border-[#f4b942]/50 bg-[#142b31] text-[#ffd778]'
                  : 'border-[#f5efe2]/20 bg-[#081418] text-[#f5efe2]/65'
              }`}
            >
              {state.voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              <span className="hidden sm:inline">Voice</span>
              <span>{state.voiceEnabled ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content with guaranteed padding-top: 90px so header NEVER overlaps any title, tab, or button */}
      <main className="flex-1 flex flex-col pt-[90px]">
        {state.stage > 0 && (
          <ProgressBar
            currentStage={state.stage}
            visitedStages={state.visitedStages}
            onSelectStage={(s) => {
              pauseAutoBecauseInteracted();
              goToStage(s);
            }}
          />
        )}

        {/* ================= STAGE 0: COVER ================= */}
        {state.stage === 0 && (
          <section className="relative flex-1 flex flex-col">
            <div className="relative mx-auto w-full max-w-5xl px-4 pb-8">
              {/* Hero 2D animated market street canvas (fast load, zero Three.js on Stage 0!) */}
              <div className="relative min-h-[430px] sm:min-h-[460px] w-full overflow-hidden rounded-2xl border border-[#f4b942]/25 bg-[#081418]">
                <div className="absolute inset-0">
                  <MarketStreetCanvas animateWakeup={false} />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#081418] via-[#081418]/72 to-[#081418]/55" />
                </div>

                <div className="relative z-10 flex min-h-[430px] sm:min-h-[460px] flex-col items-center justify-center px-5 py-10 text-center">
                  <p className="text-sm font-semibold text-[#ffd778] mb-3">
                    Wavelord Tech · Free In-Browser Film Studio
                  </p>
                  <h1 className="font-display text-3xl sm:text-5xl font-bold leading-tight text-[#fff5dc] [text-wrap:balance]">
                    {STORY.title}
                  </h1>
                  <p className="mt-4 max-w-xl text-base sm:text-lg leading-relaxed text-[#f5efe2]/92">
                    {STORY.subtitle}
                  </p>

                  <div className="mt-7 flex w-full max-w-md flex-col gap-3">
                    <button
                      type="button"
                      onClick={handleStart}
                      aria-label="Start and open the midnight market"
                      className="inline-flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#f4b942] px-6 py-4 text-base font-bold text-[#081418] shadow-xl shadow-black/40 transition hover:bg-[#ffd778] active:scale-[0.98]"
                    >
                      <Play className="w-5 h-5 fill-current" />
                      <span>START - OPEN THE MARKET</span>
                    </button>

                    <div className="flex flex-col sm:flex-row gap-2.5">
                      {hasSavedNight && (
                        <button
                          type="button"
                          onClick={handleContinueLastNight}
                          aria-label="Continue my last saved night"
                          className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#f4b942]/55 bg-[#0e2026] px-4 text-sm font-semibold text-[#ffd778] hover:bg-[#17323b]"
                        >
                          <RotateCcw className="w-4 h-4" />
                          <span>Continue My Last Night</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleSurpriseMe}
                        aria-label="Generate a random story and jump to film"
                        className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#f5efe2]/25 bg-[#0e2026] px-4 text-sm font-semibold text-[#f5efe2] hover:border-[#f4b942]"
                      >
                        <Shuffle className="w-4 h-4 text-[#f4b942]" />
                        <span>Surprise Me</span>
                      </button>
                    </div>
                  </div>

                  <p className="mt-4 text-sm text-[#f5efe2]/82">
                    Free. No login. All on your device.
                  </p>
                </div>
              </div>

              {/* How It Works + Privacy boxes */}
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[#f5efe2]/15 bg-[#0e2026] p-5">
                  <h2 className="font-display text-lg font-semibold text-[#ffd778]">How It Works</h2>
                  <p className="mt-2 text-base leading-relaxed text-[#f5efe2]/90">
                    {STORY.howItWorks}
                  </p>
                </div>
                <div className="rounded-xl border border-[#f5efe2]/15 bg-[#0e2026] p-5">
                  <h2 className="font-display text-lg font-semibold text-[#ffd778]">Privacy First</h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#f5efe2]/85">
                    {STORY.privacyNote}
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ================= STAGE 1: LANTERNS + WISH ================= */}
        {state.stage === 1 && (
          <section className="mx-auto w-full max-w-4xl px-4 py-6 space-y-5 stage-enter">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-[#ffd778]">
                  Stage 1 · Wan 2.2 · Three.js · AudioCraft idea
                </p>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#fff5dc]">
                  Midnight. The market is waking up...
                </h2>
              </div>
              <span className="font-mono text-sm text-[#f5efe2]/75 tabular-nums">
                {Math.min(7, litLanternCols)} / 7 lit
              </span>
            </div>

            <div className="relative h-[300px] sm:h-[380px] w-full overflow-hidden rounded-2xl border border-[#f4b942]/25 bg-[#081418]">
              <MarketStreetCanvas
                animateWakeup={true}
                wishText={state.wishText}
                onLanternLit={(lit) => {
                  setLitLanternCols(lit);
                  if (state.musicEnabled) audioRef.current?.playChime('lantern');
                }}
              />
            </div>

            {/* Extra Feature: Floating Lantern Wish */}
            <div className="rounded-xl border border-[#f5efe2]/15 bg-[#0e2026] p-5 space-y-3">
              <label htmlFor="lantern-wish" className="block text-base font-semibold text-[#fff5dc]">
                Write a wish for the market
              </label>
              <input
                id="lantern-wish"
                type="text"
                maxLength={40}
                value={state.wishText}
                onChange={(e) => {
                  pauseAutoBecauseInteracted();
                  setState((prev) => ({ ...prev, wishText: e.target.value }));
                }}
                placeholder="May everyone find a warm meal tonight..."
                className="min-h-[48px] w-full rounded-lg border border-[#f5efe2]/25 bg-[#081418] px-4 text-base text-[#f5efe2] placeholder:text-[#f5efe2]/45 focus:border-[#f4b942] focus:outline-none"
              />
              <p className="text-sm text-[#f5efe2]/75">
                Your wish floats up inside a glowing lantern above the street.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-[160px] h-2 rounded-full bg-[#f5efe2]/15 overflow-hidden">
                <div
                  className="h-full bg-[#f4b942] rounded-full transition-[width] duration-75"
                  style={{ width: `${autoPlayPaused ? 100 : stage1Progress}%` }}
                />
              </div>
              <button
                type="button"
                onClick={() => goToStage(2)}
                aria-label="Skip to Voice Note stage"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#f4b942] px-6 text-base font-bold text-[#081418] hover:bg-[#ffd778] whitespace-nowrap"
              >
                <span>Skip</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </section>
        )}

        {/* ================= STAGE 2: VOICE NOTE ================= */}
        {state.stage === 2 && (
          <section className="mx-auto w-full max-w-4xl px-4 py-6 space-y-6 stage-enter">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-[#ffd778]">
                  Stage 2 · Fish Speech · Chatterbox idea
                </p>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#fff5dc]">
                  The Old Owner’s Letter
                </h2>
              </div>
              <button
                type="button"
                onClick={() => goToStage(3)}
                aria-label="Skip to Build Stall stage"
                className="min-h-[48px] rounded-lg border border-[#f5efe2]/25 px-4 text-sm font-semibold text-[#ffd778] hover:border-[#f4b942]"
              >
                Skip →
              </button>
            </div>

            <div className="grid gap-6 lg:grid-cols-12 items-start">
              <article className="lg:col-span-7 rounded-2xl border border-[#d6b36c]/45 bg-[#f5ebd6] p-6 sm:p-8 text-[#25180f] shadow-xl">
                <p className="font-mono text-sm font-medium text-[#6e5028]">
                  Found beside the empty stall
                </p>
                <blockquote className="mt-4 font-display italic text-xl sm:text-2xl leading-relaxed text-[#25180f]">
                  “{STORY.voiceNote}”
                </blockquote>
                <p className="mt-6 text-base text-[#5e4221]">
                  — The former keeper of the stall
                </p>
              </article>

              <div className="lg:col-span-5 space-y-5 rounded-2xl border border-[#f5efe2]/15 bg-[#0e2026] p-5">
                <div>
                  <label htmlFor="voice-mood" className="block text-sm font-semibold text-[#f5efe2]">
                    Voice Mood
                  </label>
                  <select
                    id="voice-mood"
                    value={state.voiceMood}
                    onChange={(e) => {
                      pauseAutoBecauseInteracted();
                      const mood = e.target.value as VoiceMood;
                      const preset = VOICE_MOOD_PRESETS[mood];
                      setState((prev) => ({
                        ...prev,
                        voiceMood: mood,
                        voiceRate: preset.rate,
                        voicePitch: preset.pitch,
                      }));
                    }}
                    className="mt-2 min-h-[48px] w-full rounded-lg border border-[#f5efe2]/25 bg-[#081418] px-3 text-base text-[#f5efe2] focus:border-[#f4b942] focus:outline-none"
                  >
                    <option value="mysterious">Mysterious</option>
                    <option value="warm">Warm</option>
                    <option value="dramatic">Dramatic</option>
                  </select>
                </div>

                {/* Device voice picker loaded reliably after voiceschanged */}
                <div>
                  <label htmlFor="device-voice" className="block text-sm font-semibold text-[#f5efe2]">
                    Speaker Voice
                  </label>
                  <select
                    id="device-voice"
                    value={state.voiceURI}
                    onChange={(e) => {
                      pauseAutoBecauseInteracted();
                      setState((prev) => ({ ...prev, voiceURI: e.target.value }));
                    }}
                    className="mt-2 min-h-[48px] w-full rounded-lg border border-[#f5efe2]/25 bg-[#081418] px-3 text-sm text-[#f5efe2] focus:border-[#f4b942] focus:outline-none"
                  >
                    {!voicesReady ? (
                      <option value="">Loading voices...</option>
                    ) : voices.length === 0 ? (
                      <option value="">Default browser voice</option>
                    ) : (
                      <>
                        <option value="">Auto-selected voice</option>
                        {voices.slice(0, 18).map((v) => (
                          <option key={v.voiceURI} value={v.voiceURI}>
                            {v.name} ({v.lang})
                          </option>
                        ))}
                      </>
                    )}
                  </select>
                </div>

                <div>
                  <div className="flex justify-between text-sm mb-1.5">
                    <label htmlFor="voice-speed" className="font-medium text-[#f5efe2]">Speed</label>
                    <span className="font-mono text-[#ffd778] tabular-nums">{state.voiceRate.toFixed(2)}x</span>
                  </div>
                  <input
                    id="voice-speed"
                    type="range"
                    min={0.6}
                    max={1.5}
                    step={0.05}
                    value={state.voiceRate}
                    onChange={(e) => {
                      pauseAutoBecauseInteracted();
                      setState((prev) => ({ ...prev, voiceRate: Number(e.target.value) }));
                    }}
                    className="market-slider w-full"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-sm mb-1.5">
                    <label htmlFor="voice-pitch" className="font-medium text-[#f5efe2]">Pitch</label>
                    <span className="font-mono text-[#ffd778] tabular-nums">{state.voicePitch.toFixed(2)}</span>
                  </div>
                  <input
                    id="voice-pitch"
                    type="range"
                    min={0.5}
                    max={1.6}
                    step={0.05}
                    value={state.voicePitch}
                    onChange={(e) => {
                      pauseAutoBecauseInteracted();
                      setState((prev) => ({ ...prev, voicePitch: Number(e.target.value) }));
                    }}
                    className="market-slider w-full"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      pauseAutoBecauseInteracted();
                      if (voicePaused) {
                        resumeSpeaking();
                        setVoicePaused(false);
                      } else {
                        playVoiceNote(false);
                      }
                    }}
                    aria-label="Play voice note"
                    className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg bg-[#1f7a75] px-2 text-sm font-semibold text-[#f5efe2] hover:bg-[#27938d]"
                  >
                    <Play className="w-4 h-4" />
                    <span>Play</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      pauseSpeaking();
                      setVoicePaused(true);
                    }}
                    aria-label="Pause voice note"
                    className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg border border-[#f5efe2]/25 bg-[#081418] px-2 text-sm font-semibold text-[#f5efe2] hover:border-[#f4b942]"
                  >
                    <Pause className="w-4 h-4" />
                    <span>Pause</span>
                  </button>
                  <button
                    type="button"
                    onClick={stopAllAudio}
                    aria-label="Stop both voice and music"
                    className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg border border-[#c94a38]/60 bg-[#2a1514] px-2 text-sm font-semibold text-[#ffb3a8] hover:bg-[#c94a38] hover:text-white"
                  >
                    <Square className="w-4 h-4" />
                    <span>Stop</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => goToStage(3)}
                  aria-label="Next stage: Build your stall"
                  className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-lg bg-[#f4b942] px-4 text-base font-bold text-[#081418] hover:bg-[#ffd778]"
                >
                  <span>Next</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </section>
        )}

        {/* ================= STAGE 3: BUILD THE STALL (LAZY THREE.JS) ================= */}
        {state.stage === 3 && (
          <section className="mx-auto w-full max-w-6xl px-4 py-6 space-y-5 stage-enter">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-[#ffd778]">
                  Stage 3 · Blender MCP · Three.js idea
                </p>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#fff5dc]">
                  Build Your Midnight Stall
                </h2>
              </div>
              <button
                type="button"
                onClick={() => goToStage(4)}
                aria-label="Skip to Recipe Puzzle stage"
                className="min-h-[48px] rounded-lg border border-[#f5efe2]/25 px-4 text-sm font-semibold text-[#ffd778] hover:border-[#f4b942]"
              >
                Skip →
              </button>
            </div>

            <div className="grid gap-6 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-8 h-[340px] sm:h-[430px] rounded-2xl overflow-hidden border border-[#f4b942]/25 bg-[#09191f]">
                <StallViewport
                  roofColor={state.roofColor}
                  signText={state.stallName}
                  lanternsOn={state.lanternsOn}
                  timeOfDay={state.timeOfDay}
                  onInteract={pauseAutoBecauseInteracted}
                />
              </div>

              <div className="lg:col-span-4 rounded-2xl border border-[#f5efe2]/15 bg-[#0e2026] p-5 flex flex-col justify-between gap-5">
                <div className="space-y-5">
                  <div>
                    <p className="text-sm font-semibold text-[#f5efe2] mb-2">Roof Colour</p>
                    <div className="grid grid-cols-3 gap-2">
                      {(['red', 'teal', 'gold'] as RoofColor[]).map((color) => {
                        const info = ROOF_COLOR_MAP[color];
                        const active = state.roofColor === color;
                        return (
                          <button
                            key={color}
                            type="button"
                            aria-label={`Choose ${info.label} roof colour`}
                            aria-pressed={active}
                            onClick={() => setState((prev) => ({ ...prev, roofColor: color }))}
                            className={`flex min-h-[54px] flex-col items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-sm font-semibold ${
                              active
                                ? 'border-[#ffd778] bg-[#16313a] text-[#fff5dc]'
                                : 'border-[#f5efe2]/20 bg-[#081418] text-[#f5efe2]/80'
                            }`}
                          >
                            <span
                              className="w-5 h-5 rounded-full border border-white/30"
                              style={{ backgroundColor: info.swatch }}
                            />
                            <span>{info.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="stall-sign-stage3" className="block text-sm font-semibold text-[#f5efe2] mb-2">
                      Sign Text
                    </label>
                    <input
                      id="stall-sign-stage3"
                      type="text"
                      maxLength={32}
                      value={state.stallName}
                      onChange={(e) => setState((prev) => ({ ...prev, stallName: e.target.value }))}
                      placeholder="Golden Bowl"
                      className="min-h-[48px] w-full rounded-lg border border-[#f5efe2]/25 bg-[#081418] px-3.5 text-base text-[#f5efe2] placeholder:text-[#f5efe2]/45 focus:border-[#f4b942] focus:outline-none"
                    />
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-[#f5efe2] mb-2">Lanterns</p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        aria-pressed={state.lanternsOn}
                        onClick={() => setState((prev) => ({ ...prev, lanternsOn: true }))}
                        className={`min-h-[48px] rounded-lg border text-sm font-bold ${
                          state.lanternsOn
                            ? 'border-[#f4b942] bg-[#f4b942] text-[#081418]'
                            : 'border-[#f5efe2]/20 bg-[#081418] text-[#f5efe2]/80'
                        }`}
                      >
                        Lanterns ON
                      </button>
                      <button
                        type="button"
                        aria-pressed={!state.lanternsOn}
                        onClick={() => setState((prev) => ({ ...prev, lanternsOn: false }))}
                        className={`min-h-[48px] rounded-lg border text-sm font-bold ${
                          !state.lanternsOn
                            ? 'border-[#f4b942] bg-[#16313a] text-[#fff5dc]'
                            : 'border-[#f5efe2]/20 bg-[#081418] text-[#f5efe2]/80'
                        }`}
                      >
                        Lanterns OFF
                      </button>
                    </div>
                  </div>

                  {/* Extra Feature: Midnight / Dawn toggle */}
                  <div>
                    <p className="text-sm font-semibold text-[#f5efe2] mb-2">Lighting</p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        aria-pressed={state.timeOfDay === 'midnight'}
                        onClick={() => setState((prev) => ({ ...prev, timeOfDay: 'midnight' }))}
                        className={`inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg border text-sm font-semibold ${
                          state.timeOfDay === 'midnight'
                            ? 'border-[#ffd778] bg-[#16313a] text-[#ffd778]'
                            : 'border-[#f5efe2]/20 bg-[#081418] text-[#f5efe2]/80'
                        }`}
                      >
                        <Moon className="w-4 h-4" />
                        <span>Midnight</span>
                      </button>
                      <button
                        type="button"
                        aria-pressed={state.timeOfDay === 'dawn'}
                        onClick={() => setState((prev) => ({ ...prev, timeOfDay: 'dawn' }))}
                        className={`inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg border text-sm font-semibold ${
                          state.timeOfDay === 'dawn'
                            ? 'border-[#ffd778] bg-[#3f3830] text-[#ffe8b6]'
                            : 'border-[#f5efe2]/20 bg-[#081418] text-[#f5efe2]/80'
                        }`}
                      >
                        <Sun className="w-4 h-4" />
                        <span>Dawn</span>
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => goToStage(4)}
                  aria-label="My stall is ready, continue to recipe puzzle"
                  className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-lg bg-[#f4b942] px-4 text-base font-bold text-[#081418] hover:bg-[#ffd778]"
                >
                  <span>My Stall Is Ready</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </section>
        )}

        {/* ================= STAGE 4: RECIPE PUZZLE + 4b MENU BUILDER ================= */}
        {state.stage === 4 && (
          <section className="mx-auto w-full max-w-4xl px-4 py-6 space-y-6 stage-enter">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-[#ffd778]">Stage 4 · Manim idea</p>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#fff5dc]">
                  The Recipe Puzzle
                </h2>
                <p className="mt-1 text-base text-[#f5efe2]/85">{STORY.recipePrompt}</p>
              </div>
              <button
                type="button"
                onClick={() => goToStage(5)}
                aria-label="Skip to Your Name stage"
                className="min-h-[48px] rounded-lg border border-[#f5efe2]/25 px-4 text-sm font-semibold text-[#ffd778] hover:border-[#f4b942]"
              >
                Skip →
              </button>
            </div>

            <div className="grid gap-6 md:grid-cols-12 items-center">
              <div className="md:col-span-7 aspect-square max-h-[380px] w-full">
                <RecipeCircleCanvas taps={state.recipeTaps} />
              </div>

              <div className="md:col-span-5 space-y-4">
                <div className="rounded-xl border border-[#f5efe2]/15 bg-[#0e2026] p-5 space-y-1.5">
                  <p className="font-mono text-xl font-semibold text-[#ffd778]">A = π × r²</p>
                  <p className="font-mono text-base text-[#f5efe2] tabular-nums">
                    r = {recipeMetrics.r.toFixed(1)} · Area = {recipeMetrics.area.toFixed(1)}
                  </p>
                  <p className="text-sm text-[#f5efe2]/72">
                    Starts at r = 1.0, grows +0.8 per tap (max 5 taps).
                  </p>
                </div>

                {recipeMetrics.unlocked && (
                  <div className="rounded-xl border border-[#f4b942]/60 bg-[#183032] p-5 space-y-2">
                    <div className="flex items-center gap-2 text-[#ffd778] text-sm font-bold">
                      <Sparkles className="w-4 h-4" />
                      <span>Unlocked ✓</span>
                    </div>
                    <p className="font-display text-lg text-[#fff5dc] leading-snug">
                      {STORY.recipeSecret}
                    </p>
                    <p className="text-sm text-[#f5efe2]/85">{STORY.recipeSolved}</p>
                  </div>
                )}

                <button
                  type="button"
                  disabled={recipeMetrics.unlocked}
                  onClick={handleGrowCircle}
                  aria-label={recipeMetrics.unlocked ? 'Recipe puzzle unlocked' : 'Grow circle to solve recipe'}
                  className={`inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-lg px-5 text-base font-bold transition ${
                    recipeMetrics.unlocked
                      ? 'bg-[#1f7a75] text-[#fff5dc] opacity-85 cursor-not-allowed'
                      : 'bg-[#1f7a75] text-[#f5efe2] hover:bg-[#27938d] active:scale-[0.98]'
                  }`}
                >
                  {recipeMetrics.unlocked ? (
                    <>
                      <Check className="w-5 h-5" />
                      <span>Unlocked ✓</span>
                    </>
                  ) : (
                    <span>Grow Circle (+0.8)</span>
                  )}
                </button>
              </div>
            </div>

            {/* Stage 4b: Menu Builder (Pick 3 dishes) */}
            <div className="rounded-2xl border border-[#f5efe2]/15 bg-[#0e2026] p-5 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-xl font-semibold text-[#fff5dc]">
                  Menu Builder — Pick 3 Dishes
                </h3>
                <span className="font-mono text-sm text-[#ffd778] tabular-nums">
                  {state.selectedDishes.length} / 3 selected
                </span>
              </div>
              <p className="text-sm text-[#f5efe2]/78">
                Your chosen dishes appear in your exported film script and poster.
              </p>
              <div className="flex flex-wrap gap-2.5">
                {MENU_DISHES.map((dish) => {
                  const active = state.selectedDishes.includes(dish);
                  return (
                    <button
                      key={dish}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleDish(dish)}
                      className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-lg border px-4 text-base font-semibold transition ${
                        active
                          ? 'border-[#ffd778] bg-[#f4b942] text-[#081418]'
                          : 'border-[#f5efe2]/20 bg-[#081418] text-[#f5efe2] hover:border-[#f4b942]/60'
                      }`}
                    >
                      {active && <Check className="w-4 h-4" />}
                      <span>{dish}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => goToStage(5)}
                aria-label="Continue to Your Name stage"
                className="inline-flex min-h-[52px] w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#f4b942] px-7 text-base font-bold text-[#081418] hover:bg-[#ffd778]"
              >
                <span>Unlock Recipe</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </section>
        )}

        {/* ================= STAGE 5: YOUR NAME ================= */}
        {state.stage === 5 && (
          <section className="mx-auto w-full max-w-5xl px-4 py-6 space-y-5 stage-enter">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-[#ffd778]">Stage 5 · WhisperX idea</p>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#fff5dc]">
                  What is your stall called?
                </h2>
              </div>
              <button
                type="button"
                onClick={() => goToStage(6)}
                aria-label="Skip to Choose Ending stage"
                className="min-h-[48px] rounded-lg border border-[#f5efe2]/25 px-4 text-sm font-semibold text-[#ffd778] hover:border-[#f4b942]"
              >
                Skip →
              </button>
            </div>

            <div className="grid gap-6 lg:grid-cols-12 items-start">
              <div className="lg:col-span-7 h-[280px] sm:h-[360px] rounded-2xl overflow-hidden border border-[#f4b942]/25 bg-[#09191f]">
                <StallViewport
                  roofColor={state.roofColor}
                  signText={state.stallName}
                  lanternsOn={state.lanternsOn}
                  timeOfDay={state.timeOfDay}
                  focusSign={true}
                  onInteract={pauseAutoBecauseInteracted}
                />
              </div>

              <div className="lg:col-span-5 space-y-4 rounded-2xl border border-[#f5efe2]/15 bg-[#0e2026] p-5 min-w-0">
                <div>
                  <label htmlFor="stall-name-stage5" className="block text-sm font-semibold text-[#f5efe2] mb-2">
                    Stall Name (display: {displayStallName})
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="stall-name-stage5"
                      type="text"
                      maxLength={32}
                      value={state.stallName}
                      onChange={(e) => setState((prev) => ({ ...prev, stallName: e.target.value }))}
                      placeholder="Golden Bowl"
                      className="min-h-[48px] flex-1 min-w-0 rounded-lg border border-[#f5efe2]/25 bg-[#081418] px-3.5 text-base text-[#f5efe2] placeholder:text-[#f5efe2]/45 focus:border-[#f4b942] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleSpeakStallName}
                      aria-label={listening ? 'Stop listening' : 'Speak stall name'}
                      className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg px-4 text-sm font-bold whitespace-nowrap shrink-0 ${
                        listening
                          ? 'bg-[#c94a38] text-white'
                          : 'bg-[#1f7a75] text-[#f5efe2] hover:bg-[#27938d]'
                      }`}
                    >
                      {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                      <span>{listening ? 'Stop' : 'Speak It'}</span>
                    </button>
                  </div>

                  {!speechSupported && (
                    <p className="mt-2.5 text-sm text-[#ffd778]">
                      Your browser does not support live listening. Type it instead.
                    </p>
                  )}
                  {micMessage && speechSupported && (
                    <p className="mt-2.5 text-sm text-[#ffd778] break-words">{micMessage}</p>
                  )}

                  {/* Quick-pick speech alternatives if browser returned multiple guesses */}
                  {micAlternatives.length > 1 && (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {micAlternatives.map((alt) => (
                        <button
                          key={alt}
                          type="button"
                          onClick={() => setState((prev) => ({ ...prev, stallName: alt }))}
                          className="min-h-[40px] rounded-md border border-[#f4b942]/45 bg-[#081418] px-3 text-sm text-[#f5efe2] hover:bg-[#17323b]"
                        >
                          {alt}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Live SRT Preview + Copy Button */}
                <div className="min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <p className="flex items-center gap-1.5 text-sm font-medium text-[#f5efe2]/85">
                      <Subtitles className="w-4 h-4 text-[#f4b942]" />
                      <span>Live Subtitles (.srt)</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleCopySrt()}
                      aria-label="Copy SRT subtitles to clipboard"
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#f4b942]/45 px-3 text-sm font-semibold text-[#ffd778] hover:bg-[#17323b]"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{srtCopied ? 'Copied ✓' : 'Copy SRT'}</span>
                    </button>
                  </div>
                  <pre className="whitespace-pre-wrap break-words rounded-lg border border-[#f5efe2]/15 bg-[#081418] p-3.5 font-mono text-sm leading-relaxed text-[#f5efe2]/90 tabular-nums">
                    {generateSingleNameSrtPreview(state.stallName)}
                  </pre>
                </div>

                <button
                  type="button"
                  onClick={() => goToStage(6)}
                  aria-label="Put my name on the sign and continue"
                  className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-lg bg-[#f4b942] px-4 text-base font-bold text-[#081418] hover:bg-[#ffd778]"
                >
                  <span>Put My Name On The Sign</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </section>
        )}

        {/* ================= STAGE 6: CHOOSE ENDING ================= */}
        {state.stage === 6 && (
          <section className="mx-auto w-full max-w-4xl px-4 py-6 space-y-6 stage-enter">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-[#ffd778]">Stage 6 · Director Choice</p>
                <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#fff5dc]">
                  Choose Your Ending
                </h2>
                <p className="mt-2 text-base text-[#f5efe2]/82">
                  Hover or tap a card to hear a 3-second music preview for that ending.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!state.ending) setState((prev) => ({ ...prev, ending: 'open' }));
                  goToStage(7);
                }}
                aria-label="Skip to Film Studio stage"
                className="min-h-[48px] rounded-lg border border-[#f5efe2]/25 px-4 text-sm font-semibold text-[#ffd778] hover:border-[#f4b942]"
              >
                Skip →
              </button>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              {[STORY.endingA, STORY.endingB].map((ending) => {
                const selected = state.ending === ending.id;
                return (
                  <button
                    key={ending.id}
                    type="button"
                    aria-pressed={selected}
                    onMouseEnter={() => previewEndingMusic(ending.id)}
                    onClick={() => handlePickEnding(ending.id)}
                    className={`min-h-[180px] text-left rounded-2xl border p-6 sm:p-8 transition active:scale-[0.99] ${
                      selected
                        ? 'border-[#f4b942] bg-[#1a2f32] shadow-xl shadow-black/40'
                        : 'border-[#f5efe2]/20 bg-[#0e2026] hover:border-[#f4b942]/60'
                    }`}
                  >
                    <p className="text-sm font-semibold text-[#ffd778]">{ending.code}</p>
                    <h3 className="mt-2 font-display text-2xl font-bold text-[#fff5dc]">
                      {ending.title}
                    </h3>
                    <p className="mt-3 text-base leading-relaxed text-[#f5efe2]/88">
                      {ending.text}
                    </p>
                    <p className="mt-4 text-sm text-[#f5efe2]/70">
                      Music: {ending.musicLabel}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-center pt-2">
              <button
                type="button"
                disabled={!state.ending}
                onClick={() => goToStage(7)}
                aria-label="Make my film"
                className={`inline-flex min-h-[54px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl px-10 text-base font-bold transition ${
                  state.ending
                    ? 'bg-[#f4b942] text-[#081418] hover:bg-[#ffd778]'
                    : 'bg-[#f5efe2]/12 text-[#f5efe2]/45 cursor-not-allowed'
                }`}
              >
                <Film className="w-5 h-5" />
                <span>Make My Film</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </section>
        )}

        {/* ================= STAGE 7: DIRECTOR BOARD + AUTO EDIT + EXPORT ================= */}
        {state.stage === 7 && (
          <section className="mx-auto w-full max-w-6xl px-4 py-6 space-y-6 stage-enter">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-[#ffd778]">
                  Stage 7 · ComfyUI · MoviePy · FFmpeg · LosslessCut idea
                </p>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#fff5dc]">
                  Director Board &amp; Film Studio
                </h2>
              </div>
              <p className="text-sm text-[#f5efe2]/78 break-words">
                Stall: <strong className="text-[#ffd778]">{displayStallName}</strong> ·{' '}
                {state.ending === 'share' ? STORY.endingB.title : STORY.endingA.title}
              </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-12 items-start">
              {/* Left column: 16:9 preview + trim + auto-edit/record */}
              <div className="lg:col-span-7 space-y-5">
                <FilmPreviewCanvas
                  ref={filmRef}
                  state={state}
                  audioEngine={audioRef.current!}
                  onRecordingStateChange={(isRec, pct) => {
                    setRecording(isRec);
                    setRecordPct(pct);
                  }}
                  onRecordedBlob={(blob) => setRecordedBlob(blob)}
                  onRecordError={(msg) => setExportNotice(msg)}
                />

                <div className="rounded-2xl border border-[#f5efe2]/15 bg-[#0e2026] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-base font-semibold text-[#fff5dc]">
                      <Scissors className="w-4 h-4 text-[#f4b942]" />
                      <span>Trim Film</span>
                    </div>
                    <span className="font-mono text-sm text-[#ffd778] tabular-nums">
                      {state.trimStart.toFixed(0)}s – {state.trimEnd.toFixed(0)}s
                    </span>
                  </div>
                  <p className="text-sm text-[#f5efe2]/78">
                    Cut the boring part. Keep the best part.
                  </p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="trim-start" className="block text-sm text-[#f5efe2]/85 mb-2">
                        Start ({state.trimStart.toFixed(0)}s)
                      </label>
                      <input
                        id="trim-start"
                        type="range"
                        min={0}
                        max={12}
                        step={1}
                        value={state.trimStart}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setState((prev) => ({
                            ...prev,
                            trimStart: Math.min(val, prev.trimEnd - 2),
                          }));
                        }}
                        className="market-slider w-full"
                      />
                    </div>
                    <div>
                      <label htmlFor="trim-end" className="block text-sm text-[#f5efe2]/85 mb-2">
                        End ({state.trimEnd.toFixed(0)}s)
                      </label>
                      <input
                        id="trim-end"
                        type="range"
                        min={3}
                        max={15}
                        step={1}
                        value={state.trimEnd}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setState((prev) => ({
                            ...prev,
                            trimEnd: Math.max(val, prev.trimStart + 2),
                          }));
                        }}
                        className="market-slider w-full"
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#f5efe2]/15 bg-[#0e2026] p-5 space-y-4">
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={runAutoEdit}
                      aria-label="Auto edit my film"
                      className="inline-flex min-h-[50px] flex-1 min-w-[180px] items-center justify-center gap-2 rounded-lg bg-[#1f7a75] px-4 text-base font-semibold text-[#f5efe2] hover:bg-[#27938d]"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Auto Edit My Film</span>
                    </button>

                    <button
                      type="button"
                      disabled={recording}
                      onClick={() => void handleRecord()}
                      aria-label="Record 15 second film video"
                      className={`inline-flex min-h-[50px] flex-1 min-w-[180px] items-center justify-center gap-2 rounded-lg px-4 text-base font-bold ${
                        recording
                          ? 'bg-[#c94a38] text-white cursor-wait'
                          : 'bg-[#f4b942] text-[#081418] hover:bg-[#ffd778]'
                      }`}
                    >
                      <Film className="w-4 h-4" />
                      <span>
                        {recording ? `Recording ${Math.round(recordPct)}%` : 'Record 15s Film'}
                      </span>
                    </button>
                  </div>

                  {autoEditStep && (
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-sm">
                        <span className="font-semibold text-[#ffd778]">{autoEditStep}</span>
                        <span className="font-mono text-[#f5efe2]/80 tabular-nums">
                          {Math.round(autoEditPct)}%
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#f5efe2]/15 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#f4b942] transition-[width] duration-300"
                          style={{ width: `${autoEditPct}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right column: Reusable DirectorBoard + Export + Poster + Share + Clear */}
              <div className="lg:col-span-5 space-y-5">
                <DirectorBoard order={state.directorOrder} onMove={moveBlock} />

                <div className="rounded-2xl border border-[#f5efe2]/15 bg-[#0e2026] p-5 space-y-3">
                  <h3 className="font-display text-xl font-semibold text-[#fff5dc]">
                    Export &amp; Share
                  </h3>
                  <div className="grid gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        exportScript(state);
                        setExportNotice('Downloaded: midnight-market-script.txt');
                      }}
                      className="inline-flex min-h-[48px] w-full items-center justify-between rounded-lg border border-[#f5efe2]/20 bg-[#081418] px-4 text-sm font-semibold text-[#f5efe2] hover:border-[#f4b942]"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Download className="w-4 h-4 text-[#f4b942]" />
                        Download Script .txt
                      </span>
                      <span className="font-mono text-sm text-[#f5efe2]/65">TXT</span>
                    </button>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          exportSubtitles(state);
                          setExportNotice('Downloaded: midnight-market-subtitles.srt');
                        }}
                        className="inline-flex min-h-[48px] flex-1 items-center justify-between rounded-lg border border-[#f5efe2]/20 bg-[#081418] px-4 text-sm font-semibold text-[#f5efe2] hover:border-[#f4b942]"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Subtitles className="w-4 h-4 text-[#f4b942]" />
                          Subtitles .srt
                        </span>
                        <span className="font-mono text-sm text-[#f5efe2]/65">SRT</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCopySrt()}
                        aria-label="Copy full SRT subtitles"
                        className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg border border-[#f4b942]/45 bg-[#081418] px-4 text-sm font-semibold text-[#ffd778] hover:bg-[#17323b] whitespace-nowrap"
                      >
                        <Copy className="w-4 h-4" />
                        <span>{srtCopied ? 'Copied ✓' : 'Copy'}</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={wavBusy}
                      onClick={() => void handleDownloadWav()}
                      className="inline-flex min-h-[48px] w-full items-center justify-between rounded-lg border border-[#f5efe2]/20 bg-[#081418] px-4 text-sm font-semibold text-[#f5efe2] hover:border-[#f4b942] disabled:opacity-50"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Music className="w-4 h-4 text-[#f4b942]" />
                        {wavBusy ? 'Rendering Music...' : 'Download Music .wav'}
                      </span>
                      <span className="font-mono text-sm text-[#f5efe2]/65">WAV</span>
                    </button>

                    <button
                      type="button"
                      disabled={recording}
                      onClick={() => {
                        if (recordedBlob) {
                          exportVideo(recordedBlob);
                          setExportNotice('Downloaded: midnight-market-film.webm');
                        } else {
                          void handleRecord();
                        }
                      }}
                      className="inline-flex min-h-[48px] w-full items-center justify-between rounded-lg border border-[#f4b942]/50 bg-[#162d32] px-4 text-sm font-bold text-[#ffd778] hover:bg-[#1f3b40] disabled:opacity-50"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Film className="w-4 h-4" />
                        Download Video .webm
                      </span>
                      <span className="font-mono text-sm">{recordedBlob ? 'READY' : 'REC'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={posterBusy}
                      onClick={() => void handleMakePoster()}
                      className="inline-flex min-h-[48px] w-full items-center justify-between rounded-lg border border-[#f4b942]/45 bg-[#1b2b2c] px-4 text-sm font-semibold text-[#fff5dc] hover:border-[#ffd778]"
                    >
                      <span className="inline-flex items-center gap-2">
                        <ImageIcon className="w-4 h-4 text-[#f4b942]" />
                        {posterBusy ? 'Making Poster...' : 'Make My Poster (1080×1920)'}
                      </span>
                      <span className="font-mono text-sm text-[#ffd778]">PNG</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleCopyShareText()}
                      className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg border border-[#f5efe2]/20 bg-[#081418] px-4 text-sm font-semibold text-[#ffd778] hover:border-[#f4b942]"
                    >
                      <Copy className="w-4 h-4" />
                      <span>{shareCopied ? 'Copied ✓' : 'Copy Share Text'}</span>
                    </button>
                  </div>

                  {exportNotice && (
                    <p className="text-sm text-[#ffd778] pt-1 break-words">{exportNotice}</p>
                  )}

                  <p className="pt-2 border-t border-[#f5efe2]/12 text-sm leading-relaxed text-[#f5efe2]/75">
                    {STORY.privacyNote}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setConfirmClearOpen(true)}
                  aria-label="Clear all saved progress and start a new night"
                  className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-lg border border-[#c94a38]/60 bg-[#2a1514]/70 px-4 text-sm font-bold text-[#ffc1b8] hover:bg-[#c94a38] hover:text-white"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Clear All - New Night At The Market</span>
                </button>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Always-visible Credits Box + Exact Footer */}
      <div className="mx-auto w-full max-w-6xl px-4 mt-8">
        <aside className="rounded-xl border border-[#f5efe2]/12 bg-[#0b191e] p-4 sm:p-5 text-sm leading-relaxed text-[#f5efe2]/78">
          {STORY.credits}
        </aside>
      </div>

      <footer className="mt-5 border-t border-[#f5efe2]/12 bg-[#061014] px-4 py-6 text-center">
        <p className="mx-auto max-w-3xl text-sm leading-relaxed text-[#f5efe2]/82">
          {STORY.footer}
        </p>
      </footer>

      {/* Clear All Confirmation Modal (exact requested text) */}
      {confirmClearOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-title"
          onClick={() => setConfirmClearOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#f4b942]/35 bg-[#0e2026] p-6 text-[#f5efe2] shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="clear-title" className="font-display text-xl font-bold text-[#ffd778]">
              Start a new night?
            </h2>
            <p className="text-base text-[#f5efe2]/90 leading-relaxed">
              Start a new night? This clears your stall, recipe, and film.
            </p>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="flex-1 min-h-[48px] rounded-lg border border-[#f5efe2]/25 bg-[#081418] text-base font-semibold text-[#f5efe2]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmClearAll}
                className="flex-1 min-h-[48px] rounded-lg bg-[#c94a38] text-base font-bold text-white hover:bg-[#da5a48]"
              >
                Yes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
