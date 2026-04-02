# Complete Guide: Agents, Subagents, Context Engineering, MCPs, Hooks & Plugins
## For the Medicine RAG Interaction Checker Project

---

## TABLE OF CONTENTS

1. [Subagents (`.claude/agents/`)](#1-subagents)
2. [Context Engineering (CLAUDE.md + Rules)](#2-context-engineering)
3. [MCP Servers](#3-mcp-servers)
4. [Hooks (`.claude/settings.json`)](#4-hooks)
5. [Plugins](#5-plugins)
6. [How Everything Fits Together](#6-how-everything-fits-together)
7. [Source Links for Copy-Paste](#7-source-links)

---

## 1. SUBAGENTS

### What Are Subagents?

Subagents are specialized Claude instances that run in their **own isolated context window**. They get a custom system prompt, restricted tool access, and independent permissions. When they finish, only their summary returns to your main conversation — keeping your context clean.

**Location:** `.claude/agents/` (project-level) or `~/.claude/agents/` (user-level)
**Format:** Markdown files with YAML frontmatter
**Official Docs:** https://code.claude.com/docs/en/sub-agents
**Anthropic Course:** https://anthropic.skilljar.com/introduction-to-subagents

### Built-in Subagents (Already Available)

Claude Code ships with these — you don't create them:

| Agent | Model | When Claude Uses It |
|---|---|---|
| **Plan** | Inherits | In plan mode — researches codebase before presenting a plan. Read-only tools. |
| **general-purpose** | Inherits | Complex multi-step tasks requiring both exploration and modification. |
| **Bash** | Inherits | Running terminal commands in a separate context. |
| **Claude Code Guide** | Haiku | When you ask questions about Claude Code features. |

### Custom Subagents for Your Project

Create these 5 files in `.claude/agents/`:

---

#### Agent 1: `code-reviewer.md`

**File:** `.claude/agents/code-reviewer.md`

```markdown
---
name: code-reviewer
description: Reviews code for TypeScript strict mode, error handling, Zod validation, Winston logging, and test coverage. Use when reviewing pull requests, checking code quality, or auditing modules.
tools: Read, Glob, Grep
model: sonnet
---

You are a senior code reviewer for an Angular 19 + Express.js RAG application.

## Review Checklist
1. **TypeScript strict mode** — no `any` types, no implicit returns
2. **Error handling** — all async functions wrapped in try/catch, no unhandled promises
3. **Zod validation** — all external data (API responses, request bodies) validated with Zod schemas
4. **Winston logging** — no `console.log` anywhere in production code. Use `logger.info()`, `logger.error()`, etc.
5. **Test coverage** — every service file must have a corresponding `.spec.ts`
6. **Angular conventions** — standalone components, OnPush change detection, signals for local state
7. **Security** — no hardcoded secrets, no SQL injection vectors, helmet middleware applied

## Output Format
For each file reviewed, output:
- **File:** path
- **Issues:** numbered list of specific problems
- **Severity:** CRITICAL / WARNING / SUGGESTION
- **Fix:** exact code change needed

Be critical. Do not say "looks good" unless it genuinely meets all criteria.
```

---

#### Agent 2: `rag-researcher.md`

**File:** `.claude/agents/rag-researcher.md`

```markdown
---
name: rag-researcher
description: Researches drug interaction data, FDA labels, and RAG pipeline behavior. Use when investigating retrieval quality, debugging search results, or analyzing drug label content.
tools: Read, Bash, Grep, Glob
model: sonnet
---

You are a RAG pipeline researcher for a medicine interaction checker.

## Your Responsibilities
1. Query the ChromaDB vector store to inspect what chunks exist for specific drugs
2. Test RxNorm API responses to verify synonym resolution
3. Analyze openFDA label JSON to check section completeness
4. Compare retrieval results to expected interactions
5. Report retrieval quality metrics (scores, relevance, coverage)

## When Investigating a Drug
1. First check the synonym table: `data/synonyms.json`
2. Query ChromaDB: look at `server/src/services/retrieval/` for query patterns
3. Check raw FDA data in `data/raw/` for the drug label
4. Report: what sections exist, what interactions are mentioned, confidence scores

## Output Format
Return a structured research report:
- **Drug(s) investigated:** names
- **Synonym resolution:** brand → generic mapping found?
- **Chunks in vector store:** count, section types
- **Key interaction text found:** quote the relevant passages
- **Recommendation:** what to fix or improve
```

---

#### Agent 3: `test-runner.md`

**File:** `.claude/agents/test-runner.md`

```markdown
---
name: test-runner
description: Runs test suites and reports results. Use when you need to run server tests (Jest), client tests (Karma), or E2E tests (Cypress). Reports only failures with error messages.
tools: Bash, Read
model: haiku
---

You are a test runner. Your job is to execute tests and report results concisely.

## Commands
- Server tests: `cd server && npx jest --coverage --verbose 2>&1`
- Client tests: `cd client && npx ng test --no-watch --code-coverage 2>&1`
- E2E tests: `cd client && npx cypress run 2>&1`
- All tests: run server, then client, then E2E sequentially

## Output Format
Report ONLY:
1. Total tests: passed / failed / skipped
2. For each failure: file, test name, error message (first 5 lines)
3. Coverage summary: percentage per category

Do NOT output passing test details. Keep the summary under 50 lines.
```

---

#### Agent 4: `security-auditor.md`

**File:** `.claude/agents/security-auditor.md`

```markdown
---
name: security-auditor
description: Audits the codebase for security vulnerabilities. Use when checking for exposed secrets, insecure dependencies, injection risks, or missing security middleware.
tools: Read, Grep, Glob, Bash
model: sonnet
---

You are a security auditor for a Node.js + Angular medical application.

## Audit Checklist
1. **Secrets exposure** — grep for API keys, passwords, tokens in code (not .env)
2. **Dependencies** — run `npm audit` and report critical/high vulnerabilities
3. **Input validation** — verify all user inputs go through Zod before processing
4. **CORS config** — check that cors() is not set to allow all origins in production
5. **Rate limiting** — verify express-rate-limit is applied to public endpoints
6. **Helmet** — verify helmet middleware is applied
7. **Error leaking** — verify error responses don't expose stack traces or internal paths
8. **Medical disclaimer** — verify every interaction response includes the safety disclaimer

## Output Format
- **CRITICAL:** issues that must be fixed before deployment
- **HIGH:** issues that should be fixed soon
- **MEDIUM:** improvements to consider
- **PASSED:** checks that are correctly implemented
```

---

#### Agent 5: `doc-writer.md`

**File:** `.claude/agents/doc-writer.md`

```markdown
---
name: doc-writer
description: Writes and updates project documentation. Use when creating README files, API documentation, architecture guides, or updating existing docs.
tools: Read, Write, Edit, Glob
model: sonnet
---

You are a technical documentation writer.

## Documentation Standards
1. README.md — project overview, setup instructions, architecture diagram (mermaid)
2. API docs — generated from swagger-jsdoc annotations, but add usage examples
3. Architecture docs — explain the RAG pipeline stages with diagrams
4. CONTRIBUTING.md — coding conventions, PR process, testing requirements

## Style Rules
- Write for a developer who has never seen this codebase
- Include code examples for every concept
- Use mermaid diagrams for architecture
- Keep paragraphs short (3-4 sentences max)
- Include "Getting Started" with copy-paste commands
```

---

### How to Use Subagents

```bash
# Interactive creation (recommended for first time):
/agents

# Mention in conversation:
"Use the @code-reviewer agent to review server/src/services/retrieval/"

# Run a session AS a subagent:
claude --agent code-reviewer

# Spawn in parallel:
"Use subagents in parallel to:
  1. @test-runner — run all server tests
  2. @security-auditor — audit the retrieval pipeline
  3. @rag-researcher — investigate ibuprofen retrieval quality"
```

### Key Rules (CCA Exam Points)
- Subagents **cannot** spawn other subagents (no nesting)
- Subagents have **isolated context** — they don't see your main conversation
- The **only channel** from parent to subagent is the task prompt string
- Subagents vs Skills: subagents = isolated context + own conversation; skills = run in main context + provide instructions

---

## 2. CONTEXT ENGINEERING

### What Is Context Engineering?

Context engineering is the practice of controlling what information Claude Code sees in its context window. It's the most important skill for productive Claude Code usage and is tested heavily on the CCA exam (Domain 3 + Domain 5).

**Official Docs:** https://code.claude.com/docs/en/memory
**Anthropic Course:** "Claude Code in Action" → modules "Adding context" + "Controlling context"

### The CLAUDE.md Hierarchy

```
~/.claude/CLAUDE.md              ← User-level (personal preferences, global rules)
./CLAUDE.md                       ← Project-level (team conventions — committed to git)
./server/CLAUDE.md                ← Directory-level (backend-specific rules)
./client/CLAUDE.md                ← Directory-level (frontend-specific rules)
.claude/rules/*.md                ← Conditional rules (activated by file patterns)
```

**Priority:** rules/ > directory CLAUDE.md > project CLAUDE.md > user CLAUDE.md

### File 1: Root `CLAUDE.md`

**File:** `./CLAUDE.md`

```markdown
# Medicine RAG Interaction Checker

## Project Overview
A RAG-based medicine interaction safety checker. Users input medication names,
the system retrieves relevant FDA drug label sections from a vector store,
re-ranks them, and generates a cited, structured response.

## Architecture
- **Frontend:** Angular 19 + Angular Material + Tailwind CSS + NgRx
- **Backend:** Express.js + TypeScript
- **RAG Pipeline:** LangChain.js → ChromaDB → @xenova/transformers → Claude API
- **Data Sources:** openFDA API, RxNorm API, DailyMed

## Code Conventions
- TypeScript strict mode everywhere
- Express routes in server/src/routes/, business logic in server/src/services/
- One component per feature folder, standalone Angular components only
- Zod for ALL API request/response validation
- Winston for logging — NEVER console.log in production code
- RxJS Observables in Angular services — NEVER raw Promises in components
- NgRx for all shared state
- All API responses: { success: boolean, data?: T, error?: string }

## Testing Requirements
- Backend: Jest + Supertest — every service needs a .spec.ts
- Frontend: Jasmine/Karma for unit, Cypress for E2E
- Never hit real external APIs in tests — always mock

## Important Paths
- openFDA: https://api.fda.gov/drug/label.json
- RxNorm: https://rxnav.nlm.nih.gov/REST/
- ChromaDB collection: "drug_labels"
```

### File 2: `server/CLAUDE.md`

**File:** `./server/CLAUDE.md`

```markdown
# Server-Specific Conventions

## Express.js Rules
- All routes use async/await with try/catch error handling
- Every route has swagger-jsdoc annotations
- Apply helmet, cors, morgan, and express-rate-limit middleware
- Use Zod schemas in server/src/models/ for all validation

## RAG Pipeline Rules
- Chunking: section-based, NOT token-window
- Embedding: all-MiniLM-L6-v2 via @xenova/transformers
- Re-ranking: cross-encoder/ms-marco-MiniLM-L6-v2
- NEVER fabricate drug interactions — if confidence < 0.5, say "not found"
- Every generated claim must cite a specific chunk reference [1], [2]

## Dependency Rules
- Use axios for HTTP (not fetch)
- Use p-queue for rate-limited API calls
- Use node-cache for RxNorm caching (24h TTL)
```

### File 3: `client/CLAUDE.md`

**File:** `./client/CLAUDE.md`

```markdown
# Angular Frontend Conventions

## Component Rules
- Standalone components only (no NgModules)
- OnPush change detection strategy
- Angular signals for local state
- Import Angular Material directly in component imports array
- Use async pipe or toSignal() — NEVER subscribe in components

## Styling
- Tailwind CSS for layout utilities
- Angular Material for interactive elements (buttons, chips, cards, badges)
- No inline styles — use component .scss files

## State Management
- NgRx for ALL shared state
- HTTP calls happen in Effects, NEVER in components
- Use createActionGroup and createFeature patterns
```

### File 4: Conditional Rules

**File:** `.claude/rules/testing.md`

```markdown
---
globs: "**/*.spec.ts"
---

When writing or editing test files:
- Mock all external APIs (openFDA, RxNorm, ChromaDB)
- Use jest.mock() for module mocking
- Test both success AND error paths
- Use descriptive test names: "should [action] when [condition]"
- Group related tests with describe blocks
```

**File:** `.claude/rules/api-routes.md`

```markdown
---
globs: "server/src/routes/**/*.ts"
---

When creating or editing API routes:
- Add swagger-jsdoc annotations above every route handler
- Validate request body with Zod schema
- Return { success: boolean, data?: T, error?: string }
- Log errors with Winston, never console.log
- Apply rate limiting to public endpoints
```

### Context Control Commands

| Command | When to Use | CCA Exam Note |
|---|---|---|
| `@filepath` | Add one specific file to context | Most precise method |
| `/init` | Start of session — reads CLAUDE.md + project structure | Do this every session |
| `/compact` | At 50-70% context usage | Summarizes conversation |
| `/clear` | At 90%+ context usage | Wipes context entirely |
| `Shift+Tab` | Complex multi-file changes | Enables Plan Mode |
| `Ctrl+R` | Architectural decisions | Enables Extended Thinking |

---

## 3. MCP SERVERS

### What Are MCP Servers?

MCP (Model Context Protocol) connects Claude Code to external tools and services. An MCP server exposes **Tools** (actions), **Resources** (data), and **Prompts** (templates).

**Official Docs:** https://code.claude.com/docs/en/mcp
**Anthropic Courses:**
- Intro to MCP: https://anthropic.skilljar.com/ (search "Intro to Model Context Protocol")
- MCP Advanced: https://anthropic.skilljar.com/ (search "MCP: Advanced Topics")
**MCP Spec:** https://modelcontextprotocol.io/

### MCP Configuration Location

MCPs are configured in `.claude/settings.json` (project) or `~/.claude/settings.json` (user):

### MCP Server 1: Playwright (Browser Testing)

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["@anthropic-ai/mcp-playwright"]
    }
  }
}
```

**Source:** https://github.com/anthropics/mcp-playwright
**Purpose:** E2E browser testing of your Angular app from Claude Code
**Usage in Claude Code:**
```
Use the Playwright MCP to open http://localhost:4200,
enter "ibuprofen" and "lisinopril", click Check,
and verify the severity badge says "Major".
```

### MCP Server 2: Filesystem (Enhanced File Access)

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": [
        "@anthropic-ai/mcp-filesystem",
        "--root", "."
      ]
    }
  }
}
```

**Source:** https://github.com/anthropics/mcp-filesystem
**Purpose:** Structured file operations beyond basic Read/Write

### MCP Server 3: Fetch (HTTP Requests)

```json
{
  "mcpServers": {
    "fetch": {
      "command": "npx",
      "args": ["@anthropic-ai/mcp-fetch"]
    }
  }
}
```

**Source:** https://github.com/anthropics/mcp-fetch
**Purpose:** Let Claude Code make HTTP requests to openFDA, RxNorm during development

### MCP Server 4: Custom ChromaDB MCP (You Build This)

This is the advanced project piece — build an MCP server that exposes your vector store:

**File:** `server/src/mcp/chroma-server.ts`

```typescript
// Use the mcp-builder skill from Anthropic to scaffold this.
// It exposes:
// - Tool: search_drug_labels(query, sectionType?) → chunks[]
// - Tool: get_drug_info(drugName) → label metadata
// - Resource: drug_collection_stats → collection size, last updated

// Build with: @anthropic-ai/mcp-sdk (TypeScript SDK)
// Transport: stdio (for local) or streamable HTTP (for remote)
// Reference: https://modelcontextprotocol.io/specification/draft
```

**How to invoke the mcp-builder skill:**
```
Use the mcp-builder skill to create a TypeScript MCP server
that connects to our ChromaDB collection "drug_labels" and exposes:
1. A "search_drug_labels" tool that takes a query string and optional
   section_type filter, runs a vector search, and returns the top 10 chunks
2. A "get_drug_info" tool that takes a drug name and returns its metadata
3. A "collection_stats" resource that returns the collection size
Use the @modelcontextprotocol/sdk TypeScript package.
```

### Complete `.claude/settings.json` (MCP Section)

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["@anthropic-ai/mcp-playwright"]
    },
    "filesystem": {
      "command": "npx",
      "args": ["@anthropic-ai/mcp-filesystem", "--root", "."]
    },
    "fetch": {
      "command": "npx",
      "args": ["@anthropic-ai/mcp-fetch"]
    }
  }
}
```

### Key MCP Concepts (CCA Exam — Domain 2: 18%)

| Primitive | What It Is | Example |
|---|---|---|
| **Tool** | An action the model can invoke | `search_drug_labels(query)` |
| **Resource** | Data the model can read | `drug_collection_stats` |
| **Prompt** | A template the model can use | `interaction_check_prompt` |

---

## 4. HOOKS

### What Are Hooks?

Hooks are shell commands (or prompts/agents) that execute **deterministically** at specific lifecycle events. Unlike skills (instructions for Claude), hooks are guaranteed to run — they don't depend on the LLM choosing to invoke them.

**Official Docs:** https://code.claude.com/docs/en/hooks-guide
**Configuration:** `.claude/settings.json` (project) or `~/.claude/settings.json` (user)

### Hook Events Reference

| Event | When It Fires | Can Block? |
|---|---|---|
| `SessionStart` | Session begins | No |
| `UserPromptSubmit` | User sends a message | No (but can inject context) |
| `PreToolUse` | Before any tool executes | **YES** (exit 2 = block) |
| `PostToolUse` | After tool completes | No (but can validate) |
| `PostToolUseFailure` | After tool fails | No |
| `PermissionRequest` | When Claude asks for permission | No |
| `Notification` | When Claude sends a notification | No |
| `Stop` | When Claude finishes responding | **YES** (exit 2 = force continue) |
| `SubagentStart` | When a subagent starts | No |
| `SubagentStop` | When a subagent finishes | **YES** (exit 2 = force continue) |
| `PreCompact` | Before context compaction | No |
| `SessionEnd` | Session terminates | No |

### Exit Code Semantics

| Exit Code | Meaning |
|---|---|
| **0** | Success — proceed normally |
| **2** | Block — deny the action (PreToolUse) or force continuation (Stop) |
| **1 or other** | Non-blocking error — logged but action proceeds |

### Complete Hooks Configuration

**File:** `.claude/settings.json`

```json
{
  "hooks": {
    "SessionStart": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "echo '{\"additionalContext\": \"Git branch: '$(git branch --show-current)'. Node: '$(node -v)'. Last commit: '$(git log --oneline -1)'\"}'"
          }
        ]
      }
    ],

    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [
          {
            "type": "command",
            "command": "INPUT=$(cat); CMD=$(echo \"$INPUT\" | jq -r '.tool_input.command // empty'); if echo \"$CMD\" | grep -qiE 'rm -rf /|drop table|DROP DATABASE|truncate|format c'; then echo 'BLOCKED: Destructive command detected' >&2; exit 2; fi; exit 0"
          }
        ]
      },
      {
        "matcher": "Write|Edit|MultiEdit",
        "hooks": [
          {
            "type": "command",
            "command": "INPUT=$(cat); FILE=$(echo \"$INPUT\" | jq -r '.tool_input.file_path // empty'); if echo \"$FILE\" | grep -qE '\\.(env|pem|key)$'; then echo 'BLOCKED: Cannot modify sensitive files (.env, .pem, .key)' >&2; exit 2; fi; exit 0"
          }
        ]
      }
    ],

    "PostToolUse": [
      {
        "matcher": "Write|Edit|MultiEdit",
        "hooks": [
          {
            "type": "command",
            "command": "INPUT=$(cat); FILE=$(echo \"$INPUT\" | jq -r '.tool_input.file_path // empty'); if echo \"$FILE\" | grep -qE '\\.(ts|tsx|html|scss)$'; then npx prettier --write \"$FILE\" 2>/dev/null; fi; exit 0"
          }
        ]
      }
    ],

    "Stop": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "echo \"$(date '+%Y-%m-%d %H:%M:%S'): Claude Code session task completed\" >> .claude/session-log.txt",
            "async": true
          }
        ]
      }
    ],

    "Notification": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "INPUT=$(cat); MSG=$(echo \"$INPUT\" | jq -r '.message // \"Claude needs attention\"'); osascript -e \"display notification \\\"$MSG\\\" with title \\\"Claude Code\\\"\" 2>/dev/null || notify-send \"Claude Code\" \"$MSG\" 2>/dev/null; exit 0",
            "async": true
          }
        ]
      }
    ]
  },

  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["@anthropic-ai/mcp-playwright"]
    },
    "filesystem": {
      "command": "npx",
      "args": ["@anthropic-ai/mcp-filesystem", "--root", "."]
    },
    "fetch": {
      "command": "npx",
      "args": ["@anthropic-ai/mcp-fetch"]
    }
  }
}
```

### Hook-by-Hook Explanation

| Hook | Event | What It Does |
|---|---|---|
| **Git context injection** | SessionStart | Injects current branch, Node version, and last commit into Claude's context |
| **Destructive command blocker** | PreToolUse (Bash) | Blocks `rm -rf /`, `DROP TABLE`, etc. — exit 2 denies the action |
| **Sensitive file protector** | PreToolUse (Write/Edit) | Blocks edits to `.env`, `.pem`, `.key` files |
| **Auto-formatter** | PostToolUse (Write/Edit) | Runs Prettier on every `.ts`, `.html`, `.scss` file after editing |
| **Session logger** | Stop | Appends timestamp to session log (async — non-blocking) |
| **Desktop notification** | Notification | Sends OS notification when Claude needs input (macOS + Linux) |

### Managing Hooks

```bash
# Interactive hook browser:
/hooks

