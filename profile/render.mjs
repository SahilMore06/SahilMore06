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

// Clean minimalist geometric stroke icons
const CUSTOM_LINE_ICONS = {
  globe: `<circle cx="12" cy="12" r="9" fill="none" stroke="CURRENT" stroke-width="1.6"/><path d="M3 12h18M12 3c2.5 2.5 3.8 5.6 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.6-3.8-9S9.5 5.5 12 3z" fill="none" stroke="CURRENT" stroke-width="1.6"/>`,
  mail: `<rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="CURRENT" stroke-width="1.6"/><path d="M4 6.5l8 6 8-6" fill="none" stroke="CURRENT" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  pulse: `<path d="M3 12h4l2.5-6 4 12 2.5-6H21" fill="none" stroke="CURRENT" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`,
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
}

async function getEmbeddedFontCss(regularText, boldText) {
  const cleanChars = (str) => [...new Set((str || ' ').replace(/\s+/g, ' '))].sort().join('');
  const regChars = cleanChars(regularText + ' ');
  const boldChars = cleanChars(boldText + ' ');

  const rules = [];
  for (const [weight, chars] of [
    [400, regChars],
    [600, boldChars],
  ]) {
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
 * Extract 40x40 portrait grid with smooth pre-blur, clean portrait silhouette, and orphan pixel cleanup.
 */
async function buildAvatarGrid(config) {
  const avatarPath = path.join(ROOT, config.avatar.path);
  const meta = await sharp(avatarPath).metadata();
  const crop = config.avatar.crop || { left: 0.17, top: 0.0, width: 0.52, height: 0.52 };

  const extractOpts = {
    left: Math.max(0, Math.round((meta.width || 460) * crop.left)),
    top: Math.max(0, Math.round((meta.height || 460) * crop.top)),
    width: Math.min(meta.width || 460, Math.round((meta.width || 460) * crop.width)),
    height: Math.min(meta.height || 460, Math.round((meta.height || 460) * crop.height)),
  };

  // Smooth gently before downsampling so 40x40 halftone reads like crisp pixel art, not jagged noise
  const { data, info } = await sharp(avatarPath)
    .extract(extractOpts)
    .blur(1.2)
    .resize(40, 40, { fit: 'cover', kernel: 'lanczos3' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const W = info.width;
  const H = info.height;
  const maskCenter = config.avatar.maskCenter || { x: 0.50, y: 0.49 };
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

      // Remove warm beige wall & edge clutter outside head silhouette
      const isWarmWall =
        lum > 125 &&
        r > g - 6 &&
        g > b + 8 &&
        Math.abs(r - g) < 48 &&
        (dist > 0.54 || x < W * 0.20 || x > W * 0.82);

      const outsideSilhouette = dist > 0.96 || (y < H * 0.34 && dist > 0.86 && lum > 105);

      fgMask[y * W + x] = !isWarmWall && !outsideSilhouette ? 1 : 0;
    }
  }

  // Morphological cleanup: remove isolated stray pixels with < 3 foreground neighbors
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

  // Compute percentile tonal stretch over foreground pixels
  const fgValues = [];
  for (let i = 0; i < W * H; i++) {
    if (cleaned[i]) fgValues.push(rawLum[i]);
  }
  fgValues.sort((a, b) => a - b);
  const pLow = fgValues[Math.floor(fgValues.length * 0.04)] ?? 18;
  const pHigh = fgValues[Math.floor(fgValues.length * 0.96)] ?? 232;
  const span = Math.max(1, pHigh - pLow);

  const grid = [];
  for (let y = 0; y < H; y++) {
    const row = [];
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!cleaned[i]) {
        row.push(0);
      } else {
        const norm = Math.max(0, Math.min(1, (rawLum[i] - pLow) / span));
        const curved = Math.pow(norm, 0.96);
        const level = Math.max(1, Math.min(7, Math.floor(curved * 6.999) + 1));
        row.push(level);
      }
    }
    grid.push(row);
  }
  return grid;
}

function cardHeaderMarkup(theme, title, subtitle, x = 36, y = 38, sampleBadge = false, width = 1280) {
  const parts = [
    `<rect x="${x}" y="${y - 9}" width="7" height="7" rx="1.6" fill="${theme.accent}"/>`,
    `<text x="${x + 15}" y="${y}" font-size="14" font-weight="600" fill="${theme.text}">${esc(title)}</text>`,
    `<text x="${x + 15 + title.length * 9 + 14}" y="${y}" font-size="12" font-weight="400" fill="${theme.muted}">${esc(subtitle)}</text>`,
  ];
  if (sampleBadge) {
    parts.push(
      `<text x="${width - 36}" y="${y}" text-anchor="end" font-size="11" font-weight="400" fill="${theme.muted}">Sample data</text>`
    );
  }
  return parts.join('\n  ');
}

function wrapSvg({ width, height, theme, fontCss, styleCss, body, title }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <style>
    ${fontCss}
    svg { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    ${styleCss}
    @media (prefers-reduced-motion: reduce) {
      * { animation: none !important; }
    }
  </style>
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="12" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1"/>
  ${body}
</svg>
`;
}

