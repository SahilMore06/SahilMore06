import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as simpleIcons from 'simple-icons';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(ROOT, 'profile', 'config.json');
const DATA_PATH = path.join(ROOT, 'profile', 'data', 'github.json');
const CARDS_DIR = path.join(ROOT, 'profile', 'cards');
const README_PATH = path.join(ROOT, 'README.md');
const FONT_DIR = path.join(ROOT, 'node_modules', '@fontsource', 'jetbrains-mono', 'files');

// 5x7 pixel font bitmaps
const PIXEL_FONT = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

const ICON_MAP = new Map();
for (const val of Object.values(simpleIcons)) {
  if (val && typeof val === 'object' && val.slug) {
    ICON_MAP.set(val.slug, val);
  }
}

const CUSTOM_LINE_ICONS = {
  globe: `<circle cx="12" cy="12" r="9" fill="none" stroke="CURRENT" stroke-width="1.6"/><path d="M3 12h18M12 3c2.5 2.5 3.8 5.6 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.6-3.8-9S9.5 5.5 12 3z" fill="none" stroke="CURRENT" stroke-width="1.6"/>`,
  mail: `<rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="CURRENT" stroke-width="1.6"/><path d="M4 6.5l8 6 8-6" fill="none" stroke="CURRENT" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  pulse: `<path d="M3 12h4l2.5-6 4 12 2.5-6H21" fill="none" stroke="CURRENT" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>`,
  commit: `<circle cx="12" cy="12" r="3.4" fill="none" stroke="CURRENT" stroke-width="1.75"/><path d="M3 12h5.6M15.4 12H21" fill="none" stroke="CURRENT" stroke-width="1.75" stroke-linecap="round"/>`,
  flame: `<path d="M12.2 2.4c1.3 2.8-.6 4.7-2.2 6.5C8.3 10.7 7.2 12.4 7.2 14.5a4.8 4.8 0 0 0 9.6 0c0-2.6-1.4-4.9-3-6.6-.4 1.3-1.2 2.1-2.1 2.4.7-2.2.9-5.1.5-7.9z" fill="none" stroke="CURRENT" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 19.3a2 2 0 0 1-2-2c0-1.1.8-2 2-3.1 1.2 1.1 2 2 2 3.1a2 2 0 0 1-2 2z" fill="none" stroke="CURRENT" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>`,
  code: `<path d="M8.5 7.5L4 12l4.5 4.5M15.5 7.5L20 12l-4.5 4.5M13.6 5.5l-3.2 13" fill="none" stroke="CURRENT" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`,
  repo: `<path d="M12 3.2l7.8 4.4v8.8L12 20.8l-7.8-4.4V7.6L12 3.2zM12 12l7.8-4.4M12 12v8.8M12 12L4.2 7.6" fill="none" stroke="CURRENT" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  star: `<path d="M12 3.2l2.6 5.3 5.9.8-4.3 4.2 1 5.9L12 16.6l-5.2 2.8 1-5.9-4.3-4.2 5.9-.8L12 3.2z" fill="none" stroke="CURRENT" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  pr: `<circle cx="6.5" cy="6" r="2.2" fill="none" stroke="CURRENT" stroke-width="1.65"/><circle cx="6.5" cy="18" r="2.2" fill="none" stroke="CURRENT" stroke-width="1.65"/><circle cx="17.5" cy="18" r="2.2" fill="none" stroke="CURRENT" stroke-width="1.65"/><path d="M6.5 8.2v7.6M13.5 6h2a2 2 0 0 1 2 2v7.8M15.2 4.3L13.2 6l2 1.7" fill="none" stroke="CURRENT" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>`,
  bolt: `<path d="M13 2.8L4.8 13.4h6.4L10.2 21.2l9-10.8h-6.4L13 2.8z" fill="none" stroke="CURRENT" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>`,
  crosshair: `<circle cx="12" cy="12" r="7" fill="none" stroke="CURRENT" stroke-width="1.65"/><circle cx="12" cy="12" r="2.1" fill="none" stroke="CURRENT" stroke-width="1.65"/><path d="M12 2.6v2.8M12 18.6v2.8M2.6 12h2.8M18.6 12h2.8" fill="none" stroke="CURRENT" stroke-width="1.65" stroke-linecap="round"/>`,
};

const FONT_BUFFERS = {};
const FONT_SUBSET_CACHE = new Map();

async function loadFontBuffers() {
  FONT_BUFFERS[400] = await fs.readFile(
    path.join(FONT_DIR, 'jetbrains-mono-latin-400-normal.woff2')
  );
  FONT_BUFFERS[600] = await fs.readFile(
    path.join(FONT_DIR, 'jetbrains-mono-latin-600-normal.woff2')
  );
  FONT_BUFFERS[700] = await fs.readFile(
    path.join(FONT_DIR, 'jetbrains-mono-latin-700-normal.woff2')
  );
}

async function getEmbeddedFontCss(regularText, semiText, boldText = '') {
  const cleanChars = (str) => [...new Set((str || ' ').replace(/\s+/g, ' '))].sort().join('');
  const entries = [
    [400, cleanChars(regularText + ' ')],
    [600, cleanChars(semiText + ' ')],
    [700, cleanChars(boldText)],
  ];

  const rules = [];
  for (const [weight, chars] of entries) {
    if (!chars.trim()) continue;
    const key = `${weight}:${chars}`;
    let b64 = FONT_SUBSET_CACHE.get(key);
    if (!b64) {
      const subset = await subsetFont(FONT_BUFFERS[weight], chars, {
        targetFormat: 'woff2',
      });
      b64 = Buffer.from(subset).toString('base64');
      FONT_SUBSET_CACHE.set(key, b64);
    }
    rules.push(
      `@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:${weight};src:url(data:font/woff2;base64,${b64}) format('woff2');}`
    );
  }
  return rules.join('\n');
}

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function fmtNum(n) {
  return Number(n || 0).toLocaleString('en-US');
}

function fmtDateShort(iso) {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00Z');
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function fmtDateCompact(iso) {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00Z');
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hexLuminance(hex) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function resolveBrandColor(hex, mode, theme) {
  const fullHex = hex.startsWith('#') ? hex : `#${hex}`;
  const lum = hexLuminance(fullHex);
  if (mode === 'dark' && lum < 0.16) return theme.text;
  if (mode === 'light' && lum > 0.85) return '#B89B00';
  return fullHex;
}

function getBrandHex(slug, mode, theme) {
  const si = ICON_MAP.get(slug);
  if (si) return resolveBrandColor(si.hex, mode, theme);
  return theme.accent;
}

function renderLineIcon(name, x, y, size, color) {
  const lineIcon = CUSTOM_LINE_ICONS[name] || CUSTOM_LINE_ICONS.star;
  const scale = (size / 24).toFixed(4);
  return `<g transform="translate(${x},${y}) scale(${scale})">${lineIcon.replaceAll('CURRENT', color)}</g>`;
}

function renderIcon(slug, x, y, size, mode, theme, overrideColor = null) {
  const si = ICON_MAP.get(slug);
  if (si) {
    const color = overrideColor || resolveBrandColor(si.hex, mode, theme);
    const scale = (size / 24).toFixed(4);
    return `<g transform="translate(${x},${y}) scale(${scale})"><path d="${si.path}" fill="${color}"/></g>`;
  }
  const lineIcon = CUSTOM_LINE_ICONS[slug] || CUSTOM_LINE_ICONS.globe;
  const color = overrideColor || theme.text;
  const scale = (size / 24).toFixed(4);
  return `<g transform="translate(${x},${y}) scale(${scale})">${lineIcon.replaceAll('CURRENT', color)}</g>`;
}

function wrapText(text, maxChars) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    if ((line + ' ' + w).trim().length <= maxChars) {
      line = (line + ' ' + w).trim();
    } else {
      if (line) lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function buildSampleData(username) {
  const rand = seededRand(42);
  const weeks = [];
  const end = new Date();
  end.setUTCHours(0, 0, 0, 0);
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 364);
  while (start.getUTCDay() !== 0) start.setUTCDate(start.getUTCDate() - 1);

  let cur = new Date(start);
  let total = 0;
  let longestDates = [];
  while (cur <= end) {
    const week = [];
    for (let d = 0; d < 7 && cur <= end; d++) {
      const iso = cur.toISOString().slice(0, 10);
      const count = rand() > 0.35 ? Math.floor(rand() * 9) + 1 : 0;
      total += count;
      week.push({ date: iso, count, weekday: d });
      cur.setUTCDate(cur.getUTCDate() + 1);
    }
    weeks.push(week);
  }
  const flat = weeks.flat();
  let run = [];
  for (const day of flat) {
    if (day.count > 0) {
      run.push(day.date);
      if (run.length > longestDates.length) longestDates = [...run];
    } else {
      run = [];
    }
  }
  return {
    isSample: true,
    username,
    stats: { commits: 420, pullRequests: 18, issues: 9, stars: 24, repos: 12, followers: 15 },
    contributions: {
      total,
      weeks,
      streaks: {
        longest: {
          length: longestDates.length,
          start: longestDates[0] || null,
          end: longestDates[longestDates.length - 1] || null,
          dates: longestDates,
        },
        current: {
          length: 5,
          start: flat[flat.length - 5]?.date || null,
          end: flat[flat.length - 1]?.date || null,
        },
      },
    },
    languages: [
      { name: 'Python', percent: 35 },
      { name: 'TypeScript', percent: 25 },
      { name: 'JavaScript', percent: 20 },
      { name: 'Dart', percent: 12 },
      { name: 'C++', percent: 5 },
      { name: 'Shell', percent: 3 },
    ],
  };
}

/**
 * Extract 40x40 portrait grid with smooth pre-blur, largest-connected-component head silhouette,
 * and cinematic ruby/crimson tonal mapping (zero skull glare, zero stray islands).
 */
async function buildAvatarGrid(config) {
  const avatarPath = path.join(ROOT, config.avatar.path);
  const meta = await sharp(avatarPath).metadata();
  const crop = config.avatar.crop || { left: 0.16, top: 0.0, width: 0.51, height: 0.52 };

  const extractOpts = {
    left: Math.max(0, Math.round((meta.width || 460) * crop.left)),
    top: Math.max(0, Math.round((meta.height || 460) * crop.top)),
    width: Math.min(meta.width || 460, Math.round((meta.width || 460) * crop.width)),
    height: Math.min(meta.height || 460, Math.round((meta.height || 460) * crop.height)),
  };

  const { data, info } = await sharp(avatarPath)
    .extract(extractOpts)
    .blur(0.75)
    .resize(40, 40, { fit: 'cover', kernel: 'lanczos3' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const W = info.width;
  const H = info.height;
  const maskCenter = config.avatar.maskCenter || { x: 0.47, y: 0.50 };
  const maskRadius = config.avatar.maskRadius || { rx: 0.43, ry: 0.49 };

  const rawLum = new Float32Array(W * H);
  const fgMask = new Uint8Array(W * H);

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const idx = (y * W + x) * 3;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      rawLum[y * W + x] = lum;

      const nx = (x / (W - 1) - maskCenter.x) / maskRadius.rx;
      const ny = (y / (H - 1) - maskCenter.y) / maskRadius.ry;
      const dist = Math.hypot(nx, ny);

      // Suppress right-side foreground phone prop and warm beige backdrop
      const phoneZone = (x >= 32 && y >= 20) || (x >= 34 && y >= 15);
      const isWarmWall =
        lum > 118 &&
        r > g - 8 &&
        g > b + 6 &&
        Math.abs(r - g) < 52 &&
        (dist > 0.58 || x < 7 || x > 32);

      const outsideSilhouette = dist > 0.96 || (y < 14 && dist > 0.87 && lum > 100);
      fgMask[y * W + x] = !phoneZone && !isWarmWall && !outsideSilhouette ? 1 : 0;
    }
  }

  // Morphological cleanup
  const cleaned = new Uint8Array(fgMask);
  for (let pass = 0; pass < 2; pass++) {
    const src = pass === 0 ? fgMask : new Uint8Array(cleaned);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        let neighbors = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const yy = y + dy;
            const xx = x + dx;
            if (yy >= 0 && yy < H && xx >= 0 && xx < W && src[yy * W + xx]) {
              neighbors += 1;
            }
          }
        }
        if (src[y * W + x] && neighbors < 3) cleaned[y * W + x] = 0;
        if (!src[y * W + x] && neighbors >= 6) cleaned[y * W + x] = 1;
      }
    }
  }

  // Keep only the largest connected silhouette so floating islands disappear
  const visited = new Uint8Array(W * H);
  let bestComp = [];
  for (let i = 0; i < W * H; i++) {
    if (!cleaned[i] || visited[i]) continue;
    const q = [i];
    visited[i] = 1;
    const comp = [];
    while (q.length) {
      const cur = q.pop();
      comp.push(cur);
      const cx = cur % W;
      const cy = Math.floor(cur / W);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx >= 0 && nx < W && ny >= 0 && ny < H) {
          const ni = ny * W + nx;
          if (cleaned[ni] && !visited[ni]) {
            visited[ni] = 1;
            q.push(ni);
          }
        }
      }
    }
    if (comp.length > bestComp.length) bestComp = comp;
  }

  const finalMask = new Uint8Array(W * H);
  for (const idx of bestComp) finalMask[idx] = 1;

  const fgValues = [];
  for (let i = 0; i < W * H; i++) {
    if (finalMask[i]) fgValues.push(rawLum[i]);
  }
  fgValues.sort((a, b) => a - b);
  const pLow = fgValues[Math.floor(fgValues.length * 0.03)] ?? 15;
  const pHigh = fgValues[Math.floor(fgValues.length * 0.97)] ?? 235;
  const span = Math.max(1, pHigh - pLow);

  const grid = [];
  for (let y = 0; y < H; y++) {
    const row = [];
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!finalMask[i]) {
        row.push(0);
      } else {
        const norm = Math.pow(Math.max(0, Math.min(1, (rawLum[i] - pLow) / span)), 0.85);
        const level = Math.max(1, Math.min(7, Math.floor(norm * 6.999) + 1));
        row.push(level);
      }
    }
    grid.push(row);
  }
  return grid;
}