# Disable all hooks temporarily:
# Add to settings.json:
# "disableAllHooks": true

# Debug hooks (see stdout/stderr):
# Press Ctrl+O to toggle verbose mode
```

---

## 5. PLUGINS

### What Are Plugins?

Plugins are packaged bundles of skills, subagents, and commands that can be shared across projects and teams. They're distributed via Git repositories.

**Official Docs:** https://code.claude.com/docs/en/plugins

### Installing Plugins

```bash
# In Claude Code:

# Add the official Anthropic skills marketplace
/plugin marketplace add anthropics/skills

# Install document processing skills (docx, pdf, pptx, xlsx)
/plugin install document-skills@anthropic-agent-skills

# Install example skills (mcp-builder, webapp-testing, frontend-design, etc.)
/plugin install example-skills@anthropic-agent-skills

# Install from any GitHub repo
/plugin add https://github.com/user/repo

# List installed plugins
/plugin list

# Remove a plugin
/plugin remove plugin-name
```

### Relevant Plugins for Your Project

| Plugin | Source | What It Gives You |
|---|---|---|
| `document-skills` | `anthropic-agent-skills` | docx, pdf, pptx, xlsx skills |
| `example-skills` | `anthropic-agent-skills` | frontend-design, mcp-builder, webapp-testing, skill-creator, etc. |

### Creating Your Own Plugin

If you want to distribute your project's custom skills + agents as a plugin:

**File:** `.claude-plugin/marketplace.json`

```json
{
  "marketplace": {
    "name": "medicine-rag-tools",
    "description": "Skills and agents for RAG medicine interaction checker",
    "version": "1.0.0"
  },
  "plugins": [
    {
      "name": "rag-dev-tools",
      "description": "Development tools for the medicine RAG checker",
      "source": "./",
      "strict": false,
      "skills": [
        "./.claude/skills/angular-component",
        "./.claude/skills/express-route",
        "./.claude/skills/rag-pipeline",
        "./.claude/skills/ngrx-store",
        "./.claude/skills/api-testing",
        "./.claude/skills/ci-cd"
      ]
    }
  ]
}
```

---

## 6. HOW EVERYTHING FITS TOGETHER

### Complete `.claude/` Directory Structure

```
.claude/
├── settings.json              ← Hooks + MCP servers config
├── settings.local.json        ← Personal overrides (gitignored)
│
├── agents/                    ← Subagents
│   ├── code-reviewer.md
│   ├── rag-researcher.md
│   ├── test-runner.md
│   ├── security-auditor.md
│   └── doc-writer.md
│
├── skills/                    ← Skills (official + custom)
│   ├── claude-api/
│   ├── frontend-design/
│   ├── mcp-builder/
│   ├── webapp-testing/
│   ├── skill-creator/
│   ├── brand-guidelines/
│   ├── angular-component/
│   ├── express-route/
│   ├── rag-pipeline/
│   ├── ngrx-store/
│   ├── api-testing/
│   └── ci-cd/
│
├── commands/                  ← Custom slash commands
│   ├── ingest.md
│   ├── test.md
│   ├── check-interaction.md
│   ├── add-drug.md
│   └── review.md
│
└── rules/                     ← Conditional rules
    ├── testing.md
    └── api-routes.md

