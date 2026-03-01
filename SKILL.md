---
name: baoyu-knowledge-explorer
description: Use when user asks "what is X", "explain X", "科普X", "什么是X", wants to understand a new concept, technology, company, project, model, or tool, or uses /explain command. Also use for knowledge base operations like listing or searching cached knowledge.
---

# Knowledge Explorer (知识扫盲)

AI 时代的知识扫盲工具。对任何新概念、技术、公司、项目、模型或工具进行全面解析。

## Script Directory

**Important**: All scripts are located in the `scripts/` subdirectory of this skill.

**Agent Execution Instructions**:
1. Determine this SKILL.md file's directory path as `SKILL_DIR`
2. Script path = `${SKILL_DIR}/scripts/<script-name>.ts`
3. Replace all `${SKILL_DIR}` in this document with the actual path

**Script Reference**:
| Script | Purpose |
|--------|---------|
| `scripts/main.ts` | Entry orchestrator: single/batch queries, list/search knowledge base |
| `scripts/search.ts` | Multi-source API queries (GitHub, npm, PyPI, HuggingFace) |
| `scripts/cache.ts` | Local knowledge cache (read/write/list/search/clean) |
| `scripts/format.ts` | Terminal beautification with colored output |

## Execution Flow

For every knowledge query, follow this exact sequence:

### Step 1: Check Cache

```bash
npx -y bun ${SKILL_DIR}/scripts/cache.ts read "<topic>"
```

- If `status: "hit"` → skip to Step 4 with cached data
- If `status: "miss"` or `"expired"` → continue to Step 2

### Step 2: Gather Information (Parallel)

Run these in parallel:

**A. API Data:**
```bash
npx -y bun ${SKILL_DIR}/scripts/search.ts "<topic>"
```

**B. Claude's Own Knowledge:** Use your training data to explain the topic.

**C. WebSearch:** Search for latest info (funding, releases, news).

### Step 3: Organize into 7 Dimensions

Using all gathered information, compose a JSON object with these fields. **Skip irrelevant dimensions** (e.g., no `business` for pure tech concepts like "Transformer"):

```json
{
  "topic": "主题名称",
  "definition": "一句话定义（中英混合，术语保留英文）",
  "origin": "前世今生：创始人/团队、诞生时间、发展时间线（用 bullet points）",
  "business": "商业模式：盈利方式、融资情况、竞争对手",
  "principles": "核心原理：技术原理或核心机制",
  "value": "作用与价值：解决什么问题、目标用户、核心优势",
  "quickstart": "如何使用：最快上手的 3-5 步",
  "examples": "实际案例：2-3 个真实使用场景",
  "ecosystem": [
    {"key": "GitHub Stars", "value": "12.5k"},
    {"key": "npm 周下载", "value": "45,230"}
  ],
  "links": [
    {"label": "官网", "url": "https://..."},
    {"label": "GitHub", "url": "https://..."}
  ]
}
```

**Language rules:**
- English terms (Transformer, RAG, API) keep English
- Explanations in Chinese
- Mixed naturally: "使用 Retrieval-Augmented Generation (RAG) 技术来增强 LLM 的回答质量"

### Step 4: Format and Display

```bash
npx -y bun ${SKILL_DIR}/scripts/format.ts '<json_data>'
```

Display the formatted output to the user.

### Step 5: Cache Result

```bash
npx -y bun ${SKILL_DIR}/scripts/cache.ts write "<topic>" '<json_data>'
```

## Knowledge Base Operations

| Command | Script |
|---------|--------|
| List all cached topics | `npx -y bun ${SKILL_DIR}/scripts/main.ts --list` |
| Search knowledge base | `npx -y bun ${SKILL_DIR}/scripts/main.ts --search "<keyword>"` |
| Clean expired entries | `npx -y bun ${SKILL_DIR}/scripts/cache.ts clean` |

## Batch Queries

For batch queries (e.g., `/explain RAG, LangChain, LlamaIndex`), process each topic sequentially through the full flow above. Display results one by one.

## Trigger Examples

| Input | Action |
|-------|--------|
| `/explain Cursor` | Single topic exploration |
| `什么是 RAG` | Natural language trigger |
| `给我科普一下 LangChain` | Natural language trigger |
| `/explain RAG, LangChain` | Batch query |
| `/explain --list` | List knowledge base |
| `/explain --search 编辑器` | Search knowledge base |
