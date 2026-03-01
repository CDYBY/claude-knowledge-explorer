import process from "node:process";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

function runScript(script: string, args: string[]): string {
  const cmd = `bun "${join(__dirname, script)}" ${args.map(a => `"${a.replace(/"/g, '\\"')}"`).join(" ")}`;
  try {
    return execSync(cmd, { encoding: "utf-8", cwd: __dirname }).trim();
  } catch (e: unknown) {
    const err = e as { stderr?: string };
    return JSON.stringify({ error: err.stderr || "Script execution failed" });
  }
}

function parseJSON(str: string): Record<string, unknown> {
  try { return JSON.parse(str); }
  catch { return { error: "Failed to parse JSON", raw: str }; }
}

const args = process.argv.slice(2);

// Handle --list
if (args.includes("--list")) {
  const result = runScript("cache.ts", ["list"]);
  const data = parseJSON(result);
  if (data.count === 0) {
    console.log("知识库为空。使用 main.ts <topic> 来查询并缓存知识。");
  } else {
    console.log(`知识库中有 ${data.count} 个主题:\n`);
    const entries = data.entries as Array<{ topic: string; created_at: string; expired: boolean }>;
    for (const e of entries) {
      const status = e.expired ? "⏰ 已过期" : "✅ 有效";
      console.log(`  • ${e.topic} (${e.created_at}) ${status}`);
    }
  }
  process.exit(0);
}

// Handle --search
const searchIdx = args.indexOf("--search");
if (searchIdx >= 0) {
  const query = args[searchIdx + 1];
  if (!query) { console.error("Usage: main.ts --search <query>"); process.exit(1); }
  const result = runScript("cache.ts", ["search", query]);
  const data = parseJSON(result);
  if (data.count === 0) {
    console.log(`未找到包含"${query}"的缓存条目。`);
  } else {
    console.log(`找到 ${data.count} 个匹配:\n`);
    const results = data.results as Array<{ topic: string; created_at: string }>;
    for (const r of results) {
      console.log(`  • ${r.topic} (${r.created_at})`);
    }
  }
  process.exit(0);
}

// Handle topic query (single or batch)
if (args.length === 0) {
  console.error("Usage:");
  console.error('  main.ts "topic"              # Single query');
  console.error('  main.ts "topic1,topic2"       # Batch query');
  console.error("  main.ts --list                # List knowledge base");
  console.error('  main.ts --search "keyword"    # Search knowledge base');
  process.exit(1);
}

const topics = args[0].split(",").map(t => t.trim()).filter(Boolean);

for (const topic of topics) {
  if (topics.length > 1) {
    console.log(`\n${"=".repeat(60)}`);
    console.log(`  Processing: ${topic}`);
    console.log(`${"=".repeat(60)}\n`);
  }

  // Step 1: Check cache
  const cacheResult = parseJSON(runScript("cache.ts", ["read", topic]));

  if (cacheResult.status === "hit") {
    console.log(`[Cache HIT] 从本地知识库加载 "${topic}"\n`);
    const data = cacheResult.data as Record<string, unknown>;
    const formatInput = JSON.stringify({
      ...data,
      cached_at: cacheResult.created_at,
      expiry_note: `${(cacheResult as Record<string, unknown>).expiry_days || 7}天后过期`,
    });
    const formatted = runScript("format.ts", [formatInput]);
    console.log(formatted);
    continue;
  }

  // Step 2: Search APIs
  console.log(`[Searching] 正在从多个数据源查询 "${topic}"...\n`);
  const searchResult = parseJSON(runScript("search.ts", [topic]));

  // Output search results as JSON for Claude to consume
  console.log(JSON.stringify({
    action: "needs_claude_analysis",
    topic,
    api_data: searchResult,
    cache_status: cacheResult.status,
    instructions: "Claude should now: 1) Use its own knowledge + WebSearch to fill the 7-dimension template, 2) Incorporate the api_data above into the ecosystem section, 3) Call format.ts with the complete JSON, 4) Call cache.ts write to save the result."
  }, null, 2));
}
