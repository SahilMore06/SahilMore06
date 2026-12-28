import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as simpleIcons from 'simple-icons';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(ROOT, 'profile', 'config.json');
const DATA_PATH = path.join(ROOT, 'profile', 'data', 'github.json');
const CARDS_DIR = path.join(ROOT, 'profile', 'cards');
const README_PATH = path.join(ROOT, 'README.md');
const INTER_FONT_DIR = path.join(ROOT, 'node_modules', '@fontsource', 'inter', 'files');
const MONO_FONT_DIR = path.join(ROOT, 'node_modules', '@fontsource', 'jetbrains-mono', 'files');

// Native Monochrome Orbit geometry aligned to 810px full / 402px half cards
const FULL_W = 810;
const HALF_W = 402;
const QUARTER_W = 196;

const ICON_MAP = new Map();
for (const val of Object.values(simpleIcons)) {
  if (val && typeof val === 'object' && val.slug) {
    ICON_MAP.set(val.slug, val);
  }
}

const CUSTOM_LINE_ICONS = {
  globe: `<circle cx="12" cy="12" r="8.8" fill="none" stroke="CURRENT" stroke-width="1.6"/><path d="M3.4 12h17.2M12 3.2c2.4 2.4 3.7 5.5 3.7 8.8s-1.3 6.4-3.7 8.8c-2.4-2.4-3.7-5.5-3.7-8.8S9.6 5.6 12 3.2z" fill="none" stroke="CURRENT" stroke-width="1.6"/>`,
  layers: `<path d="M12 3.4L3.6 8l8.4 4.6L20.4 8 12 3.4zM3.6 12.2l8.4 4.6 8.4-4.6M3.6 16.4L12 21l8.4-4.6" fill="none" stroke="CURRENT" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  mail: `<rect x="3" y="5.2" width="18" height="13.6" rx="2" fill="none" stroke="CURRENT" stroke-width="1.6"/><path d="M4.2 6.8l7.8 5.7 7.8-5.7" fill="none" stroke="CURRENT" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  pulse: `<path d="M3 12h4l2.5-6 4 12 2.5-6H21" fill="none" stroke="CURRENT" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`,
  commit: `<circle cx="12" cy="12" r="3.2" fill="none" stroke="CURRENT" stroke-width="1.7"/><path d="M3 12h5.8M15.2 12H21" fill="none" stroke="CURRENT" stroke-width="1.7" stroke-linecap="round"/>`,
  flame: `<path d="M12.2 2.6c1.2 2.7-.6 4.6-2.1 6.3-1.6 1.7-2.7 3.4-2.7 5.4a4.6 4.6 0 0 0 9.2 0c0-2.5-1.4-4.7-2.9-6.3-.4 1.2-1.1 2-2 2.3.7-2.1.9-4.9.5-7.7z" fill="none" stroke="CURRENT" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>`,
  code: `<path d="M8.5 7.5L4 12l4.5 4.5M15.5 7.5L20 12l-4.5 4.5M13.6 5.5l-3.2 13" fill="none" stroke="CURRENT" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`,
  repo: `<path d="M12 3.2l7.6 4.3v9L12 20.8l-7.6-4.3v-9L12 3.2zM12 12l7.6-4.5M12 12v8.8M12 12L4.4 7.5" fill="none" stroke="CURRENT" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  star: `<path d="M12 3.3l2.6 5.2 5.7.8-4.2 4.1 1 5.8L12 16.5l-5.1 2.7 1-5.8-4.2-4.1 5.7-.8L12 3.3z" fill="none" stroke="CURRENT" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  pr: `<circle cx="6.5" cy="6" r="2.1" fill="none" stroke="CURRENT" stroke-width="1.65"/><circle cx="6.5" cy="18" r="2.1" fill="none" stroke="CURRENT" stroke-width="1.65"/><circle cx="17.5" cy="18" r="2.1" fill="none" stroke="CURRENT" stroke-width="1.65"/><path d="M6.5 8.1v7.8M13.6 6h1.9a2 2 0 0 1 2 2v7.9M15.3 4.3L13.3 6l2 1.7" fill="none" stroke="CURRENT" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>`,
  bolt: `<path d="M13 2.8L5 13.3h6.2L10.3 21.2l8.7-10.7h-6.2L13 2.8z" fill="none" stroke="CURRENT" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>`,
  crosshair: `<circle cx="12" cy="12" r="6.8" fill="none" stroke="CURRENT" stroke-width="1.6"/><circle cx="12" cy="12" r="2" fill="none" stroke="CURRENT" stroke-width="1.6"/><path d="M12 2.8v2.7M12 18.5v2.7M2.8 12h2.7M18.5 12h2.7" fill="none" stroke="CURRENT" stroke-width="1.6" stroke-linecap="round"/>`,
};

const FONT_BUFFERS = { inter: {}, mono: {} };
const FONT_SUBSET_CACHE = new Map();

async function loadFontBuffers() {
  if (FONT_BUFFERS.inter[400] && FONT_BUFFERS.mono[400]) return;
  const [i400, i500, i600, i700, m400, m600] = await Promise.all([
    fs.readFile(path.join(INTER_FONT_DIR, 'inter-latin-400-normal.woff2')),
    fs.readFile(path.join(INTER_FONT_DIR, 'inter-latin-500-normal.woff2')),
    fs.readFile(path.join(INTER_FONT_DIR, 'inter-latin-600-normal.woff2')),
    fs.readFile(path.join(INTER_FONT_DIR, 'inter-latin-700-normal.woff2')),
    fs.readFile(path.join(MONO_FONT_DIR, 'jetbrains-mono-latin-400-normal.woff2')),
    fs.readFile(path.join(MONO_FONT_DIR, 'jetbrains-mono-latin-600-normal.woff2')),
  ]);
  FONT_BUFFERS.inter = { 400: i400, 500: i500, 600: i600, 700: i700 };
  FONT_BUFFERS.mono = { 400: m400, 600: m600 };
}