// ============================================================================
// 1. HEADER CARD (1280 x 420)
// ============================================================================
async function renderHeader(config, mode, avatarGrid) {
  const theme = config.themes[mode];
  const W = 1280;
  const H = 420;
  const cycle = 13;

  // Left: 40x40 portrait grid (x=36, y=30, pitch=9, size=7.6)
  const pX = 36;
  const pY = 30;
  const pPitch = 9;
  const pSize = 7.6;
  const portraitRects = [];

  for (let r = 0; r < 40; r++) {
    for (let c = 0; c < 40; c++) {
      const level = avatarGrid[r][c];
      let color;
      if (level === 0) {
        color = theme.portrait[0];
      } else if (mode === 'light') {
        color = theme.portrait[8 - level];
      } else {
        color = theme.portrait[level];
      }
      const x = (pX + c * pPitch).toFixed(1);
      const y = (pY + r * pPitch).toFixed(1);
      if (level === 0) {
        portraitRects.push(
          `<rect x="${x}" y="${y}" width="${pSize}" height="${pSize}" rx="1.6" fill="${color}"/>`
        );
      } else {
        const wave = Math.floor(((r + c) / 78) * 14);
        portraitRects.push(
          `<rect class="p p${wave}" x="${x}" y="${y}" width="${pSize}" height="${pSize}" rx="1.6" fill="${color}"/>`
        );
      }
    }
  }

  // Right: 5x7 pixel-font name on a 33x11 contribution grid
  const nameStr = (config.displayName || config.username).toUpperCase().slice(0, 8);
  const glyphs = [...nameStr].map((ch) => PIXEL_FONT[ch] || PIXEL_FONT[' ']);
  const textCols = glyphs.length * 5 + Math.max(0, glyphs.length - 1);
  const padX = Math.max(2, Math.floor((33 - textCols) / 2));
  const cols = Math.max(33, textCols + 4);
  const rows = 11;
  const padY = 2;

  const gridWidth = 804;
  const pitch = Math.floor(gridWidth / cols); // 24
  const sqSize = pitch - 4; // 20
  const gX = 436;
  const gY = 32;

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
  const nameRects = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = gX + c * pitch;
      const y = gY + r * pitch;
      const isLetter = letterSet.has(`${r},${c}`);
      const rndLevel = rand() < 0.44 ? 0 : rand() < 0.74 ? 1 : rand() < 0.91 ? 2 : 3;

      if (isLetter) {
        const bucket = Math.min(15, Math.floor((c / cols) * 16));
        const sweepColor = mode === 'dark' ? '#FF6B6E' : '#F4484D';
        const litColor = mode === 'dark' ? '#E5161D' : theme.squares[3];
        nameRects.push(
          `<rect class="nl nl${bucket}" x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="3.4" fill="${litColor}" style="--r:${theme.squares[rndLevel]};--lit:${litColor};--sw:${sweepColor}"/>`
        );
      } else {
        const bgColor = theme.squares[0];
        if (rndLevel === 0) {
          nameRects.push(
            `<rect x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="3.4" fill="${bgColor}"/>`
          );
        } else {
          const bucket = Math.min(11, Math.floor((c / cols) * 12));
          nameRects.push(
            `<rect class="nb nb${bucket}" x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="3.4" fill="${bgColor}" style="--r:${theme.squares[rndLevel]};--empty:${bgColor}"/>`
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
      19%, 49% { fill: var(--lit); }
      55% { fill: var(--sw); }
      61%, 88% { fill: var(--lit); }
      96%, 100% { fill: var(--r); }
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
    `.meta { animation: metaFade ${cycle}s ease-in-out infinite; }`,
  ];

  for (let i = 0; i < 15; i++) {
    styleParts.push(`.p${i} { animation: popPortrait ${cycle}s ease-out ${(i * 0.08).toFixed(2)}s infinite; }`);
  }
  for (let i = 0; i < 16; i++) {
    styleParts.push(`.nl${i} { animation: nameLit ${cycle}s ease-in-out ${(i * 0.075).toFixed(2)}s infinite; }`);
  }
  for (let i = 0; i < 12; i++) {
    styleParts.push(`.nb${i} { animation: bgGraph ${cycle}s ease-in-out ${(i * 0.06).toFixed(2)}s infinite; }`);
  }

  const textY = gY + rows * pitch + 42;
  const roleText = config.role;
  const locText = config.location;
  const fontCss = await getEmbeddedFontCss(locText, roleText);

  const body = `
  <g aria-label="Portrait grid">
    ${portraitRects.join('\n    ')}
  </g>
  <g aria-label="Name contribution grid">
    ${nameRects.join('\n    ')}
  </g>
  <g class="meta">
    <text x="${gX}" y="${textY}" font-size="16" font-weight="600" fill="${theme.text}">${esc(roleText)}</text>
    <rect x="${gX}" y="${textY + 17}" width="6.5" height="6.5" rx="1.5" fill="${theme.accent}"/>
    <text x="${gX + 14}" y="${textY + 24}" font-size="13" font-weight="400" fill="${theme.muted}">${esc(locText)}</text>
  </g>`;

  return wrapSvg({
    width: W,
    height: H,
    theme,
    fontCss,
    styleCss: styleParts.join('\n    '),
    body,
    title: `${config.fullName} — ${config.role}`,
  });
}

// ============================================================================
// 2. ABOUT CARD (1280 x 288)
// ============================================================================
async function renderAbout(config, mode) {
  const theme = config.themes[mode];
  const W = 1280;
  const items = config.about;
  const rowH = 34;
  const startY = 82;
  const H = startY + items.length * rowH + 16;
  const cycle = 12;

  const lineTop = startY - 4;
  const lineBottom = startY + (items.length - 1) * rowH - 4;
  const lineLen = Math.max(10, lineBottom - lineTop);

  let regularChars = 'about git log --graph (HEAD -> main)';
  let boldChars = 'about (HEAD -> main)';

  const rowsMarkup = items.map((item, idx) => {
    const hash = crypto
      .createHash('sha1')
      .update(`${config.username}:${item.message}`)
      .digest('hex')
      .slice(0, 7);
    const y = startY + idx * rowH;
    regularChars += hash + item.message + item.date;

    const isHead = idx === 0;
    const nodeSvg = isHead
      ? `<circle cx="48" cy="${y - 4}" r="4.8" fill="${theme.bg}" stroke="${theme.accent}" stroke-width="2"/>`
      : `<rect x="44.5" y="${y - 7.5}" width="7" height="7" rx="1.6" fill="${theme.accent}"/>`;

    const headTag = isHead
      ? `<tspan dx="9" fill="${theme.accent}" font-weight="600">(HEAD -&gt; main)</tspan>`
      : '';

    const hashColor = mode === 'dark' ? '#9A7975' : '#8E615C';
    return `<g class="row r${idx}">
      ${nodeSvg}
      <text x="68" y="${y}" font-size="13.5" font-weight="400" fill="${theme.text}"><tspan fill="${hashColor}">${hash}</tspan>${headTag}<tspan dx="11">${esc(item.message)}</tspan></text>
      <text x="${W - 36}" y="${y}" text-anchor="end" font-size="12" font-weight="400" fill="${theme.muted}">${esc(item.date)}</text>
    </g>`;
  });

  const styleParts = [
    `@keyframes branchDraw {
      0%, 3% { stroke-dashoffset: ${lineLen}; }
      22%, 88% { stroke-dashoffset: 0; }
      96%, 100% { stroke-dashoffset: ${lineLen}; }
    }`,
    `.branch { stroke-dasharray: ${lineLen}; stroke-dashoffset: 0; animation: branchDraw ${cycle}s ease-in-out infinite; }`,
    `@keyframes commitIn {
      0%, 4% { opacity: 0; transform: translateX(-5px); }
      14%, 88% { opacity: 1; transform: translateX(0); }
      96%, 100% { opacity: 0; transform: translateX(-3px); }
    }`,
  ];
  for (let i = 0; i < items.length; i++) {
    styleParts.push(`.r${i} { animation: commitIn ${cycle}s ease-out ${(i * 0.22).toFixed(2)}s infinite; }`);
  }

  const fontCss = await getEmbeddedFontCss(regularChars, boldChars);
  const body = `
  ${cardHeaderMarkup(theme, 'about', 'git log --graph')}
  <line class="branch" x1="48" y1="${lineTop}" x2="48" y2="${lineBottom}" stroke="${theme.accent}" stroke-width="1.5" stroke-linecap="round"/>
  ${rowsMarkup.join('\n  ')}`;

  return wrapSvg({
    width: W,
    height: H,
    theme,
    fontCss,
    styleCss: styleParts.join('\n    '),
    body,
    title: 'About Sahil More — git log',
  });
}

// ============================================================================
// 3. STACK CARD (1280 x 284)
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
  const tileH = 92;
  const startY = 66;
  const H = startY + rows * tileH + (rows - 1) * gapY + 26;
  const cycle = 11.5;

  let regularChars = `stack ls ~/stack | wc -l ${stack.length}`;
  const boldChars = 'stack';

  const tilesMarkup = stack.map((item, idx) => {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const x = padX + c * (tileW + gapX);
    const y = startY + r * (tileH + gapY);
    regularChars += item.name;

    const iconSvg = renderIcon(item.icon, x + (tileW - 28) / 2, y + 18, 28, mode, theme);
    return `<g class="tile t${idx}">
      <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="10" fill="${theme.tileBg}"/>
      ${iconSvg}
      <text x="${x + tileW / 2}" y="${y + 72}" text-anchor="middle" font-size="12" font-weight="400" fill="${theme.text}">${esc(item.name)}</text>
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
    styleParts.push(`.t${i} { animation: flipTile ${cycle}s ease-out ${(i * 0.1).toFixed(2)}s infinite; }`);
  }

  const fontCss = await getEmbeddedFontCss(regularChars, boldChars);
  const body = `
  ${cardHeaderMarkup(theme, 'stack', `ls ~/stack | wc -l ${stack.length}`)}
  ${tilesMarkup.join('\n  ')}`;

  return wrapSvg({
    width: W,
    height: H,
    theme,
    fontCss,
    styleCss: styleParts.join('\n    '),
    body,
    title: 'Tech Stack',
  });
}

// ============================================================================
// 4. STATS CARD (630 x 332) — Half width
// ============================================================================
async function renderStats(config, mode, ghData) {
  const theme = config.themes[mode];
  const W = 630;
  const H = 332;
  const cycle = 11;
  const isSample = Boolean(ghData.isSample);

  const metrics = [
    { label: 'Commits', value: ghData.stats.commits },
    { label: 'PRs', value: ghData.stats.pullRequests },
    { label: 'Issues', value: ghData.stats.issues },
    { label: 'Stars', value: ghData.stats.stars },
    { label: 'Repos', value: ghData.stats.repos },
  ];

  const maxBlocks = 10;
  const blockW = 46;
  const blockH = 12;
  const blockGap = 4;
  const pitchY = blockH + blockGap;
  const baseBottomY = 274;
  const colSpacing = 112;
  const startX = 91;

  let regularChars = 'stats log scale Sample data';
  let boldChars = 'stats';

  const towersMarkup = [];
  const styleParts = [
    `@keyframes dropBlock {
      0%, 5% { opacity: 0; transform: translateY(-22px); }
      15%, 88% { opacity: 1; transform: translateY(0); }
      96%, 100% { opacity: 0; transform: translateY(-8px); }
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
    boldChars += valStr;

    const count =
      m.value <= 0
        ? 0
        : Math.max(1, Math.min(maxBlocks, Math.round(Math.log10(m.value + 1) * 2.75)));

    // Subtle recessed slot grid
    for (let b = 0; b < maxBlocks; b++) {
      const y = baseBottomY - (b + 1) * pitchY;
      towersMarkup.push(
        `<rect x="${bx}" y="${y}" width="${blockW}" height="${blockH}" rx="2.8" fill="${theme.squares[0]}"/>`
      );
    }

    // Active dropping blocks
    for (let b = 0; b < count; b++) {
      const y = baseBottomY - (b + 1) * pitchY;
      const shadeIdx =
        count === 1
          ? 3
          : Math.min(4, Math.max(1, Math.round(1 + (b / (count - 1)) * (count >= 6 ? 3 : 2.3))));
      const color = theme.squares[shadeIdx];
      const cls = `b${animIdx}`;
      const delay = (colIdx * 0.14 + b * 0.075).toFixed(2);
      styleParts.push(`.${cls} { animation: dropBlock ${cycle}s cubic-bezier(0.22,1,0.36,1) ${delay}s infinite; }`);
      towersMarkup.push(
        `<rect class="${cls}" x="${bx}" y="${y}" width="${blockW}" height="${blockH}" rx="2.8" fill="${color}"/>`
      );
      animIdx += 1;
    }

    // Clean top-aligned numbers above the 10-slot grid (zero overlap with ghost slots)
    const numY = baseBottomY - maxBlocks * pitchY - 16;
    const numCls = `n${colIdx}`;
    const numDelay = (colIdx * 0.14 + count * 0.075 + 0.12).toFixed(2);
    styleParts.push(`.${numCls} { animation: numPop ${cycle}s ease-out ${numDelay}s infinite; }`);
    towersMarkup.push(
      `<text class="${numCls}" x="${cx}" y="${numY}" text-anchor="middle" font-size="15" font-weight="600" fill="${m.value > 0 ? theme.text : theme.muted}">${esc(valStr)}</text>`,
      `<text x="${cx}" y="${baseBottomY + 24}" text-anchor="middle" font-size="12" font-weight="400" fill="${theme.muted}">${esc(m.label)}</text>`
    );
  });

  const fontCss = await getEmbeddedFontCss(regularChars, boldChars);
  const body = `
  ${cardHeaderMarkup(theme, 'stats', 'log scale', 36, 38, isSample, W)}
  ${towersMarkup.join('\n  ')}`;

  return wrapSvg({
    width: W,
    height: H,
    theme,
    fontCss,
    styleCss: styleParts.join('\n    '),
    body,
    title: 'GitHub Stats',
  });
}

// ============================================================================
// 5. LANGUAGES CARD (630 x 332) — Half width, cohesive monochrome crimson
// ============================================================================
async function renderLanguages(config, mode, ghData) {
  const theme = config.themes[mode];
  const W = 630;
  const H = 332;
  const cycle = 12.5;
  const isSample = Boolean(ghData.isSample);

  const rawLangs = ghData.languages || [];
  const topLangs = rawLangs.slice(0, 6);
  const otherPct = rawLangs.slice(6).reduce((s, l) => s + (l.percent || 0), 0);

  const entries = topLangs.map((l) => ({
    name: l.name,
    percent: l.percent || 0,
  }));
  if (otherPct >= 0.5) {
    entries.push({ name: 'Other', percent: otherPct });
  }

  // Largest Remainder Method -> exact 100 squares
  const sumPct = entries.reduce((s, e) => s + e.percent, 0) || 1;
  const exact = entries.map((e) => (e.percent / sumPct) * 100);
  const floors = exact.map((v) => Math.floor(v));
  let remainder = 100 - floors.reduce((s, v) => s + v, 0);
  const order = exact
    .map((v, i) => ({ i, frac: v - floors[i] }))
    .sort((a, b) => b.frac - a.frac);
  for (let k = 0; k < remainder && k < order.length; k++) {
    floors[order[k].i] += 1;
  }

  const shades = theme.langShades;
  const allocated = entries
    .map((e, i) => ({
      ...e,
      squares: floors[i],
      color: shades[Math.min(i, shades.length - 1)],
    }))
    .filter((e) => e.squares > 0);

  const cells = [];
  for (const lang of allocated) {
    for (let k = 0; k < lang.squares; k++) {
      cells.push(lang.color);
    }
  }
  while (cells.length < 100) cells.push(theme.squares[0]);

  const gX = 36;
  const gY = 74;
  const pitch = 22.5;
  const sqSize = 18.2;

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

  let regularChars = 'languages 1 sq = 1% Sample data';
  let boldChars = 'languages';

  const legX = 294;
  const legStartY = 94;
  const legGap = 30;
  const legendMarkup = allocated.map((lang, idx) => {
    const y = legStartY + idx * legGap;
    const pctStr = `${lang.squares}%`;
    regularChars += lang.name + pctStr;
    boldChars += pctStr;
    return `<g>
      <rect x="${legX}" y="${y - 10}" width="11" height="11" rx="2.5" fill="${lang.color}"/>
      <text x="${legX + 20}" y="${y}" font-size="13" font-weight="400" fill="${theme.text}">${esc(lang.name)}</text>
      <text x="${W - 36}" y="${y}" text-anchor="end" font-size="13" font-weight="600" fill="${theme.muted}">${pctStr}</text>
    </g>`;
  });

  const fontCss = await getEmbeddedFontCss(regularChars, boldChars);
  const body = `
  ${cardHeaderMarkup(theme, 'languages', '1 sq = 1%', 36, 38, isSample, W)}
  ${gridMarkup.join('\n  ')}
  ${legendMarkup.join('\n  ')}`;

  return wrapSvg({
    width: W,
    height: H,
    theme,
    fontCss,
    styleCss: styleParts.join('\n    '),
    body,
    title: 'Languages Breakdown',
  });
}

// ============================================================================
// 6. STREAK CARD (1280 x 288) — Full width
// ============================================================================
async function renderStreak(config, mode, ghData) {
  const theme = config.themes[mode];
  const W = 1280;
  const H = 288;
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

  // Muted base tones so the longest streak lights up cleanly without harsh borders
  const basePalette =
    mode === 'dark'
      ? ['#24100F', '#420F12', '#641116', '#8A1218', '#B4131A']
      : ['#F1E2DD', '#F4CBC5', '#EC9E96', '#DE6B63', '#C93836'];
  const streakLitFill = mode === 'dark' ? '#F22229' : '#D91218';

  const gX = 66;
  const gY = 92;
  const pitch = 15.8;
  const sqSize = 12.2;

  const graphMarkup = [];
  const monthLabels = [];
  const seenMonths = new Set();
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  let regularChars = 'streak 52 weeks Less More Mon Wed Fri Longest streak Current streak Total contributions Sample data JanFebMarAprMayJunJulAugSepOctNovDec0123456789,-– ';
  let boldChars = 'streak0123456789, days';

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
    styleParts.push(`.st${s} { animation: streakLight ${cycle}s ease-out ${(1.1 + s * 0.11).toFixed(2)}s infinite; }`);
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
        graphMarkup.push(
          `<rect class="st${stBucket}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${sqSize}" height="${sqSize}" rx="2.4" fill="${streakLitFill}"/>`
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

  const legY = gY + 7 * pitch + 24;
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

  const panelX = 946;
  const panelW = W - panelX - 36;
  const totalStr = fmtNum(totalContribs);
  const longestStr = `${longest.length} days`;
  const currentStr = `${current.length} days`;
  boldChars += totalStr + longestStr + currentStr;

  const sidePanel = `
  <line x1="${panelX - 24}" y1="68" x2="${panelX - 24}" y2="${H - 28}" stroke="${theme.border}" stroke-width="1"/>
  <g>
    <text x="${panelX}" y="86" font-size="11.5" font-weight="400" fill="${theme.muted}">Total contributions</text>
    <text x="${panelX}" y="112" font-size="22" font-weight="600" fill="${theme.text}">${esc(totalStr)}</text>
    <text x="${panelX}" y="129" font-size="11" font-weight="400" fill="${theme.muted}">${esc(totalRange)}</text>

    <line x1="${panelX}" y1="144" x2="${panelX + panelW}" y2="144" stroke="${theme.border}" stroke-width="1"/>

    <text x="${panelX}" y="164" font-size="11.5" font-weight="400" fill="${theme.muted}">Longest streak</text>
    <text x="${panelX}" y="190" font-size="22" font-weight="600" fill="${theme.accent}">${esc(longestStr)}</text>
    <text x="${panelX}" y="207" font-size="11" font-weight="400" fill="${theme.muted}">${esc(longestRange)}</text>

    <line x1="${panelX}" y1="222" x2="${panelX + panelW}" y2="222" stroke="${theme.border}" stroke-width="1"/>

    <text x="${panelX}" y="242" font-size="11.5" font-weight="400" fill="${theme.muted}">Current streak</text>
    <text x="${panelX}" y="266" font-size="20" font-weight="600" fill="${theme.text}">${esc(currentStr)}</text>
    <text x="${panelX + panelW}" y="264" text-anchor="end" font-size="11" font-weight="400" fill="${theme.muted}">${esc(currentRange)}</text>
  </g>`;

  const fontCss = await getEmbeddedFontCss(regularChars, boldChars);
  const body = `
  ${cardHeaderMarkup(theme, 'streak', '52 weeks', 36, 38, isSample, W)}
  ${monthLabels.join('\n  ')}
  ${weekdayMarkup.join('\n  ')}
  ${graphMarkup.join('\n  ')}
  <g>
    <text x="${gX}" y="${legY}" font-size="10.5" font-weight="400" fill="${theme.muted}">Less</text>
    ${legendSquares}
    <text x="${gX + 38 + 5 * 16 + 6}" y="${legY}" font-size="10.5" font-weight="400" fill="${theme.muted}">More</text>
  </g>
  ${sidePanel}`;

  return wrapSvg({
    width: W,
    height: H,
    theme,
    fontCss,
    styleCss: styleParts.join('\n    '),
    body,
    title: `Contribution Streak — ${totalStr} contributions`,
  });
}

// ============================================================================
// 7. PROJECTS HEADING (1280 x 58) & PROJECT CARDS (630 x 172)
// ============================================================================
async function renderProjectsHeader(config, mode) {
  const theme = config.themes[mode];
  const W = 1280;
  const H = 58;
  const countText = `${config.projects.length} repos`;

  const fontCss = await getEmbeddedFontCss(`projects ls ~/projects ${countText}`, 'projects');
  const body = `
  ${cardHeaderMarkup(theme, 'projects', 'ls ~/projects', 36, 34)}
  <text x="${W - 36}" y="34" text-anchor="end" font-size="12" font-weight="400" fill="${theme.muted}">${esc(countText)}</text>`;

  return wrapSvg({
    width: W,
    height: H,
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
  const H = 172;
  const cycle = 12;

  const descLines = wrapText(project.description, 58).slice(0, 2);
  const tagsLine = project.tags.join(' · ');
  const regularChars = descLines.join('') + project.language + tagsLine + '↗';
  const boldChars = project.name;

  const baseDelay = index * 0.22;
  const styleParts = [
    `@keyframes cardReveal {
      0%, 4% { opacity: 0; transform: translateY(4px); }
      14%, 88% { opacity: 1; transform: translateY(0); }
      96%, 100% { opacity: 0; transform: translateY(3px); }
    }`,
    `.content { animation: cardReveal ${cycle}s ease-out ${baseDelay.toFixed(2)}s infinite; }`,
  ];

  const fontCss = await getEmbeddedFontCss(regularChars, boldChars);
  const body = `
  <g class="content">
    <text x="32" y="40" font-size="15.5" font-weight="600" fill="${theme.text}">${esc(project.name)}</text>
    <text x="${W - 32}" y="40" text-anchor="end" font-size="14" font-weight="400" fill="${theme.muted}">↗</text>
    <text x="32" y="74" font-size="13" font-weight="400" fill="${theme.muted}">${esc(descLines[0] || '')}</text>
    ${descLines[1] ? `<text x="32" y="95" font-size="13" font-weight="400" fill="${theme.muted}">${esc(descLines[1])}</text>` : ''}
    <line x1="32" y1="118" x2="${W - 32}" y2="118" stroke="${theme.border}" stroke-width="1"/>
    <rect x="32" y="137" width="8" height="8" rx="2" fill="${theme.accent}"/>
    <text x="48" y="145" font-size="12.5" font-weight="400" fill="${theme.text}">${esc(project.language)}</text>
    <text x="${W - 32}" y="145" text-anchor="end" font-size="12" font-weight="400" fill="${theme.muted}">${esc(tagsLine)}</text>
  </g>`;

  return wrapSvg({
    width: W,
    height: H,
    theme,
    fontCss,
    styleCss: styleParts.join('\n    '),
    body,
    title: `${project.name} — ${project.description}`,
  });
}

// ============================================================================
// 8. LINK BUTTONS (305 x 74) — 4 cards at 23% width
// ============================================================================
async function renderLinkCard(config, mode, link, index) {
  const theme = config.themes[mode];
  const W = 305;
  const H = 74;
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
    ${renderIcon(link.icon, 24, 26, 22, mode, theme, iconColor)}
    <text x="58" y="34" font-size="14" font-weight="600" fill="${theme.text}">${esc(link.label)}</text>
    <text x="58" y="53" font-size="11.5" font-weight="400" fill="${theme.muted}">${esc(link.handle)}</text>
    <text x="${W - 22}" y="42" text-anchor="end" font-size="13" font-weight="400" fill="${theme.muted}">↗</text>
  </g>`;

  return wrapSvg({
    width: W,
    height: H,
    theme,
    fontCss,
    styleCss: styleParts.join('\n    '),
    body,
    title: `${link.label} — ${link.handle}`,
  });
}

// ============================================================================
// 9. FOOTER CARD (1280 x 84) — Full width
// ============================================================================
async function renderFooter(config, mode) {
  const theme = config.themes[mode];
  const W = 1280;
  const H = 84;
  const cycle = 10.5;

  const cmdText = 'git push origin main';
  const doneText = 'Everything up-to-date';
  const sqCount = 34;
  const barStartX = 292;
  const barY = 36;
  const sqPitch = 20;
  const sqSize = 13;

  const barRects = [];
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
    const shadeIdx = i < 6 ? 1 : i < 15 ? 2 : i < 26 ? 3 : 4;
    const delay = (0.35 + i * 0.055).toFixed(2);
    styleParts.push(`.f${i} { animation: barFill ${cycle}s ease-out ${delay}s infinite; }`);
    barRects.push(
      `<rect x="${x}" y="${barY}" width="${sqSize}" height="${sqSize}" rx="2.6" fill="${theme.squares[0]}"/>`,
      `<rect class="f${i}" x="${x}" y="${barY}" width="${sqSize}" height="${sqSize}" rx="2.6" fill="${theme.squares[shadeIdx]}"/>`
    );
  }

  const fontCss = await getEmbeddedFontCss(`$ ${cmdText} ${doneText}`, `$ ${doneText}`);
  const body = `
  <text x="36" y="47" font-size="14" font-weight="600" fill="${theme.accent}">$</text>
  <text x="54" y="47" font-size="14" font-weight="400" fill="${theme.text}">${esc(cmdText)}</text>
  ${barRects.join('\n  ')}
  <text class="done" x="${W - 36}" y="47" text-anchor="end" font-size="13.5" font-weight="600" fill="${theme.muted}">${esc(doneText)}</text>`;

  return wrapSvg({
    width: W,
    height: H,
    theme,
    fontCss,
    styleCss: styleParts.join('\n    '),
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
    writes.push([`header-${mode}.svg`, await renderHeader(config, mode, avatarGrid)]);
    writes.push([`about-${mode}.svg`, await renderAbout(config, mode)]);
    writes.push([`stack-${mode}.svg`, await renderStack(config, mode)]);
    writes.push([`stats-${mode}.svg`, await renderStats(config, mode, ghData)]);
    writes.push([`languages-${mode}.svg`, await renderLanguages(config, mode, ghData)]);
    writes.push([`streak-${mode}.svg`, await renderStreak(config, mode, ghData)]);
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

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
