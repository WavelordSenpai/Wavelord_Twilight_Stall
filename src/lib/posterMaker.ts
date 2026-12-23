// WAVELORD MIDNIGHT MARKET - Reusable Director Studio - Free, No Login, No Server - Inspired by @syntaix.ai
import { MarketState, ROOF_COLOR_MAP, getDisplayStallName } from '../types';
import { STORY } from '../story';

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(' ');
  let line = '';
  let curY = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      line = w;
      curY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, curY);
}

/** Generates a 1080x1920 PNG poster suitable for Instagram Stories. */
export async function createPosterPngBlob(state: MarketState): Promise<Blob> {
  const w = 1080;
  const h = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const rc = ROOF_COLOR_MAP[state.roofColor];
  const displayName = getDisplayStallName(state.stallName);
  const isDawn = state.timeOfDay === 'dawn';

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  if (isDawn) {
    bg.addColorStop(0, '#2b4757');
    bg.addColorStop(0.5, '#6b5c52');
    bg.addColorStop(1, '#1f2328');
  } else {
    bg.addColorStop(0, '#071317');
    bg.addColorStop(0.55, '#0e252c');
    bg.addColorStop(1, '#061014');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle decorative border frame
  ctx.strokeStyle = 'rgba(244, 185, 66, 0.55)';
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 48, w - 96, h - 96);

  // Warm lantern glow behind stall
  const halo = ctx.createRadialGradient(w / 2, 1080, 40, w / 2, 1080, 480);
  halo.addColorStop(0, state.lanternsOn ? 'rgba(255, 208, 92, 0.34)' : 'rgba(31, 122, 117, 0.2)');
  halo.addColorStop(1, 'rgba(8, 20, 24, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 400, w, 1200);

  // Hanging lantern string at top
  ctx.strokeStyle = 'rgba(20, 16, 12, 0.75)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(48, 210);
  ctx.quadraticCurveTo(w / 2, 330, w - 48, 210);
  ctx.stroke();

  for (let i = 0; i < 7; i++) {
    const u = (i + 0.5) / 7;
    const lx = 48 + u * (w - 96);
    const ly = (1 - u) * (1 - u) * 210 + 2 * (1 - u) * u * 330 + u * u * 210;
    if (state.lanternsOn) {
      const lg = ctx.createRadialGradient(lx, ly + 42, 4, lx, ly + 42, 86);
      lg.addColorStop(0, 'rgba(255, 210, 96, 0.78)');
      lg.addColorStop(1, 'rgba(255, 160, 40, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly + 42, 86, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = state.lanternsOn ? (i % 2 === 0 ? '#ffcf66' : '#ff7242') : '#3d3028';
    ctx.beginPath();
    ctx.ellipse(lx, ly + 44, 24, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#24160e';
    ctx.fillRect(lx - 12, ly + 10, 24, 8);
  }

  // Title block
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f4b942';
  ctx.font = '600 32px "DM Sans", sans-serif';
  ctx.fillText('WAVELORD TECH PRESENTS', w / 2, 430);

  ctx.fillStyle = '#fff5dc';
  ctx.font = '700 84px Fraunces, Georgia, serif';
  ctx.fillText('Midnight Market', w / 2, 540);

  // Stall name featured banner
  ctx.fillStyle = '#1b110c';
  ctx.fillRect(140, 620, w - 280, 150);
  ctx.strokeStyle = rc.trimHex;
  ctx.lineWidth = 5;
  ctx.strokeRect(148, 628, w - 296, 134);
  ctx.fillStyle = '#ffd778';
  let nameSize = 68;
  while (nameSize > 34) {
    ctx.font = `700 ${nameSize}px Fraunces, Georgia, serif`;
    if (ctx.measureText(displayName).width <= w - 340) break;
    nameSize -= 4;
  }
  ctx.textBaseline = 'middle';
  ctx.fillText(displayName, w / 2, 695);
  ctx.textBaseline = 'alphabetic';

  // Illustrated hero stall
  const sx = 240;
  const sw = 600;
  const baseY = 1290;
  ctx.fillStyle = '#2a1810';
  ctx.fillRect(sx + 20, baseY - 380, 28, 380);
  ctx.fillRect(sx + sw - 48, baseY - 380, 28, 380);
  ctx.fillStyle = '#5d3a24';
  ctx.fillRect(sx + 30, baseY - 170, sw - 60, 170);
  ctx.fillStyle = '#825638';
  ctx.fillRect(sx + 6, baseY - 190, sw - 12, 26);

  // Striped awning
  const stripes = 6;
  const aw = (sw + 76) / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? rc.hex : rc.darkHex;
    ctx.fillRect(sx - 38 + i * aw, baseY - 430, aw, 92);
  }
  ctx.fillStyle = rc.trimHex;
  ctx.fillRect(sx - 38, baseY - 344, sw + 76, 14);

  // Steaming brass pot
  ctx.fillStyle = '#d49d3a';
  ctx.beginPath();
  ctx.roundRect(sx + 100, baseY - 252, 128, 62, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 240, 200, 0.5)';
  ctx.lineWidth = 6;
  for (let p = 0; p < 3; p++) {
    const px = sx + 128 + p * 34;
    ctx.beginPath();
    ctx.moveTo(px, baseY - 268);
    ctx.quadraticCurveTo(px - 18, baseY - 306, px + 8, baseY - 338);
    ctx.stroke();
  }

  // Menu dishes & ending summary
  const dishes = state.selectedDishes.length > 0 ? state.selectedDishes.join('  ·  ') : 'Soup  ·  Roti  ·  Juice';
  ctx.fillStyle = '#ffd778';
  ctx.font = '600 28px "DM Sans", sans-serif';
  ctx.fillText('TONIGHT’S MENU', w / 2, 1405);
  ctx.fillStyle = '#f5efe2';
  ctx.font = '500 34px Fraunces, Georgia, serif';
  ctx.fillText(dishes, w / 2, 1460);

  const endingTitle = state.ending === 'share' ? STORY.endingB.title : STORY.endingA.title;
  const endingDesc = state.ending === 'share' ? STORY.endingB.text : STORY.endingA.text;
  ctx.fillStyle = '#f4b942';
  ctx.font = '700 36px Fraunces, Georgia, serif';
  ctx.fillText(endingTitle, w / 2, 1565);

  ctx.fillStyle = 'rgba(245, 239, 226, 0.88)';
  ctx.font = '400 29px "DM Sans", sans-serif';
  drawWrappedText(ctx, endingDesc, w / 2, 1620, 780, 42);

  // Bottom attribution
  ctx.fillStyle = 'rgba(244, 185, 66, 0.8)';
  ctx.font = '500 24px "DM Sans", sans-serif';
  ctx.fillText('Viresh Singh / Wavelord · Free In-Browser Film', w / 2, 1805);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Could not generate poster PNG'));
    }, 'image/png');
  });
}