function cardHeaderMarkup(theme, title, subtitle, x = 36, y = 38, sampleBadge = false, width = 1280) {
  const parts = [
    `<rect x="${x}" y="${y - 9}" width="7.5" height="7.5" rx="1.8" fill="${theme.accent}"/>`,
    `<text x="${x + 16}" y="${y}" font-size="14" font-weight="600" fill="${theme.text}">${esc(title)}</text>`,
    `<text x="${x + 16 + title.length * 9.2 + 14}" y="${y}" font-size="12" font-weight="400" fill="${theme.muted}">${esc(subtitle)}</text>`,
  ];
  if (sampleBadge) {
    parts.push(
      `<text x="${width - 36}" y="${y}" text-anchor="end" font-size="11" font-weight="400" fill="${theme.muted}">Sample data</text>`
    );
  }
  return parts.join('\n  ');
}

function cornerBrackets(x, y, w, h, len, color, opacity = 0.4) {
  const d = [
    `M${x},${y + len}V${y}H${x + len}`,
    `M${x + w - len},${y}H${x + w}V${y + len}`,
    `M${x},${y + h - len}V${y + h}H${x + len}`,
    `M${x + w - len},${y + h}H${x + w}V${y + h - len}`,
  ].join(' ');
  return `<path d="${d}" fill="none" stroke="${color}" stroke-opacity="${opacity}" stroke-width="1.2" stroke-linecap="round"/>`;
}

function wrapSvg({ width, height, mode, theme, fontCss, styleCss, defs = '', body, title, ambient = false }) {
  const glowOpacity = mode === 'dark' ? '0.13' : '0.055';
  const ambientBg = ambient
    ? `<rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="13.5" fill="url(#ambientGlow)"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <defs>
    <linearGradient id="cardStroke" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${theme.borderTop}"/>
      <stop offset="35%" stop-color="${theme.border}"/>
      <stop offset="100%" stop-color="${theme.border}"/>
    </linearGradient>
    <linearGradient id="cardBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${theme.bg}"/>
      <stop offset="100%" stop-color="${theme.bgDeep}"/>
    </linearGradient>
    <radialGradient id="ambientGlow" cx="68%" cy="20%" r="60%">
      <stop offset="0%" stop-color="${theme.accent}" stop-opacity="${glowOpacity}"/>
      <stop offset="100%" stop-color="${theme.accent}" stop-opacity="0"/>
    </radialGradient>
    ${defs}
  </defs>
  <style>
    ${fontCss}
    svg { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    ${styleCss}
    @media (prefers-reduced-motion: reduce) {
      * { animation: none !important; }
    }
  </style>
  <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="14" fill="url(#cardBg)" stroke="url(#cardStroke)" stroke-width="1.15"/>
  ${ambientBg}
  ${body}
</svg>
`;
}

