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

const ICON_MAP = new Map();
for (const val of Object.values(simpleIcons)) {
  if (val && typeof val === 'object' && val.slug) {
    ICON_MAP.set(val.slug, val);
  }
}

const CUSTOM_LINE_ICONS = {
  globe: `<circle cx="12" cy="12" r="8.8" fill="none" stroke="CURRENT" stroke-width="1.55"/><path d="M3.4 12h17.2M12 3.2c2.4 2.4 3.7 5.5 3.7 8.8s-1.3 6.4-3.7 8.8c-2.4-2.4-3.7-5.5-3.7-8.8S9.6 5.6 12 3.2z" fill="none" stroke="CURRENT" stroke-width="1.55"/>`,
  layers: `<path d="M12 3.4L3.6 8l8.4 4.6L20.4 8 12 3.4zM3.6 12.2l8.4 4.6 8.4-4.6M3.6 16.4L12 21l8.4-4.6" fill="none" stroke="CURRENT" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"/>`,
  mail: `<rect x="3" y="5.2" width="18" height="13.6" rx="2" fill="none" stroke="CURRENT" stroke-width="1.55"/><path d="M4.2 6.8l7.8 5.7 7.8-5.7" fill="none" stroke="CURRENT" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"/>`,
  pulse: `<path d="M3 12h4l2.5-6 4 12 2.5-6H21" fill="none" stroke="CURRENT" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>`,
  commit: `<circle cx="12" cy="12" r="3.2" fill="none" stroke="CURRENT" stroke-width="1.65"/><path d="M3 12h5.8M15.2 12H21" fill="none" stroke="CURRENT" stroke-width="1.65" stroke-linecap="round"/>`,
  flame: `<path d="M12.2 2.6c1.2 2.7-.6 4.6-2.1 6.3-1.6 1.7-2.7 3.4-2.7 5.4a4.6 4.6 0 0 0 9.2 0c0-2.5-1.4-4.7-2.9-6.3-.4 1.2-1.1 2-2 2.3.7-2.1.9-4.9.5-7.7z" fill="none" stroke="CURRENT" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  code: `<path d="M8.5 7.5L4 12l4.5 4.5M15.5 7.5L20 12l-4.5 4.5M13.6 5.5l-3.2 13" fill="none" stroke="CURRENT" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>`,
  repo: `<path d="M12 3.2l7.6 4.3v9L12 20.8l-7.6-4.3v-9L12 3.2zM12 12l7.6-4.5M12 12v8.8M12 12L4.4 7.5" fill="none" stroke="CURRENT" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"/>`,
  star: `<path d="M12 3.3l2.6 5.2 5.7.8-4.2 4.1 1 5.8L12 16.5l-5.1 2.7 1-5.8-4.2-4.1 5.7-.8L12 3.3z" fill="none" stroke="CURRENT" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"/>`,
  pr: `<circle cx="6.5" cy="6" r="2.1" fill="none" stroke="CURRENT" stroke-width="1.6"/><circle cx="6.5" cy="18" r="2.1" fill="none" stroke="CURRENT" stroke-width="1.6"/><circle cx="17.5" cy="18" r="2.1" fill="none" stroke="CURRENT" stroke-width="1.6"/><path d="M6.5 8.1v7.8M13.6 6h1.9a2 2 0 0 1 2 2v7.9M15.3 4.3L13.3 6l2 1.7" fill="none" stroke="CURRENT" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  bolt: `<path d="M13 2.8L5 13.3h6.2L10.3 21.2l8.7-10.7h-6.2L13 2.8z" fill="none" stroke="CURRENT" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  crosshair: `<circle cx="12" cy="12" r="6.8" fill="none" stroke="CURRENT" stroke-width="1.55"/><circle cx="12" cy="12" r="2" fill="none" stroke="CURRENT" stroke-width="1.55"/><path d="M12 2.8v2.7M12 18.5v2.7M2.8 12h2.7M18.5 12h2.7" fill="none" stroke="CURRENT" stroke-width="1.55" stroke-linecap="round"/>`,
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

function renderHighlightedLine(line, highlight, theme) {
  if (!highlight) return esc(line);
  const idx = line.indexOf(highlight);
  if (idx === -1) return esc(line);
  const before = line.slice(0, idx);
  const match = line.slice(idx, idx + highlight.length);
  const after = line.slice(idx + highlight.length);
  return `${esc(before)}<tspan font-weight="600" fill="${theme.text}">${esc(match)}</tspan>${esc(after)}`;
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

function sectionHeader(theme, title, rightLabel, width, padX = 44, y = 42, showRule = true) {
  const parts = [
    `<text x="${padX}" y="${y}" font-size="17" font-weight="600" letter-spacing="-0.015em" fill="${theme.text}">${esc(title)}</text>`,
  ];
  if (rightLabel) {
    parts.push(
      `<text x="${width - padX}" y="${y}" text-anchor="end" font-size="12.5" font-weight="400" fill="${theme.muted}">${esc(rightLabel)}</text>`
    );
  }
  if (showRule) {
    parts.push(
      `<line x1="${padX}" y1="${y + 20}" x2="${width - padX}" y2="${y + 20}" stroke="${theme.border}" stroke-width="1"/>`
    );
  }
  return parts.join('\n  ');
}

function wrapSvg({ width, height, mode, theme, fontCss, styleCss = '', defs = '', body, title }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <defs>
    <linearGradient id="cardBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${theme.bg}"/>
      <stop offset="100%" stop-color="${theme.bgDeep}"/>
    </linearGradient>
    <linearGradient id="cardBorder" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${theme.borderTop}"/>
      <stop offset="30%" stop-color="${theme.border}"/>
      <stop offset="100%" stop-color="${theme.border}"/>
    </linearGradient>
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
  <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="12" fill="url(#cardBg)" stroke="url(#cardBorder)" stroke-width="1"/>
  ${body}
</svg>
`;
}

// ============================================================================
// 1. HERO MASTHEAD (1280 x 268) — Minimal Executive Engineering Header
// ============================================================================
async function renderHeader(config, mode, ghData) {
  const theme = config.themes[mode];
  const W = 1280;
  const H = 268;
  const padX = 44;

  const fullName = config.fullName || 'Sahil More';
  const role = config.role || 'Full-Stack, AI/ML & macOS Systems Engineer';
  const summary =
    config.summary ||
    `Building software from ${config.location || 'India'} — focused on applied machine learning, native desktop software, and scalable web systems.`;
  const initials = fullName
    .split(/\s+/)
    .map((w) => w[0] || '')
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const totalContribs = fmtNum(ghData?.contributions?.total ?? 0);
  const longestStreak = `${ghData?.contributions?.streaks?.longest?.length ?? 0} days`;
  const langCount = String((ghData?.languages || []).length);
  const location = config.location || 'India';
  const websiteHost = config.website
    ? config.website.replace(/^https?:\/\//, '').replace(/\/$/, '')
    : `github.com/${config.username}`;

  const kpis = [
    { value: totalContribs, label: 'Contributions (12m)', mono: true },
    { value: longestStreak, label: 'Longest streak', mono: true },
    { value: langCount, label: 'Languages used', mono: true },
    { value: location, label: websiteHost, mono: false, subMono: true },
  ];

  const colW = (W - padX * 2) / kpis.length;
  const kpiMarkup = kpis
    .map((k, idx) => {
      const cx = padX + idx * colW;
      const divider =
        idx > 0
          ? `<line x1="${cx - 18}" y1="194" x2="${cx - 18}" y2="244" stroke="${theme.border}" stroke-width="1"/>`
          : '';
      const valCls = k.mono ? ' class="mono"' : '';
      const subCls = k.subMono ? ' class="mono"' : '';
      return `${divider}
      <text${valCls} x="${cx}" y="218" font-size="21" font-weight="600" letter-spacing="-0.02em" fill="${theme.text}">${esc(k.value)}</text>
      <text${subCls} x="${cx}" y="240" font-size="12" font-weight="400" fill="${theme.muted}">${esc(k.label)}</text>`;
    })
    .join('\n  ');

  const summaryLines = wrapText(summary, 114).slice(0, 2);

  const fontCss = await getEmbeddedFontCss({
    sans400: summaryLines.join('') + kpis.map((k) => k.label).join(''),
    sans500: role,
    sans600: location,
    sans700: fullName + initials,
    mono400: websiteHost,
    mono600: totalContribs + longestStreak + langCount,
  });

  const styleCss = `
    @keyframes ruleBreath {
      0%, 100% { opacity: 0.92; }
      50% { opacity: 0.48; }
    }
    .accentRule { animation: ruleBreath 9s ease-in-out infinite; }
  `;

  const monoBoxX = W - padX - 76;
  const monoBoxY = 44;

  const body = `
  <line class="accentRule" x1="${padX}" y1="1.25" x2="${padX + 160}" y2="1.25" stroke="${theme.accent}" stroke-width="2" stroke-linecap="round"/>

  <text x="${padX}" y="78" font-size="38" font-weight="700" letter-spacing="-0.03em" fill="${theme.text}">${esc(fullName)}</text>
  <text x="${padX}" y="110" font-size="16.5" font-weight="500" letter-spacing="-0.01em" fill="${theme.accent}">${esc(role)}</text>
  <text x="${padX}" y="140" font-size="13.5" font-weight="400" fill="${theme.muted}">${esc(summaryLines[0] || '')}</text>
  ${summaryLines[1] ? `<text x="${padX}" y="160" font-size="13.5" font-weight="400" fill="${theme.muted}">${esc(summaryLines[1])}</text>` : ''}

  <rect x="${monoBoxX}" y="${monoBoxY}" width="76" height="76" rx="12" fill="${theme.surface || theme.tileBg}" stroke="${theme.borderTop}" stroke-width="1"/>
  <path d="M${monoBoxX + 12} ${monoBoxY}h-4a8 8 0 0 0-8 8v4" fill="none" stroke="${theme.accent}" stroke-width="1.6" stroke-linecap="round"/>
  <text x="${monoBoxX + 38}" y="${monoBoxY + 47}" text-anchor="middle" font-size="24" font-weight="700" letter-spacing="-0.03em" fill="${theme.text}">${esc(initials)}</text>

  <line x1="${padX}" y1="178" x2="${W - padX}" y2="178" stroke="${theme.border}" stroke-width="1"/>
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
  });
}