async function getEmbeddedFontCss({
  sans400 = '',
  sans500 = '',
  sans600 = '',
  sans700 = '',
  mono400 = '',
  mono600 = '',
}) {
  await loadFontBuffers();
  const cleanChars = (str) => [...new Set((str || '').replace(/\s+/g, ' '))].sort().join('');
  const entries = [
    ['Inter', 'inter', 400, cleanChars(sans400)],
    ['Inter', 'inter', 500, cleanChars(sans500)],
    ['Inter', 'inter', 600, cleanChars(sans600)],
    ['Inter', 'inter', 700, cleanChars(sans700)],
    ['JetBrains Mono', 'mono', 400, cleanChars(mono400)],
    ['JetBrains Mono', 'mono', 600, cleanChars(mono600)],
  ];

  const rules = [];
  for (const [family, group, weight, chars] of entries) {
    if (!chars.trim()) continue;
    const key = `${group}:${weight}:${chars}`;
    let b64 = FONT_SUBSET_CACHE.get(key);
    if (!b64) {
      const subset = await subsetFont(FONT_BUFFERS[group][weight], chars + ' ', {
        targetFormat: 'woff2',
      });
      b64 = Buffer.from(subset).toString('base64');
      FONT_SUBSET_CACHE.set(key, b64);
    }
    rules.push(
      `@font-face{font-family:'${family}';font-style:normal;font-weight:${weight};src:url(data:font/woff2;base64,${b64}) format('woff2');}`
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
  if (mode === 'dark' && lum < 0.16) return theme.textSoft || theme.text;
  if (mode === 'light' && lum > 0.82) return '#A16207';
  return fullHex;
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
  return renderLineIcon(slug, x, y, size, overrideColor || theme.accent);
}

function wrapText(text, maxChars) {
  const words = String(text || '').split(/\s+/);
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

function sectionHeader(theme, title, rightLabel, width, padX = 28, y = 34, showRule = true) {
  const parts = [
    `<text x="${padX}" y="${y}" font-size="15.5" font-weight="600" letter-spacing="-0.015em" fill="${theme.text}">${esc(title)}</text>`,
  ];
  if (rightLabel) {
    parts.push(
      `<text x="${width - padX}" y="${y}" text-anchor="end" font-size="12" font-weight="400" fill="${theme.muted}">${esc(rightLabel)}</text>`
    );
  }
  if (showRule) {
    parts.push(
      `<line x1="${padX}" y1="${y + 16}" x2="${width - padX}" y2="${y + 16}" stroke="${theme.border}" stroke-width="1"/>`
    );
  }
  return parts.join('\n  ');
}

function wrapSvg({
  width,
  height,
  mode,
  theme,
  fontCss,
  styleCss = '',
  defs = '',
  body,
  title,
  framed = true,
  ambient = false,
}) {
  const isLight = mode === 'light';
  const glassFill = isLight
    ? `<linearGradient id="cardBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#EEF1F6" stop-opacity="0.82"/>
      <stop offset="50%" stop-color="#E3E7EE" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="#D8DEE7" stop-opacity="0.78"/>
    </linearGradient>`
    : `<linearGradient id="cardBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#3A404B" stop-opacity="0.54"/>
      <stop offset="48%" stop-color="#22262E" stop-opacity="0.60"/>
      <stop offset="100%" stop-color="#171A20" stop-opacity="0.70"/>
    </linearGradient>`;
  const glassRim = isLight
    ? `<linearGradient id="cardBorder" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.95"/>
      <stop offset="35%" stop-color="#B0B9C6" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#8F99A8" stop-opacity="0.45"/>
    </linearGradient>`
    : `<linearGradient id="cardBorder" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.32"/>
      <stop offset="32%" stop-color="#B8C0CC" stop-opacity="0.16"/>
      <stop offset="76%" stop-color="#8B94A3" stop-opacity="0.11"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.22"/>
    </linearGradient>`;
  const glassSheen = `<linearGradient id="cardSheen" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0"/>
      <stop offset="20%" stop-color="#FFFFFF" stop-opacity="${isLight ? '0.85' : '0.26'}"/>
      <stop offset="80%" stop-color="#FFFFFF" stop-opacity="${isLight ? '0.55' : '0.14'}"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>`;
  const glassOrbs = isLight
    ? `<ellipse cx="${(width * 0.18).toFixed(1)}" cy="${(height * 0.08).toFixed(1)}" rx="${(width * 0.26).toFixed(1)}" ry="${(height * 0.48).toFixed(1)}" fill="#FFFFFF" fill-opacity="0.72"/>
      <ellipse cx="${(width * 0.84).toFixed(1)}" cy="${(height * 0.92).toFixed(1)}" rx="${(width * 0.24).toFixed(1)}" ry="${(height * 0.44).toFixed(1)}" fill="#B7C0CE" fill-opacity="0.24"/>`
    : `<ellipse cx="${(width * 0.18).toFixed(1)}" cy="${(height * 0.08).toFixed(1)}" rx="${(width * 0.26).toFixed(1)}" ry="${(height * 0.48).toFixed(1)}" fill="#FFFFFF" fill-opacity="0.12"/>
      <ellipse cx="${(width * 0.84).toFixed(1)}" cy="${(height * 0.92).toFixed(1)}" rx="${(width * 0.24).toFixed(1)}" ry="${(height * 0.44).toFixed(1)}" fill="#C4CDD9" fill-opacity="0.09"/>
      <ellipse cx="${(width * 0.54).toFixed(1)}" cy="${(height * 0.24).toFixed(1)}" rx="${(width * 0.28).toFixed(1)}" ry="${(height * 0.26).toFixed(1)}" fill="#9BA4B3" fill-opacity="0.05"/>`;

  const frameMarkup = framed
    ? `<rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="11" fill="url(#cardBg)"/>
  <g clip-path="url(#cardClip)" filter="url(#glassBlur)">${glassOrbs}</g>
  <line x1="16" y1="1.8" x2="${width - 16}" y2="1.8" stroke="url(#cardSheen)" stroke-width="1"/>
  <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="11" fill="none" stroke="url(#cardBorder)" stroke-width="1.1"/>`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <defs>
    ${glassFill}
    ${glassRim}
    ${glassSheen}
    <filter id="glassBlur" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="24"/>
    </filter>
    <clipPath id="cardClip">
      <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="11"/>
    </clipPath>
    ${defs}
  </defs>
  <style>
    ${fontCss}
    svg { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
    .mono { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    ${styleCss}
    @media (prefers-reduced-motion: reduce) {
      * { animation: none !important; }
    }
  </style>
  ${frameMarkup}
  ${body}
</svg>
`;
}

// ============================================================================
// 1. HERO MASTHEAD (880 x 244) — Commanding 1:1 Executive Masthead + Live 12M Bars
// ============================================================================
function buildMonthlyTotals(weeks) {
  const monthMap = new Map();
  for (const w of weeks || []) {
    for (const d of w) {
      if (!d?.date) continue;
      const key = d.date.slice(0, 7);
      monthMap.set(key, (monthMap.get(key) || 0) + (d.count || 0));
    }
  }
  const entries = [...monthMap.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-12);
  while (entries.length < 12) entries.unshift(['', 0]);
  return entries.map(([ym, total]) => ({ ym, total }));
}

async function renderHeader(config, mode, ghData) {
  const theme = config.themes[mode];
  const W = FULL_W;
  const H = 244;
  const padX = 32;

  const fullName = config.fullName || 'Sahil More';
  const role = config.role || 'AI & Systems Engineer';
  const summary = config.summary || 'Applied ML platforms, native macOS software, and edge web systems.';

  const totalContribs = fmtNum(ghData?.contributions?.total ?? 0);
  const longestStreak = `${ghData?.contributions?.streaks?.longest?.length ?? 0}d`;
  const langCount = String((ghData?.languages || []).length);
  const location = config.location || 'India';
  const websiteHost = config.website
    ? config.website.replace(/^https?:\/\//, '').replace(/\/$/, '')
    : `github.com/${config.username}`;

  // Real 12-month contribution velocity bars on right
  const monthly = buildMonthlyTotals(ghData?.contributions?.weeks);
  const maxMonth = Math.max(1, ...monthly.map((m) => m.total));
  const chartX = 574;
  const chartW = W - padX - chartX; // 204
  const chartTop = 44;
  const chartH = 74;
  const barGap = 5;
  const barW = Number(((chartW - barGap * 11) / 12).toFixed(1));

  const chartBars = monthly.map((m, i) => {
    const x = chartX + i * (barW + barGap);
    const logRatio = m.total <= 0 ? 0.08 : Math.max(0.14, Math.log1p(m.total) / Math.log1p(maxMonth));
    const bh = Math.round(chartH * logRatio);
    const y = chartTop + (chartH - bh);
    const isPeak = m.total === maxMonth && m.total > 0;
    const fill = isPeak
      ? theme.accent
      : logRatio > 0.72
        ? theme.squares[3]
        : logRatio > 0.42
          ? theme.squares[2]
          : theme.squares[1];
    return `<rect x="${x.toFixed(1)}" y="${y}" width="${barW}" height="${bh}" rx="2.5" fill="${fill}"/>`;
  });
  const chartLabel = '12-month output';

  const kpis = [
    { value: totalContribs, label: 'Yearly contributions', mono: true },
    { value: longestStreak, label: 'Longest streak', mono: true },
    { value: langCount, label: 'Languages', mono: true },
    { value: location, label: websiteHost, mono: false, subMono: true },
  ];

  const colWidths = [178, 162, 134, W - padX * 2 - 178 - 162 - 134];
  let curX = padX;
  const kpiMarkup = kpis
    .map((k, idx) => {
      const cx = curX;
      curX += colWidths[idx];
      const divider =
        idx > 0
          ? `<line x1="${cx - 18}" y1="176" x2="${cx - 18}" y2="222" stroke="${theme.border}" stroke-width="1"/>`
          : '';
      const valCls = k.mono ? ' class="mono"' : '';
      const subCls = k.subMono ? ' class="mono"' : '';
      return `${divider}
      <text${valCls} x="${cx}" y="198" font-size="20" font-weight="600" letter-spacing="-0.02em" fill="${theme.text}">${esc(k.value)}</text>
      <text${subCls} x="${cx}" y="218" font-size="11.5" font-weight="400" fill="${theme.muted}">${esc(k.label)}</text>`;
    })
    .join('\n  ');

  const fontCss = await getEmbeddedFontCss({
    sans400: summary + chartLabel + kpis.map((k) => k.label).join(''),
    sans500: role,
    sans600: location,
    sans700: fullName,
    mono400: websiteHost,
    mono600: totalContribs + longestStreak + langCount,
  });

  const styleCss = `
    @keyframes ruleBreath {
      0%, 100% { opacity: 0.92; }
      50% { opacity: 0.45; }
    }
    .accentRule { animation: ruleBreath 9s ease-in-out infinite; }
  `;

  const body = `
  <line class="accentRule" x1="${padX}" y1="1.25" x2="${padX + 128}" y2="1.25" stroke="${theme.accent}" stroke-width="2" stroke-linecap="round"/>

  <text x="${padX}" y="68" font-size="38" font-weight="700" letter-spacing="-0.035em" fill="${theme.text}">${esc(fullName)}</text>
  <text x="${padX}" y="98" font-size="17" font-weight="500" letter-spacing="-0.015em" fill="${theme.accent}">${esc(role)}</text>
  <text x="${padX}" y="128" font-size="13.5" font-weight="400" fill="${theme.textSoft || theme.muted}">${esc(summary)}</text>

  ${chartBars.join('\n  ')}
  <line x1="${chartX}" y1="${chartTop + chartH + 4}" x2="${W - padX}" y2="${chartTop + chartH + 4}" stroke="${theme.border}" stroke-width="1"/>
  <text x="${W - padX}" y="${chartTop + chartH + 19}" text-anchor="end" font-size="10.5" font-weight="400" fill="${theme.muted}">${esc(chartLabel)}</text>

  <line x1="${padX}" y1="160" x2="${W - padX}" y2="160" stroke="${theme.border}" stroke-width="1"/>
  ${kpiMarkup}`;

  return wrapSvg({
    width: W,
    height: H,
    mode,
    theme,
    fontCss,
    styleCss,
    body,
    title: `${fullName} — ${role}`,
    ambient: true,
  });
}

// ============================================================================
// 2. ENGINEERING FOCUS (880 x 204) — 3 Crisp Technical Domains
// ============================================================================
async function renderAbout(config, mode) {
  const theme = config.themes[mode];
  const W = FULL_W;
  const H = 204;
  const padX = 28;
  const pillars = (config.focus || []).slice(0, 3);
  const cols = Math.max(1, pillars.length);
  const colW = (W - padX * 2) / cols;

  let sans400 = 'Core domains';
  let sans600 = 'Engineering Focus';
  let mono400 = '';

  const colsMarkup = pillars.map((p, idx) => {
    const x = padX + idx * colW + (idx === 0 ? 0 : 18);
    const lines = wrapText(p.description, 34).slice(0, 3);
    sans400 += lines.join('');
    sans600 += p.title;
    mono400 += p.stack || '';

    const divider =
      idx > 0
        ? `<line x1="${padX + idx * colW}" y1="68" x2="${padX + idx * colW}" y2="${H - 22}" stroke="${theme.border}" stroke-width="1"/>`
        : '';

    return `${divider}
    ${renderLineIcon(p.icon, x, 72, 17, theme.accent)}
    <text x="${x + 24}" y="85" font-size="14" font-weight="600" fill="${theme.text}">${esc(p.title)}</text>
    <text x="${x}" y="112" font-size="12.5" font-weight="400" fill="${theme.muted}">${esc(lines[0] || '')}</text>
    ${lines[1] ? `<text x="${x}" y="131" font-size="12.5" font-weight="400" fill="${theme.muted}">${esc(lines[1])}</text>` : ''}
    ${lines[2] ? `<text x="${x}" y="150" font-size="12.5" font-weight="400" fill="${theme.muted}">${esc(lines[2])}</text>` : ''}
    <text class="mono" x="${x}" y="178" font-size="11" font-weight="400" fill="${theme.accent}">${esc(p.stack || '')}</text>`;
  });

  const fontCss = await getEmbeddedFontCss({ sans400, sans600, mono400 });
  const body = `
  ${sectionHeader(theme, 'Engineering Focus', 'Core domains', W, padX, 34)}
  ${colsMarkup.join('\n  ')}`;

  return wrapSvg({
    width: W,
    height: H,
    mode,
    theme,
    fontCss,
    body,
    title: `Engineering Focus — ${config.fullName}`,
  });
}

// ============================================================================
// 3. TECHNICAL STACK (880 x 232) — Crisp Native 4-Column Capability Matrix
// ============================================================================
async function renderStack(config, mode) {
  const theme = config.themes[mode];
  const W = FULL_W;
  const padX = 28;
  const stack = config.stack || [];

  const groupOrder = ['Languages', 'Frontend & Mobile', 'AI/ML & Backend', 'Infrastructure'];
  const grouped = new Map(groupOrder.map((g) => [g, []]));
  for (const item of stack) {
    const key = grouped.has(item.group) ? item.group : 'Infrastructure';
    grouped.get(key).push(item);
  }

  const maxRows = Math.max(1, ...[...grouped.values()].map((arr) => arr.length));
  const rowPitch = 27;
  const startY = 104;
  const H = startY + maxRows * rowPitch + 10;

  const colW = (W - padX * 2) / groupOrder.length;
  const rightLabel = `${stack.length} technologies`;
  let sans400 = rightLabel;
  let sans500 = '';
  let sans600 = 'Technical Stack';

  const colsMarkup = groupOrder.map((groupName, colIdx) => {
    const items = grouped.get(groupName) || [];
    const x = padX + colIdx * colW + (colIdx === 0 ? 0 : 16);
    sans600 += groupName;

    const divider =
      colIdx > 0
        ? `<line x1="${padX + colIdx * colW}" y1="68" x2="${padX + colIdx * colW}" y2="${H - 20}" stroke="${theme.border}" stroke-width="1"/>`
        : '';

    const itemMarkup = items
      .map((item, rIdx) => {
        const y = startY + rIdx * rowPitch;
        sans500 += item.name;
        const iconSvg = renderIcon(item.icon, x, y - 12, 15, mode, theme, theme.textSoft || theme.accent);
        return `${iconSvg}
        <text x="${x + 24}" y="${y}" font-size="13" font-weight="500" fill="${theme.text}">${esc(item.name)}</text>`;
      })
      .join('\n      ');

    return `${divider}
    <text x="${x}" y="80" font-size="11.5" font-weight="600" fill="${theme.muted}">${esc(groupName)}</text>
    ${itemMarkup}`;
  });

  const fontCss = await getEmbeddedFontCss({ sans400, sans500, sans600 });
  const body = `
  ${sectionHeader(theme, 'Technical Stack', rightLabel, W, padX, 34)}
  ${colsMarkup.join('\n  ')}`;

  return wrapSvg({
    width: W,
    height: H,
    mode,
    theme,
    fontCss,
    body,
    title: 'Technical Stack',
  });
}

// ============================================================================
// 4. GITHUB ACTIVITY (432 x 292) — Crisp 1:1 Two-Column Telemetry Ledger
// ============================================================================
async function renderStats(config, mode, ghData) {
  const theme = config.themes[mode];
  const W = HALF_W;
  const H = 292;
  const padX = 24;

  const activeDays = (ghData.contributions?.weeks || [])
    .flat()
    .filter((d) => d.count > 0).length;

  const metrics = [
    { label: 'Commits', value: ghData.stats?.commits ?? 0, cap: 3500 },
    { label: 'Contributions', value: ghData.contributions?.total ?? 0, cap: 3500 },
    { label: 'Active days', value: activeDays, cap: 365 },
    { label: 'Repositories', value: ghData.stats?.repos ?? 0, cap: 20 },
    { label: 'Pull requests', value: ghData.stats?.pullRequests ?? 0, cap: 20 },
    { label: 'Stars earned', value: ghData.stats?.stars ?? 0, cap: 20 },
  ];

  const rightLabel = ghData?.isSample ? 'Sample data' : 'Past 12 months';
  let sans400 = rightLabel;
  const sans600 = 'GitHub Activity';
  let mono600 = '';

  const midX = W / 2;
  const cellW = midX - padX - 16;
  const rowH = 72;
  const startY = 70;

  const cells = metrics.map((m, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = col === 0 ? padX : midX + 16;
    const y = startY + row * rowH;
    const valStr = fmtNum(m.value);
    sans400 += m.label;
    mono600 += valStr;

    const ratio = m.value <= 0 ? 0 : Math.max(0.08, Math.min(1, m.value / m.cap));
    const fillW = Math.round(cellW * ratio);

    const hRule =
      row > 0
        ? `<line x1="${x}" y1="${y - 9}" x2="${x + cellW}" y2="${y - 9}" stroke="${theme.border}" stroke-width="1"/>`
        : '';

    return `${hRule}
    <text x="${x}" y="${y + 10}" font-size="11.5" font-weight="400" fill="${theme.muted}">${esc(m.label)}</text>
    <text class="mono" x="${x}" y="${y + 38}" font-size="22" font-weight="600" letter-spacing="-0.02em" fill="${theme.text}">${esc(valStr)}</text>
    <rect x="${x}" y="${y + 49}" width="${cellW}" height="3" rx="1.5" fill="${theme.squares[0]}"/>
    ${fillW > 0 ? `<rect x="${x}" y="${y + 49}" width="${fillW}" height="3" rx="1.5" fill="${theme.accent}"/>` : ''}`;
  });

  const fontCss = await getEmbeddedFontCss({ sans400, sans600, mono600 });
  const body = `
  ${sectionHeader(theme, 'GitHub Activity', rightLabel, W, padX, 34)}
  <line x1="${midX}" y1="64" x2="${midX}" y2="${H - 18}" stroke="${theme.border}" stroke-width="1"/>
  ${cells.join('\n  ')}`;

  return wrapSvg({
    width: W,
    height: H,
    mode,
    theme,
    fontCss,
    body,
    title: 'GitHub Activity',
  });
}

// ============================================================================
// 5. LANGUAGES (810 x 210) — Full-Width Proportional Bar + 2-Column Breakdown
// ============================================================================
async function renderLanguages(config, mode, ghData) {
  const theme = config.themes[mode];
  const W = FULL_W;
  const H = 210;
  const padX = 28;

  const rawLangs = (ghData.languages || []).slice(0, 6);
  const shownPct = rawLangs.reduce((s, l) => s + Number(l.percent || 0), 0);
  const langs = [...rawLangs];
  if (rawLangs.length >= 6 && shownPct < 99.5) {
    langs[5] = {
      name: 'Other',
      percent: Number((100 - rawLangs.slice(0, 5).reduce((s, l) => s + l.percent, 0)).toFixed(1)),
    };
  }

  const barX = padX;
  const barY = 66;
  const barW = W - padX * 2;
  const barH = 9;

  let curX = barX;
  const totalPct = Math.max(1, langs.reduce((s, l) => s + Number(l.percent || 0), 0));
  const barSegments = langs.map((l, i) => {
    const segW = i === langs.length - 1 ? Math.max(0, barX + barW - curX) : (l.percent / totalPct) * barW;
    const x = curX;
    curX += segW;
    const fill = theme.langShades[Math.min(i, theme.langShades.length - 1)];
    return `<rect x="${x.toFixed(1)}" y="${barY}" width="${Math.max(0, segW - 1.5).toFixed(1)}" height="${barH}" fill="${fill}"/>`;
  });

  const rightLabel = `${(ghData.languages || []).length} total`;
  let sans400 = rightLabel;
  let sans500 = '';
  const sans600 = 'Languages';
  let mono400 = '';

  const maxPct = Math.max(1, ...langs.map((l) => Number(l.percent || 0)));
  const perCol = Math.ceil(langs.length / 2);
  const midX = W / 2;
  const rowStartY = 112;
  const rowPitch = 30;

  const rowsMarkup = langs.map((l, idx) => {
    const col = idx < perCol ? 0 : 1;
    const row = col === 0 ? idx : idx - perCol;
    const x = col === 0 ? padX : midX + 20;
    const rightX = col === 0 ? midX - 20 : W - padX;
    const y = rowStartY + row * rowPitch;
    const pctStr = `${Number(l.percent || 0).toFixed(1)}%`;
    const color = theme.langShades[Math.min(idx, theme.langShades.length - 1)];
    const trackX = x + 114;
    const trackW = rightX - trackX - 54;
    const fillW = Math.max(4, Math.round((l.percent / maxPct) * trackW));
    sans500 += l.name;
    mono400 += pctStr;

    return `<rect x="${x}" y="${y - 9}" width="8" height="8" rx="2" fill="${color}"/>
    <text x="${x + 16}" y="${y}" font-size="12.5" font-weight="500" fill="${theme.text}">${esc(l.name)}</text>
    <rect x="${trackX}" y="${y - 6}" width="${trackW}" height="4" rx="2" fill="${theme.squares[0]}"/>
    <rect x="${trackX}" y="${y - 6}" width="${fillW}" height="4" rx="2" fill="${color}"/>
    <text class="mono" x="${rightX}" y="${y}" text-anchor="end" font-size="12" font-weight="400" fill="${theme.muted}">${esc(pctStr)}</text>`;
  });

  const defs = `<clipPath id="langBarClip"><rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="4.5"/></clipPath>`;
  const fontCss = await getEmbeddedFontCss({ sans400, sans500, sans600, mono400 });
  const body = `
  ${sectionHeader(theme, 'Languages', rightLabel, W, padX, 34)}
  <g clip-path="url(#langBarClip)">
    <rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" fill="${theme.squares[0]}"/>
    ${barSegments.join('\n    ')}
  </g>
  <line x1="${midX}" y1="96" x2="${midX}" y2="${H - 22}" stroke="${theme.border}" stroke-width="1"/>
  ${rowsMarkup.join('\n  ')}`;

  return wrapSvg({
    width: W,
    height: H,
    mode,
    theme,
    fontCss,
    defs,
    body,
    title: 'Programming Languages',
    ambient: true,
  });
}

// ============================================================================
// 6. CONTRIBUTION HISTORY (880 x 236) — Crisp Edge-to-Edge 52-Week Heatmap
// ============================================================================
async function renderStreak(config, mode, ghData) {
  const theme = config.themes[mode];
  const W = FULL_W;
  const H = 224;
  const padX = 28;

  const weeks = (ghData.contributions?.weeks || []).slice(-53);
  const total = ghData.contributions?.total ?? 0;
  const longest = ghData.contributions?.streaks?.longest || { length: 0 };
  const current = ghData.contributions?.streaks?.current || { length: 0 };

  const allCounts = weeks.flat().map((d) => d.count).filter((c) => c > 0).sort((a, b) => a - b);
  const q1 = allCounts[Math.floor(allCounts.length * 0.25)] || 1;
  const q2 = allCounts[Math.floor(allCounts.length * 0.5)] || 3;
  const q3 = allCounts[Math.floor(allCounts.length * 0.8)] || 6;

  const levelFor = (count) => {
    if (count <= 0) return 0;
    if (count <= q1) return 1;
    if (count <= q2) return 2;
    if (count <= q3) return 3;
    return 4;
  };

  const innerW = W - padX * 2; // 754
  const gap = 3;
  const cell = Number(((innerW - gap * Math.max(0, weeks.length - 1)) / Math.max(1, weeks.length)).toFixed(2));
  const pitch = cell + gap;
  const gridW = weeks.length * pitch - gap;
  const gridX = Number(((W - gridW) / 2).toFixed(1));
  const gridY = 82;

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthLabels = [];
  let lastMonth = -1;
  let lastLabelX = -100;
  const cells = [];

  weeks.forEach((week, wIdx) => {
    const x = gridX + wIdx * pitch;
    const firstDay = week[0];
    if (firstDay?.date) {
      const m = Number(firstDay.date.slice(5, 7)) - 1;
      const nextMonth = weeks[wIdx + 1]?.[0]?.date
        ? Number(weeks[wIdx + 1][0].date.slice(5, 7)) - 1
        : m;
      const skipPartialLead = wIdx === 0 && nextMonth !== m;
      if (!skipPartialLead && m !== lastMonth && x - lastLabelX >= 36 && wIdx < weeks.length - 1) {
        lastMonth = m;
        lastLabelX = x;
        monthLabels.push(
          `<text x="${x.toFixed(1)}" y="${gridY - 9}" font-size="10.5" font-weight="400" fill="${theme.muted}">${monthNames[m]}</text>`
        );
      }
    }
    for (const day of week) {
      const y = gridY + day.weekday * pitch;
      const lvl = levelFor(day.count);
      cells.push(
        `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cell}" height="${cell}" rx="2.2" fill="${theme.squares[lvl]}"/>`
      );
    }
  });

  const rightPart1 = `${fmtNum(total)} total`;
  const rightPart2 = `${longest.length}d peak`;
  const rightPart3 = `${current.length}d current`;
  const rangeText =
    longest.start && longest.end
      ? `Peak streak: ${fmtDateCompact(longest.start)} – ${fmtDateShort(longest.end)}`
      : 'Yearly contribution activity';

  const footerY = 206;
  const legendX = W - padX - 134;
  const legendSwatches = theme.squares
    .map(
      (c, i) => `<rect x="${legendX + 32 + i * 14}" y="${footerY - 9}" width="10" height="10" rx="2" fill="${c}"/>`
    )
    .join('');

  const fontCss = await getEmbeddedFontCss({
    sans400: `${rightPart1} ${rightPart2} ${rightPart3} | ${rangeText} ${monthNames.join('')} Less More`,
    sans600: 'Contribution History',
  });

  const styleCss = `
    @keyframes orbitPulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.72; }
    }
    .peakCell { animation: orbitPulse 7s ease-in-out infinite; }
  `;

  const body = `
  ${sectionHeader(theme, 'Contribution History', '', W, padX, 34)}
  <text x="${W - padX}" y="34" text-anchor="end" font-size="12" font-weight="400" fill="${theme.muted}">${esc(rightPart1)}<tspan dx="9" fill="${theme.borderTop}">|</tspan><tspan dx="9">${esc(rightPart2)}</tspan><tspan dx="9" fill="${theme.borderTop}">|</tspan><tspan dx="9">${esc(rightPart3)}</tspan></text>
  ${monthLabels.join('\n  ')}
  ${cells.join('\n  ')}
  <text x="${padX}" y="${footerY}" font-size="11.5" font-weight="400" fill="${theme.muted}">${esc(rangeText)}</text>
  <text x="${legendX}" y="${footerY}" font-size="10.5" font-weight="400" fill="${theme.muted}">Less</text>
  ${legendSwatches}
  <text x="${legendX + 106}" y="${footerY}" font-size="10.5" font-weight="400" fill="${theme.muted}">More</text>`;

  return wrapSvg({
    width: W,
    height: H,
    mode,
    theme,
    fontCss,
    styleCss,
    body,
    title: 'Contribution History',
    ambient: true,
  });
}

