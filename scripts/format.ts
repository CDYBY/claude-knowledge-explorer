import chalk from "chalk";
import process from "node:process";

interface KnowledgeData {
  topic: string;
  definition: string;
  origin?: string;
  business?: string;
  principles?: string;
  value?: string;
  quickstart?: string;
  examples?: string;
  ecosystem?: Array<{ key: string; value: string }>;
  links?: Array<{ label: string; url: string }>;
  cached_at?: string;
  expiry_note?: string;
}

function line(char: string = "═", length: number = 60): string {
  return char.repeat(length);
}

function box(title: string, width: number = 60): string {
  const pad = Math.max(0, width - title.length - 4);
  const left = Math.floor(pad / 2);
  const right = pad - left;
  return [
    chalk.cyan(line("═", width)),
    chalk.cyan("║") + " ".repeat(left) + chalk.bold.white(title) + " ".repeat(right) + chalk.cyan("║"),
    chalk.cyan(line("═", width)),
  ].join("\n");
}

function section(emoji: string, title: string, content: string): string {
  if (!content || content.trim() === "") return "";
  return [
    "",
    chalk.bold.yellow(`${emoji} ${title}`),
    chalk.gray("─".repeat(40)),
    content,
  ].join("\n");
}

function table(rows: Array<{ key: string; value: string }>): string {
  if (!rows || rows.length === 0) return "";
  const maxKey = Math.max(...rows.map(r => r.key.length), 10);
  const lines: string[] = [];
  lines.push(chalk.gray("┌" + "─".repeat(maxKey + 2) + "┬" + "─".repeat(30) + "┐"));
  for (const row of rows) {
    const key = row.key.padEnd(maxKey);
    lines.push(chalk.gray("│ ") + chalk.cyan(key) + chalk.gray(" │ ") + chalk.white(row.value.padEnd(28)) + chalk.gray(" │"));
  }
  lines.push(chalk.gray("└" + "─".repeat(maxKey + 2) + "┴" + "─".repeat(30) + "┘"));
  return lines.join("\n");
}

function format(data: KnowledgeData): string {
  const parts: string[] = [];

  parts.push(box(`🔍 Knowledge Explorer: ${data.topic}`));

  parts.push(section("📌", "一句话定义 (Definition)", chalk.italic(`  > ${data.definition}`)));

  if (data.origin) parts.push(section("📜", "前世今生 (Origin & History)", data.origin));
  if (data.business) parts.push(section("💰", "商业模式 (Business Model)", data.business));
  if (data.principles) parts.push(section("⚙️", "核心原理 (How It Works)", data.principles));
  if (data.value) parts.push(section("🎯", "作用与价值 (What It's For)", data.value));
  if (data.quickstart) parts.push(section("🚀", "如何使用 (Quick Start)", data.quickstart));
  if (data.examples) parts.push(section("💡", "实际案例 (Real-World Examples)", data.examples));

  if (data.ecosystem && data.ecosystem.length > 0) {
    parts.push(section("📊", "生态数据 (Ecosystem Data)", table(data.ecosystem)));
  }

  if (data.links && data.links.length > 0) {
    const linkText = data.links.map(l => `  • ${l.label}: ${chalk.underline.blue(l.url)}`).join("\n");
    parts.push(section("🔗", "延伸阅读 (Further Reading)", linkText));
  }

  parts.push("");
  parts.push(chalk.cyan(line("═", 60)));
  if (data.cached_at) {
    parts.push(chalk.gray(`  缓存时间: ${data.cached_at}${data.expiry_note ? " | " + data.expiry_note : ""}`));
  }
  parts.push(chalk.cyan(line("═", 60)));

  return parts.filter(Boolean).join("\n");
}

// CLI: read JSON from stdin or first arg
let input: string;
if (process.argv[2]) {
  input = process.argv[2];
} else {
  // Read from stdin
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) {
    chunks.push(chunk as Buffer);
  }
  input = Buffer.concat(chunks).toString("utf-8");
}

try {
  const data: KnowledgeData = JSON.parse(input);
  console.log(format(data));
} catch (e) {
  console.error("Error: Invalid JSON input");
  console.error(e);
  process.exit(1);
}