// ============================================================================
// 1. HEADER CARD (1280 x 444) — Flagship OLED LED Matrix Hero
// ============================================================================
async function renderHeader(config, mode, avatarGrid, ghData) {
  const theme = config.themes[mode];
  const W = 1280;
  const H = 444;
  const cycle = 13;

  // Left: 40x40 portrait matrix in a hardware viewport bezel (optimized empty-cell batching)
  const frameX = 32;
  const frameY = 32;
  const frameSize = 380;
  const pX = frameX + 10;
  const pY = frameY + 10;
  const pPitch = 9;
  const pSize = 7.6;

  const emptyPortraitCoords = [];
  const portraitFgRects = [];

  for (let r = 0; r < 40; r++) {
    for (let c = 0; c < 40; c++) {
      const level = avatarGrid[r][c];
      const x = pX + c * pPitch;
      const y = pY + r * pPitch;
      if (level === 0) {
        emptyPortraitCoords.push(`M${x},${y}h${pSize}v${pSize}h-${pSize}z`);
      } else {
        const color = mode === 'light' ? theme.portrait[8 - level] : theme.portrait[level];
        const wave = Math.floor(((r + c) / 78) * 14);
        portraitFgRects.push(
          `<use class="p${wave}" href="#ps" x="${x}" y="${y}" fill="${color}"/>`
        );
      }
    }
  }

  // Right top telemetry bar
  const gX = 444;
  const topBarY = 44;
  const totalStr = fmtNum(ghData?.contributions?.total || 0);
  const longestLen = ghData?.contributions?.streaks?.longest?.length || 0;
  const topLeftLabel = `${config.username.toUpperCase()}  //  PROFILE`;
  const topRightLabel = `${totalStr} CONTRIBS · ${longestLen}D STREAK`;

  // Right LED Matrix Viewport containing 5x7 SAHIL
  const nameStr = (config.displayName || config.username).toUpperCase().slice(0, 8);
  const glyphs = [...nameStr].map((ch) => PIXEL_FONT[ch] || PIXEL_FONT[' ']);
  const textCols = glyphs.length * 5 + Math.max(0, glyphs.length - 1);
  const padX = Math.max(2, Math.floor((33 - textCols) / 2));
  const cols = Math.max(33, textCols + 4);
  const rows = 11;
  const padY = 2;

  const matrixX = gX;
  const matrixY = 60;
  const matrixW = W - matrixX - 32; // 804
  const pitch = 24;
  const sqSize = 19.6;
  const innerPadX = Math.floor((matrixW - (cols * pitch - 4.4)) / 2);
  const innerPadY = 12;
  const matrixH = rows * pitch - 4 + innerPadY * 2; // 284
  const sqOriginX = matrixX + innerPadX;
  const sqOriginY = matrixY + innerPadY;

  const letterSet = new Set();
  for (let li = 0; li < glyphs.length; li++) {
    const g = glyphs[li];
    const colOffset = padX + li * 6;
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (g[r][c] === '1') {
          letterSet.add(`${padY + r},${colOffset + c}`);
        }
      }
    }
  }

  const rand = seededRand(2026);
  const nameBgStatic = [];
  const nameBgAnim = [];
  const nameGlowRects = [];
  const nameLetterRects = [];
  const nameSpecularRects = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = sqOriginX + c * pitch;
      const y = sqOriginY + r * pitch;
      const isLetter = letterSet.has(`${r},${c}`);
      const rndLevel = rand() < 0.44 ? 0 : rand() < 0.74 ? 1 : rand() < 0.91 ? 2 : 3;

      if (isLetter) {
        const bucket = Math.min(15, Math.floor((c / cols) * 16));
        const sweepColor = mode === 'dark' ? '#FF8B8E' : '#FF5A5E';
        const litColor = mode === 'dark' ? '#EE1A22' : theme.squares[3];
        if (mode === 'dark') {
          nameGlowRects.push(
            `<use class="ng${bucket}" href="#ns" x="${x}" y="${y}" fill="#FF242B" fill-opacity="0.44"/>`
          );
        }
        nameLetterRects.push(
          `<use class="nl${bucket}" href="#ns" x="${x}" y="${y}" fill="${litColor}" style="--r:${theme.squares[rndLevel]};--lit:${litColor};--sw:${sweepColor}"/>`
        );
        // Subtle 1.5px top LED glass sheen (resting fill-opacity ensures reduced-motion stays delicate)
        nameSpecularRects.push(
          `<rect class="gl${bucket}" x="${x + 3}" y="${y + 2}" width="${(sqSize - 6).toFixed(1)}" height="1.5" rx="0.75" fill="#FFFFFF" fill-opacity="${mode === 'dark' ? '0.20' : '0.16'}"/>`
        );
      } else {
        const bgColor = theme.squares[0];
        if (rndLevel === 0) {
          nameBgStatic.push(`<use href="#ns" x="${x}" y="${y}" fill="${bgColor}"/>`);
        } else {
          const bucket = Math.min(11, Math.floor((c / cols) * 12));
          nameBgAnim.push(
            `<use class="nb${bucket}" href="#ns" x="${x}" y="${y}" fill="${bgColor}" style="--r:${theme.squares[rndLevel]};--empty:${bgColor}"/>`
          );
        }
      }
    }
  }

  const styleParts = [
    `@keyframes popPortrait {
      0%, 4% { opacity: 0.06; }
      14%, 88% { opacity: 1; }
      96%, 100% { opacity: 0.06; }
    }`,
    `@keyframes nameLit {
      0%, 10% { fill: var(--r); }
      19%, 48% { fill: var(--lit); }
      54% { fill: var(--sw); }
      61%, 88% { fill: var(--lit); }
      96%, 100% { fill: var(--r); }
    }`,
    `@keyframes nameGlow {
      0%, 14% { opacity: 0; }
      22%, 88% { opacity: 1; }
      96%, 100% { opacity: 0; }
    }`,
    `@keyframes glintOn {
      0%, 14% { opacity: 0; }
      22%, 88% { opacity: 1; }
      96%, 100% { opacity: 0; }
    }`,
    `@keyframes bgGraph {
      0%, 10% { fill: var(--r); }
      19%, 88% { fill: var(--empty); }
      96%, 100% { fill: var(--r); }
    }`,
    `@keyframes metaFade {
      0%, 12% { opacity: 0; }
      22%, 88% { opacity: 1; }
      96%, 100% { opacity: 0; }
    }`,
    `@keyframes blink {
      0%, 48% { opacity: 1; }
      52%, 100% { opacity: 0.14; }
    }`,
    `@keyframes pulseDot {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.35; }
    }`,
    `.meta { animation: metaFade ${cycle}s ease-in-out infinite; }`,
    `.cursor { animation: blink 1.1s steps(1) infinite; }`,
    `.liveDot { animation: pulseDot 2.2s ease-in-out infinite; }`,
  ];

  for (let i = 0; i < 15; i++) {
    styleParts.push(`.p${i} { animation: popPortrait ${cycle}s ease-out ${(i * 0.08).toFixed(2)}s infinite; }`);
  }
  for (let i = 0; i < 16; i++) {
    const d = (i * 0.075).toFixed(2);
    styleParts.push(`.nl${i} { animation: nameLit ${cycle}s ease-in-out ${d}s infinite; }`);
    styleParts.push(`.ng${i} { animation: nameGlow ${cycle}s ease-in-out ${d}s infinite; }`);
    styleParts.push(`.gl${i} { animation: glintOn ${cycle}s ease-in-out ${d}s infinite; }`);
  }
  for (let i = 0; i < 12; i++) {
    styleParts.push(`.nb${i} { animation: bgGraph ${cycle}s ease-in-out ${(i * 0.06).toFixed(2)}s infinite; }`);
  }

  const roleY = matrixY + matrixH + 34;
  const roleText = config.role;
  const locText = config.location;
  const statusText = config.status || 'Shipping open source';
  const domainText = `github.com/${config.username}`;
  const cursorX = Math.min(W - 44, gX + Math.round(roleText.length * 10.22) + 6);

  const fontCss = await getEmbeddedFontCss(
    `${locText} ${statusText} ${topLeftLabel} ${topRightLabel} ${domainText} ·`,
    `${roleText} ${topLeftLabel}`
  );

  const defs = `
    <rect id="ps" width="${pSize}" height="${pSize}" rx="1.6"/>
    <rect id="ns" width="${sqSize}" height="${sqSize}" rx="3.8"/>
    <filter id="ledGlow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="5" result="blur"/>
    </filter>`;

  const bezelFill = mode === 'dark' ? '#080304' : '#F3E5DC';
  const matrixFill = mode === 'dark' ? '#0B0405' : '#F5E8E0';

  const body = `
  <rect x="${frameX}" y="${frameY}" width="${frameSize}" height="${frameSize}" rx="10" fill="${bezelFill}" stroke="${theme.border}" stroke-width="1"/>
  ${cornerBrackets(frameX + 4, frameY + 4, frameSize - 8, frameSize - 8, 10, theme.accent, 0.45)}
  <g aria-label="Portrait grid">
    <path d="${emptyPortraitCoords.join('')}" fill="${theme.portrait[0]}"/>
    ${portraitFgRects.join('')}
  </g>

  <g>
    <circle class="liveDot" cx="${gX + 4}" cy="${topBarY - 3.5}" r="3.2" fill="${theme.accent}"/>
    <text x="${gX + 15}" y="${topBarY}" font-size="11" font-weight="600" letter-spacing="0.8" fill="${theme.muted}">${esc(topLeftLabel)}</text>
    <text x="${W - 32}" y="${topBarY}" text-anchor="end" font-size="11" font-weight="400" letter-spacing="0.5" fill="${theme.muted}">${esc(topRightLabel)}</text>
  </g>

  <rect x="${matrixX}" y="${matrixY}" width="${matrixW}" height="${matrixH}" rx="10" fill="${matrixFill}" stroke="${theme.border}" stroke-width="1"/>
  ${cornerBrackets(matrixX + 4, matrixY + 4, matrixW - 8, matrixH - 8, 10, theme.accent, 0.35)}
  <g aria-label="Name contribution grid">
    ${nameBgStatic.join('')}
    ${nameBgAnim.join('')}
    ${mode === 'dark' ? `<g filter="url(#ledGlow)">${nameGlowRects.join('')}</g>` : ''}
    ${nameLetterRects.join('')}
    ${nameSpecularRects.join('')}
  </g>

  <g class="meta">
    <text x="${gX}" y="${roleY}" font-size="17" font-weight="600" fill="${theme.text}">${esc(roleText)}</text>
    <rect class="cursor" x="${cursorX}" y="${roleY - 13.5}" width="8" height="15.5" rx="1.5" fill="${theme.accent}"/>
    <line x1="${gX}" y1="${roleY + 13}" x2="${W - 32}" y2="${roleY + 13}" stroke="${theme.border}" stroke-width="1"/>
    <rect x="${gX}" y="${roleY + 25}" width="6.5" height="6.5" rx="1.5" fill="${theme.accent}"/>
    <text x="${gX + 14}" y="${roleY + 32}" font-size="12.5" font-weight="400" fill="${theme.muted}">${esc(locText)}  ·  ${esc(statusText)}</text>
    <text x="${W - 32}" y="${roleY + 32}" text-anchor="end" font-size="12.5" font-weight="400" fill="${theme.muted}">${esc(domainText)}</text>
  </g>`;

  return wrapSvg({
    width: W,
    height: H,
    mode,
    theme,
    fontCss,
    styleCss: styleParts.join('\n    '),
    defs,
    body,
    title: `${config.fullName} — ${config.role}`,
    ambient: true,
  });
}

// ============================================================================
// 2. ABOUT CARD (1280 x 312) — Multi-Lane Animated git log --graph
// ============================================================================
async function renderAbout(config, mode) {
  const theme = config.themes[mode];
  const W = 1280;
  const items = config.about;
  const rowH = 38;
  const startY = 86;
  const H = startY + items.length * rowH + 16;
  const cycle = 12;

  const mainX = 48;
  const featX = 68;
  const yOf = (i) => startY + i * rowH - 4;
  const lineTop = yOf(0);
  const lineBottom = yOf(items.length - 1);
  const mainLen = Math.max(10, lineBottom - lineTop);

  // Build organic side branch curve for commits on lane 1 (indices 2..3 branching from 4 and merging into 1)
  const featIndices = items.map((it, i) => (it.lane === 1 ? i : -1)).filter((i) => i >= 0);
  let featPathMarkup = '';
  let featLen = 0;
  if (featIndices.length > 0) {
    const fTop = featIndices[0];
    const fBot = featIndices[featIndices.length - 1];
    const mergeY = yOf(Math.max(0, fTop - 1));
    const topY = yOf(fTop);
    const botY = yOf(fBot);
    const forkY = yOf(Math.min(items.length - 1, fBot + 1));
    const d = `M ${mainX} ${mergeY} C ${mainX} ${mergeY + 18}, ${featX} ${topY - 18}, ${featX} ${topY} L ${featX} ${botY} C ${featX} ${botY + 18}, ${mainX} ${forkY - 18}, ${mainX} ${forkY}`;
    featLen = Math.round((forkY - mergeY) + 40);
    const featColor = mode === 'dark' ? '#9A252A' : '#D86A66';
    featPathMarkup = `<path class="featBranch" d="${d}" fill="none" stroke="${featColor}" stroke-width="1.6" stroke-linecap="round"/>`;
  }

  let regularChars = 'about git log --graph --oneline HEAD -> main feat/labs';
  let semiChars = 'about HEAD -> main';

  const rowsMarkup = items.map((item, idx) => {
    const hash = crypto
      .createHash('sha1')
      .update(`${config.username}:${item.message}`)
      .digest('hex')
      .slice(0, 7);
    const y = startY + idx * rowH;
    const cx = item.lane === 1 ? featX : mainX;
    regularChars += hash + item.message + item.date;
    if (item.highlight) semiChars += item.highlight;

    const isHead = idx === 0;

    const nodeSvg = isHead
      ? `<circle cx="${cx}" cy="${y - 4}" r="8.5" fill="${theme.accent}" fill-opacity="0.18"/>
         <circle cx="${cx}" cy="${y - 4}" r="4.8" fill="${theme.bg}" stroke="${theme.accent}" stroke-width="2.1"/>`
      : item.lane === 1
      ? `<circle cx="${cx}" cy="${y - 4}" r="3.8" fill="${theme.bg}" stroke="${theme.accent}" stroke-width="1.8"/>`
      : `<rect x="${cx - 3.5}" y="${y - 7.5}" width="7" height="7" rx="1.8" fill="${theme.accent}" fill-opacity="${(1 - idx * 0.08).toFixed(2)}"/>`;

    let msgMarkup = esc(item.message);
    if (item.highlight && item.message.includes(item.highlight)) {
      const [before, ...rest] = item.message.split(item.highlight);
      const after = rest.join(item.highlight);
      msgMarkup = `${esc(before)}<tspan font-weight="600" fill="${theme.text}">${esc(item.highlight)}</tspan>${esc(after)}`;
    }

    const hashColor = mode === 'dark' ? '#9B7571' : '#8F5F5A';
    const msgBaseColor = mode === 'dark' ? '#E4D4CE' : '#351D1E';
    const hashX = 92;

    if (isHead) {
      const badgeX = 162;
      const badgeW = 114;
      return `<g class="row r${idx}">
      ${nodeSvg}
      <text x="${hashX}" y="${y}" font-size="13.5" font-weight="400" fill="${hashColor}">${hash}</text>
      <rect x="${badgeX}" y="${y - 14.5}" width="${badgeW}" height="20" rx="5" fill="${theme.accentSoft}" stroke="${theme.accent}" stroke-opacity="0.48" stroke-width="0.9"/>
      <text x="${badgeX + badgeW / 2}" y="${y - 0.5}" text-anchor="middle" font-size="11.5" font-weight="600" fill="${theme.accent}">HEAD -&gt; main</text>
      <text x="${badgeX + badgeW + 14}" y="${y}" font-size="13.5" font-weight="400" fill="${msgBaseColor}">${msgMarkup}</text>
      <text x="${W - 38}" y="${y}" text-anchor="end" font-size="12" font-weight="400" fill="${theme.muted}">${esc(item.date)}</text>
    </g>`;
    }

    return `<g class="row r${idx}">
      ${nodeSvg}
      <text x="${hashX}" y="${y}" font-size="13.5" font-weight="400" fill="${hashColor}">${hash}</text>
      <text x="162" y="${y}" font-size="13.5" font-weight="400" fill="${msgBaseColor}">${msgMarkup}</text>
      <text x="${W - 38}" y="${y}" text-anchor="end" font-size="12" font-weight="400" fill="${theme.muted}">${esc(item.date)}</text>
    </g>`;
  });

  const styleParts = [
    `@keyframes branchDraw {
      0%, 3% { stroke-dashoffset: ${mainLen}; }
      22%, 88% { stroke-dashoffset: 0; }
      96%, 100% { stroke-dashoffset: ${mainLen}; }
    }`,
    `.branch { stroke-dasharray: ${mainLen}; stroke-dashoffset: 0; animation: branchDraw ${cycle}s ease-in-out infinite; }`,
    featLen > 0
      ? `@keyframes featDraw {
          0%, 8% { stroke-dashoffset: ${featLen}; }
          26%, 88% { stroke-dashoffset: 0; }
          96%, 100% { stroke-dashoffset: ${featLen}; }
        }
        .featBranch { stroke-dasharray: ${featLen}; stroke-dashoffset: 0; animation: featDraw ${cycle}s ease-in-out infinite; }`
      : '',
    `@keyframes commitIn {
      0%, 4% { opacity: 0; transform: translateX(-5px); }
      14%, 88% { opacity: 1; transform: translateX(0); }
      96%, 100% { opacity: 0; transform: translateX(-3px); }
    }`,
  ];
  for (let i = 0; i < items.length; i++) {
    styleParts.push(`.r${i} { animation: commitIn ${cycle}s ease-out ${(i * 0.2).toFixed(2)}s infinite; }`);
  }

  const defs = `
    <linearGradient id="branchGrad" gradientUnits="userSpaceOnUse" x1="${mainX}" y1="${lineTop}" x2="${mainX}" y2="${lineBottom}">
      <stop offset="0%" stop-color="${theme.accent}"/>
      <stop offset="100%" stop-color="${theme.accent}" stop-opacity="0.35"/>
    </linearGradient>`;

  const fontCss = await getEmbeddedFontCss(regularChars, semiChars);
  const body = `
  ${cardHeaderMarkup(theme, 'about', 'git log --graph --oneline')}
  <rect class="r0" x="28" y="${startY - 20}" width="${W - 56}" height="30" rx="7" fill="${theme.tileBg}" stroke="${theme.border}" stroke-width="0.8"/>
  <line class="branch" x1="${mainX}" y1="${lineTop}" x2="${mainX}" y2="${lineBottom}" stroke="url(#branchGrad)" stroke-width="1.8" stroke-linecap="round"/>
  ${featPathMarkup}
  ${rowsMarkup.join('\n  ')}`;

  return wrapSvg({
    width: W,
    height: H,
    mode,
    theme,
    fontCss,
    styleCss: styleParts.filter(Boolean).join('\n    '),
    defs,
    body,
    title: 'About Sahil More — git log',
  });
}

