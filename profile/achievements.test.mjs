import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { buildAchievements, renderAchievements } from './render.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(ROOT, 'profile', 'config.json');

describe('buildAchievements', async () => {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));

  it('computes SSS ranks for high commit, streak, and polyglot stats', () => {
    const ghData = {
      stats: { commits: 3434, repos: 7, stars: 1 },
      contributions: {
        total: 3446,
        streaks: { longest: { length: 124 }, current: { length: 12 } },
      },
      languages: Array.from({ length: 17 }, (_, i) => ({
        name: i === 0 ? 'Python' : `Lang${i}`,
        percent: 5,
      })),
    };

    const items = buildAchievements(config, ghData);
    assert.equal(items.length, 8);
    assert.equal(items[0].title, 'Commit Expert');
    assert.equal(items[0].rank, 'SSS');
    assert.equal(items[0].detail, '3,434 commits');
    assert.equal(items[1].title, 'Streak Master');
    assert.equal(items[1].rank, 'SSS');
    assert.equal(items[2].title, 'Polyglot Dev');
    assert.equal(items[2].rank, 'SSS');
    assert.equal(items[3].title, 'Repo Builder');
    assert.equal(items[3].detail, '7 repos, 1 star');
    assert.deepEqual(
      items.slice(4).map((b) => b.title),
      ['Dev Program', 'GitHub Pro', 'Pull Shark', 'YOLO & Quickdraw']
    );
  });

  it('scales ranks down cleanly for smaller accounts', () => {
    const ghData = {
      stats: { commits: 40, repos: 2, stars: 0 },
      contributions: {
        total: 45,
        streaks: { longest: { length: 5 }, current: { length: 2 } },
      },
      languages: [{ name: 'JavaScript', percent: 100 }],
    };

    const items = buildAchievements(config, ghData);
    assert.equal(items[0].rank, 'B');
    assert.equal(items[1].rank, 'B');
    assert.equal(items[2].rank, 'B');
    assert.equal(items[3].detail, '2 public repos');
  });
});

describe('renderAchievements', async () => {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));

  it('renders dark and light SVGs with reduced-motion support and live labels', async () => {
    const ghData = {
      isSample: false,
      stats: { commits: 3434, repos: 7, stars: 1 },
      contributions: {
        total: 3446,
        streaks: { longest: { length: 124 }, current: { length: 12 } },
      },
      languages: [
        { name: 'Python', percent: 45 },
        { name: 'TypeScript', percent: 35 },
      ],
    };

    for (const mode of ['dark', 'light']) {
      const svg = await renderAchievements(config, mode, ghData);
      assert.match(svg, /^<svg /);
      assert.match(svg, /Commit Expert/);
      assert.match(svg, /Streak Master/);
      assert.match(svg, /Pull Shark/);
      assert.match(svg, /Quickdraw/);
      assert.match(svg, /prefers-reduced-motion: reduce/);
      assert.match(svg, /Live ranks and GitHub credentials/);
    }
  });
});
