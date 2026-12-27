import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { GRAPHQL_QUERY, computeStreaks, normalizeGitHubData } from './fetch.mjs';

describe('computeStreaks', () => {
  it('computes longest and current streaks across contribution days', () => {
    const days = [
      { date: '2026-12-20', count: 2, weekday: 0 },
      { date: '2026-12-21', count: 5, weekday: 1 },
      { date: '2026-12-22', count: 1, weekday: 2 },
      { date: '2026-12-23', count: 0, weekday: 3 },
      { date: '2026-12-24', count: 3, weekday: 4 },
      { date: '2026-12-25', count: 4, weekday: 5 },
      { date: '2026-12-26', count: 0, weekday: 6 },
    ];

    const streaks = computeStreaks(days);
    assert.equal(streaks.longest.length, 3);
    assert.equal(streaks.longest.start, '2026-12-20');
    assert.equal(streaks.longest.end, '2026-12-22');
    assert.deepEqual(streaks.longest.dates, ['2026-12-20', '2026-12-21', '2026-12-22']);

    // Allows today (last day) to be 0 if yesterday was active
    assert.equal(streaks.current.length, 2);
    assert.equal(streaks.current.start, '2026-12-24');
    assert.equal(streaks.current.end, '2026-12-25');
  });

  it('handles empty contribution history', () => {
    const streaks = computeStreaks([]);
    assert.equal(streaks.longest.length, 0);
    assert.equal(streaks.current.length, 0);
    assert.equal(streaks.longest.start, null);
    assert.equal(streaks.current.end, null);
  });
});

describe('normalizeGitHubData', () => {
  it('aggregates stats, languages, and streaks from GraphQL payload', () => {
    const payload = {
      data: {
        user: {
          login: 'SahilMore06',
          followers: { totalCount: 7 },
          repositories: {
            totalCount: 2,
            nodes: [
              {
                name: 'Fluxora',
                stargazerCount: 3,
                forkCount: 1,
                languages: {
                  edges: [
                    { size: 600, node: { name: 'Python', color: '#3572A5' } },
                    { size: 200, node: { name: 'TypeScript', color: '#3178C6' } },
                  ],
                },
              },
              {
                name: 'AURA',
                stargazerCount: 2,
                forkCount: 0,
                languages: {
                  edges: [
                    { size: 200, node: { name: 'TypeScript', color: '#3178C6' } },
                  ],
                },
              },
            ],
          },
          contributionsCollection: {
            totalCommitContributions: 100,
            restrictedContributionsCount: 25,
            totalPullRequestContributions: 4,
            totalIssueContributions: 2,
            contributionCalendar: {
              totalContributions: 131,
              weeks: [
                {
                  contributionDays: [
                    { date: '2026-12-26', contributionCount: 3, weekday: 6 },
                    { date: '2026-12-27', contributionCount: 2, weekday: 0 },
                  ],
                },
              ],
            },
          },
        },
      },
    };

    const result = normalizeGitHubData(payload);
    assert.equal(result.username, 'SahilMore06');
    assert.deepEqual(result.stats, {
      commits: 125,
      pullRequests: 4,
      issues: 2,
      stars: 5,
      repos: 2,
      followers: 7,
    });
    assert.equal(result.contributions.total, 131);
    assert.equal(result.contributions.streaks.current.length, 2);
    assert.equal(result.languages[0].name, 'Python');
    assert.equal(result.languages[0].percent, 60);
    assert.equal(result.languages[1].name, 'TypeScript');
    assert.equal(result.languages[1].percent, 40);
  });

  it('throws when payload is missing user data', () => {
    assert.throws(() => normalizeGitHubData({ data: {} }), /did not include user data/);
  });

  it('exports a valid GraphQL query string', () => {
    assert.match(GRAPHQL_QUERY, /contributionsCollection/);
    assert.match(GRAPHQL_QUERY, /contributionCalendar/);
  });
});