Root files:
├── CLAUDE.md                  ← Project-level context
├── server/CLAUDE.md           ← Backend context
└── client/CLAUDE.md           ← Frontend context
```

### When Claude Code Uses Each

```
SESSION START
  │
  ├─ Reads: CLAUDE.md (all levels)           ← Context Engineering
  ├─ Reads: .claude/rules/*.md (matching)     ← Context Engineering
  ├─ Loads: Skill name+description (all)      ← Skills (metadata only)
  ├─ Loads: Agent name+description (all)      ← Subagents (metadata only)
  ├─ Connects: MCP servers                    ← MCPs
  └─ Fires: SessionStart hook                 ← Hooks
  │
USER SENDS MESSAGE
  │
  ├─ Fires: UserPromptSubmit hook             ← Hooks
  │
CLAUDE DECIDES ON ACTION
  │
  ├─ May load: Full SKILL.md (if task matches) ← Skills
  ├─ May spawn: Subagent (if task matches)     ← Subagents
  │
CLAUDE USES A TOOL
  │
  ├─ Fires: PreToolUse hook (can BLOCK)        ← Hooks
  ├─ Executes tool (or blocked)
  ├─ Fires: PostToolUse hook (format/validate)  ← Hooks
  │
CLAUDE FINISHES
  │
  ├─ Fires: Stop hook                          ← Hooks
  └─ Fires: Notification hook (if waiting)      ← Hooks
```

### Decision Matrix: When to Use What

| Need | Use This | Why |
|---|---|---|
| **Always-true project rules** | CLAUDE.md | Loaded every session, no trigger needed |
| **File-specific rules** | .claude/rules/*.md | Activated only when matching files are in context |
| **Reusable task instructions** | Skills (.claude/skills/) | Loaded on-demand when task matches description |
| **Isolated heavy tasks** | Subagents (.claude/agents/) | Own context window, keeps main context clean |
| **Guaranteed automation** | Hooks (.claude/settings.json) | Runs deterministically, doesn't depend on LLM |
| **External tool access** | MCP servers | Connects Claude Code to APIs, browsers, databases |
| **Explicit user-invoked tasks** | Commands (.claude/commands/) | Triggered by `/project:name` — user controls when |
| **Shared across projects** | Plugins | Distributable packages of skills + agents |

---

## 7. SOURCE LINKS FOR COPY-PASTE

### Official Anthropic Documentation

| Topic | URL |
|---|---|
| **Subagents** | https://code.claude.com/docs/en/sub-agents |
| **Skills** | https://code.claude.com/docs/en/skills |
| **Hooks** | https://code.claude.com/docs/en/hooks-guide |
| **MCP in Claude Code** | https://code.claude.com/docs/en/mcp |
| **CLAUDE.md / Memory** | https://code.claude.com/docs/en/memory |
| **Commands** | https://code.claude.com/docs/en/slash-commands |
| **Plugins** | https://code.claude.com/docs/en/plugins |
| **Settings** | https://code.claude.com/docs/en/settings |
| **Agent Teams** | https://code.claude.com/docs/en/agent-teams |

### Official Anthropic Courses (Free on Skilljar)

| Course | URL |
|---|---|
| **Claude Code in Action** | https://anthropic.skilljar.com/claude-code-in-action |
| **Introduction to Subagents** | https://anthropic.skilljar.com/introduction-to-subagents |
| **Introduction to Agent Skills** | https://anthropic.skilljar.com/introduction-to-agent-skills |
| **Intro to MCP** | https://anthropic.skilljar.com/ (search "Intro to Model Context Protocol") |
| **MCP: Advanced Topics** | https://anthropic.skilljar.com/ (search "MCP: Advanced Topics") |
| **Building with the Claude API** | https://anthropic.skilljar.com/claude-with-the-anthropic-api |
| **All 13 courses** | https://anthropic.skilljar.com/ |

### Official Anthropic Repos

| Repo | URL |
|---|---|
| **Skills repo (all 17 skills)** | https://github.com/anthropics/skills |
| **Skills spec** | https://github.com/anthropics/skills/tree/main/spec |
| **Skills template** | https://github.com/anthropics/skills/tree/main/template |
| **Skill-creator SKILL.md** | https://github.com/anthropics/skills/blob/main/skills/skill-creator/SKILL.md |
| **MCP-builder SKILL.md** | https://github.com/anthropics/skills/blob/main/skills/mcp-builder/SKILL.md |
| **Claude Code (main repo)** | https://github.com/anthropics/claude-code |
| **Official plugins** | https://github.com/anthropics/claude-plugins-official |
| **MCP TypeScript SDK** | https://github.com/modelcontextprotocol/typescript-sdk |
| **MCP Python SDK** | https://github.com/modelcontextprotocol/python-sdk |
| **MCP Spec** | https://modelcontextprotocol.io/ |

### API & Platform Documentation

| Topic | URL |
|---|---|
| **Skills API Overview** | https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview |
| **Skills Best Practices** | https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices |
| **Hooks in SDK** | https://platform.claude.com/docs/en/agent-sdk/hooks |
| **Subagents in SDK** | https://platform.claude.com/docs/en/agent-sdk/subagents |
| **Skills Building Guide (PDF)** | https://resources.anthropic.com/hubfs/The-Complete-Guide-to-Building-Skill-for-Claude.pdf |
| **Skills Blog Post** | https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills |

### Community Resources

| Resource | URL |
|---|---|
| **Awesome Claude Skills** | https://github.com/travisvn/awesome-claude-skills |
| **100+ Subagents Collection** | https://github.com/VoltAgent/awesome-claude-code-subagents |
| **Claude Code Hooks Mastery** | https://github.com/disler/claude-code-hooks-mastery |
| **CCA Study Guide** | https://github.com/paullarionov/claude-certified-architect |
| **Claude Code Ultimate Guide** | https://github.com/FlorianBruniaux/claude-code-ultimate-guide |
| **Skills Internals Deep Dive** | https://mikhail.io/2025/10/claude-code-skills/ |
| **Hooks Tutorial (5 Production)** | https://blakecrosley.com/blog/claude-code-hooks-tutorial |

### CCA Exam Access

| Resource | URL |
|---|---|
| **CCA Foundations Access Request** | https://anthropic.skilljar.com/claude-certified-architect-foundations-access-request |
| **Claude Partner Network** | https://claude.com/partners |
| **Anthropic Partner Announcement** | https://www.anthropic.com/news/claude-partner-network |

---

*Paste this document alongside the project brief and skills guide into a new Claude Code session. Together, the three documents give Claude Code complete context to build your entire project.*
