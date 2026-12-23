// WAVELORD MIDNIGHT MARKET - Reusable Director Studio - Free, No Login, No Server - Inspired by @syntaix.ai

export interface SpeakOptions {
  text: string;
  rate: number;
  pitch: number;
  voiceURI?: string;
  onStart?: () => void;
  onEnd?: () => void;
}

export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    'SpeechSynthesisUtterance' in window
  );
}

/** Loads available voices reliably, waiting for voiceschanged on Android Chrome. */
export function loadSpeechVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!isSpeechSynthesisSupported()) return Promise.resolve([]);
  const existing = window.speechSynthesis.getVoices();
  if (existing && existing.length > 0) return Promise.resolve(existing);

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.speechSynthesis.removeEventListener('voiceschanged', onChanged);
      resolve(window.speechSynthesis.getVoices() || []);
    };
    const onChanged = () => finish();
    window.speechSynthesis.addEventListener('voiceschanged', onChanged);
    window.setTimeout(finish, 1800);
  });
}

export function stopSpeaking(): void {
  if (!isSpeechSynthesisSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore browser speech cancel edge cases
  }
}

export function pauseSpeaking(): void {
  if (!isSpeechSynthesisSupported()) return;
  try {
    window.speechSynthesis.pause();
  } catch {
    // Ignore
  }
}

export function resumeSpeaking(): void {
  if (!isSpeechSynthesisSupported()) return;
  try {
    window.speechSynthesis.resume();
  } catch {
    // Ignore
  }
}

export function speakText({ text, rate, pitch, voiceURI, onStart, onEnd }: SpeakOptions): () => void {
  if (!isSpeechSynthesisSupported()) {
    onStart?.();
    const fallbackId = window.setTimeout(() => onEnd?.(), Math.max(2500, text.length * 55));
    return () => window.clearTimeout(fallbackId);
  }

  let finished = false;
  const finishOnce = () => {
    if (finished) return;
    finished = true;
    onEnd?.();
  };

  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = Math.max(0.5, Math.min(1.8, rate));
    utter.pitch = Math.max(0.4, Math.min(1.8, pitch));
    utter.volume = 1;

    const voices = window.speechSynthesis.getVoices();
    const chosen =
      (voiceURI && voices.find((v) => v.voiceURI === voiceURI)) ||
      voices.find((v) => /en[-_](GB|US|IN|AU)/i.test(v.lang) && /natural|google|samantha|daniel/i.test(v.name)) ||
      voices.find((v) => /^en/i.test(v.lang)) ||
      voices[0];
    if (chosen) utter.voice = chosen;

    const maxWaitMs = Math.max(4500, (text.length * 85) / Math.max(0.6, rate) + 2500);
    const guardTimer = window.setTimeout(finishOnce, maxWaitMs);

    utter.onstart = () => onStart?.();
    utter.onend = () => {
      window.clearTimeout(guardTimer);
      finishOnce();
    };
    utter.onerror = () => {
      window.clearTimeout(guardTimer);
      finishOnce();
    };

    window.speechSynthesis.speak(utter);

    return () => {
      window.clearTimeout(guardTimer);
      finished = true;
      stopSpeaking();
    };
  } catch {
    onStart?.();
    const fallbackId = window.setTimeout(finishOnce, 3000);
    return () => window.clearTimeout(fallbackId);
  }
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionResultEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionResultEventLike {
  results: {
    length: number;
    [index: number]: {
      length: number;
      isFinal?: boolean;
      [altIndex: number]: {
        transcript: string;
        confidence?: number;
      };
    };
  };
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

/**
 * Only fixes known phonetic mishearings of the creator's brand name "Wavelord"
 * (such as "way of lord", "wave lord", "way of the lord").
 * All other user words are kept completely untouched!
 */
export function fixKnownBrandMishearing(raw: string): { text: string; correctedBrand: boolean } {
  const trimmed = raw.trim().replace(/[.,!?]+$/g, '');
  const brandPatterns = [
    /\bway\s+of\s+(?:the\s+)?lord\b/i,
    /\bwaive\s*lord\b/i,
    /\bwave\s+lord\b/i,
    /\bwave\s+laud\b/i,
    /\bway\s+lord\b/i,
    /\bwaveload\b/i,
    /\bwave\s+load\b/i,
  ];
  let updated = trimmed;
  let corrected = false;
  for (const re of brandPatterns) {
    if (re.test(updated)) {
      updated = updated.replace(re, 'Wavelord');
      corrected = true;
    }
  }
  return { text: updated.slice(0, 32), correctedBrand: corrected };
}

export function startListeningForName(handlers: {
  onInterim?: (text: string) => void;
  onTranscript: (text: string, alternatives: string[], correctedBrand: boolean) => void;
  onError: (message: string) => void;
  onEnd: () => void;
}): (() => void) | null {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) {
    handlers.onError('Your browser does not support live listening. Type it instead.');
    handlers.onEnd();
    return null;
  }

  try {
    const recognition = new Ctor();
    // Match device language if English, otherwise default cleanly to en-US
    const userLang = typeof navigator !== 'undefined' && /^en/i.test(navigator.language)
      ? navigator.language
      : 'en-US';
    recognition.lang = userLang;
    recognition.interimResults = true;
    recognition.maxAlternatives = 5;
    recognition.continuous = false;

    recognition.onresult = (event) => {
      const lastIdx = event.results.length - 1;
      const result = event.results[lastIdx];
      if (!result) return;

      const rawAlts: string[] = [];
      for (let i = 0; i < result.length; i++) {
        const t = result[i]?.transcript?.trim();
        if (t) rawAlts.push(t);
      }
      if (rawAlts.length === 0) return;

      if (!result.isFinal) {
        const fixed = fixKnownBrandMishearing(rawAlts[0]);
        handlers.onInterim?.(fixed.text);
        return;
      }

      const best = fixKnownBrandMishearing(rawAlts[0]);
      const uniqueAlts = Array.from(
        new Set(rawAlts.map((a) => a.trim().replace(/[.,!?]+$/g, '').slice(0, 32)))
      ).filter(Boolean);
      // Include raw original if brand correction happened so user can always choose verbatim
      if (best.correctedBrand && !uniqueAlts.includes(best.text)) {
        uniqueAlts.unshift(best.text);
      }
      handlers.onTranscript(best.text, uniqueAlts.slice(0, 4), best.correctedBrand);
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed') {
        handlers.onError('Microphone permission denied. Type your stall name instead.');
      } else if (event.error === 'no-speech') {
        handlers.onError('No voice heard. Tap Speak It and say the name clearly, or type it.');
      } else {
        handlers.onError('Your browser does not support live listening. Type it instead.');
      }
    };
    recognition.onend = () => handlers.onEnd();

    recognition.start();
    return () => {
      try {
        recognition.stop();
      } catch {
        // Ignore stop error if already ended
      }
    };
  } catch {
    handlers.onError('Your browser does not support live listening. Type it instead.');
    handlers.onEnd();
    return null;
  }
}