// ============================================================================
// 7. ACHIEVEMENTS & CREDENTIALS (880 x 252) — Flat Hairline 4x2 Grid
// ============================================================================
export function buildAchievements(config, ghData) {
  const commits = ghData?.stats?.commits ?? 0;
  const repos = ghData?.stats?.repos ?? 0;
  const stars = ghData?.stats?.stars ?? 0;
  const longestStreak = ghData?.contributions?.streaks?.longest?.length ?? 0;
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
      tag: 'Live rank',
      icon: 'commit',
    },
    {
      ...streakTier,
      detail: `${longestStreak}d peak streak`,
      tag: 'Live rank',
      icon: 'flame',
    },
    {
      ...polyglotTier,
      detail: topLang ? `${languages.length} langs, ${topLang}` : `${languages.length} languages`,
      tag: 'Live rank',
      icon: 'code',
    },
    {
      ...repoTier,
      detail: stars > 0 ? `${repos} repos, ${starLabel}` : `${repos} public repos`,
      tag: 'Live rank',
      icon: 'repo',
    },
  ];

  const officialBadges = (config.achievements || []).slice(0, 4).map((b) => ({
    title: b.title,
    detail: b.detail,
    rank: b.rank || 'Earned',
    tag: b.tag || 'Official',
    level: Math.max(1, Math.min(5, Number(b.level || 4))),
    icon: b.icon || 'star',
  }));

  return [...liveTrophies, ...officialBadges];
}

