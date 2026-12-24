import zlib from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const publicDir = path.join(rootDir, 'frontend', 'public');
const iconsDir = path.join(publicDir, 'icons');

fs.mkdirSync(iconsDir, { recursive: true });

// Minimalist Athletic Dual-Tone "U" Monogram (512 x 512)
// - Obsidian slate-navy tile with subtle upper-left glow & fine inner rim
// - Sculptural titanium-white "U" body + diagonally sliced amber-orange right wing
const SVG_SOURCE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="ubs-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0b0f19"/>
      <stop offset="100%" stop-color="#131b2e"/>
    </linearGradient>
    <radialGradient id="ubs-glow" cx="24%" cy="18%" r="68%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.09"/>
      <stop offset="55%" stop-color="#64748b" stop-opacity="0.03"/>
      <stop offset="100%" stop-color="#0b0f19" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="ubs-u-white" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="#e2e8f0"/>
    </linearGradient>
    <linearGradient id="ubs-u-orange" x1="0" y1="0" x2="0.6" y2="1">
      <stop offset="0%" stop-color="#fbbf24"/>
      <stop offset="100%" stop-color="#f97316"/>
    </linearGradient>
  </defs>

  <rect x="0" y="0" width="512" height="512" rx="116" fill="url(#ubs-bg)"/>
  <rect x="0" y="0" width="512" height="512" rx="116" fill="url(#ubs-glow)"/>
  <rect x="7" y="7" width="498" height="498" rx="109" fill="none" stroke="#ffffff" stroke-opacity="0.1" stroke-width="2.5"/>

  <!-- White titanium "U" body -->
  <path
    d="M114 130 Q114 114 130 114 H160 Q176 114 176 130 V256 A80 80 0 0 0 336 256 V243 L398 205 V256 A142 142 0 0 1 114 256 Z"
    fill="url(#ubs-u-white)"
  />

  <!-- Sliced amber-orange rising right wing -->
  <path
    d="M336 130 Q336 114 352 114 H382 Q398 114 398 130 V181 L336 219 Z"
    fill="url(#ubs-u-orange)"
  />