// ============================================================================
// 2. BACKGROUND & MILESTONES (1280 x 304) — Clean Two-Column Executive Ledger
// ============================================================================
async function renderAbout(config, mode) {
  const theme = config.themes[mode];
  const W = 1280;
  const padX = 44;
  const items = (config.about || []).slice(0, 6);
  const perCol = Math.ceil(items.length / 2);
  const rowH = 74;
  const startY = 86;
  const H = startY + perCol * rowH + 14;

  const midX = W / 2;
  const colW = midX - padX - 28;

  let sans400 = 'Recent engineering milestones';
  let sans600 = 'Background';
  let mono400 = '';

  const rowsMarkup = items.map((item, idx) => {
    const col = idx < perCol ? 0 : 1;
    const row = col === 0 ? idx : idx - perCol;
    const x = col === 0 ? padX : midX + 28;
    const y = startY + row * rowH;

    const lines = wrapText(item.message, 62).slice(0, 2);
    sans400 += lines.join('');
    if (item.highlight) sans600 += item.highlight;
    mono400 += item.date || '';

    const divider =
      row > 0
        ? `<line x1="${x}" y1="${y - 12}" x2="${x + colW}" y2="${y - 12}" stroke="${theme.border}" stroke-width="1"/>`
        : '';

    return `${divider}
    <text class="mono" x="${x}" y="${y + 8}" font-size="11" font-weight="400" fill="${theme.accent}">${esc(item.date)}</text>
    <text x="${x}" y="${y + 30}" font-size="13.5" font-weight="400" fill="${theme.textSoft || theme.muted}">${renderHighlightedLine(lines[0] || '', item.highlight, theme)}</text>
    ${lines[1] ? `<text x="${x}" y="${y + 50}" font-size="13.5" font-weight="400" fill="${theme.textSoft || theme.muted}">${renderHighlightedLine(lines[1], item.highlight, theme)}</text>` : ''}`;
  });

  const fontCss = await getEmbeddedFontCss({ sans400, sans600, mono400 });
  const body = `
  ${sectionHeader(theme, 'Background', 'Recent engineering milestones', W, padX, 42)}
  <line x1="${midX}" y1="${startY - 4}" x2="${midX}" y2="${H - 24}" stroke="${theme.border}" stroke-width="1"/>
  ${rowsMarkup.join('\n  ')}`;

  return wrapSvg({
    width: W,
    height: H,
    mode,
    theme,
    fontCss,
    body,
    title: `Background — ${config.fullName}`,
  });
}

