import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(ROOT, 'profile', 'config.json');
const DATA_DIR = path.join(ROOT, 'profile', 'data');
const OUTPUT_PATH = path.join(DATA_DIR, 'github.json');

export const GRAPHQL_QUERY = `
query($login: String!) {
  user(login: $login) {
    login
    name
    followers {
      totalCount
    }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
      totalCount
      nodes {
        name
        stargazerCount
        forkCount
        languages(first: 12, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
    contributionsCollection {
      totalCommitContributions
      restrictedContributionsCount
      totalPullRequestContributions
      totalIssueContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            weekday
          }
        }
      }
    }
  }
}
`;

/**
 * Compute longest streak and current streak from a chronological list of contribution days.
 */
export function computeStreaks(days) {
  let longestLen = 0;
  let longestStart = null;
  let longestEnd = null;
  let longestDates = [];

  let runLen = 0;
  let runStart = null;
  let runDates = [];

  for (const day of days) {
    if (day.count > 0) {
      if (runLen === 0) runStart = day.date;
      runLen += 1;
      runDates.push(day.date);
      if (runLen >= longestLen) {
        longestLen = runLen;
        longestStart = runStart;
        longestEnd = day.date;
        longestDates = [...runDates];
      }
    } else {
      runLen = 0;
      runStart = null;
      runDates = [];
    }
  }

  // Current streak: walk backwards from the last day (allow today to be 0 if yesterday was active)
  let currentLen = 0;
  let currentStart = null;
  let currentEnd = null;

  if (days.length > 0) {
    let idx = days.length - 1;
    if (days[idx].count === 0 && idx > 0 && days[idx - 1].count > 0) {
      idx -= 1;
    }
    while (idx >= 0 && days[idx].count > 0) {
      if (currentEnd === null) currentEnd = days[idx].date;
      currentStart = days[idx].date;
      currentLen += 1;
      idx -= 1;
    }
  }

  return {
    longest: {
      length: longestLen,
      start: longestStart,
      end: longestEnd,
      dates: longestDates,
    },
    current: {
      length: currentLen,
      start: currentStart,
      end: currentEnd,
    },
  };
}

/**
 * Normalize raw GitHub GraphQL response into profile/data/github.json format.
 */
export function normalizeGitHubData(payload) {
  const user = payload?.data?.user;
  if (!user) {
    throw new Error('GitHub GraphQL response did not include user data.');
  }

  const repos = user.repositories?.nodes ?? [];
  const totalStars = repos.reduce((sum, r) => sum + (r.stargazerCount ?? 0), 0);

  // Aggregate language bytes across owned non-fork public repositories
  const langMap = new Map();
  for (const repo of repos) {
    const edges = repo.languages?.edges ?? [];
    for (const edge of edges) {
      const name = edge?.node?.name;
      const size = edge?.size ?? 0;
      if (!name || size <= 0) continue;
      const prev = langMap.get(name);
      langMap.set(name, {
        name,
        color: edge?.node?.color ?? prev?.color ?? '#E1141A',
        size: (prev?.size ?? 0) + size,
      });
    }
  }

  const totalBytes = [...langMap.values()].reduce((s, l) => s + l.size, 0);
  const languages = [...langMap.values()]
    .sort((a, b) => b.size - a.size)
    .map((l) => ({
      name: l.name,
      color: l.color,
      size: l.size,
      percent: totalBytes > 0 ? Number(((l.size / totalBytes) * 100).toFixed(2)) : 0,
    }));

  const cc = user.contributionsCollection;
  const weeks = (cc?.contributionCalendar?.weeks ?? []).map((w) =>
    (w.contributionDays ?? []).map((d) => ({
      date: d.date,
      count: d.contributionCount ?? 0,
      weekday: d.weekday ?? 0,
    }))
  );
  const flatDays = weeks.flat();
  const streaks = computeStreaks(flatDays);

  const commits =
    (cc?.totalCommitContributions ?? 0) + (cc?.restrictedContributionsCount ?? 0);

  return {
    fetchedAt: new Date().toISOString(),
    username: user.login,
    stats: {
      commits,
      pullRequests: cc?.totalPullRequestContributions ?? 0,
      issues: cc?.totalIssueContributions ?? 0,
      stars: totalStars,
      repos: user.repositories?.totalCount ?? repos.length,
      followers: user.followers?.totalCount ?? 0,
    },
    contributions: {
      total: cc?.contributionCalendar?.totalContributions ?? 0,
      weeks,
      streaks,
    },
    languages,
  };
}

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const username = config.username;

  if (process.argv.includes('--print-query')) {
    process.stdout.write(GRAPHQL_QUERY.trim() + '\n');
    return;
  }

  let payload;
  if (process.argv.includes('--from-stdin')) {
    const raw = await readStdin();
    payload = JSON.parse(raw);
  } else {
    const token = process.env.GITHUB_TOKEN;
    if (!token) {
      console.log(
        'No GITHUB_TOKEN found; skipping GitHub API fetch. Cards will use existing data or sample data.'
      );
      return;
    }

    const res = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'User-Agent': `${username}-profile-cards`,
      },
      body: JSON.stringify({
        query: GRAPHQL_QUERY,
        variables: { login: username },
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`GitHub GraphQL error ${res.status}: ${body.slice(0, 300)}`);
    }

    payload = await res.json();
    if (payload.errors?.length) {
      throw new Error(`GitHub GraphQL errors: ${JSON.stringify(payload.errors)}`);
    }
  }

  const normalized = normalizeGitHubData(payload);
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(OUTPUT_PATH, JSON.stringify(normalized, null, 2) + '\n', 'utf8');
  console.log(
    `Saved GitHub data for ${normalized.username}: ${normalized.contributions.total} contributions, ${normalized.stats.commits} commits, ${normalized.languages.length} languages.`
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
