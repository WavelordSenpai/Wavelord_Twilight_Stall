// WAVELORD MIDNIGHT MARKET - Reusable Director Studio - Free, No Login, No Server - Inspired by @syntaix.ai
import { useEffect, useRef } from 'react';
import { ROOF_COLOR_MAP, RoofColor, TimeOfDay, getDisplayStallName } from '../types';

interface FallbackStall2DProps {
  roofColor: RoofColor;
  signText: string;
  lanternsOn: boolean;
  timeOfDay: TimeOfDay;
  className?: string;
}

/**
 * 2D HTML5 Canvas fallback matching exact roof colors, sign text, lanterns ON/OFF,
 * and Midnight/Dawn lighting whenever Three.js/WebGL is unavailable or fails.
 */
export function FallbackStall2D({
  roofColor,
  signText,
  lanternsOn,
  timeOfDay,
  className = '',
}: FallbackStall2DProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const t = (now - start) / 1000;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(260, Math.round(rect.width));
      const h = Math.max(220, Math.round(rect.height));
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const isDawn = timeOfDay === 'dawn';
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      if (isDawn) {
        bg.addColorStop(0, '#3a5d73');
        bg.addColorStop(0.55, '#9d7c66');
        bg.addColorStop(1, '#312b29');
      } else {
        bg.addColorStop(0, '#08171d');
        bg.addColorStop(0.6, '#10272f');
        bg.addColorStop(1, '#09161b');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const groundY = h * 0.79;
      ctx.fillStyle = isDawn ? '#2f2c2b' : '#0b181d';
      ctx.fillRect(0, groundY, w, h - groundY);

      const rc = ROOF_COLOR_MAP[roofColor];
      const stallW = Math.min(310, w * 0.72);
      const sx = (w - stallW) / 2;

      // Posts
      ctx.fillStyle = '#2d1a11';
      ctx.fillRect(sx + 14, groundY - 190, 14, 190);
      ctx.fillRect(sx + stallW - 28, groundY - 190, 14, 190);

      // Counter
      ctx.fillStyle = '#5d3a24';
      ctx.fillRect(sx + 18, groundY - 78, stallW - 36, 78);
      ctx.fillStyle = '#825638';
      ctx.fillRect(sx + 6, groundY - 88, stallW - 12, 13);

      // Awning
      const stripes = 6;
      const aw = (stallW + 34) / stripes;
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 === 0 ? rc.hex : rc.darkHex;
        ctx.fillRect(sx - 17 + i * aw, groundY - 222, aw, 46);
      }
      ctx.fillStyle = rc.trimHex;
      ctx.fillRect(sx - 17, groundY - 180, stallW + 34, 7);

      // Signboard
      const shownName = getDisplayStallName(signText);
      const signW = Math.min(230, stallW - 44);
      ctx.fillStyle = '#1f120b';
      ctx.fillRect(w / 2 - signW / 2, groundY - 166, signW, 44);
      ctx.strokeStyle = rc.trimHex;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(w / 2 - signW / 2 + 3, groundY - 163, signW - 6, 38);
      ctx.fillStyle = '#fff3cf';
      let fSize = 18;
      while (fSize > 12) {
        ctx.font = `700 ${fSize}px Fraunces, Georgia, serif`;
        if (ctx.measureText(shownName).width <= signW - 20) break;
        fSize -= 1;
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(shownName, w / 2, groundY - 144);

      // Brass pot & steam
      ctx.fillStyle = '#d49d3a';
      ctx.beginPath();
      ctx.roundRect(sx + 48, groundY - 118, 52, 28, 7);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 244, 220, 0.5)';
      ctx.lineWidth = 2.5;
      for (let p = 0; p < 3; p++) {
        const px = sx + 60 + p * 14;
        const off = (t * 24 + p * 16) % 44;
        ctx.beginPath();
        ctx.moveTo(px, groundY - 122 - off);
        ctx.quadraticCurveTo(px + Math.sin(t * 3 + p) * 6, groundY - 134 - off, px, groundY - 146 - off);
        ctx.stroke();
      }

      // Flanking lanterns
      [sx - 8, sx + stallW + 8].forEach((lx, i) => {
        const sway = Math.sin(t * 2.1 + i * 1.4) * 3;
        if (lanternsOn) {
          const glow = ctx.createRadialGradient(lx + sway, groundY - 150, 2, lx + sway, groundY - 150, 46);
          glow.addColorStop(0, 'rgba(255, 212, 102, 0.78)');
          glow.addColorStop(1, 'rgba(255, 160, 40, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(lx + sway, groundY - 150, 46, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = lanternsOn ? '#ffd166' : '#3d3129';
        ctx.beginPath();
        ctx.ellipse(lx + sway, groundY - 150, 11, 14, 0, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [roofColor, signText, lanternsOn, timeOfDay]);

  return (
    <canvas
      ref={canvasRef}
      className={`block w-full h-full ${className}`}
      aria-label="2D illustrated stall preview"
    />
  );
}