export async function renderAchievements(config, mode, ghData) {
  const theme = config.themes[mode];
  const items = buildAchievements(config, ghData);
  const W = FULL_W;
  const padX = 28;
  const cols = 4;
  const rows = Math.ceil(items.length / cols);
  const innerW = W - padX * 2; // 824
  const colW = innerW / cols; // 206
  const rowH = 92;
  const startY = 62;
  const H = startY + rows * rowH + 10; // 256

  const rightLabel = ghData?.isSample
    ? 'Sample data preview'
    : 'Live ranks and GitHub credentials';
  let sans400 = rightLabel;
  let sans600 = 'Achievements';
  let mono600 = '';

  const gridLines = [];
  for (let c = 1; c < cols; c++) {
    const lx = padX + c * colW;
    gridLines.push(
      `<line x1="${lx}" y1="${startY + 4}" x2="${lx}" y2="${H - 16}" stroke="${theme.border}" stroke-width="1"/>`
    );
  }
  for (let r = 1; r < rows; r++) {
    const ly = startY + r * rowH;
    gridLines.push(
      `<line x1="${padX}" y1="${ly}" x2="${W - padX}" y2="${ly}" stroke="${theme.border}" stroke-width="1"/>`
    );
  }

  const cellsMarkup = items.map((item, idx) => {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const x = padX + c * colW + (c === 0 ? 0 : 14);
    const cellRight = padX + (c + 1) * colW - (c === cols - 1 ? 0 : 14);
    const y = startY + r * rowH + (r === 0 ? 12 : 16);

    sans400 += item.detail + item.tag;
    sans600 += item.title;
    mono600 += item.rank;

    const pillW = Math.max(30, Math.round(item.rank.length * 6.5 + 12));
    const pillX = cellRight - pillW;
    const pillY = y;

    const iconSvg = renderLineIcon(item.icon, x, y + 1, 16, theme.accent);

    const bars = [];
    for (let i = 0; i < 5; i++) {
      const bx = x + i * 11;
      const by = y + 58;
      const lit = i < item.level;
      const isLead = lit && i === item.level - 1;
      bars.push(
        `<rect${isLead ? ' class="leadTick"' : ''} x="${bx}" y="${by}" width="8" height="3" rx="1.5" fill="${lit ? theme.accent : theme.squares[0]}"/>`
      );
    }

    return `<g>
      ${iconSvg}
      <text x="${x + 21}" y="${y + 13.5}" font-size="12.5" font-weight="600" fill="${theme.text}">${esc(item.title)}</text>
      <text x="${x}" y="${y + 37}" font-size="11.2" font-weight="400" fill="${theme.muted}">${esc(item.detail)}</text>
      ${bars.join('')}
      <rect x="${pillX}" y="${y + 49}" width="${pillW}" height="18" rx="4.5" fill="${theme.accentSoft}" stroke="${theme.accent}" stroke-opacity="0.32" stroke-width="0.85"/>
      <text class="mono" x="${pillX + pillW / 2}" y="${y + 61.5}" text-anchor="middle" font-size="9.5" font-weight="600" fill="${theme.accent}">${esc(item.rank)}</text>
    </g>`;
  });

  const fontCss = await getEmbeddedFontCss({ sans400, sans600, mono600 });
  const styleCss = `
    @keyframes tickBreath {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.55; }
    }
    .leadTick { animation: tickBreath 6.5s ease-in-out infinite; }
  `;
  const body = `
  ${sectionHeader(theme, 'Achievements', rightLabel, W, padX, 34)}
  ${gridLines.join('\n  ')}
  ${cellsMarkup.join('\n  ')}`;

  return wrapSvg({
    width: W,
    height: H,
    mode,
    theme,
    fontCss,
    styleCss,
    body,
    title: 'GitHub Achievements and Credentials',
    ambient: true,
  });
}

