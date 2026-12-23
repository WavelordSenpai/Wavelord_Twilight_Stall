// WAVELORD MIDNIGHT MARKET - Reusable Director Studio - Free, No Login, No Server - Inspired by @syntaix.ai
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { MarketState, ROOF_COLOR_MAP, getDisplayStallName } from '../types';
import { buildFilmSegments } from '../lib/exports';
import { MarketAudioEngine } from '../lib/audioEngine';
import { speakText, stopSpeaking } from '../lib/speech';

export interface FilmPreviewHandle {
  recordFilm: () => Promise<Blob | null>;
  playFromStart: () => void;
  togglePlayPause: () => void;
  stopPlayback: () => void;
}

interface FilmPreviewCanvasProps {
  state: MarketState;
  audioEngine: MarketAudioEngine;
  onRecordingStateChange?: (recording: boolean, progress: number) => void;
  onRecordedBlob?: (blob: Blob) => void;
  onRecordError?: (message: string) => void;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

export const FilmPreviewCanvas = forwardRef<FilmPreviewHandle, FilmPreviewCanvasProps>(
  function FilmPreviewCanvas(
    { state, audioEngine, onRecordingStateChange, onRecordedBlob, onRecordError },
    ref
  ) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const stateRef = useRef(state);
    stateRef.current = state;

    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(state.trimStart);

    const playingRef = useRef(false);
    const playheadRef = useRef(state.trimStart);
    const lastSegmentIdRef = useRef<string | null>(null);
    const recordingRef = useRef(false);

    useEffect(() => {
      if (!playingRef.current) {
        playheadRef.current = state.trimStart;
        setCurrentTime(state.trimStart);
      }
    }, [state.trimStart]);

    const renderFrame = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
      const s = stateRef.current;
      const segments = buildFilmSegments(s, true);
      const seg =
        segments.find((item) => t >= item.start && t <= item.end) || segments[segments.length - 1];
      const segProgress = Math.max(
        0,
        Math.min(1, (t - seg.start) / Math.max(0.1, seg.end - seg.start))
      );
      const rc = ROOF_COLOR_MAP[s.roofColor];
      const safeName = getDisplayStallName(s.stallName);
      const isDawn = s.timeOfDay === 'dawn';

      // Background respecting Midnight / Dawn toggle
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      if (isDawn) {
        bg.addColorStop(0, '#36566c');
        bg.addColorStop(0.58, '#8d7362');
        bg.addColorStop(1, '#262322');
      } else if (seg.id === 'ending' && s.ending === 'share') {
        bg.addColorStop(0, '#0f272e');
        bg.addColorStop(0.55, '#19353a');
        bg.addColorStop(1, '#102026');
      } else {
        bg.addColorStop(0, '#08151a');
        bg.addColorStop(0.6, '#10242c');
        bg.addColorStop(1, '#09151a');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const haze = ctx.createRadialGradient(w * 0.5, h * 0.62, 10, w * 0.5, h * 0.62, w * 0.55);
      haze.addColorStop(0, s.lanternsOn ? 'rgba(244, 185, 66, 0.24)' : 'rgba(31, 122, 117, 0.16)');
      haze.addColorStop(1, 'rgba(8, 20, 24, 0)');
      ctx.fillStyle = haze;
      ctx.fillRect(0, 0, w, h);

      const groundY = h * 0.72;
      ctx.fillStyle = isDawn ? '#2c2927' : '#0d1b20';
      ctx.fillRect(0, groundY, w, h - groundY);
      ctx.fillStyle = 'rgba(244, 185, 66, 0.06)';
      for (let gx = 0; gx < w; gx += 72) {
        ctx.fillRect(gx + 8, groundY + 12, 48, 8);
        ctx.fillRect(gx + 34, groundY + 34, 48, 8);
      }

      // Flanking town silhouettes & warm windows
      const houses = [
        { x: 0.04, w: 0.11, h: 0.34 },
        { x: 0.15, w: 0.09, h: 0.28 },
        { x: 0.76, w: 0.1, h: 0.31 },
        { x: 0.86, w: 0.11, h: 0.36 },
      ];
      houses.forEach((hs, idx) => {
        const hx = hs.x * w;
        const hw = hs.w * w;
        const hh = hs.h * h;
        ctx.fillStyle = isDawn ? '#27292c' : '#0a181e';
        ctx.fillRect(hx, groundY - hh, hw, hh);
        ctx.beginPath();
        ctx.moveTo(hx - 10, groundY - hh);
        ctx.lineTo(hx + hw / 2, groundY - hh - 28);
        ctx.lineTo(hx + hw + 10, groundY - hh);
        ctx.closePath();
        ctx.fill();

        const winAlpha =
          seg.id === 'ending' && s.ending === 'share'
            ? 0.65 + segProgress * 0.35
            : s.lanternsOn
              ? 0.45
              : 0.16;
        ctx.fillStyle = `rgba(255, 204, 102, ${winAlpha})`;
        ctx.fillRect(hx + hw * 0.25, groundY - hh + 34 + (idx % 2) * 14, hw * 0.2, 22);
        ctx.fillRect(hx + hw * 0.56, groundY - hh + 34 + (idx % 2) * 14, hw * 0.2, 22);
      });

      // Overhead lanterns
      const count = 9;
      ctx.strokeStyle = 'rgba(20, 18, 16, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.14);
      ctx.quadraticCurveTo(w * 0.5, h * 0.26, w, h * 0.14);
      ctx.stroke();

      for (let i = 0; i < count; i++) {
        const u = (i + 0.5) / count;
        const lx = u * w;
        const ly = (1 - u) * (1 - u) * h * 0.14 + 2 * (1 - u) * u * h * 0.26 + u * u * h * 0.14;
        const sway = Math.sin(t * 2.1 + i * 0.9) * 4;
        const lit = s.lanternsOn && (seg.id !== 'scene' || u <= segProgress * 1.18 + 0.08);
        if (lit) {
          const glow = ctx.createRadialGradient(lx + sway, ly + 22, 2, lx + sway, ly + 22, 48);
          glow.addColorStop(0, 'rgba(255, 204, 92, 0.72)');
          glow.addColorStop(1, 'rgba(255, 160, 48, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(lx + sway, ly + 22, 48, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = lit ? (i % 3 === 0 ? '#ff6f42' : '#ffd166') : '#382c24';
        ctx.beginPath();
        ctx.ellipse(lx + sway, ly + 22, 11, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#261710';
        ctx.fillRect(lx + sway - 6, ly + 6, 12, 4);
      }

      // Hero food stall
      const stallW = 300;
      const stallX = w / 2 - stallW / 2;
      const counterTopY = groundY - 82;

      ctx.fillStyle = '#2d1a11';
      ctx.fillRect(stallX + 12, groundY - 210, 14, 210);
      ctx.fillRect(stallX + stallW - 26, groundY - 210, 14, 210);
      ctx.fillStyle = '#5a3925';
      ctx.fillRect(stallX + 16, counterTopY, stallW - 32, 82);
      ctx.fillStyle = '#7e5336';
      ctx.fillRect(stallX + 4, counterTopY - 10, stallW - 8, 14);

      const stripes = 6;
      const sw = (stallW + 40) / stripes;
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 === 0 ? rc.hex : rc.darkHex;
        ctx.fillRect(stallX - 20 + i * sw, groundY - 244, sw, 48);
      }
      ctx.fillStyle = rc.trimHex;
      ctx.fillRect(stallX - 20, groundY - 200, stallW + 40, 8);

      // Signboard (auto-fit long names)
      ctx.fillStyle = '#21130c';
      ctx.fillRect(w / 2 - 126, groundY - 188, 252, 46);
      ctx.strokeStyle = rc.trimHex;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(w / 2 - 122, groundY - 184, 244, 38);
      ctx.fillStyle = '#fff3d1';
      let fSize = 21;
      while (fSize > 12) {
        ctx.font = `700 ${fSize}px Fraunces, Georgia, serif`;
        if (ctx.measureText(safeName).width <= 224) break;
        fSize -= 1;
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(safeName, w / 2, groundY - 165);

      // Pot & steam
      ctx.fillStyle = '#d49d3a';
      ctx.beginPath();
      ctx.roundRect(stallX + 54, counterTopY - 38, 62, 30, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 244, 220, 0.45)';
      ctx.lineWidth = 3;
      for (let p = 0; p < 3; p++) {
        const sx = stallX + 68 + p * 16;
        const offset = (t * 28 + p * 18) % 58;
        ctx.beginPath();
        ctx.moveTo(sx, counterTopY - 40 - offset);
        ctx.quadraticCurveTo(sx + Math.sin(t * 3 + p) * 10, counterTopY - 56 - offset, sx, counterTopY - 72 - offset);
        ctx.stroke();
      }

      if (seg.id === 'recipe') {
        const r = 34 + segProgress * 56;
        ctx.fillStyle = 'rgba(10, 28, 34, 0.62)';
        ctx.beginPath();
        ctx.arc(w / 2, h * 0.36, r + 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffd778';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(w / 2, h * 0.36, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#fff3d1';
        ctx.font = '600 18px "JetBrains Mono", monospace';
        ctx.fillText('A = π × r²', w / 2, h * 0.36);
      }

      if (seg.id === 'voice') {
        ctx.save();
        ctx.translate(w * 0.19, h * 0.42);
        ctx.rotate(-0.04);
        ctx.fillStyle = '#f5ebd6';
        ctx.fillRect(-74, -52, 148, 104);
        ctx.strokeStyle = '#c89b3c';
        ctx.lineWidth = 2;
        ctx.strokeRect(-66, -44, 132, 88);
        ctx.fillStyle = '#3a2618';
        ctx.font = 'italic 600 14px Fraunces, Georgia, serif';
        ctx.fillText('Old Owner’s Note', 0, -18);
        ctx.fillStyle = 'rgba(58, 38, 24, 0.45)';
        ctx.fillRect(-48, 0, 96, 4);
        ctx.fillRect(-48, 14, 78, 4);
        ctx.fillRect(-48, 28, 62, 4);
        ctx.restore();
      }

      if (seg.id === 'music') {
        for (let b = 0; b < 7; b++) {
          const barH = 14 + Math.abs(Math.sin(t * 5.2 + b * 0.8)) * 42;
          ctx.fillStyle = 'rgba(244, 185, 66, 0.72)';
          ctx.fillRect(w * 0.16 + b * 12, h * 0.56 - barH, 6, barH);
          ctx.fillRect(w * 0.76 + b * 12, h * 0.56 - barH, 6, barH);
        }
      }

      if (seg.id === 'ending') {
        if (s.ending === 'share') {
          for (let f = 0; f < 10; f++) {
            const fx = w * (0.1 + ((f * 0.09 + 0.04) % 0.8));
            const fy = groundY - 40 - ((segProgress * 220 + f * 38) % 280);
            ctx.fillStyle = 'rgba(255, 209, 102, 0.85)';
            ctx.beginPath();
            ctx.arc(fx + Math.sin(t * 1.6 + f) * 8, fy, 7, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          [0.29, 0.35, 0.41, 0.59, 0.66, 0.72].forEach((px, idx) => {
            const x = px * w + Math.sin(t * 1.4 + idx) * 4;
            const bob = Math.abs(Math.sin(t * 3.2 + idx * 1.3)) * 5;
            ctx.fillStyle = '#0e1b20';
            ctx.beginPath();
            ctx.arc(x, groundY - 62 - bob, 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.roundRect(x - 13, groundY - 48 - bob, 26, 48, 8);
            ctx.fill();
          });
        }
      }

      // Top scrim + title
      const topScrim = ctx.createLinearGradient(0, 0, 0, 96);
      topScrim.addColorStop(0, 'rgba(6, 15, 19, 0.82)');
      topScrim.addColorStop(1, 'rgba(6, 15, 19, 0)');
      ctx.fillStyle = topScrim;
      ctx.fillRect(0, 0, w, 96);

      ctx.textAlign = 'center';
      ctx.font = '700 26px Fraunces, Georgia, serif';
      ctx.fillStyle = '#ffd778';
      ctx.fillText(seg.title, w / 2, 42);

      // Subtitle scrim
      const botScrim = ctx.createLinearGradient(0, h - 108, 0, h);
      botScrim.addColorStop(0, 'rgba(6, 15, 19, 0)');
      botScrim.addColorStop(0.4, 'rgba(6, 15, 19, 0.72)');
      botScrim.addColorStop(1, 'rgba(6, 15, 19, 0.94)');
      ctx.fillStyle = botScrim;
      ctx.fillRect(0, h - 108, w, 108);

      ctx.font = '500 22px "DM Sans", sans-serif';
      const subLines = wrapLines(ctx, seg.subtitle, w - 110);
      const startY = h - 32 - (subLines.length - 1) * 26;
      subLines.forEach((line, i) => {
        ctx.fillStyle = 'rgba(0,0,0,0.85)';
        ctx.fillText(line, w / 2 + 1, startY + i * 26 + 2);
        ctx.fillStyle = '#f5efe2';
        ctx.fillText(line, w / 2, startY + i * 26);
      });

      ctx.textAlign = 'right';
      ctx.font = '500 14px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(245, 239, 226, 0.8)';
      ctx.fillText(`${t.toFixed(1)}s`, w - 24, 34);

      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(244, 185, 66, 0.9)';
      ctx.fillText('WAVELORD · MIDNIGHT MARKET', 24, 34);
    };

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let rafId = 0;
      let prev = performance.now();

      const loop = (now: number) => {
        const dt = Math.min((now - prev) / 1000, 0.1);
        prev = now;
        const s = stateRef.current;

        if (playingRef.current) {
          playheadRef.current += dt;
          if (playheadRef.current >= s.trimEnd) {
            playheadRef.current = s.trimEnd;
            if (!recordingRef.current) {
              playingRef.current = false;
              setIsPlaying(false);
              stopSpeaking();
              audioEngine.stop();
            }
          }
          setCurrentTime(playheadRef.current);

          const segs = buildFilmSegments(s, true);
          const activeSeg = segs.find(
            (item) => playheadRef.current >= item.start && playheadRef.current <= item.end
          );
          if (activeSeg && activeSeg.id !== lastSegmentIdRef.current && !recordingRef.current) {
            lastSegmentIdRef.current = activeSeg.id;
            if (s.voiceEnabled) {
              speakText({
                text: activeSeg.narration,
                rate: s.voiceRate,
                pitch: s.voicePitch,
                voiceURI: s.voiceURI,
              });
            }
          }
        }

        renderFrame(ctx, canvas.width, canvas.height, playheadRef.current);
        rafId = requestAnimationFrame(loop);
      };

      rafId = requestAnimationFrame(loop);
      return () => {
        cancelAnimationFrame(rafId);
        stopSpeaking();
      };
    }, [audioEngine]);

    const startPlayback = (fromStart = false) => {
      const s = stateRef.current;
      if (fromStart || playheadRef.current >= s.trimEnd - 0.1) {
        playheadRef.current = s.trimStart;
        lastSegmentIdRef.current = null;
      }
      if (s.musicEnabled) {
        audioEngine.start(s.ending === 'share' ? 'Tender' : 'Happy');
      }
      playingRef.current = true;
      setIsPlaying(true);
    };

    const stopPlayback = () => {
      playingRef.current = false;
      setIsPlaying(false);
      stopSpeaking();
      audioEngine.stop();
    };

    const togglePlayPause = () => {
      if (playingRef.current) stopPlayback();
      else startPlayback(false);
    };

    const recordFilm = async (): Promise<Blob | null> => {
      const canvas = canvasRef.current;
      if (!canvas) {
        onRecordError?.('Recording not supported on this browser. Use Export Script + Subtitles instead.');
        return null;
      }
      if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
        onRecordError?.('Recording not supported on this browser. Use Export Script + Subtitles instead.');
        return null;
      }

      const s = stateRef.current;
      const durationSec = Math.max(2, Math.min(15, s.trimEnd - s.trimStart));
      if (s.musicEnabled) {
        audioEngine.start(s.ending === 'share' ? 'Tender' : 'Happy');
      }

      const canvasStream = canvas.captureStream(30);
      const audioStream = audioEngine.getMediaStream();
      const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];
      if (audioStream) {
        audioStream.getAudioTracks().forEach((tr) => tracks.push(tr));
      }
      const combined = new MediaStream(tracks);

      const mimeCandidates = [
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm',
      ];
      const supportedMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';

      return new Promise((resolve) => {
        try {
          const recorder = supportedMime
            ? new MediaRecorder(combined, { mimeType: supportedMime })
            : new MediaRecorder(combined);
          const chunks: BlobPart[] = [];

          recorder.ondataavailable = (ev) => {
            if (ev.data && ev.data.size > 0) chunks.push(ev.data);
          };
          recorder.onerror = () => {
            recordingRef.current = false;
            playingRef.current = false;
            setIsPlaying(false);
            onRecordingStateChange?.(false, 0);
            onRecordError?.('Recording not supported on this browser. Use Export Script + Subtitles instead.');
            resolve(null);
          };
          recorder.onstop = () => {
            recordingRef.current = false;
            playingRef.current = false;
            setIsPlaying(false);
            audioEngine.stop();
            onRecordingStateChange?.(false, 100);
            const blob = new Blob(chunks, { type: supportedMime || 'video/webm' });
            onRecordedBlob?.(blob);
            resolve(blob);
          };

          recordingRef.current = true;
          playheadRef.current = s.trimStart;
          lastSegmentIdRef.current = null;
          playingRef.current = true;
          setIsPlaying(true);
          onRecordingStateChange?.(true, 0);
          recorder.start(250);

          const startMs = performance.now();
          const progressTimer = window.setInterval(() => {
            const pct = Math.min(100, ((performance.now() - startMs) / (durationSec * 1000)) * 100);
            onRecordingStateChange?.(true, pct);
            if (pct >= 100) {
              window.clearInterval(progressTimer);
              if (recorder.state !== 'inactive') {
                recorder.stop();
              }
            }
          }, 120);
        } catch {
          recordingRef.current = false;
          onRecordingStateChange?.(false, 0);
          onRecordError?.('Recording not supported on this browser. Use Export Script + Subtitles instead.');
          resolve(null);
        }
      });
    };

    useImperativeHandle(ref, () => ({
      recordFilm,
      playFromStart: () => startPlayback(true),
      togglePlayPause,
      stopPlayback,
    }));

    const duration = Math.max(0.1, state.trimEnd - state.trimStart);
    const pct = Math.max(0, Math.min(100, ((currentTime - state.trimStart) / duration) * 100));

    return (
      <div className="space-y-3">
        <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[#f4b942]/30 bg-[#081418] shadow-2xl">
          <canvas
            ref={canvasRef}
            width={960}
            height={540}
            className="block w-full h-full object-cover"
            aria-label="16:9 Midnight Market film preview"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={togglePlayPause}
            aria-label={isPlaying ? 'Pause film preview' : 'Play film preview'}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#f4b942] px-5 py-2.5 text-base font-bold text-[#081418] transition hover:bg-[#ffd778] active:scale-[0.98] whitespace-nowrap"
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            <span>{isPlaying ? 'Pause Preview' : 'Play Preview'}</span>
          </button>

          <button
            type="button"
            onClick={() => startPlayback(true)}
            aria-label="Watch my film again from the start"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-[#f4b942]/50 bg-[#0e2026] px-4 py-2.5 text-sm font-semibold text-[#ffd778] transition hover:bg-[#16313a] whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Watch My Film Again</span>
          </button>

          <div className="flex-1 min-w-[160px] space-y-1.5">
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#f5efe2]/15">
              <div
                className="h-full rounded-full bg-[#f4b942] transition-[width] duration-75"
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="flex justify-between font-mono text-sm text-[#f5efe2]/80 tabular-nums">
              <span>{currentTime.toFixed(1)}s</span>
              <span>
                {state.trimStart.toFixed(0)}s – {state.trimEnd.toFixed(0)}s
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }
);
