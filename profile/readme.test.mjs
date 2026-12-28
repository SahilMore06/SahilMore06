import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const README_PATH = path.join(ROOT, 'README.md');

describe('Monochrome Orbit + Activity README QA', async () => {
  const readme = await fs.readFile(README_PATH, 'utf8');

  it('resolves every relative image src and srcset path on disk', async () => {
    const paths = new Set();
    for (const match of readme.matchAll(/(?:src|srcset)="([^"]+)"/g)) {
      const target = match[1];
      if (!target.startsWith('http')) paths.add(target);
    }

    assert.ok(paths.size >= 34, `expected at least 34 referenced assets, found ${paths.size}`);
    for (const rel of paths) {
      await assert.doesNotReject(
        () => fs.access(path.join(ROOT, rel)),
        `missing asset referenced in README.md: ${rel}`
      );
    }
  });

  it('validates every SVG in profile/orbit and profile/cards with zero sample data', async () => {
    for (const dir of ['profile/orbit', 'profile/cards']) {
      const fullDir = path.join(ROOT, dir);
      const files = (await fs.readdir(fullDir)).filter((f) => f.endsWith('.svg'));
      assert.ok(files.length > 0, `no SVG files found in ${dir}`);
      for (const file of files) {
        const content = await fs.readFile(path.join(fullDir, file), 'utf8');
        assert.match(
          content,
          /^<svg\b[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/,
          `${dir}/${file} missing root svg`
        );
        assert.match(content, /viewBox="[^"]+"/, `${dir}/${file} missing viewBox`);
        assert.match(content, /<\/svg>\s*$/, `${dir}/${file} missing closing </svg>`);
        assert.doesNotMatch(content, /SAMPLE DATA/i, `${dir}/${file} contains sample data`);
      }
    }
  });

  it('includes all eight activity picture variants and rotating LiDAR with reduced-motion fallbacks', async () => {
    const activityFiles = [
      'activity-dark.svg',
      'activity-light.svg',
      'activity-dark-small.svg',
      'activity-light-small.svg',
      'activity-dark-still.svg',
      'activity-light-still.svg',
      'activity-dark-small-still.svg',
      'activity-light-small-still.svg',
    ];
    for (const f of activityFiles) {
      assert.ok(readme.includes(`profile/orbit/${f}`), `README missing ${f}`);
      const svg = await fs.readFile(path.join(ROOT, 'profile/orbit', f), 'utf8');
      assert.equal(svg.includes('<animate'), !f.includes('still'), `motion flag mismatch on ${f}`);
      assert.match(svg, /prefers-reduced-motion:reduce/, `${f} missing reduced-motion style`);
    }

    for (const n of [1, 2, 3, 4]) {
      for (const mode of ['dark', 'light']) {
        const anim = await fs.readFile(path.join(ROOT, `profile/orbit/project-${n}-${mode}.svg`), 'utf8');
        const still = await fs.readFile(path.join(ROOT, `profile/orbit/project-${n}-${mode}-still.svg`), 'utf8');
        assert.match(anim, /<animate(?:Transform|Motion)?\b/, `project-${n}-${mode}.svg missing animation`);
        assert.match(anim, /prefers-reduced-motion:reduce/, `project-${n}-${mode}.svg missing reduced-motion style`);
        assert.doesNotMatch(still, /<animate(?:Transform|Motion)?\b/, `project-${n}-${mode}-still.svg must be static`);
        assert.ok(readme.includes(`profile/orbit/project-${n}-${mode}-still.svg`), `README missing still fallback for project-${n}-${mode}`);
      }
    }
    const lidarAnimated = await fs.readFile(path.join(ROOT, 'profile/orbit/project-3-dark.svg'), 'utf8');
    assert.match(lidarAnimated, /<animateTransform[^>]*type="rotate"/);
  });

  it('preserves exact hero, links, intro, projects, contribution link, and non-duplicate details', () => {
    assert.match(readme, /href="https:\/\/sahilxxportfolio\.vercel\.app\/"/);
    assert.match(readme, /href="https:\/\/fluxora\.live"/);
    assert.match(readme, /href="https:\/\/aura-aqi-website\.vercel\.app"/);
    assert.match(readme, /href="mailto:sahiljayendramore126@gmail\.com"/);
    assert.match(readme, /href="https:\/\/github\.com\/SahilMore06\/Fluxora"/);
    assert.match(readme, /href="https:\/\/github\.com\/SahilMore06\/AURA-AQI-WEBSITE"/);
    assert.match(readme, /href="https:\/\/github\.com\/SahilMore06\/Autonomous-Vehicle-Using-RL"/);
    assert.match(readme, /href="https:\/\/github\.com\/SahilMore06\/realtime-weather-app"/);
    assert.match(readme, /href="https:\/\/github\.com\/SahilMore06\?tab=overview"/);
    assert.match(readme, /\[Browse repositories\]\(https:\/\/github\.com\/SahilMore06\?tab=repositories\)/);
    assert.match(
      readme,
      /I build offline tools for macOS, forecast air quality and train virtual cars to drive\./
    );
    assert.match(
      readme,
      /<summary>Technical stack &amp; languages<\/summary>/
    );
    assert.match(readme, /profile\/cards\/stack-dark\.svg/);
    assert.match(readme, /profile\/cards\/languages-dark\.svg/);
    assert.match(readme, /profile\/cards\/achievements-dark\.svg/);
    assert.ok(
      readme.indexOf('profile/cards/achievements-dark.svg') < readme.indexOf('<details>'),
      'Achievements card should be visible above the collapsed details section'
    );
    // Ensure duplicate activity/streak visuals are removed from README
    assert.doesNotMatch(readme, /profile\/cards\/streak-/);
    assert.doesNotMatch(readme, /profile\/cards\/stats-/);
  });

  it('includes animated Reveal hero GIF with ordered reduced-motion JPEG fallbacks', async () => {
    const heroPattern =
      /<a href="https:\/\/sahilxxportfolio\.vercel\.app\/"><picture><source media="\(max-width: 600px\) and \(prefers-reduced-motion: reduce\)" srcset="profile\/orbit\/hero-small\.jpg"><source media="\(prefers-reduced-motion: reduce\)" srcset="profile\/orbit\/hero\.jpg"><img src="profile\/orbit\/hero-reveal\.gif" width="100%" alt="[^"]+"><\/picture><\/a>/;
    assert.match(readme, heroPattern, 'README hero picture missing Reveal GIF or ordered reduced-motion sources');
    const gif = await fs.readFile(path.join(ROOT, 'profile/orbit/hero-reveal.gif'));
    assert.equal(gif.subarray(0, 6).toString('ascii'), 'GIF89a', 'hero-reveal.gif must be GIF89a');
    assert.equal(gif.readUInt16LE(6), 1080, 'hero-reveal.gif width must be 1080');
    assert.equal(gif.readUInt16LE(8), 360, 'hero-reveal.gif height must be 360');
    // Verify multi-frame animated GIF (not rasterized to 1 frame)
    let gceCount = 0;
    let pos = 0;
    while ((pos = gif.indexOf(Buffer.from([0x21, 0xf9, 0x04]), pos)) !== -1) {
      gceCount++;
      pos += 8;
    }
    assert.ok(gceCount >= 100, `expected animated multi-frame GIF, found ${gceCount} GCE markers`);
  });

  it('keeps README GitHub-safe with zero scripts, iframes, inline styles, emojis, or leaked tokens', async () => {
    assert.doesNotMatch(readme, /<script\b/i);
    assert.doesNotMatch(readme, /<iframe\b/i);
    assert.doesNotMatch(readme, /<style\b/i);
    assert.doesNotMatch(readme, /MERGE_EXISTING_CARDS/);
    assert.doesNotMatch(readme, /\p{Extended_Pictographic}/u);
    assert.doesNotMatch(readme, /gh[pousr]_[A-Za-z0-9_]{20,}/);
    assert.doesNotMatch(readme, /preview\/|interactive\//);
    await assert.rejects(() => fs.access(path.join(ROOT, 'preview')), 'preview/ must not be copied into repo');
    await assert.rejects(() => fs.access(path.join(ROOT, 'interactive')), 'interactive/ must not be copied into repo');
  });
});