// ============================================================================
// 3. TECHNICAL STACK (1280 x 264) — Structured 4-Column Capability Matrix
// ============================================================================
async function renderStack(config, mode) {
  const theme = config.themes[mode];
  const W = 1280;
  const padX = 44;
  const stack = config.stack || [];

  const groupOrder = ['Languages', 'Frontend & Mobile', 'AI/ML & Backend', 'Infrastructure'];
  const grouped = new Map(groupOrder.map((g) => [g, []]));
  for (const item of stack) {
    const key = grouped.has(item.group) ? item.group : 'Infrastructure';
    grouped.get(key).push(item);
  }

  const maxRows = Math.max(1, ...[...grouped.values()].map((arr) => arr.length));
  const rowPitch = 30;
  const startY = 122;
  const H = startY + maxRows * rowPitch + 16;

  const cols = groupOrder.length;
  const colW = (W - padX * 2) / cols;

  const rightLabel = `${stack.length} core technologies`;
  let sans400 = rightLabel;
  let sans500 = '';
  let sans600 = 'Technical Stack';

  const colsMarkup = groupOrder.map((groupName, colIdx) => {
    const items = grouped.get(groupName) || [];
    const x = padX + colIdx * colW;
    sans600 += groupName;

    const divider =
      colIdx > 0
        ? `<line x1="${x - 20}" y1="84" x2="${x - 20}" y2="${H - 22}" stroke="${theme.border}" stroke-width="1"/>`
        : '';

    const itemMarkup = items
      .map((item, rIdx) => {
        const y = startY + rIdx * rowPitch;
        sans500 += item.name;
        const iconSvg = renderIcon(item.icon, x, y - 12, 15, mode, theme);
        return `${iconSvg}
        <text x="${x + 25}" y="${y}" font-size="13.5" font-weight="500" fill="${theme.text}">${esc(item.name)}</text>`;
      })
      .join('\n      ');

    return `${divider}
    <text x="${x}" y="94" font-size="12" font-weight="600" fill="${theme.muted}">${esc(groupName)}</text>
    ${itemMarkup}`;
  });

  const fontCss = await getEmbeddedFontCss({ sans400, sans500, sans600 });
  const body = `
  ${sectionHeader(theme, 'Technical Stack', rightLabel, W, padX, 42)}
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
// 4. GITHUB ACTIVITY (630 x 320) — Clean Two-Column Metric Ledger
// ============================================================================
async function renderStats(config, mode, ghData) {
  const theme = config.themes[mode];
  const W = 630;
  const H = 320;
  const padX = 34;

  const activeDays = (ghData.contributions?.weeks || [])
    .flat()
    .filter((d) => d.count > 0).length;

  const metrics = [
    { label: 'Commits', value: ghData.stats?.commits ?? 0, cap: 3500 },
    { label: 'Yearly contributions', value: ghData.contributions?.total ?? 0, cap: 3500 },
    { label: 'Active days', value: activeDays, cap: 365 },
    { label: 'Public repositories', value: ghData.stats?.repos ?? 0, cap: 20 },
    { label: 'Pull requests', value: ghData.stats?.pullRequests ?? 0, cap: 20 },
    { label: 'Stars earned', value: ghData.stats?.stars ?? 0, cap: 20 },
  ];

  const rightLabel = ghData?.isSample ? 'Sample data' : 'Past 12 months';
  let sans400 = rightLabel;
  const sans600 = 'GitHub Activity';
  let mono600 = '';

  const midX = W / 2;
  const cellW = midX - padX - 22;
  const rowH = 78;
  const startY = 82;

  const cells = metrics.map((m, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = col === 0 ? padX : midX + 22;
    const y = startY + row * rowH;
    const valStr = fmtNum(m.value);
    sans400 += m.label;
    mono600 += valStr;

    const ratio = m.value <= 0 ? 0 : Math.max(0.06, Math.min(1, m.value / m.cap));
    const fillW = Math.round(cellW * ratio);

    const hRule =
      row > 0
        ? `<line x1="${x}" y1="${y - 10}" x2="${x + cellW}" y2="${y - 10}" stroke="${theme.border}" stroke-width="1"/>`
        : '';

    return `${hRule}
    <text x="${x}" y="${y + 10}" font-size="12" font-weight="400" fill="${theme.muted}">${esc(m.label)}</text>
    <text class="mono" x="${x}" y="${y + 40}" font-size="23" font-weight="600" letter-spacing="-0.02em" fill="${theme.text}">${esc(valStr)}</text>
    <rect x="${x}" y="${y + 52}" width="${cellW}" height="3" rx="1.5" fill="${theme.squares[0]}"/>
    ${fillW > 0 ? `<rect x="${x}" y="${y + 52}" width="${fillW}" height="3" rx="1.5" fill="${theme.accent}"/>` : ''}`;
  });

  const fontCss = await getEmbeddedFontCss({ sans400, sans600, mono600 });
  const body = `
  ${sectionHeader(theme, 'GitHub Activity', rightLabel, W, padX, 40)}
  <line x1="${midX}" y1="76" x2="${midX}" y2="${H - 22}" stroke="${theme.border}" stroke-width="1"/>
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
// 5. LANGUAGES (630 x 320) — Proportional Bar + Ranked Table
// ============================================================================
async function renderLanguages(config, mode, ghData) {
  const theme = config.themes[mode];
  const W = 630;
  const H = 320;
  const padX = 34;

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
  const barY = 82;
  const barW = W - padX * 2;
  const barH = 10;

  let curX = barX;
  const totalPct = Math.max(1, langs.reduce((s, l) => s + Number(l.percent || 0), 0));
  const barSegments = langs.map((l, i) => {
    const segW = i === langs.length - 1 ? Math.max(0, barX + barW - curX) : (l.percent / totalPct) * barW;
    const x = curX;
    curX += segW;
    const fill = theme.langShades[Math.min(i, theme.langShades.length - 1)];
    return `<rect x="${x.toFixed(1)}" y="${barY}" width="${Math.max(0, segW - 1.5).toFixed(1)}" height="${barH}" fill="${fill}"/>`;
  });

  const rightLabel = `${(ghData.languages || []).length} languages`;
  let sans400 = rightLabel;
  let sans500 = '';
  const sans600 = 'Languages';
  let mono400 = '';

  const maxPct = Math.max(1, ...langs.map((l) => Number(l.percent || 0)));
  const rowStartY = 128;
  const rowPitch = 30;
  const trackX = 228;
  const trackW = 296;

  const rowsMarkup = langs.map((l, idx) => {
    const y = rowStartY + idx * rowPitch;
    const pctStr = `${Number(l.percent || 0).toFixed(1)}%`;
    const color = theme.langShades[Math.min(idx, theme.langShades.length - 1)];
    const fillW = Math.max(4, Math.round((l.percent / maxPct) * trackW));
    sans500 += l.name;
    mono400 += pctStr;

    return `<rect x="${padX}" y="${y - 9}" width="8" height="8" rx="2" fill="${color}"/>
    <text x="${padX + 18}" y="${y}" font-size="13" font-weight="500" fill="${theme.text}">${esc(l.name)}</text>
    <rect x="${trackX}" y="${y - 6}" width="${trackW}" height="4" rx="2" fill="${theme.squares[0]}"/>
    <rect x="${trackX}" y="${y - 6}" width="${fillW}" height="4" rx="2" fill="${color}"/>
    <text class="mono" x="${W - padX}" y="${y}" text-anchor="end" font-size="12" font-weight="400" fill="${theme.muted}">${esc(pctStr)}</text>`;
  });

  const defs = `<clipPath id="langBarClip"><rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="5"/></clipPath>`;
  const fontCss = await getEmbeddedFontCss({ sans400, sans500, sans600, mono400 });
  const body = `
  ${sectionHeader(theme, 'Languages', rightLabel, W, padX, 40)}
  <g clip-path="url(#langBarClip)">
    <rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" fill="${theme.squares[0]}"/>
    ${barSegments.join('\n    ')}
  </g>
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
  });
}

// ============================================================================
// 6. CONTRIBUTION HISTORY (1280 x 264) — Refined 52-Week Heatmap
// ============================================================================
async function renderStreak(config, mode, ghData) {
  const theme = config.themes[mode];
  const W = 1280;
  const H = 312;
  const padX = 44;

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

  const innerW = W - padX * 2; // 1192
  const gap = 4.5;
  const cell = Number(((innerW - gap * Math.max(0, weeks.length - 1)) / Math.max(1, weeks.length)).toFixed(2));
  const pitch = cell + gap;
  const gridW = weeks.length * pitch - gap;
  const gridX = Number(((W - gridW) / 2).toFixed(1));
  const gridY = 102;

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
      if (!skipPartialLead && m !== lastMonth && x - lastLabelX >= 42 && wIdx < weeks.length - 1) {
        lastMonth = m;
        lastLabelX = x;
        monthLabels.push(
          `<text x="${x.toFixed(1)}" y="${gridY - 11}" font-size="11" font-weight="400" fill="${theme.muted}">${monthNames[m]}</text>`
        );
      }
    }
    for (const day of week) {
      const y = gridY + day.weekday * pitch;
      const lvl = levelFor(day.count);
      cells.push(
        `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cell}" height="${cell}" rx="3" fill="${theme.squares[lvl]}"/>`
      );
    }
  });

  const rightPart1 = `${fmtNum(total)} contributions`;
  const rightPart2 = `Longest streak ${longest.length}d`;
  const rightPart3 = `Current ${current.length}d`;
  const rangeText =
    longest.start && longest.end
      ? `Peak streak: ${fmtDateCompact(longest.start)} – ${fmtDateShort(longest.end)}`
      : 'Yearly contribution activity';

  const footerY = 288;
  const legendX = W - padX - 144;
  const legendSwatches = theme.squares
    .map(
      (c, i) => `<rect x="${legendX + 34 + i * 15}" y="${footerY - 10}" width="11" height="11" rx="2.4" fill="${c}"/>`
    )
    .join('');

  const fontCss = await getEmbeddedFontCss({
    sans400: `${rightPart1} ${rightPart2} ${rightPart3} | ${rangeText} ${monthNames.join('')} Less More`,
    sans600: 'Contribution History',
  });

  const body = `
  ${sectionHeader(theme, 'Contribution History', '', W, padX, 42)}
  <text x="${W - padX}" y="42" text-anchor="end" font-size="12.5" font-weight="400" fill="${theme.muted}">${esc(rightPart1)}<tspan dx="10" fill="${theme.borderTop}">|</tspan><tspan dx="10">${esc(rightPart2)}</tspan><tspan dx="10" fill="${theme.borderTop}">|</tspan><tspan dx="10">${esc(rightPart3)}</tspan></text>
  ${monthLabels.join('\n  ')}
  ${cells.join('\n  ')}
  <text x="${padX}" y="${footerY}" font-size="12" font-weight="400" fill="${theme.muted}">${esc(rangeText)}</text>
  <text x="${legendX}" y="${footerY}" font-size="11" font-weight="400" fill="${theme.muted}">Less</text>
  ${legendSwatches}
  <text x="${legendX + 114}" y="${footerY}" font-size="11" font-weight="400" fill="${theme.muted}">More</text>`;

  return wrapSvg({
    width: W,
    height: H,
    mode,
    theme,
    fontCss,
    body,
    title: 'Contribution History',
  });
}