// ============================================================================
// 8. SELECTED PROJECTS — Clean Borderless Section Divider + 432x164 Cards
// ============================================================================
async function renderProjectsHeader(config, mode) {
  const theme = config.themes[mode];
  const W = FULL_W;
  const H = 38;
  const padX = 4;
  const rightLabel = `${config.projects.length} featured repositories`;

  const fontCss = await getEmbeddedFontCss({
    sans400: rightLabel,
    sans600: 'Selected Work',
  });
  const body = `
  <text x="${padX}" y="22" font-size="15.5" font-weight="600" letter-spacing="-0.015em" fill="${theme.text}">Selected Work</text>
  <text x="${W - padX}" y="22" text-anchor="end" font-size="12" font-weight="400" fill="${theme.muted}">${esc(rightLabel)}</text>
  <line x1="${padX}" y1="34" x2="${W - padX}" y2="34" stroke="${theme.border}" stroke-width="1"/>`;

  return wrapSvg({
    width: W,
    height: H,
    mode,
    theme,
    fontCss,
    body,
    title: 'Selected Work',
    framed: false,
  });
}

async function renderProjectCard(config, mode, project) {
  const theme = config.themes[mode];
  const W = HALF_W;
  const H = 164;
  const padX = 24;

  const badge = project.badge || 'Repo';
  const isLive = badge.toLowerCase() === 'live';
  const descLines = wrapText(project.description, 48).slice(0, 2);
  const tagsLine = (project.tags || []).join(', ');

  const pillW = Math.max(44, Math.round(badge.length * 7.2 + 16));
  const pillX = W - padX - pillW;

  const pillMarkup = isLive
    ? `<rect x="${pillX}" y="20" width="${pillW}" height="21" rx="5.5" fill="${theme.accentSoft}" stroke="${theme.accent}" stroke-opacity="0.35" stroke-width="0.9"/>
       <text x="${pillX + pillW / 2}" y="34" text-anchor="middle" font-size="10.5" font-weight="500" fill="${theme.accent}">${esc(badge)}</text>`
    : `<rect x="${pillX}" y="20" width="${pillW}" height="21" rx="5.5" fill="${theme.surface || theme.tileBg}" stroke="${theme.border}" stroke-width="0.9"/>
       <text x="${pillX + pillW / 2}" y="34" text-anchor="middle" font-size="10.5" font-weight="500" fill="${theme.muted}">${esc(badge)}</text>`;

  const fontCss = await getEmbeddedFontCss({
    sans400: descLines.join(''),
    sans500: badge + project.language,
    sans600: project.name,
    mono400: tagsLine,
  });

  const body = `
  <text x="${padX}" y="35" font-size="16" font-weight="600" letter-spacing="-0.015em" fill="${theme.text}">${esc(project.name)}</text>
  ${pillMarkup}
  <text x="${padX}" y="66" font-size="12.5" font-weight="400" fill="${theme.muted}">${esc(descLines[0] || '')}</text>
  ${descLines[1] ? `<text x="${padX}" y="86" font-size="12.5" font-weight="400" fill="${theme.muted}">${esc(descLines[1])}</text>` : ''}
  <line x1="${padX}" y1="116" x2="${W - padX}" y2="116" stroke="${theme.border}" stroke-width="1"/>
  <circle cx="${padX + 4}" cy="139" r="3.5" fill="${theme.accent}"/>
  <text x="${padX + 15}" y="143" font-size="12" font-weight="500" fill="${theme.text}">${esc(project.language)}</text>
  <text class="mono" x="${W - padX}" y="143" text-anchor="end" font-size="11" font-weight="400" fill="${theme.muted}">${esc(tagsLine)}</text>`;

  return wrapSvg({
    width: W,
    height: H,
    mode,
    theme,
    fontCss,
    body,
    title: `${project.name} — ${project.description}`,
  });
}