</svg>
`;

fs.writeFileSync(path.join(publicDir, 'favicon.svg'), SVG_SOURCE, 'utf8');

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
    raw[rowStart] = 0;
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp01(t) {
  return t < 0 ? 0 : t > 1 ? 1 : t;
}

function sdRoundBox(px, py, cx, cy, hw, hh, rad) {
  const dx = Math.abs(px - cx) - hw + rad;
  const dy = Math.abs(py - cy) - hh + rad;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - rad;
}

// Exact SDF for the full un-sliced U shape:
// Left arm [114..176, 114..272] rounded r=16 (bottom covered by arc),
// Right arm [336..398, 114..272] rounded r=16,
// Lower half annulus centered (256,256) with outer R=142, inner r=80.
function sdBaseU(px, py) {
  // Exact continuous union with zero horizontal seam at y = 256
  if (py >= 256) {
    const distC = Math.hypot(px - 256, py - 256);
    return Math.max(distC - 142, 80 - distC);
  }
  const dLeft = sdRoundBox(px, py, 145, 193, 31, 79, 16);
  const dRight = sdRoundBox(px, py, 367, 193, 31, 79, 16);
  return Math.min(dLeft, dRight);
}

// Signed perpendicular distance from the diagonal cut centerline:
// Line passes through (336, 231) and (398, 193): (398-336)=62, (193-231)=-38
// Normal pointing down-right (toward lower white body): (38, 62) / len
const CUT_DX = 62;
const CUT_DY = -38;
const CUT_LEN = Math.hypot(CUT_DX, CUT_DY);
const CUT_NX = -CUT_DY / CUT_LEN; // +38 / len
const CUT_NY = CUT_DX / CUT_LEN;  // +62 / len
const HALF_GAP = 12 * (CUT_DX / CUT_LEN); // Matches exact vertical offset ±12 at edges

function cutSignedDist(px, py) {
  return (px - 336) * CUT_NX + (py - 231) * CUT_NY;
}

function over(dst, r, g, b, a) {
  const sa = clamp01(a);
  if (sa <= 0) return dst;
  const da = dst[3];
  const oa = sa + da * (1 - sa);
  if (oa <= 0) return [0, 0, 0, 0];
  return [
    (r * sa + dst[0] * da * (1 - sa)) / oa,
    (g * sa + dst[1] * da * (1 - sa)) / oa,
    (b * sa + dst[2] * da * (1 - sa)) / oa,
    oa,
  ];
}

function sampleColor(px, py, pxSize) {
  const aa = Math.max(0.7, pxSize * 0.85);
  const cov = (d) => clamp01(0.5 - d / aa);

  let col = [0, 0, 0, 0];

  // 1. Obsidian slate-navy rounded tile
  const dBg = sdRoundBox(px, py, 256, 256, 256, 256, 116);
  const aBg = cov(dBg);
  if (aBg > 0) {
    const t = clamp01((px + py) / 1024);
    col = over(col, lerp(11, 19, t), lerp(15, 27, t), lerp(25, 46, t), aBg);

    // Subtle upper-left radial glow centered at (24%, 18%) r=68%
    const gt = clamp01(Math.hypot(px - 122.88, py - 92.16) / 348.16);
    if (gt < 1) {
      let gr, gg, gb, ga;
      if (gt < 0.55) {
        const k = gt / 0.55;
        gr = lerp(255, 100, k);
        gg = lerp(255, 116, k);
        gb = lerp(255, 139, k);
        ga = lerp(0.09, 0.03, k);
      } else {
        const k = (gt - 0.55) / 0.45;
        gr = lerp(100, 11, k);
        gg = lerp(116, 15, k);
        gb = lerp(139, 25, k);
        ga = lerp(0.03, 0, k);
      }
      col = over(col, gr, gg, gb, ga * aBg);
    }
  }

  // 2. Fine inner rim stroke
  const dRim = Math.abs(sdRoundBox(px, py, 256, 256, 249, 249, 109)) - 1.25;
  col = over(col, 255, 255, 255, 0.1 * cov(dRim));

  // 3. Base U shape split into white body and orange rising right wing
  const dU = sdBaseU(px, py);
  const onRightArm = px > 256;
  const sdCut = cutSignedDist(px, py);

  // Lower white U body: on left half keep all; on right half keep where sdCut >= HALF_GAP
  const dWhite = onRightArm ? Math.max(dU, HALF_GAP - sdCut) : dU;
  const aWhite = cov(dWhite);
  if (aWhite > 0) {
    const wt = clamp01(((py - 114) * 0.8 + (px - 114) * 0.2) / 284);
    col = over(col, lerp(255, 226, wt), lerp(255, 232, wt), lerp(255, 240, wt), aWhite);
  }

  // Upper amber-orange rising right wing: right half where sdCut <= -HALF_GAP
  if (onRightArm) {
    const dOrange = Math.max(dU, sdCut + HALF_GAP);
    const aOrange = cov(dOrange);
    if (aOrange > 0) {
      const ot = clamp01(((py - 114) * 0.75 + (px - 336) * 0.25) / 105);
      col = over(col, lerp(251, 249, ot), lerp(191, 115, ot), lerp(36, 22, ot), aOrange);
    }
  }

  return col;
}

function renderIcon(size) {
  const buf = Buffer.alloc(size * size * 4);
  const pxSize = 512 / size;
  const ss = size <= 256 ? 3 : 2;
  const invCount = 1 / (ss * ss);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const px = (x + (sx + 0.5) / ss) * pxSize;
          const py = (y + (sy + 0.5) / ss) * pxSize;
          const c = sampleColor(px, py, pxSize);
          r += c[0] * c[3];
          g += c[1] * c[3];
          b += c[2] * c[3];
          a += c[3];
        }
      }
      a *= invCount;
      const idx = (y * size + x) * 4;
      if (a > 0) {
        buf[idx] = Math.round(clamp01((r * invCount) / a / 255) * 255);
        buf[idx + 1] = Math.round(clamp01((g * invCount) / a / 255) * 255);
        buf[idx + 2] = Math.round(clamp01((b * invCount) / a / 255) * 255);
        buf[idx + 3] = Math.round(clamp01(a) * 255);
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
console.log(`Generated ${path.join(publicDir, 'favicon.svg')}`);
