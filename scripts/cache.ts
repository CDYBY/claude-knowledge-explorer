import { readdir, readFile, writeFile, mkdir, unlink } from "node:fs/promises";
import { join } from "node:path";
import { homedir } from "node:os";
import process from "node:process";

const CACHE_DIR = join(homedir(), ".claude", "knowledge-cache");
const DEFAULT_EXPIRY_DAYS = 7;

interface CacheEntry {
  topic: string;
  data: Record<string, unknown>;
  created_at: string;
  expiry_days: number;
}

function topicToFilename(topic: string): string {
  return topic.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, "-").replace(/^-|-$/g, "") + ".json";
}

async function ensureDir(): Promise<void> {
  await mkdir(CACHE_DIR, { recursive: true });
}

function isExpired(entry: CacheEntry): boolean {
  const created = new Date(entry.created_at).getTime();
  const now = Date.now();
  const expiryMs = (entry.expiry_days || DEFAULT_EXPIRY_DAYS) * 24 * 60 * 60 * 1000;
  return now - created > expiryMs;
}

async function read(topic: string): Promise<void> {
  await ensureDir();
  const file = join(CACHE_DIR, topicToFilename(topic));
  try {
    const raw = await readFile(file, "utf-8");
    const entry: CacheEntry = JSON.parse(raw);
    if (isExpired(entry)) {
      console.log(JSON.stringify({ status: "expired", topic: entry.topic, created_at: entry.created_at }));
    } else {
      console.log(JSON.stringify({ status: "hit", ...entry }));
    }
  } catch {
    console.log(JSON.stringify({ status: "miss", topic }));
  }
}

async function write(topic: string, dataStr: string, expiryDays?: number): Promise<void> {
  await ensureDir();
  const entry: CacheEntry = {
    topic,
    data: JSON.parse(dataStr),
    created_at: new Date().toISOString(),
    expiry_days: expiryDays || DEFAULT_EXPIRY_DAYS,
  };
  const file = join(CACHE_DIR, topicToFilename(topic));
  await writeFile(file, JSON.stringify(entry, null, 2), "utf-8");
  console.log(JSON.stringify({ status: "written", topic, file }));
}

async function list(): Promise<void> {
  await ensureDir();
  const files = (await readdir(CACHE_DIR)).filter(f => f.endsWith(".json"));
  const entries: Array<{ topic: string; created_at: string; expired: boolean }> = [];
  for (const f of files) {
    try {
      const raw = await readFile(join(CACHE_DIR, f), "utf-8");
      const entry: CacheEntry = JSON.parse(raw);
      entries.push({ topic: entry.topic, created_at: entry.created_at, expired: isExpired(entry) });
    } catch { /* skip corrupt files */ }
  }
  console.log(JSON.stringify({ status: "ok", count: entries.length, entries }));
}

async function search(query: string): Promise<void> {
  await ensureDir();
  const files = (await readdir(CACHE_DIR)).filter(f => f.endsWith(".json"));
  const results: CacheEntry[] = [];
  const q = query.toLowerCase();
  for (const f of files) {
    try {
      const raw = await readFile(join(CACHE_DIR, f), "utf-8");
      const entry: CacheEntry = JSON.parse(raw);
      const content = JSON.stringify(entry.data).toLowerCase();
      if (entry.topic.toLowerCase().includes(q) || content.includes(q)) {
        results.push(entry);
      }
    } catch { /* skip */ }
  }
  console.log(JSON.stringify({ status: "ok", count: results.length, results }));
}

async function clean(): Promise<void> {
  await ensureDir();
  const files = (await readdir(CACHE_DIR)).filter(f => f.endsWith(".json"));
  let removed = 0;
  for (const f of files) {
    try {
      const raw = await readFile(join(CACHE_DIR, f), "utf-8");
      const entry: CacheEntry = JSON.parse(raw);
      if (isExpired(entry)) {
        await unlink(join(CACHE_DIR, f));
        removed++;
      }
    } catch { /* skip */ }
  }
  console.log(JSON.stringify({ status: "ok", removed }));
}

// CLI
const [cmd, ...args] = process.argv.slice(2);
switch (cmd) {
  case "read": await read(args[0]); break;
  case "write": await write(args[0], args[1], args[2] ? parseInt(args[2]) : undefined); break;
  case "list": await list(); break;
  case "search": await search(args[0]); break;
  case "clean": await clean(); break;
  case "expire": {
    console.log(JSON.stringify({ status: "ok", message: `Use --expiry flag when writing. Default is ${DEFAULT_EXPIRY_DAYS} days.` }));
    break;
  }
  default:
    console.error("Usage: cache.ts <read|write|list|search|clean> [args]");
    process.exit(1);
}