// ============================================================================
// 9. CONTACT LINKS (208 x 66) — Crisp Native-Scale Contact Strip
// ============================================================================
async function renderLinkCard(config, mode, link) {
  const theme = config.themes[mode];
  const W = QUARTER_W;
  const H = 66;

  const fontCss = await getEmbeddedFontCss({
    sans600: link.label,
    mono400: link.handle,
  });

  const iconColor = link.icon === 'github' ? theme.text : theme.accent;
  const handleFont = link.handle.length > 22 ? '9' : '10.2';
  const body = `
  ${renderIcon(link.icon, 14, 23, 18, mode, theme, iconColor)}
  <text x="41" y="30" font-size="13" font-weight="600" fill="${theme.text}">${esc(link.label)}</text>
  <text class="mono" x="41" y="47" font-size="${handleFont}" font-weight="400" fill="${theme.muted}">${esc(link.handle)}</text>`;

  return wrapSvg({
    width: W,
    height: H,
    mode,
    theme,
    fontCss,
    body,
    title: `${link.label} — ${link.handle}`,
  });
}

// ============================================================================
// 10. FOOTER BAR (880 x 44) — Minimal Borderless Executive Sign-Off
// ============================================================================
async function renderFooter(config, mode) {
  const theme = config.themes[mode];
  const W = FULL_W;
  const H = 44;
  const padX = 4;

  const leftName = config.fullName || 'Sahil More';
  const leftRole = config.role || 'AI & Systems Engineer';
  const rightMeta = 'Updated daily via GitHub Actions';

  const fontCss = await getEmbeddedFontCss({
    sans400: leftRole,
    sans600: leftName,
    mono400: rightMeta,
  });

  const sepX = padX + leftName.length * 8 + 14;
  const body = `
  <line x1="${padX}" y1="4" x2="${W - padX}" y2="4" stroke="${theme.border}" stroke-width="1"/>
  <text x="${padX}" y="28" font-size="12.5" font-weight="600" fill="${theme.text}">${esc(leftName)}</text>
  <line x1="${sepX}" y1="17" x2="${sepX}" y2="30" stroke="${theme.borderTop}" stroke-width="1"/>
  <text x="${sepX + 12}" y="28" font-size="12" font-weight="400" fill="${theme.muted}">${esc(leftRole)}</text>
  <text class="mono" x="${W - padX}" y="28" text-anchor="end" font-size="11" font-weight="400" fill="${theme.muted}">${esc(rightMeta)}</text>`;

  return wrapSvg({
    width: W,
    height: H,
    mode,
    theme,
    fontCss,
    body,
    title: `${leftName} — ${leftRole}`,
    framed: false,
  });
}

