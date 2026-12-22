import zlib from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const publicDir = path.join(rootDir, 'public');
const iconsDir = path.join(publicDir, 'icons');

fs.mkdirSync(iconsDir, { recursive: true });

// Write crisp SVG favicon
const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#1e1b4b"/>
    </linearGradient>
    <linearGradient id="ball" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fbbf24"/>
      <stop offset="55%" stop-color="#f59e0b"/>
      <stop offset="100%" stop-color="#c2410c"/>
    </linearGradient>
    <linearGradient id="bar" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0%" stop-color="#6366f1"/>
      <stop offset="100%" stop-color="#38bdf8"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="112" fill="url(#bg)"/>
  <circle cx="256" cy="256" r="176" fill="none" stroke="#6366f1" stroke-opacity="0.28" stroke-width="4"/>
  <!-- Basketball -->
  <circle cx="240" cy="236" r="126" fill="url(#ball)"/>
  <path d="M114 236 H366" stroke="#0b1120" stroke-width="11" stroke-linecap="round"/>
  <path d="M240 110 V362" stroke="#0b1120" stroke-width="11" stroke-linecap="round"/>
  <path d="M148 150 Q218 236 148 322" fill="none" stroke="#0b1120" stroke-width="11" stroke-linecap="round"/>
  <path d="M332 150 Q262 236 332 322" fill="none" stroke="#0b1120" stroke-width="11" stroke-linecap="round"/>
  <!-- Analytics bars badge -->
  <rect x="278" y="294" width="146" height="128" rx="28" fill="#0b1120" fill-opacity="0.94" stroke="#6366f1" stroke-opacity="0.7" stroke-width="6"/>
  <rect x="306" y="362" width="20" height="36" rx="6" fill="url(#bar)"/>
  <rect x="341" y="338" width="20" height="60" rx="6" fill="url(#bar)"/>
  <rect x="376" y="316" width="20" height="82" rx="6" fill="#fbbf24"/>
