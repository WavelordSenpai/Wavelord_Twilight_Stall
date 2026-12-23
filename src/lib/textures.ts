import * as THREE from 'three';

export function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function createCobbleTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0c181d';
  ctx.fillRect(0, 0, size, size);

  const rows = 8;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : 20;
    const cols = 6;
    const colW = size / cols;
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset + 3;
      const y = r * rowH + 3;
      const w = colW - 6;
      const h = rowH - 6;
      const shade = 26 + ((r * 17 + c * 29) & 15);
      ctx.fillStyle = `rgb(${shade}, ${shade + 12}, ${shade + 18})`;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 5);
      ctx.fill();

      // Subtle damp sheen along top edge of each stone
      ctx.fillStyle = 'rgba(244, 185, 66, 0.05)';
      ctx.fillRect(x + 3, y + 2, w - 6, 3);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 10);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createWoodTexture(base = '#4f3220', maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 42; i++) {
    const y = (i / 42) * 256;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(20, 10, 4, 0.25)' : 'rgba(210, 155, 95, 0.08)';
    ctx.lineWidth = 1.5 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + Math.sin(i) * 4, 170, y - Math.cos(i) * 4, 256, y);
    ctx.stroke();
  }

  // Plank seams
  ctx.strokeStyle = 'rgba(10, 6, 3, 0.45)';
  ctx.lineWidth = 2;
  for (let p = 64; p < 256; p += 64) {
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(256, p);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createAwningTexture(mainHex: string, darkHex: string, trimHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const stripes = 8;
  const sw = canvas.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? mainHex : darkHex;
    ctx.fillRect(i * sw, 0, sw, canvas.height);
  }

  // Subtle woven fabric texture
  ctx.fillStyle = 'rgba(255, 244, 220, 0.045)';
  for (let y = 0; y < canvas.height; y += 6) {
    ctx.fillRect(0, y, canvas.width, 1);
  }

  // Warm trim band along the lower edge
  ctx.fillStyle = trimHex;
  ctx.fillRect(0, canvas.height - 22, canvas.width, 10);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(0, canvas.height - 12, canvas.width, 12);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function drawSignCanvas(canvas: HTMLCanvasElement, text: string, accentHex = '#f4b942'): void {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  // Dark lacquered timber sign
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#2a1a12');
  grad.addColorStop(1, '#1a0f09');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle wood grain
  ctx.strokeStyle = 'rgba(244, 185, 66, 0.06)';
  ctx.lineWidth = 2;
  for (let y = 18; y < h; y += 22) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y + ((y % 44) === 0 ? 3 : -3));
    ctx.stroke();
  }

  // Double gold border frame
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  ctx.strokeStyle = 'rgba(245, 239, 226, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(22, 22, w - 44, h - 44);

  // Corner ornaments
  const corners = [
    [34, 34],
    [w - 34, 34],
    [34, h - 34],
    [w - 34, h - 34],
  ];
  ctx.fillStyle = accentHex;
  corners.forEach(([cx, cy]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();
  });

  // Stall name text auto-fit
  const display = (text || 'Golden Bowl').trim().slice(0, 26);
  let fontSize = 68;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  while (fontSize > 28) {
    ctx.font = `700 ${fontSize}px Fraunces, Georgia, serif`;
    if (ctx.measureText(display).width <= w - 92) break;
    fontSize -= 4;
  }

  ctx.shadowColor = 'rgba(244, 185, 66, 0.45)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#fff3cf';
  ctx.fillText(display, w / 2, h / 2 - 4);
  ctx.shadowBlur = 0;

  ctx.font = '500 18px "DM Sans", sans-serif';
  ctx.fillStyle = accentHex;
  ctx.fillText('MIDNIGHT MARKET', w / 2, h - 42);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 120);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