// ============================================================================
// 7. ACHIEVEMENTS & RECOGNITION (1280 x 276) — Flat Hairline Grid (No Box Clutter)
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
      tag: 'Live rank',
      icon: 'commit',
    },
    {
      ...streakTier,
      detail: `${longestStreak}d peak, ${fmtNum(totalContribs)}/yr`,
      tag: 'Live rank',
      icon: 'flame',
    },
    {
      ...polyglotTier,
      detail: topLang ? `${languages.length} languages, ${topLang}` : `${languages.length} languages`,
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
  const W = 1280;
  const padX = 44;
  const cols = 4;
  const rows = Math.ceil(items.length / cols);
  const innerW = W - padX * 2;
  const colW = innerW / cols; // 298
  const rowH = 98;
  const startY = 76;
  const H = startY + rows * rowH + 14; // 286

  const rightLabel = ghData?.isSample
    ? 'Sample data preview'
    : 'Live ranks and verified GitHub badges';
  let sans400 = rightLabel;
  let sans600 = 'Achievements';
  let mono600 = '';

  const gridLines = [];
  for (let c = 1; c < cols; c++) {
    const lx = padX + c * colW;
    gridLines.push(
      `<line x1="${lx}" y1="${startY + 4}" x2="${lx}" y2="${H - 20}" stroke="${theme.border}" stroke-width="1"/>`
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
    const x = padX + c * colW + (c === 0 ? 0 : 20);
    const cellRight = padX + (c + 1) * colW - (c === cols - 1 ? 0 : 20);
    const y = startY + r * rowH + (r === 0 ? 14 : 18);

    sans400 += item.detail + item.tag;
    sans600 += item.title;
    mono600 += item.rank;

    const pillW = Math.max(36, Math.round(item.rank.length * 7 + 16));
    const pillX = cellRight - pillW;
    const pillY = y;

    const iconSvg = renderLineIcon(item.icon, x, y + 1, 18, theme.accent);

    const bars = [];
    for (let i = 0; i < 5; i++) {
      const bx = x + i * 15;
      const by = y + 60;
      const lit = i < item.level;
      bars.push(
        `<rect x="${bx}" y="${by}" width="11" height="3.5" rx="1.75" fill="${lit ? theme.accent : theme.squares[0]}"/>`
      );
    }

    return `<g>
      ${iconSvg}
      <text x="${x + 26}" y="${y + 14.5}" font-size="14" font-weight="600" fill="${theme.text}">${esc(item.title)}</text>
      <rect x="${pillX}" y="${pillY}" width="${pillW}" height="20" rx="5" fill="${theme.accentSoft}" stroke="${theme.accent}" stroke-opacity="0.32" stroke-width="0.85"/>
      <text class="mono" x="${pillX + pillW / 2}" y="${pillY + 13.5}" text-anchor="middle" font-size="10" font-weight="600" fill="${theme.accent}">${esc(item.rank)}</text>
      <text x="${x}" y="${y + 39}" font-size="12.5" font-weight="400" fill="${theme.muted}">${esc(item.detail)}</text>
      ${bars.join('')}
      <text x="${cellRight}" y="${y + 63}" text-anchor="end" font-size="11" font-weight="400" fill="${theme.muted}">${esc(item.tag)}</text>
    </g>`;
  });

  const fontCss = await getEmbeddedFontCss({ sans400, sans600, mono600 });
  const body = `
  ${sectionHeader(theme, 'Achievements', rightLabel, W, padX, 42)}
  ${gridLines.join('\n  ')}
  ${cellsMarkup.join('\n  ')}`;

  return wrapSvg({
    width: W,
    height: H,
    mode,
    theme,
    fontCss,
    body,
    title: 'GitHub Achievements and Ranked Trophies',
  });
}

