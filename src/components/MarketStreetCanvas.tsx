// WAVELORD MIDNIGHT MARKET - Reusable Director Studio - Free, No Login, No Server - Inspired by @syntaix.ai
import { useEffect, useRef } from 'react';

interface MarketStreetCanvasProps {
  animateWakeup?: boolean;
  wishText?: string;
  onLanternLit?: (litCount: number, totalCount: number) => void;
  className?: string;
}

/**
 * Lightweight, zero-Three.js 2D Canvas midnight market street.
 * Keeps initial load blazing fast on Android Chrome so Three.js only lazy-loads at Stage 3.
 */
export function MarketStreetCanvas({
  animateWakeup = false,
  wishText = '',
  onLanternLit,
  className = '',
}: MarketStreetCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wishRef = useRef(wishText);
  wishRef.current = wishText;
  const onLitRef = useRef(onLanternLit);
  onLitRef.current = onLanternLit;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let disposed = false;
    const startMs = performance.now();
    let lastLitCols = animateWakeup ? 0 : 7;

    const draw = (now: number) => {
      if (disposed) return;
      const elapsed = (now - startMs) / 1000;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(300, Math.round(rect.width));
      const h = Math.max(260, Math.round(rect.height));

      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Deep midnight teal market alley atmosphere (NO stars, NO space)
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#071419');
      bg.addColorStop(0.55, '#0e252c');
      bg.addColorStop(1, '#09161b');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Warm misty horizon haze at end of alley
      const horizonY = h * 0.56;
      const haze = ctx.createRadialGradient(w / 2, horizonY, 10, w / 2, horizonY, w * 0.55);
      haze.addColorStop(0, 'rgba(244, 185, 66, 0.22)');
      haze.addColorStop(1, 'rgba(8, 20, 24, 0)');
      ctx.fillStyle = haze;
      ctx.fillRect(0, 0, w, h);

      // Wet cobblestone alley perspective
      ctx.fillStyle = '#0c1a20';
      ctx.fillRect(0, horizonY, w, h - horizonY);
      for (let row = 0; row < 10; row++) {
        const y = horizonY + Math.pow(row / 10, 1.5) * (h - horizonY);
        const alpha = 0.04 + row * 0.01;
        ctx.fillStyle = `rgba(244, 185, 66, ${alpha})`;
        const cols = 6;
        for (let c = 0; c < cols; c++) {
          const spread = (row / 10) * 0.4 + 0.6;
          const x = w / 2 + ((c - cols / 2 + 0.5) / cols) * w * spread;
          ctx.fillRect(x - 16, y, 28, 3);
        }
      }

      // Flanking wooden shopfront & awning silhouettes
      const drawShopSide = (isRight: boolean) => {
        const sign = isRight ? 1 : -1;
        for (let depth = 0; depth < 3; depth++) {
          const d = depth / 3;
          const edgeX = isRight ? w - w * (0.04 + d * 0.26) : w * (0.04 + d * 0.26);
          const stallW = w * (0.2 - d * 0.05);
          const baseY = h * (0.82 - d * 0.16);
          const roofY = h * (0.38 + d * 0.08);
          const xStart = isRight ? edgeX - stallW : edgeX;

          ctx.fillStyle = depth === 0 ? '#0c191f' : '#0f2027';
          ctx.fillRect(xStart, roofY - 40, stallW, baseY - roofY + 40);

          // Warm lit upper windows
          ctx.fillStyle = `rgba(255, 200, 92, ${0.18 + (1 - d) * 0.28})`;
          ctx.fillRect(xStart + stallW * 0.28, roofY - 22, stallW * 0.42, 26);

          // Striped awning hint
          ctx.fillStyle =
            (depth + (isRight ? 1 : 0)) % 2 === 0
              ? 'rgba(185, 63, 50, 0.72)'
              : 'rgba(28, 124, 118, 0.72)';
          ctx.fillRect(xStart - sign * 4, roofY + 12, stallW + 8, 22);

          // Wooden counter edge
          ctx.fillStyle = '#3b2518';
          ctx.fillRect(xStart, baseY - 38, stallW, 38);
        }
      };
      drawShopSide(false);
      drawShopSide(true);

      // Gentle silhouetted market walkers strolling
      [0.34, 0.51, 0.65].forEach((px, i) => {
        const wx = w * px + Math.sin(elapsed * 0.5 + i * 2) * 14;
        const wy = horizonY + 56 + (i % 2) * 26;
        const bob = Math.abs(Math.sin(elapsed * 3.8 + i * 1.4)) * 2.5;
        ctx.fillStyle = '#0e1d22';
        ctx.beginPath();
        ctx.arc(wx, wy - 28 - bob, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(wx - 9, wy - 20 - bob, 18, 32, 6);
        ctx.fill();
      });

      // Rising warm food steam wisps
      ctx.fillStyle = 'rgba(255, 238, 200, 0.14)';
      for (let s = 0; s < 8; s++) {
        const sx = s % 2 === 0 ? w * 0.22 + s * 6 : w * 0.78 - s * 6;
        const sy = horizonY + 40 - ((elapsed * 24 + s * 22) % 90);
        ctx.beginPath();
        ctx.arc(sx + Math.sin(elapsed + s) * 8, sy, 10 + (s % 4) * 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Hanging lantern strings lighting up LEFT TO RIGHT
      const rows = [
        { y: h * 0.17, sag: 46, scale: 1.0, count: 7 },
        { y: h * 0.31, sag: 28, scale: 0.72, count: 7 },
      ];
      let litColsNow = 0;
      rows.forEach((row, rIdx) => {
        ctx.strokeStyle = 'rgba(18, 16, 14, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, row.y);
        ctx.quadraticCurveTo(w / 2, row.y + row.sag, w, row.y);
        ctx.stroke();

        for (let i = 0; i < row.count; i++) {
          const u = (i + 0.5) / row.count;
          const x = u * w;
          const y = (1 - u) * (1 - u) * row.y + 2 * (1 - u) * u * (row.y + row.sag) + u * u * row.y;
          const sway = Math.sin(elapsed * 1.8 + i * 0.8 + rIdx) * 3.5;

          const triggerTime = i * 0.65 + 0.25;
          const litAmt = animateWakeup ? Math.max(0, Math.min(1, (elapsed - triggerTime) / 0.5)) : 1;
          if (rIdx === 0 && litAmt > 0.35 && i + 1 > litColsNow) {
            litColsNow = i + 1;
          }

          const flicker = 0.94 + Math.sin(elapsed * 3.2 + i * 1.2) * 0.06;
          if (litAmt > 0.05) {
            const rad = 46 * row.scale;
            const lg = ctx.createRadialGradient(x + sway, y + 20 * row.scale, 2, x + sway, y + 20 * row.scale, rad);
            lg.addColorStop(0, `rgba(255, 208, 92, ${0.7 * litAmt * flicker})`);
            lg.addColorStop(1, 'rgba(255, 160, 44, 0)');
            ctx.fillStyle = lg;
            ctx.beginPath();
            ctx.arc(x + sway, y + 20 * row.scale, rad, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.fillStyle =
            litAmt > 0.2 ? (i % 3 === 0 ? '#ff6f42' : '#ffd166') : '#382c24';
          ctx.beginPath();
          ctx.ellipse(x + sway, y + 20 * row.scale, 10 * row.scale, 14 * row.scale, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#24160e';
          ctx.fillRect(x + sway - 5 * row.scale, y + 5 * row.scale, 10 * row.scale, 3.5 * row.scale);
        }
      });

      if (animateWakeup && litColsNow > lastLitCols) {
        lastLitCols = litColsNow;
        onLitRef.current?.(litColsNow, 7);
      }

      // Floating Wish Lantern with user's custom text (Stage 1 extra feature!)
      const wish = wishRef.current.trim();
      if (wish) {
        const floatY = h * 0.56 - ((elapsed * 22) % (h * 0.34));
        const floatX = w * 0.5 + Math.sin(elapsed * 1.1) * 28;
        const glow = ctx.createRadialGradient(floatX, floatY, 6, floatX, floatY, 72);
        glow.addColorStop(0, 'rgba(255, 222, 128, 0.85)');
        glow.addColorStop(1, 'rgba(244, 185, 66, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(floatX, floatY, 72, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffcf66';
        ctx.beginPath();
        ctx.roundRect(floatX - 24, floatY - 30, 48, 58, 12);
        ctx.fill();
        ctx.fillStyle = '#2c1b10';
        ctx.fillRect(floatX - 14, floatY + 26, 28, 5);

        ctx.font = '600 14px "DM Sans", sans-serif';
        const label = wish.slice(0, 36);
        const tw = ctx.measureText(label).width;
        ctx.fillStyle = 'rgba(8, 20, 24, 0.82)';
        ctx.beginPath();
        ctx.roundRect(floatX - tw / 2 - 12, floatY - 64, tw + 24, 28, 8);
        ctx.fill();
        ctx.fillStyle = '#fff3cf';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, floatX, floatY - 50);
      }

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
    };
  }, [animateWakeup]);

  return (
    <canvas
      ref={canvasRef}
      className={`block w-full h-full bg-[#081418] ${className}`}
      aria-label="Animated midnight market street with hanging paper lanterns"
    />
  );
}