// ============================================================================
// 3. STACK CARD (1280 x 308) — Precision Hardware Dock with Brand Auras
// ============================================================================
async function renderStack(config, mode) {
  const theme = config.themes[mode];
  const W = 1280;
  const stack = config.stack.slice(0, 16);
  const cols = 8;
  const rows = Math.ceil(stack.length / cols);
  const padX = 36;
  const gapX = 12;
  const gapY = 12;
  const tileW = Math.floor((W - padX * 2 - gapX * (cols - 1)) / cols); // 140
  const tileH = 100;
  const startY = 70;
  const H = startY + rows * tileH + (rows - 1) * gapY + 26;
  const cycle = 11.5;

  const rightMeta = 'LANGUAGES · APPS · AI/ML · INFRA';
  let regularChars = `stack ls ~/stack | wc -l ${stack.length} 0123456789 ${rightMeta}`;
  const semiChars = 'stack';

  const auraDefs = [];
  const tilesMarkup = stack.map((item, idx) => {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const x = padX + c * (tileW + gapX);
    const y = startY + r * (tileH + gapY);
    const num = String(idx + 1).padStart(2, '0');
    const brandCol = getBrandHex(item.icon, mode, theme);
    regularChars += item.name;

    if (mode === 'dark') {
      auraDefs.push(
        `<radialGradient id="au${idx}" cx="50%" cy="42%" r="48%"><stop offset="0%" stop-color="${brandCol}" stop-opacity="0.16"/><stop offset="100%" stop-color="${brandCol}" stop-opacity="0"/></radialGradient>`
      );
    }

    const iconSvg = renderIcon(item.icon, x + (tileW - 28) / 2, y + 23, 28, mode, theme);
    return `<g class="tile t${idx}">
      <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="10" fill="url(#tileGrad)" stroke="url(#tileStroke)" stroke-width="0.95"/>
      ${mode === 'dark' ? `<rect x="${x + 1}" y="${y + 1}" width="${tileW - 2}" height="${tileH - 2}" rx="9" fill="url(#au${idx})"/>` : ''}
      <text x="${x + tileW - 10}" y="${y + 16}" text-anchor="end" font-size="9.5" font-weight="400" fill="${theme.muted}" fill-opacity="0.46">${num}</text>
      ${iconSvg}
      <text x="${x + tileW / 2}" y="${y + 80}" text-anchor="middle" font-size="12" font-weight="400" fill="${theme.text}">${esc(item.name)}</text>
    </g>`;
  });

  const styleParts = [
    `.tile { transform-box: fill-box; transform-origin: center; }`,
    `@keyframes flipTile {
      0%, 4% { opacity: 0; transform: scaleX(0.08); }
      14%, 88% { opacity: 1; transform: scaleX(1); }
      96%, 100% { opacity: 0; transform: scaleX(0.08); }
    }`,
  ];
  for (let i = 0; i < stack.length; i++) {
    styleParts.push(`.t${i} { animation: flipTile ${cycle}s ease-out ${(i * 0.095).toFixed(2)}s infinite; }`);
  }

  const defs = `
    <linearGradient id="tileGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${theme.tileBg}"/>
      <stop offset="100%" stop-color="${theme.tileBgBottom}"/>
    </linearGradient>
    <linearGradient id="tileStroke" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${theme.borderTop}" stop-opacity="0.75"/>
      <stop offset="50%" stop-color="${theme.tileBorder}"/>
      <stop offset="100%" stop-color="${theme.tileBorder}"/>
    </linearGradient>
    ${auraDefs.join('\n    ')}`;

  const fontCss = await getEmbeddedFontCss(regularChars, semiChars);
  const body = `
  ${cardHeaderMarkup(theme, 'stack', `ls ~/stack | wc -l ${stack.length}`)}
  <text x="${W - 36}" y="38" text-anchor="end" font-size="10.5" font-weight="400" letter-spacing="0.6" fill="${theme.muted}" fill-opacity="0.8">${esc(rightMeta)}</text>
  ${tilesMarkup.join('\n  ')}`;

  return wrapSvg({
    width: W,
    height: H,
    mode,
    theme,
    fontCss,
    styleCss: styleParts.join('\n    '),
    defs,
    body,
    title: 'Tech Stack',
  });
}