</svg>
`;

fs.writeFileSync(path.join(publicDir, 'favicon.svg'), svgIcon, 'utf8');

// Pure-Node PNG encoder with CRC32
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    const rowStart = y * (1 + width * 4);
    raw[rowStart] = 0; // filter none
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function blendPixel(buf, size, x, y, r, g, b, a) {
  if (x < 0 || y < 0 || x >= size || y >= size || a <= 0) return;
  const idx = (y * size + x) * 4;
  const sa = a / 255;
  const da = buf[idx + 3] / 255;
  const oa = sa + da * (1 - sa);
  if (oa <= 0) return;
  buf[idx] = Math.round((r * sa + buf[idx] * da * (1 - sa)) / oa);
  buf[idx + 1] = Math.round((g * sa + buf[idx + 1] * da * (1 - sa)) / oa);
  buf[idx + 2] = Math.round((b * sa + buf[idx + 2] * da * (1 - sa)) / oa);
  buf[idx + 3] = Math.round(oa * 255);
}

function sdRoundBox(px, py, cx, cy, hw, hh, rad) {
  const dx = Math.abs(px - cx) - hw + rad;
  const dy = Math.abs(py - cy) - hh + rad;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - rad;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function renderIcon(size) {
  const buf = Buffer.alloc(size * size * 4);
  const s = size / 512;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const px = (x + 0.5) / s;
      const py = (y + 0.5) / s;

      // Background rounded square
      const dBg = sdRoundBox(px, py, 256, 256, 256, 256, 112);
      if (dBg < 1) {
        const alpha = (1 - smoothstep(-0.7, 0.7, dBg)) * 255;
        const t = (px + py) / 1024;
        const br = Math.round(11 + (30 - 11) * t);
        const bg = Math.round(17 + (27 - 17) * t);
        const bb = Math.round(32 + (75 - 32) * t);
        blendPixel(buf, size, x, y, br, bg, bb, alpha);
      }

      // Outer subtle ring
      const dRing = Math.abs(Math.hypot(px - 256, py - 256) - 182) - 2.5;
      if (dRing < 1) {
        const alpha = (1 - smoothstep(-0.7, 0.7, dRing)) * 75;
        blendPixel(buf, size, x, y, 99, 102, 241, alpha);
      }

      // Basketball sphere
      const bx = px - 238;
      const by = py - 236;
      const bd = Math.hypot(bx, by) - 128;
      if (bd < 1) {
        const aa = 1 - smoothstep(-0.8, 0.8, bd);
        const gt = Math.max(0, Math.min(1, (bx + by + 180) / 360));
        let r = 251 + (194 - 251) * gt;
        let g = 191 + (65 - 191) * gt;
        let b = 36 + (12 - 36) * gt;

        // Simple highlight
        const hl = Math.max(0, 1 - Math.hypot(bx + 42, by + 44) / 96);
        r = Math.min(255, r + hl * 32);
        g = Math.min(255, g + hl * 28);
        b = Math.min(255, b + hl * 16);

        // Basketball seams
        const seamH = Math.abs(by) - 5.5;
        const seamV = Math.abs(bx) - 5.5;
        const seamL = Math.abs(Math.hypot(bx + 150, by) - 124) - 5.5;
        const seamR = Math.abs(Math.hypot(bx - 150, by) - 124) - 5.5;
        const seamD = Math.min(seamH, seamV, seamL, seamR);
        if (seamD < 1) {
          const sa = 1 - smoothstep(-0.7, 0.7, seamD);
          r = r * (1 - sa) + 15 * sa;
          g = g * (1 - sa) + 23 * sa;
          b = b * (1 - sa) + 42 * sa;
        }

        blendPixel(buf, size, x, y, Math.round(r), Math.round(g), Math.round(b), aa * 255);
      }

      // Analytics badge container
      const dCard = sdRoundBox(px, py, 352, 358, 76, 66, 26);
      if (dCard < 1.5) {
        const aa = 1 - smoothstep(-0.8, 0.8, dCard);
        blendPixel(buf, size, x, y, 11, 17, 32, aa * 242);
      }
      const dCardBorder = Math.abs(dCard) - 3;
      if (dCardBorder < 1) {
        const aa = 1 - smoothstep(-0.7, 0.7, dCardBorder);
        blendPixel(buf, size, x, y, 99, 102, 241, aa * 190);
      }

      // 3 data bars
      const bars = [
        { cx: 316, cy: 380, hw: 10, hh: 19, c1: [99, 102, 241], c2: [56, 189, 248] },
        { cx: 352, cy: 367, hw: 10, hh: 32, c1: [99, 102, 241], c2: [56, 189, 248] },
        { cx: 388, cy: 355, hw: 10, hh: 44, c1: [245, 158, 11], c2: [251, 191, 36] },
      ];
      for (const bar of bars) {
        const dBar = sdRoundBox(px, py, bar.cx, bar.cy, bar.hw, bar.hh, 5);
        if (dBar < 1) {
          const aa = 1 - smoothstep(-0.7, 0.7, dBar);
          const bt = Math.max(0, Math.min(1, (bar.cy + bar.hh - py) / (bar.hh * 2)));
          const r = Math.round(bar.c1[0] + (bar.c2[0] - bar.c1[0]) * bt);
          const g = Math.round(bar.c1[1] + (bar.c2[1] - bar.c1[1]) * bt);
          const b = Math.round(bar.c1[2] + (bar.c2[2] - bar.c1[2]) * bt);
          blendPixel(buf, size, x, y, r, g, b, aa * 255);
        }
      }
    }
  }

  return encodePNG(size, size, buf);
}

for (const { name, size } of [
  { name: 'icon-192.png', size: 192 },
  { name: 'icon-512.png', size: 512 },
  { name: 'apple-touch-icon.png', size: 180 },
]) {
  const out = path.join(iconsDir, name);
  fs.writeFileSync(out, renderIcon(size));
  console.log(`Generated ${out} (${size}x${size})`);
}
