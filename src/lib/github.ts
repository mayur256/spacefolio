// Reads public repo stats from GitHub at build time. Any failure (no network,
// rate limit) just leaves the numbers out, so the build never breaks on it.
export type RepoStats = { stars: number; pushedAt: string | null };

const cache = new Map<string, Promise<RepoStats | null>>();

export function repoStats(
  owner: string,
  repo: string,
): Promise<RepoStats | null> {
  const key = `${owner}/${repo}`;
  if (!cache.has(key)) cache.set(key, fetchStats(owner, repo));
  return cache.get(key)!;
}

async function fetchStats(
  owner: string,
  repo: string,
): Promise<RepoStats | null> {
  const token = import.meta.env.GITHUB_API_TOKEN;
  try {
    const res = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "spacefolio-build",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      stargazers_count?: number;
      pushed_at?: string;
    };
    return {
      stars: data.stargazers_count ?? 0,
      pushedAt: data.pushed_at ?? null,
    };
  } catch {
    return null;
  }
}