// ============================================================================
// 4. STATS CARD (630 x 356) — Precision VU-Meter Towers + Active Days Strip
// ============================================================================
async function renderStats(config, mode, ghData) {
  const theme = config.themes[mode];
  const W = 630;
  const H = 356;
  const cycle = 11;
  const isSample = Boolean(ghData.isSample);

  const metrics = [
    { label: 'Commits', value: ghData.stats.commits },
    { label: 'PRs', value: ghData.stats.pullRequests },
    { label: 'Issues', value: ghData.stats.issues },
    { label: 'Stars', value: ghData.stats.stars },
    { label: 'Repos', value: ghData.stats.repos },
  ];

  const activeDays = (ghData.contributions?.weeks || [])
    .flat()
    .filter((d) => d.count > 0).length;
  const totalContribs = ghData.contributions?.total || 0;

  const maxBlocks = 10;
  const blockW = 48;
  const blockH = 11.5;
  const blockGap = 4;
  const pitchY = blockH + blockGap;
  const baseBottomY = 266;
  const colSpacing = 108;
  const startX = 112;

  const footerLeft = `${fmtNum(activeDays)} active days`;
  const footerRight = `${fmtNum(totalContribs)} yearly contribs`;
  let regularChars = `stats log scale Sample data 1k+ 10 0 ${footerLeft} ${footerRight} ·`;
  let semiChars = `stats ${footerLeft}`;

  const towersMarkup = [];
  const capGlowMarkup = [];
  const styleParts = [
    `@keyframes dropBlock {
      0%, 5% { opacity: 0; transform: translateY(-18px); }
      15%, 88% { opacity: 1; transform: translateY(0); }
      96%, 100% { opacity: 0; transform: translateY(-7px); }
    }`,
    `@keyframes numPop {
      0%, 10% { opacity: 0; }
      20%, 88% { opacity: 1; }
      96%, 100% { opacity: 0; }
    }`,
  ];

  let animIdx = 0;

  metrics.forEach((m, colIdx) => {
    const cx = startX + colIdx * colSpacing;
    const bx = cx - blockW / 2;
    const valStr = fmtNum(m.value);
    regularChars += m.label;
    semiChars += valStr;

    const count =
      m.value <= 0
        ? 0
        : Math.max(1, Math.min(maxBlocks, Math.round(Math.log10(m.value + 1) * 2.75)));

    for (let b = 0; b < maxBlocks; b++) {
      const y = baseBottomY - (b + 1) * pitchY;
      towersMarkup.push(
        `<rect x="${bx}" y="${y.toFixed(1)}" width="${blockW}" height="${blockH}" rx="2.6" fill="${theme.squares[0]}"/>`
      );
    }

    for (let b = 0; b < count; b++) {
      const y = baseBottomY - (b + 1) * pitchY;
      const isTop = b === count - 1;
      const shadeIdx = isTop
        ? 4
        : Math.min(3, Math.max(1, Math.round(1 + (b / Math.max(1, count - 1)) * 2.2)));
      const color = theme.squares[shadeIdx];
      const cls = `b${animIdx}`;
      const delay = (colIdx * 0.14 + b * 0.075).toFixed(2);
      styleParts.push(`.${cls} { animation: dropBlock ${cycle}s cubic-bezier(0.22,1,0.36,1) ${delay}s infinite; }`);
      if (isTop && mode === 'dark') {
        capGlowMarkup.push(
          `<rect class="${cls}" x="${bx}" y="${y.toFixed(1)}" width="${blockW}" height="${blockH}" rx="2.6" fill="#FF3B40" fill-opacity="0.58"/>`
        );
      }
      towersMarkup.push(
        `<rect class="${cls}" x="${bx}" y="${y.toFixed(1)}" width="${blockW}" height="${blockH}" rx="2.6" fill="${color}"/>`
      );
      animIdx += 1;
    }

    const numY = baseBottomY - maxBlocks * pitchY - 14;
    const numCls = `n${colIdx}`;
    const numDelay = (colIdx * 0.14 + count * 0.075 + 0.12).toFixed(2);
    styleParts.push(`.${numCls} { animation: numPop ${cycle}s ease-out ${numDelay}s infinite; }`);
    towersMarkup.push(
      `<text class="${numCls}" x="${cx}" y="${numY.toFixed(1)}" text-anchor="middle" font-size="15.5" font-weight="600" fill="${m.value > 0 ? theme.text : theme.muted}">${esc(valStr)}</text>`,
      `<text x="${cx}" y="${baseBottomY + 23}" text-anchor="middle" font-size="12" font-weight="400" fill="${theme.muted}">${esc(m.label)}</text>`
    );
  });

  const axisMarkup = `
  <line x1="76" y1="${(baseBottomY - 9 * pitchY - 5).toFixed(1)}" x2="${W - 36}" y2="${(baseBottomY - 9 * pitchY - 5).toFixed(1)}" stroke="${theme.border}" stroke-dasharray="2 5" stroke-opacity="0.55"/>
  <line x1="76" y1="${(baseBottomY - 4 * pitchY - 5).toFixed(1)}" x2="${W - 36}" y2="${(baseBottomY - 4 * pitchY - 5).toFixed(1)}" stroke="${theme.border}" stroke-dasharray="2 5" stroke-opacity="0.55"/>
  <text x="64" y="${(baseBottomY - 9 * pitchY - 2).toFixed(1)}" text-anchor="end" font-size="9.5" font-weight="400" fill="${theme.muted}" fill-opacity="0.55">1k+</text>
  <text x="64" y="${(baseBottomY - 4 * pitchY - 2).toFixed(1)}" text-anchor="end" font-size="9.5" font-weight="400" fill="${theme.muted}" fill-opacity="0.55">10</text>
  <text x="64" y="${baseBottomY - 2}" text-anchor="end" font-size="9.5" font-weight="400" fill="${theme.muted}" fill-opacity="0.55">0</text>
  <line x1="76" y1="${baseBottomY + 4}" x2="${W - 36}" y2="${baseBottomY + 4}" stroke="${theme.border}" stroke-width="1"/>`;

  const footerStrip = `
  <rect x="1" y="308" width="${W - 2}" height="47" fill="${theme.tileBg}"/>
  <line x1="1" y1="308" x2="${W - 1}" y2="308" stroke="${theme.border}" stroke-width="1"/>
  <rect x="36" y="328" width="7" height="7" rx="1.6" fill="${theme.accent}"/>
  <text x="51" y="336" font-size="12" font-weight="600" fill="${theme.text}">${esc(footerLeft)}</text>
  <text x="${W - 36}" y="336" text-anchor="end" font-size="12" font-weight="400" fill="${theme.muted}">${esc(footerRight)}</text>`;

  const defs = `
    <clipPath id="statsClip"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="13.2"/></clipPath>
    <filter id="capGlow" x="-30%" y="-60%" width="160%" height="220%">
      <feGaussianBlur stdDeviation="4"/>
    </filter>`;

  const fontCss = await getEmbeddedFontCss(regularChars, semiChars);
  const body = `
  <g clip-path="url(#statsClip)">
    ${cardHeaderMarkup(theme, 'stats', 'log scale', 36, 38, isSample, W)}
    ${axisMarkup}
    ${mode === 'dark' ? `<g filter="url(#capGlow)">${capGlowMarkup.join('')}</g>` : ''}
    ${towersMarkup.join('\n    ')}
    ${footerStrip}
  </g>`;

  return wrapSvg({
    width: W,
    height: H,
    mode,
    theme,
    fontCss,
    styleCss: styleParts.join('\n    '),
    defs,
    body,
    title: 'GitHub Stats',
  });
}

// ============================================================================
// 5. LANGUAGES CARD (630 x 356) — Monotonic Ruby 10x10 Grid + Micro Bars
// ============================================================================
async function renderLanguages(config, mode, ghData) {
  const theme = config.themes[mode];
  const W = 630;
  const H = 356;
  const cycle = 12.5;
  const isSample = Boolean(ghData.isSample);

  const rawLangs = ghData.languages || [];
  const topLangs = rawLangs.slice(0, 6);
  const otherPct = rawLangs.slice(6).reduce((s, l) => s + (l.percent || 0), 0);

  const entries = topLangs.map((l) => ({ name: l.name, percent: l.percent || 0 }));
  if (otherPct >= 0.5) entries.push({ name: 'Other', percent: otherPct });

  const sumPct = entries.reduce((s, e) => s + e.percent, 0) || 1;
  const exact = entries.map((e) => (e.percent / sumPct) * 100);
  const floors = exact.map((v) => Math.floor(v));
  let remainder = 100 - floors.reduce((s, v) => s + v, 0);
  const order = exact.map((v, i) => ({ i, frac: v - floors[i] })).sort((a, b) => b.frac - a.frac);
  for (let k = 0; k < remainder && k < order.length; k++) floors[order[k].i] += 1;

  const shades = theme.langShades;
  const allocated = entries
    .map((e, i) => ({ ...e, squares: floors[i], color: shades[Math.min(i, shades.length - 1)] }))
    .filter((e) => e.squares > 0);

  const cells = [];
  for (const lang of allocated) {
    for (let k = 0; k < lang.squares; k++) cells.push(lang.color);
  }
  while (cells.length < 100) cells.push(theme.squares[0]);

  const gX = 36;
  const gY = 72;
  const pitch = 21.8;
  const sqSize = 17.6;

  const gridMarkup = [];
  const styleParts = [
    `@keyframes fillSq {
      0%, 4% { opacity: 0; }
      11%, 88% { opacity: 1; }
      96%, 100% { opacity: 0; }
    }`,
  ];
  for (let w = 0; w < 25; w++) {
    styleParts.push(`.w${w} { animation: fillSq ${cycle}s ease-out ${(w * 0.075).toFixed(2)}s infinite; }`);
  }

  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = (gX + c * pitch).toFixed(1);
    const y = (gY + r * pitch).toFixed(1);
    const wave = Math.floor(i / 4);
    gridMarkup.push(
      `<rect x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="3.2" fill="${theme.squares[0]}"/>`,
      `<rect class="w${wave}" x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="3.2" fill="${cells[i]}"/>`
    );
  }

  const topLangName = allocated[0]?.name || 'Code';
  const summaryLeft = `Top: ${topLangName}`;
  const summaryRight = `${rawLangs.length} languages · ${ghData.stats.repos} repos`;
  let regularChars = `languages 1 sq = 1% Sample data ${summaryLeft} ${summaryRight}`;
  let semiChars = `languages ${summaryLeft}`;

  const legX = 286;
  const barMaxW = W - legX - 36; // 308
  const legStartY = 86;
  const legGap = 31;
  const legendMarkup = allocated.map((lang, idx) => {
    const y = legStartY + idx * legGap;
    const pctStr = `${lang.squares}%`;
    const barW = Math.max(4, Math.round((lang.squares / 100) * barMaxW));
    regularChars += lang.name + pctStr;
    semiChars += pctStr;
    return `<g>
      <rect x="${legX}" y="${y - 9.5}" width="10" height="10" rx="2.4" fill="${lang.color}"/>
      <text x="${legX + 18}" y="${y}" font-size="12.5" font-weight="400" fill="${theme.text}">${esc(lang.name)}</text>
      <text x="${W - 36}" y="${y}" text-anchor="end" font-size="12.5" font-weight="600" fill="${theme.muted}">${pctStr}</text>
      <rect x="${legX}" y="${y + 6.5}" width="${barMaxW}" height="3" rx="1.5" fill="${theme.squares[0]}"/>
      <rect x="${legX}" y="${y + 6.5}" width="${barW}" height="3" rx="1.5" fill="${lang.color}"/>
    </g>`;
  });

  const footerStrip = `
  <rect x="1" y="308" width="${W - 2}" height="47" fill="${theme.tileBg}"/>
  <line x1="1" y1="308" x2="${W - 1}" y2="308" stroke="${theme.border}" stroke-width="1"/>
  <rect x="36" y="328" width="7" height="7" rx="1.6" fill="${theme.accent}"/>
  <text x="51" y="336" font-size="12" font-weight="600" fill="${theme.text}">${esc(summaryLeft)}</text>
  <text x="${W - 36}" y="336" text-anchor="end" font-size="12" font-weight="400" fill="${theme.muted}">${esc(summaryRight)}</text>`;

  const defs = `<clipPath id="langClip"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="13.2"/></clipPath>`;
  const fontCss = await getEmbeddedFontCss(regularChars, semiChars);
  const body = `
  <g clip-path="url(#langClip)">
    ${cardHeaderMarkup(theme, 'languages', '1 sq = 1%', 36, 38, isSample, W)}
    ${gridMarkup.join('\n    ')}
    ${legendMarkup.join('\n    ')}
    ${footerStrip}
  </g>`;

  return wrapSvg({
    width: W,
    height: H,
    mode,
    theme,
    fontCss,
    styleCss: styleParts.join('\n    '),
    defs,
    body,
    title: 'Languages Breakdown',
  });
}

