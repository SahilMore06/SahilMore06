import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(ROOT, 'profile', 'config.json');

describe('profile/config.json', async () => {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));

  it('defines required identity and avatar asset', async () => {
    assert.ok(config.username && typeof config.username === 'string');
    assert.ok(config.displayName && typeof config.displayName === 'string');
    assert.ok(config.fullName && typeof config.fullName === 'string');
    assert.match(config.website || '', /^https:\/\//);
    assert.ok(config.avatar?.path);
    await assert.doesNotReject(() => fs.access(path.join(ROOT, config.avatar.path)));
  });

  it('includes valid hex palettes for dark and light themes', () => {
    const hexRe = /^#[0-9a-fA-F]{6}$/;
    for (const mode of ['dark', 'light']) {
      const theme = config.themes?.[mode];
      assert.ok(theme, `missing ${mode} theme`);
      for (const key of ['bg', 'bgDeep', 'border', 'text', 'muted', 'accent']) {
        assert.match(theme[key], hexRe, `${mode}.${key} should be a 6-digit hex color`);
      }
      assert.equal(theme.squares.length, 5, `${mode}.squares should have 5 shades`);
      assert.equal(theme.portrait.length, 8, `${mode}.portrait should have 8 shades`);
    }
  });

  it('lists four featured projects and four profile links with valid URLs', () => {
    assert.equal(config.projects.length, 4);
    for (const project of config.projects) {
      assert.ok(project.name);
      assert.match(project.url, /^https:\/\//);
    }

    assert.equal(config.links.length, 4);
    for (const link of config.links) {
      assert.ok(link.label);
      assert.match(link.url, /^(https:\/\/|mailto:)/);
    }

    assert.equal(config.achievements.length, 4);
    for (const badge of config.achievements) {
      assert.ok(badge.title);
      assert.ok(badge.detail);
      assert.ok(badge.rank);
      assert.ok(badge.icon);
    }
  });
});