// ============================================================================
// 8. SELECTED WORK HEADER (1280 x 54) & PROJECT CARDS (630 x 176)
// ============================================================================
async function renderProjectsHeader(config, mode) {
  const theme = config.themes[mode];
  const W = 1280;
  const H = 56;
  const padX = 44;
  const rightLabel = `${config.projects.length} featured repositories`;

  const fontCss = await getEmbeddedFontCss({
    sans400: rightLabel,
    sans600: 'Selected Work',
  });
  const body = sectionHeader(theme, 'Selected Work', rightLabel, W, padX, 34, false);

  return wrapSvg({
    width: W,
    height: H,
    mode,
    theme,
    fontCss,
    body,
    title: 'Selected Work',
  });
}

async function renderProjectCard(config, mode, project) {
  const theme = config.themes[mode];
  const W = 630;
  const H = 176;
  const padX = 32;

  const badge = project.badge || 'Repo';
  const isLive = badge.toLowerCase() === 'live';
  const descLines = wrapText(project.description, 52).slice(0, 2);
  const tagsLine = (project.tags || []).join(', ');

  const pillW = Math.max(46, Math.round(badge.length * 7.5 + 18));
  const pillX = W - padX - pillW;

  const pillMarkup = isLive
    ? `<rect x="${pillX}" y="25" width="${pillW}" height="22" rx="6" fill="${theme.accentSoft}" stroke="${theme.accent}" stroke-opacity="0.35" stroke-width="0.9"/>
       <text x="${pillX + pillW / 2}" y="40" text-anchor="middle" font-size="11" font-weight="500" fill="${theme.accent}">${esc(badge)}</text>`
    : `<rect x="${pillX}" y="25" width="${pillW}" height="22" rx="6" fill="${theme.surface || theme.tileBg}" stroke="${theme.border}" stroke-width="0.9"/>
       <text x="${pillX + pillW / 2}" y="40" text-anchor="middle" font-size="11" font-weight="500" fill="${theme.muted}">${esc(badge)}</text>`;

  const fontCss = await getEmbeddedFontCss({
    sans400: descLines.join(''),
    sans500: badge + project.language,
    sans600: project.name,
    mono400: tagsLine,
  });

  const body = `
  <text x="${padX}" y="41" font-size="16.5" font-weight="600" letter-spacing="-0.015em" fill="${theme.text}">${esc(project.name)}</text>
  ${pillMarkup}
  <text x="${padX}" y="74" font-size="13.5" font-weight="400" fill="${theme.muted}">${esc(descLines[0] || '')}</text>
  ${descLines[1] ? `<text x="${padX}" y="95" font-size="13.5" font-weight="400" fill="${theme.muted}">${esc(descLines[1])}</text>` : ''}
  <line x1="${padX}" y1="126" x2="${W - padX}" y2="126" stroke="${theme.border}" stroke-width="1"/>
  <circle cx="${padX + 4}" cy="150" r="3.5" fill="${theme.accent}"/>
  <text x="${padX + 16}" y="154" font-size="12.5" font-weight="500" fill="${theme.text}">${esc(project.language)}</text>
  <text class="mono" x="${W - padX}" y="154" text-anchor="end" font-size="11.5" font-weight="400" fill="${theme.muted}">${esc(tagsLine)}</text>`;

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
// 9. CONTACT LINKS (305 x 74) — Quiet Minimal Contact Strip
// ============================================================================
async function renderLinkCard(config, mode, link) {
  const theme = config.themes[mode];
  const W = 305;
  const H = 74;

  const fontCss = await getEmbeddedFontCss({
    sans600: link.label,
    mono400: link.handle,
  });

  const iconColor = link.icon === 'github' ? theme.text : theme.accent;
  const body = `
  ${renderIcon(link.icon, 24, 26, 20, mode, theme, iconColor)}
  <text x="58" y="34" font-size="14" font-weight="600" fill="${theme.text}">${esc(link.label)}</text>
  <text class="mono" x="58" y="53" font-size="11.5" font-weight="400" fill="${theme.muted}">${esc(link.handle)}</text>`;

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
// 10. FOOTER BAR (1280 x 62) — Formal Engineering Sign-off
// ============================================================================
async function renderFooter(config, mode) {
  const theme = config.themes[mode];
  const W = 1280;
  const H = 62;
  const padX = 44;

  const leftName = config.fullName || 'Sahil More';
  const leftRole = config.role || 'Full-Stack, AI/ML & macOS Systems Engineer';
  const rightMeta = 'Updated automatically via GitHub Actions';

  const fontCss = await getEmbeddedFontCss({
    sans400: leftRole,
    sans600: leftName,
    mono400: rightMeta,
  });

  const body = `
  <text x="${padX}" y="36" font-size="13.5" font-weight="600" fill="${theme.text}">${esc(leftName)}</text>
  <line x1="${padX + leftName.length * 8.2 + 16}" y1="24" x2="${padX + leftName.length * 8.2 + 16}" y2="39" stroke="${theme.borderTop}" stroke-width="1"/>
  <text x="${padX + leftName.length * 8.2 + 30}" y="36" font-size="13" font-weight="400" fill="${theme.muted}">${esc(leftRole)}</text>
  <text class="mono" x="${W - padX}" y="36" text-anchor="end" font-size="11.5" font-weight="400" fill="${theme.muted}">${esc(rightMeta)}</text>`;

  return wrapSvg({
    width: W,
    height: H,
    mode,
    theme,
    fontCss,
    body,
    title: `${leftName} — ${leftRole}`,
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
  const headerCard = pictureTag('header', `${config.fullName} — ${config.role}`, '100%');
  const linkedHeader = config.website
    ? `<a href="${esc(config.website)}">${headerCard}</a>`
    : headerCard;

  return `<div align="center">

${linkedHeader}

${pictureTag('about', `Background — ${config.fullName}`, '100%')}

${pictureTag('stack', `${config.fullName}'s technical stack`, '100%')}

${pictureTag('stats', 'GitHub activity over the past 12 months', '49%')}
${pictureTag('languages', 'Programming languages by repository volume', '49%')}

${pictureTag('streak', 'Yearly contribution history and longest streak', '100%')}

${pictureTag('achievements', 'GitHub achievements and ranked developer trophies', '100%')}

${pictureTag('projects-header', 'Selected work', '100%')}

<a href="${p[0].url}">${pictureTag('project-1', `${p[0].name}: ${p[0].description}`, '49%')}</a>
<a href="${p[1].url}">${pictureTag('project-2', `${p[1].name}: ${p[1].description}`, '49%')}</a>

<a href="${p[2].url}">${pictureTag('project-3', `${p[2].name}: ${p[2].description}`, '49%')}</a>
<a href="${p[3].url}">${pictureTag('project-4', `${p[3].name}: ${p[3].description}`, '49%')}</a>

<a href="${l[0].url}">${pictureTag('link-1', `${l[0].label} (${l[0].handle})`, '23%')}</a>
<a href="${l[1].url}">${pictureTag('link-2', `${l[1].label} (${l[1].handle})`, '23%')}</a>
<a href="${l[2].url}">${pictureTag('link-3', `${l[2].label} (${l[2].handle})`, '23%')}</a>
<a href="${l[3].url}">${pictureTag('link-4', `${l[3].label} (${l[3].handle})`, '23%')}</a>

${pictureTag('footer', `${config.fullName} — ${config.role}`, '100%')}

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
    `Rendered ${writes.length} executive SVG cards (${ghData.isSample ? 'sample data' : 'live GitHub data'}) and updated README.md.`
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
