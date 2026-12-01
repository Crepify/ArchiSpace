import { NextResponse } from "next/server";

export const revalidate = 900; // Cache GitHub pulse for 15 minutes

export type GithubPulseResponse = {
  username: string;
  profileUrl: string;
  publicRepos: number;
  followers: number;
  latestRepo: {
    name: string;
    url: string;
    pushedAt: string;
    language: string | null;
    description: string | null;
  } | null;
  recentRepos: Array<{
    name: string;
    url: string;
    pushedAt: string;
    language: string | null;
  }>;
  topLanguages: string[];
  live: boolean;
};

const FALLBACK_PULSE: GithubPulseResponse = {
  username: "Crepify",
  profileUrl: "https://github.com/Crepify",
  publicRepos: 12,
  followers: 0,
  latestRepo: {
    name: "prostate-mil-project",
    url: "https://github.com/Crepify/prostate-mil-project",
    pushedAt: "2026-10-31T06:42:25Z",
    language: null,
    description: null,
  },
  recentRepos: [
    { name: "prostate-mil-project", url: "https://github.com/Crepify/prostate-mil-project", pushedAt: "2026-10-31T06:42:25Z", language: null },
    { name: "ArchiSpace", url: "https://github.com/Crepify/ArchiSpace", pushedAt: "2026-10-31T05:10:24Z", language: "JavaScript" },
    { name: "metrik", url: "https://github.com/Crepify/metrik", pushedAt: "2026-10-22T07:02:13Z", language: "HTML" },
    { name: "civiceye", url: "https://github.com/Crepify/civiceye", pushedAt: "2026-10-12T16:02:34Z", language: "TypeScript" },
  ],
  topLanguages: ["TypeScript", "JavaScript", "HTML"],
  live: false,
};

export async function GET() {
  try {
    const headers: HeadersInit = {
      Accept: "application/vnd.github+json",
      "User-Agent": "ArchiSpace-Portfolio",
    };

    const [userRes, reposRes] = await Promise.all([
      fetch("https://api.github.com/users/Crepify", { headers, next: { revalidate: 900 } }),
      fetch("https://api.github.com/users/Crepify/repos?sort=pushed&per_page=8", {
        headers,
        next: { revalidate: 900 },
      }),
    ]);

    if (!userRes.ok || !reposRes.ok) {
      return NextResponse.json(FALLBACK_PULSE);
    }

    const user = await userRes.json();
    const repos = await reposRes.json();

    if (!Array.isArray(repos) || repos.length === 0) {
      return NextResponse.json(FALLBACK_PULSE);
    }

    const langs = Array.from(
      new Set(repos.map((r: { language?: string | null }) => r.language).filter(Boolean) as string[]),
    ).slice(0, 5);

    const top = repos[0];
    const payload: GithubPulseResponse = {
      username: user.login || "Crepify",
      profileUrl: user.html_url || "https://github.com/Crepify",
      publicRepos: Number(user.public_repos ?? repos.length),
      followers: Number(user.followers ?? 0),
      latestRepo: {
        name: top.name,
        url: top.html_url,
        pushedAt: top.pushed_at,
        language: top.language || null,
        description: top.description || null,
      },
      recentRepos: repos.slice(0, 4).map((r: { name: string; html_url: string; pushed_at: string; language?: string | null }) => ({
        name: r.name,
        url: r.html_url,
        pushedAt: r.pushed_at,
        language: r.language || null,
      })),
      topLanguages: langs.length ? langs : FALLBACK_PULSE.topLanguages,
      live: true,
    };

    return NextResponse.json(payload);
  } catch {
    return NextResponse.json(FALLBACK_PULSE);
  }
}