// ============================================================================
// README.md GENERATOR — MONOCHROME ORBIT
// ============================================================================
function pictureTag(name, alt, width, dir = 'profile/cards') {
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="${dir}/${name}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="${dir}/${name}-light.svg"><img src="${dir}/${name}-dark.svg" width="${width}" alt="${esc(alt)}"></picture>`;
}

export function buildReadme(config) {
  const portfolioUrl = config.website || 'https://sahilxxportfolio.vercel.app/';
  const username = config.username || 'SahilMore06';

  return `<p align="center">
<a href="${esc(portfolioUrl)}"><picture><source media="(max-width: 600px)" srcset="profile/orbit/hero-small.jpg"><img src="profile/orbit/hero.jpg" width="100%" alt="Sahil More — AI &amp; Systems Engineer. An astronaut with a winding silver river reflected in the visor. Open portfolio."></picture></a>
</p>

<p align="center">
<a href="https://sahilxxportfolio.vercel.app/">${pictureTag('link-1', 'Portfolio', '149', 'profile/orbit')}</a>
<a href="https://fluxora.live">${pictureTag('link-2', 'Visit Fluxora', '135', 'profile/orbit')}</a>
<a href="https://aura-aqi-website.vercel.app">${pictureTag('link-3', 'Open AURA', '116', 'profile/orbit')}</a>
<a href="mailto:sahiljayendramore126@gmail.com">${pictureTag('link-4', 'Email Sahil More', '112', 'profile/orbit')}</a>
</p>

<p align="center">I build offline tools for macOS, forecast air quality and train virtual cars to drive.</p>

### Selected work

<p align="center">
<a href="https://github.com/SahilMore06/Fluxora">${pictureTag('project-1', 'Fluxora — Offline macOS file conversion with 266 format pairs and a Finder drag wheel.', '402', 'profile/orbit')}</a>
<a href="https://github.com/SahilMore06/AURA-AQI-WEBSITE">${pictureTag('project-2', 'AURA — Real-time air quality forecasts for 60 cities using machine learning.', '402', 'profile/orbit')}</a><br>
<a href="https://github.com/SahilMore06/Autonomous-Vehicle-Using-RL"><picture><source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: light)" srcset="profile/orbit/project-3-light-still.svg"><source media="(prefers-reduced-motion: reduce)" srcset="profile/orbit/project-3-dark-still.svg"><source media="(prefers-color-scheme: dark)" srcset="profile/orbit/project-3-dark.svg"><source media="(prefers-color-scheme: light)" srcset="profile/orbit/project-3-light.svg"><img src="profile/orbit/project-3-dark.svg" width="402" alt="Autonomous Vehicle RL — A 2D driving simulation with Q-learning, LiDAR and live telemetry."></picture></a>
<a href="https://github.com/SahilMore06/realtime-weather-app">${pictureTag('project-4', 'Realtime Weather — A global weather dashboard with saved locations and instant unit switching.', '402', 'profile/orbit')}</a>
</p>

<p align="center">
<a href="https://github.com/${esc(username)}?tab=overview"><picture><source media="(prefers-reduced-motion: reduce) and (max-width: 650px) and (prefers-color-scheme: light)" srcset="profile/orbit/activity-light-small-still.svg"><source media="(prefers-reduced-motion: reduce) and (max-width: 650px)" srcset="profile/orbit/activity-dark-small-still.svg"><source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: light)" srcset="profile/orbit/activity-light-still.svg"><source media="(prefers-reduced-motion: reduce)" srcset="profile/orbit/activity-dark-still.svg"><source media="(max-width: 650px) and (prefers-color-scheme: light)" srcset="profile/orbit/activity-light-small.svg"><source media="(max-width: 650px)" srcset="profile/orbit/activity-dark-small.svg"><source media="(prefers-color-scheme: light)" srcset="profile/orbit/activity-light.svg"><img src="profile/orbit/activity-dark.svg" width="100%" alt="Sahil More’s GitHub contributions over 365 complete days, including active days, longest streak and busiest day. Open GitHub activity."></picture></a>
</p>

<p align="center">
${pictureTag('achievements', 'GitHub achievements and verified credentials', '100%')}
</p>

<details>
<summary>Technical stack &amp; languages</summary>

<p align="center">
${pictureTag('stack', `${config.fullName}'s technical stack`, '100%')}
</p>

<p align="center">
${pictureTag('languages', 'Programming languages by repository volume', '100%')}
</p>

[Browse repositories](https://github.com/${esc(username)}?tab=repositories)

</details>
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

  const modes = ['dark', 'light'];
  const writes = [];

  for (const mode of modes) {
    writes.push([`header-${mode}.svg`, await renderHeader(config, mode, ghData)]);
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
        await renderProjectCard(config, mode, config.projects[i]),
      ]);
    }
    for (let i = 0; i < config.links.length; i++) {
      writes.push([
        `link-${i + 1}-${mode}.svg`,
        await renderLinkCard(config, mode, config.links[i]),
      ]);
    }
    writes.push([`footer-${mode}.svg`, await renderFooter(config, mode)]);
  }

  for (const [filename, svg] of writes) {
    await fs.writeFile(path.join(CARDS_DIR, filename), svg, 'utf8');
  }

  await fs.writeFile(README_PATH, buildReadme(config), 'utf8');
  console.log(
    `Rendered ${writes.length} Monochrome Orbit SVG cards (${ghData.isSample ? 'sample data' : 'live GitHub data'}) and updated README.md.`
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