// ============================================================================
// 6. STREAK CARD (1280 x 314) — Textured 124-Day Glow + Elevated Hero KPI
// ============================================================================
async function renderStreak(config, mode, ghData) {
  const theme = config.themes[mode];
  const W = 1280;
  const H = 314;
  const cycle = 14;
  const isSample = Boolean(ghData.isSample);

  const weeks = ghData.contributions.weeks || [];
  const totalContribs = ghData.contributions.total || 0;
  const longest = ghData.contributions.streaks.longest;
  const current = ghData.contributions.streaks.current;

  const longestIndexMap = new Map();
  (longest.dates || []).forEach((d, idx) => longestIndexMap.set(d, idx));
  const longestTotal = Math.max(1, (longest.dates || []).length);

  const activeCounts = weeks
    .flat()
    .map((d) => d.count)
    .filter((c) => c > 0)
    .sort((a, b) => a - b);
  const q1 = activeCounts[Math.floor(activeCounts.length * 0.25)] ?? 1;
  const q2 = activeCounts[Math.floor(activeCounts.length * 0.55)] ?? 4;
  const q3 = activeCounts[Math.floor(activeCounts.length * 0.82)] ?? 10;

  const levelFor = (c) => {
    if (c <= 0) return 0;
    if (c <= q1) return 1;
    if (c <= q2) return 2;
    if (c <= q3) return 3;
    return 4;
  };

  const basePalette =
    mode === 'dark'
      ? ['#210E0E', '#3E0E12', '#601016', '#851218', '#AE141A']
      : ['#EFE0DA', '#F4C9C2', '#EB9A92', '#DC675F', '#C63432'];

  // Preserve day-by-day texture INSIDE the glowing longest streak!
  const streakTierColors =
    mode === 'dark'
      ? ['#CC151C', '#E81920', '#F7383E', '#FF6C70']
      : ['#F05D58', '#E1141A', '#BC0E14', '#8C090D'];

  const gX = 66;
  const gY = 100;
  const pitch = 15.8;
  const sqSize = 12.2;

  const graphMarkup = [];
  const streakGlowMarkup = [];
  const streakLitMarkup = [];
  const monthLabels = [];
  const seenMonths = new Set();
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  let regularChars = 'streak 52 weeks Less More Mon Wed Fri Longest streak Current streak Total contributions Sample data JanFebMarAprMayJunJulAugSepOctNovDec0123456789,-– ';
  let semiChars = 'streak';
  let boldChars = '0123456789, days';

  const styleParts = [
    `@keyframes calIn {
      0%, 2% { opacity: 0.15; }
      10%, 89% { opacity: 1; }
      96%, 100% { opacity: 0.15; }
    }`,
    `@keyframes streakLight {
      0%, 10% { opacity: 0; }
      15%, 89% { opacity: 1; }
      96%, 100% { opacity: 0; }
    }`,
  ];

  for (let b = 0; b < 14; b++) {
    styleParts.push(`.cw${b} { animation: calIn ${cycle}s ease-out ${(b * 0.06).toFixed(2)}s infinite; }`);
  }
  const streakBuckets = 28;
  for (let s = 0; s < streakBuckets; s++) {
    styleParts.push(`.st${s} { animation: streakLight ${cycle}s ease-out ${(1.0 + s * 0.11).toFixed(2)}s infinite; }`);
  }

  weeks.forEach((week, wi) => {
    const x = gX + wi * pitch;
    const firstDay = week[0];
    if (firstDay?.date) {
      const monthKey = firstDay.date.slice(0, 7);
      const mIdx = parseInt(firstDay.date.slice(5, 7), 10) - 1;
      if (!seenMonths.has(monthKey) && wi > 0 && wi < weeks.length - 1) {
        seenMonths.add(monthKey);
        monthLabels.push(
          `<text x="${x.toFixed(1)}" y="${gY - 12}" font-size="10.5" font-weight="400" fill="${theme.muted}">${monthNames[mIdx]}</text>`
        );
      }
    }

    const weekBucket = Math.min(13, Math.floor((wi / Math.max(1, weeks.length)) * 14));

    week.forEach((day) => {
      const y = gY + day.weekday * pitch;
      const lvl = levelFor(day.count);
      const streakPos = longestIndexMap.get(day.date);

      graphMarkup.push(
        `<rect class="${lvl > 0 ? `cw${weekBucket}` : ''}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${sqSize}" height="${sqSize}" rx="2.4" fill="${basePalette[lvl]}"/>`
      );

      if (streakPos !== undefined) {
        const stBucket = Math.min(
          streakBuckets - 1,
          Math.floor((streakPos / longestTotal) * streakBuckets)
        );
        const tierCol = streakTierColors[Math.max(0, Math.min(3, lvl - 1))];
        if (mode === 'dark') {
          streakGlowMarkup.push(
            `<rect class="st${stBucket}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${sqSize}" height="${sqSize}" rx="2.4" fill="#FF242B" fill-opacity="0.34"/>`
          );
        }
        streakLitMarkup.push(
          `<rect class="st${stBucket}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${sqSize}" height="${sqSize}" rx="2.4" fill="${tierCol}"/>`
        );
      }
    });
  });

  const weekdayMarkup = [
    { row: 1, label: 'Mon' },
    { row: 3, label: 'Wed' },
    { row: 5, label: 'Fri' },
  ].map(
    (d) =>
      `<text x="${gX - 9}" y="${(gY + d.row * pitch + 9.5).toFixed(1)}" text-anchor="end" font-size="10" font-weight="400" fill="${theme.muted}">${d.label}</text>`
  );

  const legY = gY + 7 * pitch + 28;
  const legendSquares = theme.squares
    .map(
      (col, idx) =>
        `<rect x="${gX + 38 + idx * 16}" y="${legY - 9.5}" width="11" height="11" rx="2.2" fill="${col}"/>`
    )
    .join('\n    ');

  const firstDate = weeks[0]?.[0]?.date;
  const lastWeek = weeks[weeks.length - 1];
  const lastDate = lastWeek?.[lastWeek.length - 1]?.date;

  const fmtRange = (a, b) => {
    if (!a || !b) return '';
    const sameYear = a.slice(0, 4) === b.slice(0, 4);
    return sameYear ? `${fmtDateCompact(a)} – ${fmtDateShort(b)}` : `${fmtDateShort(a)} – ${fmtDateShort(b)}`;
  };

  const totalRange = firstDate && lastDate ? fmtRange(firstDate, lastDate) : 'Past year';
  const longestRange =
    longest.start && longest.end ? fmtRange(longest.start, longest.end) : 'No streak yet';
  const currentRange =
    current.length > 0 && current.start && current.end
      ? `${fmtDateCompact(current.start)} – ${fmtDateCompact(current.end)}`
      : 'Start today';

  regularChars += totalRange + longestRange + currentRange;

  const panelX = 940;
  const panelW = W - panelX - 32;
  const totalStr = fmtNum(totalContribs);
  const longestStr = `${longest.length} days`;
  const currentStr = `${current.length} days`;
  boldChars += totalStr + longestStr + currentStr;

  const kpiFill = mode === 'dark' ? '#1C0B0D' : '#F4E2DC';
  const kpiStroke = mode === 'dark' ? '#4C1B20' : '#E3B8AE';

  const sidePanel = `
  <line x1="${panelX - 22}" y1="68" x2="${panelX - 22}" y2="${H - 26}" stroke="${theme.border}" stroke-width="1"/>
  <g>
    <text x="${panelX}" y="82" font-size="11.5" font-weight="400" fill="${theme.muted}">Total contributions</text>
    <text x="${panelX}" y="111" font-size="25" font-weight="700" fill="${theme.text}">${esc(totalStr)}</text>
    <text x="${panelX}" y="129" font-size="11" font-weight="400" fill="${theme.muted}">${esc(totalRange)}</text>

    <rect x="${panelX - 6}" y="146" width="${panelW + 6}" height="82" rx="10" fill="${kpiFill}" stroke="${kpiStroke}" stroke-width="1"/>
    <rect x="${panelX + 4}" y="160" width="3.5" height="54" rx="1.75" fill="${theme.accent}"/>
    <text x="${panelX + 18}" y="170" font-size="11.5" font-weight="400" fill="${theme.muted}">Longest streak</text>
    <text x="${panelX + 18}" y="200" font-size="26" font-weight="700" fill="${theme.accent}">${esc(longestStr)}</text>
    <text x="${panelX + 18}" y="218" font-size="11" font-weight="400" fill="${theme.muted}">${esc(longestRange)}</text>

    <text x="${panelX}" y="256" font-size="11.5" font-weight="400" fill="${theme.muted}">Current streak</text>
    <text x="${panelX}" y="284" font-size="21" font-weight="700" fill="${theme.text}">${esc(currentStr)}</text>
    <text x="${panelX + panelW}" y="282" text-anchor="end" font-size="11" font-weight="400" fill="${theme.muted}">${esc(currentRange)}</text>
  </g>`;

  const defs = `
    <filter id="streakGlow" x="-15%" y="-30%" width="130%" height="160%">
      <feGaussianBlur stdDeviation="4.5"/>
    </filter>`;

  const fontCss = await getEmbeddedFontCss(regularChars, semiChars, boldChars);
  const body = `
  ${cardHeaderMarkup(theme, 'streak', '52 weeks', 36, 38, isSample, W)}
  ${monthLabels.join('\n  ')}
  ${weekdayMarkup.join('\n  ')}
  ${graphMarkup.join('\n  ')}
  ${mode === 'dark' ? `<g filter="url(#streakGlow)">${streakGlowMarkup.join('')}</g>` : ''}
  ${streakLitMarkup.join('\n  ')}
  <g>
    <text x="${gX}" y="${legY}" font-size="10.5" font-weight="400" fill="${theme.muted}">Less</text>
    ${legendSquares}
    <text x="${gX + 38 + 5 * 16 + 6}" y="${legY}" font-size="10.5" font-weight="400" fill="${theme.muted}">More</text>
  </g>
  ${sidePanel}`;

  return wrapSvg({
    width: W,
    height: H,
    mode,
    theme,
    fontCss,
    styleCss: styleParts.join('\n    '),
    defs,
    body,
    title: `Contribution Streak — ${totalStr} contributions`,
    ambient: true,
  });
}

// ============================================================================
// 6.5. ACHIEVEMENTS & TROPHIES CARD (1280 x 352) — Live Ranks + Official Badges
// ============================================================================
export function buildAchievements(config, ghData) {
  const commits = ghData?.stats?.commits ?? 0;
  const repos = ghData?.stats?.repos ?? 0;
  const stars = ghData?.stats?.stars ?? 0;
  const longestStreak = ghData?.contributions?.streaks?.longest?.length ?? 0;
  const totalContribs = ghData?.contributions?.total ?? 0;
  const languages = ghData?.languages ?? [];
  const topLang = languages[0]?.name || null;

  const commitTier =
    commits >= 3000
      ? { title: 'Commit Expert', rank: 'SSS', level: 5 }
      : commits >= 1500
        ? { title: 'Super Committer', rank: 'S+', level: 5 }
        : commits >= 500
          ? { title: 'Hyper Committer', rank: 'S', level: 4 }
          : commits >= 100
            ? { title: 'Active Committer', rank: 'A', level: 3 }
            : { title: 'Committer', rank: 'B', level: 2 };

  const streakTier =
    longestStreak >= 100
      ? { title: 'Streak Master', rank: 'SSS', level: 5 }
      : longestStreak >= 60
        ? { title: 'Iron Streak', rank: 'S+', level: 5 }
        : longestStreak >= 30
          ? { title: 'Streak Runner', rank: 'S', level: 4 }
          : longestStreak >= 14
            ? { title: 'Consistent Dev', rank: 'A', level: 3 }
            : { title: 'Daily Builder', rank: 'B', level: 2 };

  const polyglotTier =
    languages.length >= 10
      ? { title: 'Polyglot Dev', rank: 'SSS', level: 5 }
      : languages.length >= 6
        ? { title: 'Polyglot Dev', rank: 'S+', level: 5 }
        : languages.length >= 4
          ? { title: 'Multi-Language', rank: 'S', level: 4 }
          : languages.length >= 2
            ? { title: 'Full-Stack', rank: 'A', level: 3 }
            : { title: 'Specialist', rank: 'B', level: 2 };

  const repoTier =
    repos >= 20
      ? { title: 'Repo Architect', rank: 'SSS', level: 5 }
      : repos >= 10
        ? { title: 'Repo Master', rank: 'S+', level: 5 }
        : repos >= 6
          ? { title: 'Repo Builder', rank: 'S', level: 4 }
          : repos >= 3
            ? { title: 'Shipper', rank: 'A', level: 3 }
            : { title: 'Maker', rank: 'B', level: 2 };

  const starLabel = stars === 1 ? '1 star' : `${fmtNum(stars)} stars`;
  const liveTrophies = [
    {
      ...commitTier,
      detail: `${fmtNum(commits)} commits`,
      tag: 'LIVE STAT',
      icon: 'commit',
    },
    {
      ...streakTier,
      detail: `${longestStreak}d best · ${fmtNum(totalContribs)}/yr`,
      tag: 'LIVE STAT',
      icon: 'flame',
    },
    {
      ...polyglotTier,
      detail: topLang ? `${languages.length} langs · ${topLang}` : `${languages.length} languages`,
      tag: 'LIVE STAT',
      icon: 'code',
    },
    {
      ...repoTier,
      detail: stars > 0 ? `${repos} repos · ${starLabel}` : `${repos} public repos`,
      tag: 'LIVE STAT',
      icon: 'repo',
    },
  ];

  const officialBadges = (config.achievements || []).slice(0, 4).map((b) => ({
    title: b.title,
    detail: b.detail,
    rank: b.rank || 'EARNED',
    tag: b.tag || 'OFFICIAL',
    level: Math.max(1, Math.min(5, Number(b.level || 4))),
    icon: b.icon || 'star',
  }));

  return [...liveTrophies, ...officialBadges];
}

