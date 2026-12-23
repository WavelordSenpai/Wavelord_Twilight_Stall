// WAVELORD MIDNIGHT MARKET - Reusable Director Studio - Free, No Login, No Server - Inspired by @syntaix.ai
import { useEffect, useRef } from 'react';
import { getRecipeMetrics } from '../types';

interface RecipeCircleCanvasProps {
  taps: number; // 0..5, unlocks at r = 3.6 (Area = 40.7)
  className?: string;
}

export function RecipeCircleCanvas({ taps, className = '' }: RecipeCircleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const currentRadiusRef = useRef(1.0);
  const targetRadiusRef = useRef(1.0);
  const tapsRef = useRef(taps);

  useEffect(() => {
    tapsRef.current = taps;
    targetRadiusRef.current = getRecipeMetrics(taps).r;
  }, [taps]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let disposed = false;
    const start = performance.now();

    const draw = (now: number) => {
      if (disposed) return;
      const elapsed = (now - start) / 1000;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(260, Math.round(rect.width));
      const h = Math.max(260, Math.round(rect.height));
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }
      ctx.save();
      ctx.scale(dpr, dpr);

      ctx.fillStyle = '#0a1c22';
      ctx.fillRect(0, 0, w, h);

      // Subtle drafting grid
      const gridStep = 32;
      ctx.strokeStyle = 'rgba(244, 185, 66, 0.065)';
      ctx.lineWidth = 1;
      for (let gx = (w / 2) % gridStep; gx < w; gx += gridStep) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = (h / 2) % gridStep; gy < h; gy += gridStep) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      currentRadiusRef.current += (targetRadiusRef.current - currentRadiusRef.current) * 0.12;
      const displayR = Math.min(3.6, Math.max(1.0, currentRadiusRef.current));
      const metrics = getRecipeMetrics(tapsRef.current);
      const solved = metrics.unlocked;

      const maxPx = Math.min(w, h) * 0.36;
      const rPx = (displayR / 3.6) * maxPx;
      const cx = w / 2;
      const cy = h / 2 - 6;

      // Axes
      ctx.strokeStyle = 'rgba(245, 239, 226, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - maxPx - 20, cy);
      ctx.lineTo(cx + maxPx + 20, cy);
      ctx.moveTo(cx, cy - maxPx - 16);
      ctx.lineTo(cx, cy + maxPx + 16);
      ctx.stroke();

      // Target outer ring at r = 3.6
      ctx.setLineDash([5, 6]);
      ctx.strokeStyle = 'rgba(244, 185, 66, 0.34)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, maxPx, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      if (solved) {
        const pulse = 0.85 + Math.sin(elapsed * 3.2) * 0.15;
        const glow = ctx.createRadialGradient(cx, cy, rPx * 0.2, cx, cy, rPx * 1.32);
        glow.addColorStop(0, `rgba(244, 185, 66, ${0.42 * pulse})`);
        glow.addColorStop(0.65, `rgba(244, 185, 66, ${0.14 * pulse})`);
        glow.addColorStop(1, 'rgba(244, 185, 66, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, cy, rPx * 1.32, 0, Math.PI * 2);
        ctx.fill();
      }

      const fillGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, rPx);
      fillGrad.addColorStop(0, solved ? 'rgba(255, 215, 118, 0.34)' : 'rgba(31, 122, 117, 0.34)');
      fillGrad.addColorStop(1, solved ? 'rgba(244, 185, 66, 0.22)' : 'rgba(244, 185, 66, 0.12)');
      ctx.fillStyle = fillGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = solved ? '#ffd778' : '#f4b942';
      ctx.lineWidth = solved ? 4 : 3;
      ctx.beginPath();
      ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
      ctx.stroke();

      // Compass radius arm
      const angle = solved ? elapsed * 0.42 : -0.35 + Math.sin(elapsed * 1.1) * 0.06;
      const rx = cx + Math.cos(angle) * rPx;
      const ry = cy + Math.sin(angle) * rPx;
      ctx.strokeStyle = '#fff3d1';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(rx, ry);
      ctx.stroke();

      ctx.fillStyle = '#f4b942';
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.arc(rx, ry, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = '600 14px "JetBrains Mono", monospace';
      ctx.fillStyle = '#fff3d1';
      ctx.textAlign = 'center';
      ctx.fillText(`r = ${metrics.r.toFixed(1)}`, cx, cy - rPx - 12);

      if (solved) {
        ctx.strokeStyle = 'rgba(255, 240, 204, 0.6)';
        ctx.lineWidth = 2.2;
        for (let i = -1; i <= 1; i++) {
          const sx = cx + i * 20;
          const phase = elapsed * 2 + i * 1.3;
          ctx.beginPath();
          ctx.moveTo(sx, cy + 8);
          ctx.bezierCurveTo(sx - 8, cy - 10, sx + 8, cy - 22, sx + Math.sin(phase) * 5, cy - 36);
          ctx.stroke();
        }
        ctx.fillStyle = '#f4b942';
        ctx.beginPath();
        ctx.arc(cx, cy + 16, 26, 0, Math.PI);
        ctx.fill();
        ctx.fillRect(cx - 20, cy + 40, 40, 5);
      }

      // Bottom bar readouts (min 14px crisp legible font)
      ctx.textAlign = 'left';
      ctx.font = '600 14px "JetBrains Mono", monospace';
      ctx.fillStyle = '#f5efe2';
      ctx.fillText(`r = ${metrics.r.toFixed(1)} · Area = ${metrics.area.toFixed(1)}`, 14, h - 16);

      ctx.textAlign = 'right';
      ctx.fillStyle = solved ? '#ffd778' : '#f4b942';
      ctx.fillText(solved ? 'Unlocked ✓' : `Tap ${metrics.clampedTaps}/5`, w - 14, h - 16);

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={`block w-full h-full rounded-xl border border-[#f4b942]/25 bg-[#0a1c22] ${className}`}
      aria-label="Interactive circle recipe puzzle showing radius and area"
    />
  );
}
