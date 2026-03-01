import process from "node:process";

interface GitHubResult {
  source: "github";
  name: string;
  full_name: string;
  description: string;
  stars: number;
  forks: number;
  open_issues: number;
  language: string;
  license: string | null;
  last_push: string;
  created_at: string;
  url: string;
  homepage: string | null;
}

interface NpmResult {
  source: "npm";
  name: string;
  version: string;
  description: string;
  weekly_downloads: number;
  license: string;
  homepage: string | null;
  repository: string | null;
}

interface PyPIResult {
  source: "pypi";
  name: string;
  version: string;
  summary: string;
  license: string;
  requires_python: string | null;
  homepage: string | null;
  project_url: string;
}

interface HuggingFaceResult {
  source: "huggingface";
  model_id: string;
  pipeline_tag: string | null;
  downloads: number;
  likes: number;
  last_modified: string;
  tags: string[];
}

type SearchResult = GitHubResult | NpmResult | PyPIResult | HuggingFaceResult;

async function searchGitHub(query: string): Promise<GitHubResult[]> {
  try {
    const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&sort=stars&per_page=3`;
    const headers: Record<string, string> = { "Accept": "application/vnd.github.v3+json", "User-Agent": "knowledge-explorer" };
    if (process.env.GITHUB_TOKEN) headers["Authorization"] = `token ${process.env.GITHUB_TOKEN}`;
    const res = await fetch(url, { headers });
    if (!res.ok) return [];
    const data = await res.json() as { items: Array<Record<string, unknown>> };
    return (data.items || []).slice(0, 3).map((r: Record<string, unknown>) => ({
      source: "github" as const,
      name: r.name as string,
      full_name: r.full_name as string,
      description: (r.description as string) || "",
      stars: r.stargazers_count as number,
      forks: r.forks_count as number,
      open_issues: r.open_issues_count as number,
      language: (r.language as string) || "Unknown",
      license: (r.license as Record<string, unknown>)?.spdx_id as string || null,
      last_push: r.pushed_at as string,
      created_at: r.created_at as string,
      url: r.html_url as string,
      homepage: (r.homepage as string) || null,
    }));
  } catch { return []; }
}

async function searchNpm(query: string): Promise<NpmResult[]> {
  try {
    const res = await fetch(`https://registry.npmjs.org/${encodeURIComponent(query)}`);
    if (!res.ok) return [];
    const data = await res.json() as Record<string, unknown>;
    const latest = (data["dist-tags"] as Record<string, string>)?.latest;
    const versionInfo = latest ? (data.versions as Record<string, Record<string, unknown>>)?.[latest] : null;
    let weeklyDownloads = 0;
    try {
      const dlRes = await fetch(`https://api.npmjs.org/downloads/point/last-week/${encodeURIComponent(query)}`);
      if (dlRes.ok) {
        const dlData = await dlRes.json() as { downloads: number };
        weeklyDownloads = dlData.downloads || 0;
      }
    } catch { /* ignore */ }
    return [{
      source: "npm" as const,
      name: data.name as string,
      version: latest || "unknown",
      description: (data.description as string) || "",
      weekly_downloads: weeklyDownloads,
      license: (versionInfo?.license as string) || (data.license as string) || "Unknown",
      homepage: (data.homepage as string) || null,
      repository: typeof data.repository === "string" ? data.repository :
        (data.repository as Record<string, unknown>)?.url as string || null,
    }];
  } catch { return []; }
}

async function searchPyPI(query: string): Promise<PyPIResult[]> {
  try {
    const res = await fetch(`https://pypi.org/pypi/${encodeURIComponent(query)}/json`);
    if (!res.ok) return [];
    const data = await res.json() as { info: Record<string, unknown> };
    const info = data.info;
    return [{
      source: "pypi" as const,
      name: info.name as string,
      version: info.version as string,
      summary: (info.summary as string) || "",
      license: (info.license as string) || "Unknown",
      requires_python: (info.requires_python as string) || null,
      homepage: (info.home_page as string) || (info.project_url as string) || null,
      project_url: `https://pypi.org/project/${info.name}/`,
    }];
  } catch { return []; }
}

async function searchHuggingFace(query: string): Promise<HuggingFaceResult[]> {
  try {
    const url = `https://huggingface.co/api/models?search=${encodeURIComponent(query)}&sort=downloads&direction=-1&limit=3`;
    const res = await fetch(url);
    if (!res.ok) return [];
    const data = await res.json() as Array<Record<string, unknown>>;
    return data.slice(0, 3).map((m: Record<string, unknown>) => ({
      source: "huggingface" as const,
      model_id: m.modelId as string || m.id as string,
      pipeline_tag: (m.pipeline_tag as string) || null,
      downloads: (m.downloads as number) || 0,
      likes: (m.likes as number) || 0,
      last_modified: (m.lastModified as string) || "",
      tags: ((m.tags as string[]) || []).slice(0, 10),
    }));
  } catch { return []; }
}

// CLI
const [query, ...flags] = process.argv.slice(2);
if (!query) {
  console.error("Usage: search.ts <query> [--type project|model|package]");
  process.exit(1);
}

const typeFlag = flags.indexOf("--type");
const searchType = typeFlag >= 0 ? flags[typeFlag + 1] : "all";

const results: SearchResult[] = [];

if (searchType === "all" || searchType === "project") {
  const [gh, npm, pypi] = await Promise.all([
    searchGitHub(query),
    searchNpm(query),
    searchPyPI(query),
  ]);
  results.push(...gh, ...npm, ...pypi);
}
if (searchType === "all" || searchType === "model") {
  const hf = await searchHuggingFace(query);
  results.push(...hf);
}
if (searchType === "package") {
  const [npm, pypi] = await Promise.all([
    searchNpm(query),
    searchPyPI(query),
  ]);
  results.push(...npm, ...pypi);
}

console.log(JSON.stringify({ query, type: searchType, count: results.length, results }, null, 2));