export async function renderAchievements(config, mode, ghData) {
  if (!FONT_BUFFERS[400]) await loadFontBuffers();
  const theme = config.themes[mode];
  const items = buildAchievements(config, ghData);
  const W = 1280;
  const cols = 4;
  const rows = Math.ceil(items.length / cols);
  const padX = 37;
  const gapX = 14;
  const gapY = 14;
  const tileW = Math.floor((W - padX * 2 - gapX * (cols - 1)) / cols); // 291
  const tileH = 122;
  const startY = 68;
  const H = startY + rows * tileH + (rows - 1) * gapY + 26; // 352
  const cycle = 11;

  const isSample = Boolean(ghData?.isSample);
  const rightMeta = isSample
    ? `${items.length} UNLOCKED · SAMPLE DATA`
    : `${items.length} UNLOCKED · OFFICIAL + LIVE RANKS`;
  let regularChars = `achievements gh badge --list ${rightMeta}`;
  let semiChars = 'achievements';

  const auraDefs = [];
  const styleParts = [
    `@keyframes badgePulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.72; }
    }`,
    `@keyframes ledGlow {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.55; }
    }`,
  ];

  const tilesMarkup = items.map((item, idx) => {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const x = padX + c * (tileW + gapX);
    const y = startY + r * (tileH + gapY);

    regularChars += item.detail + item.tag;
    semiChars += item.title + item.rank;

    const pillW = Math.max(38, Math.round(item.rank.length * 7.2 + 16));
    const pillX = x + tileW - 14 - pillW;
    const pillY = y + 16;

    if (mode === 'dark') {
      auraDefs.push(
        `<radialGradient id="achAu${idx}" cx="82%" cy="18%" r="62%"><stop offset="0%" stop-color="${theme.accent}" stop-opacity="0.14"/><stop offset="100%" stop-color="${theme.accent}" stop-opacity="0"/></radialGradient>`
      );
    }

    const iconBoxX = x + 14;
    const iconBoxY = y + 18;
    const iconSvg = renderLineIcon(item.icon, iconBoxX + 10, iconBoxY + 10, 22, theme.accent);

    const leds = [];
    for (let i = 0; i < 5; i++) {
      const lx = x + 14 + i * 12;
      const ly = y + 95;
      const lit = i < item.level;
      const shadeIdx = lit ? Math.min(4, i + 1) : 0;
      const isPeak = lit && i === item.level - 1;
      const ledCls = isPeak ? ` class="ld${idx}"` : '';
      leds.push(
        `<rect${ledCls} x="${lx}" y="${ly}" width="8" height="8" rx="2" fill="${theme.squares[shadeIdx]}"/>`
      );
    }

    const delay = (idx * 0.45).toFixed(2);
    styleParts.push(
      `.ld${idx} { animation: ledGlow ${cycle}s ease-in-out ${delay}s infinite; }`
    );

    return `<g>
      <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="10" fill="url(#achTileGrad)" stroke="url(#achTileStroke)" stroke-width="0.95"/>
      ${mode === 'dark' ? `<rect x="${x + 1}" y="${y + 1}" width="${tileW - 2}" height="${tileH - 2}" rx="9" fill="url(#achAu${idx})"/>` : ''}
      <rect x="${iconBoxX}" y="${iconBoxY}" width="42" height="42" rx="10" fill="${theme.accentSoft}" stroke="${theme.accent}" stroke-opacity="0.32" stroke-width="0.9"/>
      ${iconSvg}
      <text x="${x + 68}" y="${y + 34}" font-size="13" font-weight="600" fill="${theme.text}">${esc(item.title)}</text>
      <text x="${x + 68}" y="${y + 54}" font-size="11" font-weight="400" fill="${theme.muted}">${esc(item.detail)}</text>
      <rect x="${pillX}" y="${pillY}" width="${pillW}" height="20" rx="5.5" fill="${theme.accentSoft}" stroke="${theme.accent}" stroke-opacity="0.45" stroke-width="0.85"/>
      <text x="${pillX + pillW / 2}" y="${pillY + 13.5}" text-anchor="middle" font-size="9.8" font-weight="600" fill="${theme.accent}">${esc(item.rank)}</text>
      <line x1="${x + 14}" y1="${y + 82}" x2="${x + tileW - 14}" y2="${y + 82}" stroke="${theme.border}" stroke-opacity="0.85" stroke-width="0.85"/>
      ${leds.join('')}
      <text x="${x + tileW - 14}" y="${y + 102.5}" text-anchor="end" font-size="9.5" font-weight="400" letter-spacing="0.55" fill="${theme.muted}" fill-opacity="0.82">${esc(item.tag)}</text>
    </g>`;
  });

  const defs = `
    <linearGradient id="achTileGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${theme.tileBg}"/>
      <stop offset="100%" stop-color="${theme.tileBgBottom}"/>
    </linearGradient>
    <linearGradient id="achTileStroke" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${theme.borderTop}" stop-opacity="0.75"/>
      <stop offset="50%" stop-color="${theme.tileBorder}"/>
      <stop offset="100%" stop-color="${theme.tileBorder}"/>
    </linearGradient>
    ${auraDefs.join('\n    ')}`;

  const fontCss = await getEmbeddedFontCss(regularChars, semiChars);
  const body = `
  ${cardHeaderMarkup(theme, 'achievements', 'gh badge --list', 36, 38, false, W)}
  <text x="${W - 36}" y="38" text-anchor="end" font-size="10.5" font-weight="400" letter-spacing="0.6" fill="${theme.muted}" fill-opacity="0.8">${esc(rightMeta)}</text>
  ${tilesMarkup.join('\n  ')}`;

  return wrapSvg({
    width: W,
    height: H,
    mode,
    theme,
    fontCss,
    styleCss: styleParts.join('\n    '),
    defs,
    body,
    title: 'GitHub Achievements and Ranked Trophies',
    ambient: true,
  });
}

// ============================================================================
// 7. PROJECTS HEADING (1280 x 60) & FLAGSHIP PROJECT CARDS (630 x 192)
// ============================================================================
async function renderProjectsHeader(config, mode) {
  const theme = config.themes[mode];
  const W = 1280;
  const H = 60;
  const countText = `${config.projects.length} featured repos`;

  const fontCss = await getEmbeddedFontCss(`projects ls ~/projects ${countText}`, 'projects');
  const body = `
  ${cardHeaderMarkup(theme, 'projects', 'ls ~/projects', 36, 35)}
  <text x="${W - 36}" y="35" text-anchor="end" font-size="12" font-weight="400" fill="${theme.muted}">${esc(countText)}</text>`;

  return wrapSvg({
    width: W,
    height: H,
    mode,
    theme,
    fontCss,
    styleCss: '',
    body,
    title: 'Featured Projects',
  });
}

async function renderProjectCard(config, mode, project, index) {
  const theme = config.themes[mode];
  const W = 630;
  const H = 192;
  const cycle = 12;

  const badge = project.badge || 'repo';
  const isLive = badge === 'live';
  const descLines = wrapText(project.description, 56).slice(0, 2);
  const tagsLine = project.tags.join(' · ');
  const regularChars = descLines.join('') + project.language + tagsLine + badge + '↗';
  const semiChars = project.name + badge;

  // Subtle decorative 4x3 dot matrix watermark in upper-right background
  const wmDots = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 5; c++) {
      wmDots.push(
        `<rect x="${W - 102 + c * 14}" y="${66 + r * 14}" width="8" height="8" rx="1.8" fill="${theme.squares[0]}" fill-opacity="${(0.32 + ((r + c) % 3) * 0.14).toFixed(2)}"/>`
      );
    }
  }

  const badgeW = isLive ? 58 : 48;
  const badgeX = W - 54 - badgeW;
  const badgeMarkup = isLive
    ? `<rect x="${badgeX}" y="26" width="${badgeW}" height="21" rx="5.5" fill="${theme.accentSoft}" stroke="${theme.accent}" stroke-opacity="0.4" stroke-width="0.85"/>
       <circle cx="${badgeX + 12}" cy="36.5" r="2.8" fill="${theme.accent}"/>
       <text x="${badgeX + 22}" y="40" font-size="10.5" font-weight="600" fill="${theme.accent}">live</text>`
    : `<rect x="${badgeX}" y="26" width="${badgeW}" height="21" rx="5.5" fill="${theme.tileBg}" stroke="${theme.tileBorder}" stroke-width="0.85"/>
       <text x="${badgeX + badgeW / 2}" y="40" text-anchor="middle" font-size="10.5" font-weight="400" fill="${theme.muted}">${esc(badge)}</text>`;

  const baseDelay = index * 0.2;
  const styleParts = [
    `@keyframes cardReveal {
      0%, 4% { opacity: 0; transform: translateY(4px); }
      14%, 88% { opacity: 1; transform: translateY(0); }
      96%, 100% { opacity: 0; transform: translateY(3px); }
    }`,
    `.content { animation: cardReveal ${cycle}s ease-out ${baseDelay.toFixed(2)}s infinite; }`,
  ];

  const defs = `
    <clipPath id="cardClip">
      <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="13.2"/>
    </clipPath>
    <radialGradient id="projSpot" cx="88%" cy="14%" r="55%">
      <stop offset="0%" stop-color="${theme.accent}" stop-opacity="${mode === 'dark' ? '0.10' : '0.04'}"/>
      <stop offset="100%" stop-color="${theme.accent}" stop-opacity="0"/>
    </radialGradient>`;

  const fontCss = await getEmbeddedFontCss(regularChars, semiChars);
  const body = `
  <g class="content" clip-path="url(#cardClip)">
    <rect x="1" y="1" width="${W - 2}" height="${H - 2}" fill="url(#projSpot)"/>
    ${wmDots.join('')}
    <rect x="30" y="29" width="3.2" height="17" rx="1.6" fill="${theme.accent}"/>
    <text x="44" y="43" font-size="16" font-weight="600" fill="${theme.text}">${esc(project.name)}</text>
    ${badgeMarkup}
    <text x="${W - 30}" y="41" text-anchor="end" font-size="14" font-weight="400" fill="${theme.muted}">↗</text>

    <text x="32" y="81" font-size="13" font-weight="400" fill="${theme.muted}">${esc(descLines[0] || '')}</text>
    ${descLines[1] ? `<text x="32" y="102" font-size="13" font-weight="400" fill="${theme.muted}">${esc(descLines[1])}</text>` : ''}

    <rect x="0" y="138" width="${W}" height="${H - 138}" fill="${theme.tileBg}"/>
    <line x1="0" y1="138" x2="${W}" y2="138" stroke="${theme.border}" stroke-width="1"/>
    <rect x="32" y="161" width="8" height="8" rx="2" fill="${theme.accent}"/>
    <text x="48" y="169" font-size="12.5" font-weight="400" fill="${theme.text}">${esc(project.language)}</text>
    <text x="${W - 32}" y="169" text-anchor="end" font-size="12" font-weight="400" fill="${theme.muted}">${esc(tagsLine)}</text>
  </g>`;

  return wrapSvg({
    width: W,
    height: H,
    mode,
    theme,
    fontCss,
    styleCss: styleParts.join('\n    '),
    defs,
    body,
    title: `${project.name} — ${project.description}`,
  });
}

