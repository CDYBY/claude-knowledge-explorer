# Claude Knowledge Explorer

AI 时代的知识扫盲工具 —— 一个 Claude Code Skill，帮你快速了解任何新概念、技术、公司、项目、模型或工具。

## 功能特点

- **7 维度全面解析**：一句话定义、前世今生、商业模式、核心原理、作用与价值、快速上手、实际案例
- **多源数据聚合**：自动查询 GitHub、npm、PyPI、HuggingFace 等公开 API 获取生态数据
- **混合知识来源**：Claude 自身知识 + 实时联网搜索，确保信息全面且新鲜
- **本地知识库缓存**：查询结果自动缓存 7 天，支持搜索和回顾
- **终端美化输出**：彩色表格、分割线、结构化展示
- **批量查询**：一次查多个概念
- **中英混合输出**：英文术语保留原文，解释用中文

## 安装

### 前置要求

- [Claude Code](https://docs.anthropic.com/en/docs/claude-code) (Anthropic 官方 CLI)
- [Node.js](https://nodejs.org/) >= 18

### 一键安装

```bash
# 1. 克隆仓库到 Claude Code skills 目录
git clone https://github.com/CDYBY/claude-knowledge-explorer.git ~/.claude/skills/baoyu-knowledge-explorer

# 2. 安装依赖
cd ~/.claude/skills/baoyu-knowledge-explorer/scripts && npx -y bun install

# 3. 重启 Claude Code
```

### 手动安装

如果你已经有 `~/.claude/skills/` 目录下的其他文件，可以手动复制：

```bash
# 1. 下载
git clone https://github.com/CDYBY/claude-knowledge-explorer.git /tmp/claude-knowledge-explorer

# 2. 复制到 skills 目录
cp -r /tmp/claude-knowledge-explorer ~/.claude/skills/baoyu-knowledge-explorer

# 3. 安装依赖
cd ~/.claude/skills/baoyu-knowledge-explorer/scripts && npx -y bun install

# 4. 清理
rm -rf /tmp/claude-knowledge-explorer

# 5. 重启 Claude Code
```

## 使用方法

### 命令触发

```
/explain Cursor
/explain RAG, LangChain, LlamaIndex
```

### 自然语言触发

```
什么是 RAG
给我科普一下 Cursor
explain LangChain
```

### 知识库操作

```
/explain --list              # 查看所有已缓存的知识
/explain --search 编辑器      # 搜索知识库
```

## 输出示例

```
══════════════════════════════════════════════════════════════
║          🔍 Knowledge Explorer: LangChain               ║
══════════════════════════════════════════════════════════════

📌 一句话定义 (Definition)
────────────────────────────────────
  > LangChain 是一个用于构建 LLM 应用的开源框架

📜 前世今生 (Origin & History)
────────────────────────────────────
  • 创始人: Harrison Chase
  • 诞生: 2022年10月
  • 现状: LangChain Inc. 获得多轮融资

💰 商业模式 (Business Model)
────────────────────────────────────
  开源 + LangSmith 商业 SaaS 平台

📊 生态数据 (Ecosystem Data)
────────────────────────────────────
┌──────────────┬──────────────────────────────┐
│ GitHub Stars │ 98k+                         │
│ PyPI 周下载  │ 2M+                          │
│ npm 周下载   │ 150k+                        │
└──────────────┴──────────────────────────────┘

🔗 延伸阅读 (Further Reading)
────────────────────────────────────
  • 官网: https://langchain.com
  • GitHub: https://github.com/langchain-ai/langchain

══════════════════════════════════════════════════════════════
  缓存时间: 2026-03-01 | 7天后自动刷新
══════════════════════════════════════════════════════════════
```

## 项目结构

```
baoyu-knowledge-explorer/
  SKILL.md              # Claude Code skill 定义文件
  scripts/
    main.ts             # 入口编排器
    search.ts           # 多源 API 查询 (GitHub/npm/PyPI/HuggingFace)
    cache.ts            # 本地知识库缓存
    format.ts           # 终端美化输出
    package.json        # 依赖配置 (仅 chalk)
```

## 数据源

| 数据源 | 获取信息 | 认证要求 |
|--------|----------|----------|
| GitHub API | Stars, Forks, License, 最近更新 | 无需（60次/小时） |
| npm Registry | 版本, 周下载量, 依赖 | 无需 |
| PyPI API | 版本, Python 要求, 许可证 | 无需 |
| HuggingFace API | 下载量, Likes, Pipeline 类型 | 无需 |

## License

MIT