// ============================================================================
// 8. LINK BUTTONS (305 x 82) — 4 tactile cards at 23% width
// ============================================================================
async function renderLinkCard(config, mode, link, index) {
  const theme = config.themes[mode];
  const W = 305;
  const H = 82;
  const cycle = 11;

  const baseDelay = index * 0.18;
  const styleParts = [
    `@keyframes btnIn {
      0%, 4% { opacity: 0; transform: translateY(4px); }
      14%, 88% { opacity: 1; transform: translateY(0); }
      96%, 100% { opacity: 0; transform: translateY(3px); }
    }`,
    `.btn { animation: btnIn ${cycle}s ease-out ${baseDelay.toFixed(2)}s infinite; }`,
  ];

  const fontCss = await getEmbeddedFontCss(link.handle + '↗', link.label);
  const iconColor = link.icon === 'github' ? theme.text : theme.accent;

  const body = `
  <g class="btn">
    <rect x="16" y="19" width="44" height="44" rx="10" fill="${theme.tileBg}" stroke="${theme.tileBorder}" stroke-width="0.9"/>
    ${renderIcon(link.icon, 27, 30, 22, mode, theme, iconColor)}
    <text x="72" y="38" font-size="14" font-weight="600" fill="${theme.text}">${esc(link.label)}</text>
    <text x="72" y="57" font-size="11.5" font-weight="400" fill="${theme.muted}">${esc(link.handle)}</text>
    <text x="${W - 18}" y="45" text-anchor="end" font-size="13" font-weight="400" fill="${theme.muted}">↗</text>
  </g>`;

  return wrapSvg({
    width: W,
    height: H,
    mode,
    theme,
    fontCss,
    styleCss: styleParts.join('\n    '),
    body,
    title: `${link.label} — ${link.handle}`,
  });
}

// ============================================================================
// 9. FOOTER CARD (1280 x 90) — Glowing LED git push origin main
// ============================================================================
async function renderFooter(config, mode) {
  const theme = config.themes[mode];
  const W = 1280;
  const H = 90;
  const cycle = 10.5;

  const cmdText = 'git push origin';
  const branchText = 'main';
  const doneText = 'Everything up-to-date';
  const sqCount = 32;
  const barStartX = 312;
  const barY = 39;
  const sqPitch = 20;
  const sqSize = 13;

  const barRects = [];
  const barGlowRects = [];
  const styleParts = [
    `@keyframes barFill {
      0%, 5% { opacity: 0; }
      10%, 88% { opacity: 1; }
      96%, 100% { opacity: 0; }
    }`,
    `@keyframes doneIn {
      0%, 22% { opacity: 0; }
      30%, 88% { opacity: 1; }
      96%, 100% { opacity: 0; }
    }`,
    `.done { animation: doneIn ${cycle}s ease-out infinite; }`,
  ];

  for (let i = 0; i < sqCount; i++) {
    const x = barStartX + i * sqPitch;
    const shadeIdx = i < 6 ? 1 : i < 14 ? 2 : i < 24 ? 3 : 4;
    const delay = (0.35 + i * 0.055).toFixed(2);
    styleParts.push(`.f${i} { animation: barFill ${cycle}s ease-out ${delay}s infinite; }`);
    barRects.push(
      `<rect x="${x}" y="${barY}" width="${sqSize}" height="${sqSize}" rx="2.6" fill="${theme.squares[0]}"/>`,
      `<rect class="f${i}" x="${x}" y="${barY}" width="${sqSize}" height="${sqSize}" rx="2.6" fill="${theme.squares[shadeIdx]}"/>`
    );
    if (mode === 'dark' && i >= 22) {
      barGlowRects.push(
        `<rect class="f${i}" x="${x}" y="${barY}" width="${sqSize}" height="${sqSize}" rx="2.6" fill="#FF3B40" fill-opacity="0.48"/>`
      );
    }
  }

  const defs = `
    <filter id="barGlow" x="-20%" y="-60%" width="140%" height="220%">
      <feGaussianBlur stdDeviation="3.5"/>
    </filter>`;

  const fontCss = await getEmbeddedFontCss(`$ ${cmdText} ${branchText} ${doneText}`, `$ ${branchText} ${doneText}`);
  const body = `
  <text x="36" y="50" font-size="14" font-weight="600" fill="${theme.accent}">$</text>
  <text x="54" y="50" font-size="14" font-weight="400" fill="${theme.text}">${esc(cmdText)}</text>
  <rect x="190" y="34" width="52" height="22" rx="5.5" fill="${theme.accentSoft}" stroke="${theme.accent}" stroke-opacity="0.45" stroke-width="0.9"/>
  <text x="216" y="49" text-anchor="middle" font-size="12" font-weight="600" fill="${theme.accent}">${esc(branchText)}</text>
  ${mode === 'dark' ? `<g filter="url(#barGlow)">${barGlowRects.join('')}</g>` : ''}
  ${barRects.join('\n  ')}
  <g class="done">
    <path d="M${W - 230} 45.5 l3.2 3.2 l6.2 -6.8" fill="none" stroke="${theme.accent}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="${W - 36}" y="50" text-anchor="end" font-size="13.5" font-weight="600" fill="${theme.text}">${esc(doneText)}</text>
  </g>`;

  return wrapSvg({
    width: W,
    height: H,
    mode,
    theme,
    fontCss,
    styleCss: styleParts.join('\n    '),
    defs,
    body,
    title: 'git push origin main — Everything up-to-date',
  });
}

// ============================================================================
// README.md GENERATOR
// ============================================================================
function pictureTag(name, alt, width) {
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg"><img alt="${esc(alt)}" src="profile/cards/${name}-dark.svg" width="${width}"></picture>`;
}

function buildReadme(config) {
  const p = config.projects;
  const l = config.links;

  return `<div align="center">

${pictureTag('header', `${config.fullName} — ${config.role}`, '100%')}

${pictureTag('about', `About ${config.fullName} as git log`, '100%')}

${pictureTag('stack', `${config.fullName}'s tech stack`, '100%')}

${pictureTag('stats', 'GitHub stats in contribution blocks', '49%')}
${pictureTag('languages', 'Programming languages as a 10x10 percentage grid', '49%')}

${pictureTag('streak', 'Yearly contribution calendar and longest streak', '100%')}

${pictureTag('achievements', 'GitHub achievements and ranked developer trophies', '100%')}

${pictureTag('projects-header', 'Featured projects', '100%')}

<a href="${p[0].url}">${pictureTag('project-1', `${p[0].name}: ${p[0].description}`, '49%')}</a>
<a href="${p[1].url}">${pictureTag('project-2', `${p[1].name}: ${p[1].description}`, '49%')}</a>

<a href="${p[2].url}">${pictureTag('project-3', `${p[2].name}: ${p[2].description}`, '49%')}</a>
<a href="${p[3].url}">${pictureTag('project-4', `${p[3].name}: ${p[3].description}`, '49%')}</a>

<a href="${l[0].url}">${pictureTag('link-1', `${l[0].label} (${l[0].handle})`, '23%')}</a>
<a href="${l[1].url}">${pictureTag('link-2', `${l[1].label} (${l[1].handle})`, '23%')}</a>
<a href="${l[2].url}">${pictureTag('link-3', `${l[2].label} (${l[2].handle})`, '23%')}</a>
<a href="${l[3].url}">${pictureTag('link-4', `${l[3].label} (${l[3].handle})`, '23%')}</a>

${pictureTag('footer', 'git push origin main — Everything up-to-date', '100%')}

</div>
`;
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  await loadFontBuffers();
  await fs.mkdir(CARDS_DIR, { recursive: true });

  let ghData;
  try {
    ghData = JSON.parse(await fs.readFile(DATA_PATH, 'utf8'));
    ghData.isSample = false;
  } catch {
    console.log('No profile/data/github.json found — rendering with sample data.');
    ghData = buildSampleData(config.username);
  }

  const avatarGrid = await buildAvatarGrid(config);
  const modes = ['dark', 'light'];
  const writes = [];

  for (const mode of modes) {
    writes.push([`header-${mode}.svg`, await renderHeader(config, mode, avatarGrid, ghData)]);
    writes.push([`about-${mode}.svg`, await renderAbout(config, mode)]);
    writes.push([`stack-${mode}.svg`, await renderStack(config, mode)]);
    writes.push([`stats-${mode}.svg`, await renderStats(config, mode, ghData)]);
    writes.push([`languages-${mode}.svg`, await renderLanguages(config, mode, ghData)]);
    writes.push([`streak-${mode}.svg`, await renderStreak(config, mode, ghData)]);
    writes.push([`achievements-${mode}.svg`, await renderAchievements(config, mode, ghData)]);
    writes.push([`projects-header-${mode}.svg`, await renderProjectsHeader(config, mode)]);

    for (let i = 0; i < config.projects.length; i++) {
      writes.push([
        `project-${i + 1}-${mode}.svg`,
        await renderProjectCard(config, mode, config.projects[i], i),
      ]);
    }
    for (let i = 0; i < config.links.length; i++) {
      writes.push([
        `link-${i + 1}-${mode}.svg`,
        await renderLinkCard(config, mode, config.links[i], i),
      ]);
    }
    writes.push([`footer-${mode}.svg`, await renderFooter(config, mode)]);
  }

  for (const [filename, svg] of writes) {
    await fs.writeFile(path.join(CARDS_DIR, filename), svg, 'utf8');
  }

  await fs.writeFile(README_PATH, buildReadme(config), 'utf8');
  console.log(
    `Rendered ${writes.length} animated SVG cards (${ghData.isSample ? 'sample data' : 'live GitHub data'}) and updated README.md.`
  );
}

const isMain =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
