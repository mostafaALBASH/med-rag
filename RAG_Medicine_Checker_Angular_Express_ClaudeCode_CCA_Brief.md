# RAG Medicine Interaction Checker — Complete Project & Claude Code Learning Brief

## How to Use This Document

Paste this entire document into a **new Claude Code session** or a **new Claude chat**. It serves two purposes simultaneously:

1. **Project Context** — A full spec for building a RAG-based Medicine Interaction & Safety Checker using **Angular 19 + Express.js + third-party libraries**
2. **Claude Code Learning Vehicle** — Every build phase is mapped to a specific module from the **"Claude Code in Action"** course (Anthropic Skilljar), preparing you for the **Claude Certified Architect – Foundations** exam

---

## Table of Contents

1. [Organized Prompt & Goals](#1-organized-prompt--goals)
2. [Curriculum Mapping — What You'll Cover](#2-curriculum-mapping)
3. [The Idea & Why It Wins](#3-the-idea--why-it-wins)
4. [Data Sources (All Free)](#4-data-sources)
5. [Architecture Overview](#5-architecture-overview)
6. [Tech Stack — Angular + Express.js + Third-Party Libraries](#6-tech-stack)
7. [Phase-by-Phase Build Plan with Claude Code](#7-phase-by-phase-build-plan)
8. [CLAUDE.md & Context Engineering](#8-claudemd--context-engineering)
9. [Custom Commands](#9-custom-commands)
10. [MCP Servers with Claude Code](#10-mcp-servers)
11. [GitHub Integration](#11-github-integration)
12. [Subagents, Skills & Plugins](#12-subagents-skills--plugins)
13. [Hooks](#13-hooks)
14. [Demo Script — 4 Cases](#14-demo-script)
15. [CCA Foundations Exam Alignment](#15-cca-foundations-exam-alignment)
16. [Resources & Links](#16-resources--links)

---

## 1. Organized Prompt & Goals

### What You Asked For (Reorganized)

Your original request contained several interleaved goals. Here they are separated and prioritized:

**Goal A — Build a Portfolio-Worthy RAG App:**
- Medicine Interaction & Safety Checker
- Updated to use Angular (frontend) and Express.js (backend)
- Maximize third-party library usage to show breadth
- Free data and APIs only
- More accurate than vanilla AI chat (provable)
- Multiple demo cases from existing inputs
- Creates an "aha moment" for anyone you show it to

**Goal B — Learn Claude Code Deeply:**
- Use Claude Code efficiently to write the actual code
- Learn basic AND advanced Claude Code features hands-on
- Understand subagents, skills, and context engineering
- Work with MCPs, hooks, and plugins
- Get better at agentic engineering

**Goal C — Cover 57% of "Claude Code in Action" Curriculum:**
The specific modules you want to cover (13 of ~23 total modules):

| # | Module | Section |
|---|---|---|
| 1 | Course Overview | What is Claude Code? |
| 2 | Introduction | What is Claude Code? |
| 3 | What is a coding assistant? | What is Claude Code? |
| 4 | Claude Code in action | What is Claude Code? |
| 5 | Claude Code setup | Getting hands on |
| 6 | Project setup | Getting hands on |
| 7 | Adding context | Getting hands on |
| 8 | Making changes | Getting hands on |
| 9 | Course satisfaction survey | Getting hands on |
| 10 | Controlling context | (standalone) |
| 11 | Custom commands | (standalone) |
| 12 | MCP servers with Claude Code | (standalone) |
| 13 | GitHub integration | (standalone) |

**Goal D — Prepare for CCA Foundations Exam:**
- The "Claude Code in Action" course maps to **Domain 3: Claude Code Configuration & Workflows (20%)** of the CCA exam
- Your project also naturally covers Domain 1 (Agentic Architecture), Domain 2 (Tool Design & MCP), Domain 4 (Prompt Engineering & Structured Output), and Domain 5 (Context Management)

---

## 2. Curriculum Mapping

Every build phase below is tagged with the Claude Code in Action module it covers.

```
PHASE 1: Environment Setup
  └─ Covers: "Claude Code setup" + "Project setup"

PHASE 2: Context Engineering
  └─ Covers: "Adding context" + "Controlling context"

PHASE 3: Building the Backend
  └─ Covers: "Making changes" + "Claude Code in action"

PHASE 4: Building the Frontend
  └─ Covers: "Making changes" (continued)

PHASE 5: Custom Commands
  └─ Covers: "Custom commands"

PHASE 6: MCP Integration
  └─ Covers: "MCP servers with Claude Code"

PHASE 7: GitHub Workflow
  └─ Covers: "GitHub integration"

PHASE 8: Subagents, Skills & Hooks (BONUS — goes beyond 57%)
  └─ Covers: "Hooks and the SDK" modules (if you want to exceed 57%)

THEORY: Read the "Introduction", "What is a coding assistant?", "Course Overview"
  └─ Covers: The first 4 conceptual modules
```

---

## 3. The Idea & Why It Wins

### Core Concept

A tool where users type two or more medication names (brand or generic) and instantly receive:
- Whether a known interaction exists
- Severity grading (major / moderate / minor)
- The mechanism of the interaction
- What to do about it
- The exact FDA source paragraph, cited with a link

### Why This Idea Beats Every Other RAG Portfolio Project

| Criterion | How This Project Delivers |
|---|---|
| **"Aha moment"** | Ask ChatGPT "Can I take ibuprofen with lisinopril?" — vague, hedged, sometimes wrong. Your app returns the exact FDA warning with a citation. The gap is visceral. |
| **Free data & APIs** | openFDA, DailyMed, RxNorm — all free, public, no auth, well-documented. |
| **More accurate than vanilla AI** | Drug interactions are binary right/wrong and verifiable. Screenshot the chatbot hallucinating vs. your cited answer. |
| **Easy demo cases** | Every medicine cabinet is a demo. Everyone understands the domain. |
| **Proves advanced RAG skill** | Synonym resolution, metadata-filtered retrieval, multi-hop queries, cross-encoder re-ranking, citation grounding, confidence calibration. |

---

## 4. Data Sources

### Primary: openFDA Drug Label API
- **Endpoint:** `https://api.fda.gov/drug/label.json`
- **Auth:** None required (40 req/min without key, 240 with free key)
- **Free API key:** https://open.fda.gov/apis/authentication/
- **Returns:** Full FDA drug labels: `drug_interactions`, `warnings`, `contraindications`, `adverse_reactions`, `dosage_and_administration`
- **Example:** `https://api.fda.gov/drug/label.json?search=openfda.generic_name:"ibuprofen"&limit=5`

### Secondary: NIH DailyMed
- **URL:** https://dailymed.nlm.nih.gov/dailymed/
- **Use:** Fallback labels + stable citation URLs
- **Bulk:** https://dailymed.nlm.nih.gov/dailymed/spl-resources-all-drug-labels.cfm

### Synonym Resolution: RxNorm API (NLM)
- **Endpoint:** `https://rxnav.nlm.nih.gov/REST/`
- **Auth:** None
- **Key endpoints:**
  - `/rxcui.json?name=Advil` → get RxCUI
  - `/rxcui/{rxcui}/related.json?tty=IN` → get active ingredient
  - `/drugs.json?name=ibuprofen` → get all brand names

### Enrichment: DrugBank Open Data
- **URL:** https://go.drugbank.com/releases/latest#open-data
- **Use:** Pre-computed interaction pairs with severity

---

## 5. Architecture Overview

```
USER INPUT: "Can I take Advil with lisinopril?"
        │
        ▼
┌─── QUERY PREPROCESSING (Express.js) ───┐
│ 1. Extract drug names (compromise NLP)  │
│ 2. Resolve synonyms (RxNorm API)        │
│    "Advil" → "ibuprofen"               │
│ 3. Decompose into sub-queries           │
└────────────────┬────────────────────────┘
                 ▼
┌─── RETRIEVAL PIPELINE ──────────────────┐
│ Step 1: Metadata-filtered vector search │
│   (ChromaDB + LangChain.js)             │
│ Step 2: Multi-hop cross-referencing     │
│ Step 3: Cross-encoder re-ranking        │
│   (@xenova/transformers)                │
│ Step 4: Citation extraction             │
└────────────────┬────────────────────────┘
                 ▼
┌─── GENERATION (Claude API) ─────────────┐
│ Structured output with citations        │
│ Confidence calibration                  │
│ Anti-hallucination guardrails           │
└────────────────┬────────────────────────┘
                 ▼
┌─── ANGULAR 19 FRONTEND ────────────────┐
│ Three-panel layout:                     │
│  [Input] [Answer+Citations] [Debug]     │
│ Angular Material + Tailwind CSS         │
└─────────────────────────────────────────┘
```

---

## 6. Tech Stack — Angular + Express.js + Third-Party Libraries

### Backend (Express.js + Node.js)

| Library | npm Package | Purpose |
|---|---|---|
| **Express.js** | `express` | HTTP server & routing |
| **LangChain.js** | `langchain` + `@langchain/community` + `@langchain/anthropic` | RAG orchestration, chain composition, retrieval |
| **ChromaDB client** | `chromadb` | Vector store for embeddings |
| **Anthropic SDK** | `@anthropic-ai/sdk` | Claude API calls for generation |
| **Transformers.js** | `@xenova/transformers` | Local embeddings (all-MiniLM-L6-v2) + cross-encoder re-ranking |
| **compromise** | `compromise` | Lightweight NLP for drug name extraction |
| **axios** | `axios` | HTTP client for openFDA, RxNorm, DailyMed APIs |
| **p-queue** | `p-queue` | Rate-limited concurrent API requests during ingestion |
| **zod** | `zod` | Schema validation for API requests/responses |
| **helmet** | `helmet` | Express security headers |
| **cors** | `cors` | Cross-origin resource sharing |
| **morgan** | `morgan` | HTTP request logging |
| **winston** | `winston` | Structured application logging |
| **dotenv** | `dotenv` | Environment variable management |
| **node-cache** | `node-cache` | In-memory caching for RxNorm lookups |
| **express-rate-limit** | `express-rate-limit` | API rate limiting |
| **swagger-jsdoc** + **swagger-ui-express** | `swagger-jsdoc`, `swagger-ui-express` | Auto-generated API documentation |
| **jest** | `jest` | Testing framework |
| **supertest** | `supertest` | HTTP assertion testing |
| **tsx** | `tsx` | TypeScript execution for Node.js |
| **cheerio** | `cheerio` | HTML parsing for DailyMed scraping |
| **natural** | `natural` | NLP tokenization and stemming fallback |

### Frontend (Angular 19)

| Library | npm Package | Purpose |
|---|---|---|
| **Angular 19** | `@angular/core` (etc.) | SPA framework |
| **Angular Material** | `@angular/material` | UI component library (cards, chips, badges, progress bars) |
| **Angular CDK** | `@angular/cdk` | Drag-drop, overlays, virtual scroll |
| **Tailwind CSS** | `tailwindcss` | Utility-first styling |
| **NgRx** | `@ngrx/store` + `@ngrx/effects` | State management (store interaction results, loading states) |
| **RxJS** | `rxjs` | Reactive streams (comes with Angular, used heavily) |
| **ngx-markdown** | `ngx-markdown` | Render markdown in the citation panel |
| **ngx-highlightjs** | `ngx-highlightjs` | Syntax highlighting in debug panel |
| **angular-split** | `angular-split` | Resizable split-pane layout |
| **ngx-toastr** | `ngx-toastr` | Toast notifications |
| **ngx-spinner** | `ngx-spinner` | Loading indicators |
| **chart.js** + **ng2-charts** | `chart.js`, `ng2-charts` | Visualize confidence scores and retrieval metrics |
| **Angular PWA** | `@angular/pwa` | Progressive Web App support |
| **Angular ESLint** | `@angular-eslint/schematics` | Linting |
| **Karma + Jasmine** | (built-in) | Unit testing |
| **Cypress** | `cypress` | E2E testing |
| **Compodoc** | `@compodoc/compodoc` | Angular documentation generator |

### DevOps / Tooling

| Tool | Purpose |
|---|---|
| **concurrently** | Run Angular dev server + Express server simultaneously |
| **nodemon** | Auto-restart Express on file changes |
| **husky** | Git hooks for pre-commit linting |
| **lint-staged** | Run linters on staged files only |
| **commitlint** | Enforce conventional commit messages |
| **prettier** | Code formatting |

---

## 7. Phase-by-Phase Build Plan with Claude Code

> **IMPORTANT:** Each phase below tells you exactly what to type into Claude Code and which curriculum module it maps to.

---

### PHASE 0: Theory (Read Before Building)
**Covers:** `Introduction`, `What is a coding assistant?`, `Course Overview`, `Claude Code in action`

Before touching the terminal, understand what Claude Code actually is:

- **What it is:** A CLI-based AI coding assistant that uses Claude as its LLM. It reads your files, executes bash commands, and edits code — all inside your terminal.
- **How it works:** Claude Code uses a "tool use" system. When you ask it to do something, it decides which tools to invoke: `Read` (read files), `Write` (write files), `Bash` (run commands), `Search` (grep codebase). It chains these tools iteratively.
- **Why it's different from chat:** Claude Code has direct access to your filesystem and can execute commands. It's not just generating text — it's acting on your codebase.
- **Agentic loop:** Claude Code operates in a plan → execute → observe → adjust loop. It reads context, plans an approach, executes tool calls, observes results, and adjusts if something fails.

**Key Concepts for the Exam (Domain 3):**
- Claude Code runs locally — your code never leaves your machine (except for the LLM API call)
- The tool system is what makes it "agentic" — it's not just autocomplete
- Context window management is critical — Claude Code can only see what fits in its context

---

### PHASE 1: Claude Code Setup + Project Setup
**Covers:** `Claude Code setup` + `Project setup`

#### Step 1.1 — Install Claude Code

```bash
# Install Claude Code globally
npm install -g @anthropic-ai/claude-code

# Verify installation
claude --version

# Authenticate (you'll need an Anthropic API key)
claude

# On first run, it will prompt you to enter your API key
# Get one at: https://console.anthropic.com/
```

#### Step 1.2 — Initialize the Project with Claude Code

Open your terminal in an empty directory and start Claude Code:

```bash
mkdir medicine-rag-checker && cd medicine-rag-checker
claude
```

Then type this prompt into Claude Code:

```
Initialize a monorepo with two packages:
1. "server" — an Express.js + TypeScript backend
2. "client" — an Angular 19 app generated with @angular/cli

Use npm workspaces. The root package.json should have a "dev" script
that uses concurrently to run both the Angular dev server and the
Express server with nodemon.

For the server, install these dependencies:
express, cors, helmet, morgan, winston, dotenv, zod, axios, p-queue,
chromadb, langchain, @langchain/community, @langchain/anthropic,
@anthropic-ai/sdk, @xenova/transformers, compromise, node-cache,
express-rate-limit, swagger-jsdoc, swagger-ui-express, cheerio, natural

Dev dependencies: typescript, @types/express, @types/node, @types/cors,
tsx, nodemon, jest, @types/jest, ts-jest, supertest, @types/supertest

For the Angular client, after ng new, install:
@angular/material, @angular/cdk, tailwindcss, @ngrx/store, @ngrx/effects,
ngx-markdown, ngx-highlightjs, angular-split, ngx-toastr, ngx-spinner,
chart.js, ng2-charts, @angular/pwa, @compodoc/compodoc, cypress

Also install root-level dev dependencies:
concurrently, husky, lint-staged, commitlint,
@commitlint/config-conventional, prettier
```

**What you're learning:** Claude Code reads your prompt, plans the steps (create directories, run npm init, run ng new, install packages), and executes them sequentially. Watch the tool calls in the output — you'll see `Bash`, `Write`, and `Read` operations.

#### Step 1.3 — Verify the Setup

After Claude Code finishes, type:

```
Run both the Angular dev server and Express server to verify they start.
Show me the project structure.
```

**Expected file structure:**

```
medicine-rag-checker/
├── package.json                 # Root workspace config
├── CLAUDE.md                    # We'll create this next
├── .claude/
│   └── commands/                # Custom commands (Phase 5)
├── server/
│   ├── package.json
│   ├── tsconfig.json
│   ├── src/
│   │   ├── index.ts             # Express app entry
│   │   ├── config/
│   │   │   └── index.ts         # dotenv + zod config schema
│   │   ├── routes/
│   │   ├── services/
│   │   │   ├── ingestion/       # Data pipeline
│   │   │   ├── retrieval/       # RAG retrieval
│   │   │   ├── generation/      # LLM generation
│   │   │   └── synonyms/       # RxNorm resolution
│   │   ├── middleware/
│   │   └── utils/
│   └── tests/
├── client/                      # Angular 19 app
│   ├── angular.json
│   ├── src/
│   │   ├── app/
│   │   │   ├── components/
│   │   │   │   ├── drug-input/
│   │   │   │   ├── result-panel/
│   │   │   │   └── debug-panel/
│   │   │   ├── services/
│   │   │   ├── store/           # NgRx store
│   │   │   └── models/
│   │   └── environments/
│   └── cypress/
└── data/
    ├── synonyms.json            # Brand → generic lookup
    └── demo-cases.json          # Pre-built demo inputs
```

---

### PHASE 2: Context Engineering — CLAUDE.md & Adding Context
**Covers:** `Adding context` + `Controlling context`

This is one of the most important skills for the CCA exam (Domain 3 + Domain 5).

#### Step 2.1 — Create the CLAUDE.md File

The `CLAUDE.md` file is the project-level memory for Claude Code. It persists across sessions and tells Claude Code about your project's conventions, architecture, and rules.

Create this file at the project root:

```markdown
# Medicine RAG Interaction Checker

## Project Overview
A RAG-based medicine interaction safety checker. Users input medication names,
the system retrieves relevant FDA drug label sections from a vector store,
re-ranks them, and generates a cited, structured response.

## Architecture
- **Frontend:** Angular 19 + Angular Material + Tailwind CSS + NgRx
- **Backend:** Express.js + TypeScript
- **RAG Pipeline:** LangChain.js → ChromaDB → @xenova/transformers (re-ranking) → Claude API
- **Data Sources:** openFDA API, RxNorm API, DailyMed

## Code Conventions
- Use TypeScript strict mode everywhere
- Backend: Express routes in /server/src/routes/, business logic in /server/src/services/
- Frontend: One component per feature folder, lazy-loaded Angular modules
- Use Zod for all API request/response validation
- Use Winston for server logging (never console.log in production code)
- Use RxJS Observables in Angular services (never raw Promises)
- NgRx for all shared state (interaction results, loading states, drug list)
- All API responses follow: { success: boolean, data?: T, error?: string }

## Testing
- Backend: Jest + Supertest
- Frontend: Jasmine/Karma for unit, Cypress for E2E
- Every new service must have a corresponding .spec.ts file

## Key Decisions
- Chunking strategy: Section-based (not token-window). Each chunk = one section of one drug label
- Embedding model: all-MiniLM-L6-v2 via @xenova/transformers (runs locally)
- Re-ranker: cross-encoder/ms-marco-MiniLM-L6-v2 via @xenova/transformers
- Synonym resolution happens at query time, not index time
- Confidence scoring: high (>0.8), medium (>0.5), low (<0.5)

## Important Paths
- openFDA endpoint: https://api.fda.gov/drug/label.json
- RxNorm endpoint: https://rxnav.nlm.nih.gov/REST/
- ChromaDB collection name: "drug_labels"
```

#### Step 2.2 — Using Context Controls in Claude Code

**Key Claude Code context commands you must know:**

| Command | What It Does | When to Use |
|---|---|---|
| `@filename` | Adds a specific file to context | When editing a specific file |
| `/init` | Reads project structure and CLAUDE.md | Start of every session |
| `/clear` | Clears conversation context | When context window is getting full |
| `/compact` | Summarizes conversation to save tokens | At 50-70% context usage |
| `Shift+Tab` | Toggle Plan Mode (plan before executing) | For complex multi-file changes |
| `Ctrl+R` | Toggle Extended Thinking | For architectural decisions |

**CCA Exam Tip:** The exam tests whether you know that `/compact` should be used at 50-70% context, `/clear` at 90%+, and that `CLAUDE.md` is hierarchical (user-level → project-level → local `.claude/` directory). The project-level CLAUDE.md is what team members share.

#### Step 2.3 — Practice Controlling Context

In Claude Code, try these exercises:

```
# Exercise 1: Reference a specific file
@server/src/services/retrieval/pipeline.ts
Explain what this file should do based on the CLAUDE.md architecture.

# Exercise 2: Use Plan Mode for a complex task
> (press Shift+Tab to enable Plan Mode)
Plan how to implement the RxNorm synonym resolution service.
Don't execute yet, just show me the plan.

# Exercise 3: After a long session
/compact
```

---

### PHASE 3: Building the Backend (Making Changes)
**Covers:** `Making changes` + `Claude Code in action`

This is where you build the actual RAG pipeline. Each sub-phase is a prompt you type into Claude Code.

#### Step 3.1 — Configuration Service

```
Create server/src/config/index.ts using zod to validate environment variables:
- ANTHROPIC_API_KEY (required)
- OPENFDA_API_KEY (optional, improves rate limits)
- CHROMA_URL (default: http://localhost:8000)
- PORT (default: 3000)
- LOG_LEVEL (default: info)
- NODE_ENV (default: development)

Export a validated config object. Use dotenv to load from .env file.
Create a .env.example with all variables documented.
```

#### Step 3.2 — RxNorm Synonym Service

```
Create server/src/services/synonyms/rxnorm.service.ts:

This service resolves brand drug names to generic/ingredient names using the
RxNorm API at https://rxnav.nlm.nih.gov/REST/

Methods:
- resolveToIngredient(drugName: string): Promise<DrugResolution>
  1. Call /rxcui.json?name={drugName}&search=2 to get RxCUI
  2. Call /rxcui/{rxcui}/related.json?tty=IN to get active ingredient
  3. Return { originalName, genericName, rxcui, brandNames }

- batchResolve(drugNames: string[]): Promise<DrugResolution[]>

Use axios for HTTP calls. Use node-cache with 24h TTL to cache results.
Handle cases where the drug isn't found in RxNorm gracefully.

Create the corresponding Zod schemas in server/src/models/drug.schema.ts.
Write tests in server/tests/synonyms.spec.ts with mocked API responses.
```

#### Step 3.3 — Data Ingestion Pipeline

```
Create server/src/services/ingestion/ingest.service.ts:

This service fetches FDA drug labels from the openFDA API and chunks them
for the vector store.

Methods:
- fetchLabels(limit: number, skip: number): Promise<DrugLabel[]>
  Call https://api.fda.gov/drug/label.json?limit={limit}&skip={skip}
  Extract: drug_interactions, warnings, contraindications, adverse_reactions

- chunkLabel(label: DrugLabel): DrugChunk[]
  Split by SECTION (not token window). Each chunk = one section.
  If a section > 1000 tokens, split at paragraph boundaries.
  Metadata per chunk: { drugName, brandNames, sectionType, ndcCode, sourceUrl, text }

- runIngestion(totalLabels: number): Promise<void>
  Fetch labels in batches of 100, chunk each, embed with @xenova/transformers
  (all-MiniLM-L6-v2), store in ChromaDB.
  Use p-queue with concurrency=5 and rate limiting for API calls.

Create interfaces in server/src/models/chunk.schema.ts using Zod.
Use winston for progress logging.
Create a CLI script at server/src/scripts/ingest.ts that can be run with:
npx tsx server/src/scripts/ingest.ts --limit 5000
```

#### Step 3.4 — Retrieval Pipeline

```
Create server/src/services/retrieval/pipeline.ts:

This is the core RAG retrieval pipeline with 4 stages:

1. QUERY DECOMPOSITION
   - Take the user's natural language query
   - Use compromise NLP to extract drug names
   - Resolve each via RxNorm synonym service
   - Generate sub-queries: one per drug + one cross-reference query

2. METADATA-FILTERED VECTOR SEARCH
   - Use ChromaDB client with where filter:
     { section_type: { $in: ["drug_interactions", "warnings", "contraindications"] } }
   - Run semantic search within filtered set
   - Retrieve top 20 candidates per sub-query

3. CROSS-ENCODER RE-RANKING
   - Use @xenova/transformers to load cross-encoder/ms-marco-MiniLM-L6-v2
   - Score each candidate against the original full query
   - Re-rank and take top 5

4. CITATION PREPARATION
   - Assign reference IDs [1], [2], etc.
   - Include metadata: drugName, sectionType, sourceUrl, relevanceScore

Use LangChain.js for the chain orchestration.
Return a RetrievalResult with chunks, scores, and timing metrics.
```

#### Step 3.5 — Generation Service

```
Create server/src/services/generation/generator.service.ts:

Uses @anthropic-ai/sdk to call Claude API with retrieved context.

The system prompt must enforce:
1. Only answer from retrieved context
2. Cite every claim with [1], [2] references
3. If no interaction found, say so explicitly (never fabricate)
4. Structure: { interactionFound, severity, mechanism, recommendation, sources, confidence }
5. Include disclaimer about consulting healthcare professionals

Implement confidence scoring:
- High (>0.8): top chunk explicitly mentions both drugs
- Medium (>0.5): mentions one drug + the other's drug class
- Low (<0.5): no chunk mentions both drugs → trigger "not found" response

Use Zod to validate the structured output.
```

#### Step 3.6 — Express Routes + Swagger

```
Create the Express API routes:

POST /api/interactions/check
  Body: { medications: string[] }
  Response: { success, data: InteractionResult }

GET /api/drugs/resolve/:name
  Response: { success, data: DrugResolution }

GET /api/health
  Response: { status: "ok", version, uptime }

Add swagger-jsdoc annotations to every route.
Mount swagger-ui-express at /api/docs.
Apply helmet, cors, morgan, and express-rate-limit middleware.
```

---

### PHASE 4: Building the Frontend (Angular 19)
**Covers:** `Making changes` (continued)

```
Build the Angular 19 frontend with these components:

1. DrugInputComponent
   - Angular Material chip input for entering medication names
   - Autocomplete using RxNorm API (debounced with RxJS)
   - "Check Interactions" button
   - Quick demo buttons for 4 pre-built cases

2. ResultPanelComponent
   - Severity badge (major=red, moderate=orange, minor=yellow) using Angular Material badges
   - Structured result: What Happens, What To Do, Sources
   - Each citation is a clickable link to DailyMed
   - Disclaimer footer
   - Use ngx-markdown for rendering formatted text

3. DebugPanelComponent (the "Under the Hood" showcase)
   - Shows retrieved chunks with relevance scores
   - Before/after re-ranking visualization using ng2-charts (bar chart)
   - Raw retrieved text with ngx-highlightjs
   - Timing metrics for each pipeline stage

4. Layout: Use angular-split for a resizable 3-panel layout
5. State: NgRx store with actions: checkInteractions, loadDemoCase, clearResults
6. Loading: ngx-spinner during API calls
7. Notifications: ngx-toastr for errors

Use Tailwind CSS for spacing/layout utilities alongside Angular Material components.
All HTTP calls go through an Angular HttpClient service with RxJS error handling.
```

---

### PHASE 5: Custom Commands
**Covers:** `Custom commands`

Custom commands are reusable prompt templates stored in `.claude/commands/`. They are invoked with `/project:command-name` in Claude Code.

#### Step 5.1 — Create Custom Commands

```bash
mkdir -p .claude/commands
```

Create these command files:

**`.claude/commands/ingest.md`**
```markdown
Run the data ingestion pipeline for $ARGUMENTS drug labels.
Show progress and report any errors. If no argument given, default to 100.
Use the ingestion script at server/src/scripts/ingest.ts.
```

**`.claude/commands/test.md`**
```markdown
Run the test suite for the $ARGUMENTS package (server or client).
If "server": run jest with --coverage.
If "client": run ng test with --code-coverage.
If "e2e": run cypress.
If "all": run all three sequentially.
Report failures clearly.
```

**`.claude/commands/add-drug.md`**
```markdown
Add a new drug to the demo cases file at data/demo-cases.json.
The drug details: $ARGUMENTS
Resolve the brand name to generic via the RxNorm service first.
Validate the drug exists in our ChromaDB collection.
```

**`.claude/commands/check-interaction.md`**
```markdown
Test the interaction check pipeline end-to-end for: $ARGUMENTS
Call the POST /api/interactions/check endpoint.
Show the full response including debug info.
Compare the result to what a vanilla LLM would say.
```

**`.claude/commands/review.md`**
```markdown
Review the code in $ARGUMENTS for:
1. TypeScript strict mode compliance
2. Proper error handling (no unhandled promises)
3. Zod validation on all external data
4. Winston logging (no console.log)
5. Test coverage exists
Suggest specific improvements.
```

#### Step 5.2 — Using Custom Commands

```bash
# In Claude Code:
/project:ingest 500
/project:test server
/project:check-interaction "ibuprofen, lisinopril"
/project:review server/src/services/retrieval/pipeline.ts
```

**CCA Exam Tip:** Custom commands use `$ARGUMENTS` as a placeholder for user input. They live in `.claude/commands/` at the project level or `~/.claude/commands/` at the user level. The exam tests whether you know the difference.

---

### PHASE 6: MCP Servers with Claude Code
**Covers:** `MCP servers with Claude Code`

MCP (Model Context Protocol) lets Claude Code connect to external tools. This is heavily tested on the CCA exam (Domain 2: 18%).

#### Step 6.1 — Understanding MCP in This Project

For this project, MCP is relevant in two ways:

1. **Using MCP servers WITH Claude Code** (what the course covers) — connecting Claude Code to external services like a browser, database, or API
2. **Building MCP-aware architecture** (what the CCA exam tests) — designing your app so it could expose its RAG pipeline as an MCP server

#### Step 6.2 — Add a Playwright MCP Server for Testing

Configure Claude Code to use the Playwright MCP server for browser-based E2E testing of your Angular app:

Add to your Claude Code settings (`~/.claude.json` or project-level):

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["@anthropic-ai/mcp-playwright"]
    },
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

Then in Claude Code:

```
Using the Playwright MCP server, open http://localhost:4200 in a browser,
enter "ibuprofen" and "lisinopril" into the drug input field,
click "Check Interactions", and verify the result panel shows a
"Major" severity badge. Take a screenshot.
```

#### Step 6.3 — Add a ChromaDB MCP Server (Advanced)

If you want to go further, you can create a custom MCP server that exposes your ChromaDB collection as a tool:

```
Create a simple MCP server at server/src/mcp/chroma-mcp.ts that exposes:
- Tool: search_drug_labels(query: string, sectionType?: string) → chunks[]
- Tool: get_drug_info(drugName: string) → label metadata
- Resource: drug_collection_stats → collection size, last updated

This lets any MCP-compatible client (including Claude Code itself or
Claude Desktop) query our vector store directly.
```

**CCA Exam Tip:** MCP has three primitives: **Tools** (actions the model can invoke), **Resources** (data the model can read), and **Prompts** (templates the model can use). The exam tests whether you know when to use each.

---

### PHASE 7: GitHub Integration
**Covers:** `GitHub integration`

#### Step 7.1 — Initialize Git + GitHub

```
Initialize git in this project. Create a .gitignore that excludes:
node_modules, .env, dist, .angular/cache, data/raw/,
server/chromadb-data/, coverage/

Set up husky with:
- pre-commit: lint-staged (prettier + eslint on staged files)
- commit-msg: commitlint with conventional commits

Create an initial commit with message: "feat: initial project scaffold"
```

#### Step 7.2 — GitHub Integration with Claude Code

Claude Code has built-in GitHub integration. Here's how to use it:

```bash
# Create a PR directly from Claude Code
# (Claude Code can use the gh CLI under the hood)

# In Claude Code:
Create a GitHub PR for the retrieval pipeline implementation.
Title: "feat(retrieval): implement multi-hop RAG pipeline with re-ranking"
Description should cover:
- What changed (4-stage retrieval pipeline)
- How to test (run /project:check-interaction "ibuprofen, lisinopril")
- Architecture diagram in mermaid
```

#### Step 7.3 — Automated PR Reviews

Claude Code can be set up to automatically review PRs via GitHub Actions:

```yaml
# .github/workflows/claude-review.yml
name: Claude Code PR Review
on:
  pull_request:
    types: [opened, synchronize]

jobs:
  review:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Claude Code Review
        run: |
          npx @anthropic-ai/claude-code -p \
            "Review this PR for: TypeScript errors, missing tests, \
             security issues, and architecture compliance with CLAUDE.md. \
             Comment on specific lines."
        env:
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
```

**CCA Exam Tip:** The `-p` flag runs Claude Code in **non-interactive (print) mode**. Without it, CI jobs hang indefinitely waiting for user input. This is directly tested on the exam.

---

### PHASE 8: Subagents, Skills, Hooks & Plugins (BONUS)
**Covers:** Goes beyond your 57% target into `Hooks and the SDK` modules

This section covers advanced topics. Even though they're beyond your 57% target, they're tested on the CCA exam and will make your project significantly more impressive.

#### Subagents

Subagents are isolated Claude Code instances with their own context. Use them for heavy tasks:

```
# In Claude Code, spawn a subagent:
Use a subagent to analyze all 50 drug label JSON files in data/raw/
and create a report of which drugs have the most interaction warnings.
The subagent should work independently and return just the summary.
```

**When to use subagents vs. skills:**
- **Subagents** = isolated context, own conversation, for heavy/independent tasks
- **Skills** = run in the main agent's context, for providing expertise/instructions

#### Skills

Skills are reusable markdown instructions that Claude Code automatically applies:

```bash
# Create a skill for this project
mkdir -p .claude/skills

# .claude/skills/angular-component.md
```

```markdown
---
name: angular-component
description: Create a new Angular component following project conventions
---

When creating Angular components:
1. Use standalone components (Angular 19 default)
2. Import Angular Material modules directly in the component
3. Use OnPush change detection strategy
4. Create a corresponding .spec.ts test file
5. Use Tailwind CSS utilities for layout, Material for interactive elements
6. All HTTP data flows through NgRx effects, never direct subscription in components
7. Use Angular signals for local component state where appropriate
```

#### Hooks

Hooks are shell scripts triggered by Claude Code lifecycle events:

**`.claude/hooks/pre-commit-check.sh`** — Runs before Claude Code commits:
```bash
#!/bin/bash
# Hook: PreCommit — runs before Claude Code makes a git commit
# Ensures all tests pass before allowing commit

echo "Running pre-commit checks..."
cd server && npx jest --bail --silent
if [ $? -ne 0 ]; then
  echo "BLOCKED: Server tests failing. Fix before committing."
  exit 1
fi
echo "All checks passed."
```

**`.claude/hooks/post-edit-lint.sh`** — Runs after Claude Code edits a file:
```bash
#!/bin/bash
# Hook: PostEdit — runs after Claude Code modifies a file
# Auto-formats with prettier

FILE="$1"
if [[ "$FILE" == *.ts || "$FILE" == *.html || "$FILE" == *.scss ]]; then
  npx prettier --write "$FILE"
  echo "Auto-formatted: $FILE"
fi
```

**CCA Exam Tip:** Hooks execute in the shell, NOT in the LLM. They add behavior to Claude Code's lifecycle events. The exam tests whether you know the difference between hooks (shell automation), skills (markdown instructions), custom commands (prompt templates), and subagents (isolated contexts).

---

## 8. CLAUDE.md & Context Engineering (Deep Dive)

### CLAUDE.md Hierarchy

```
~/.claude/CLAUDE.md          ← User-level (your personal preferences)
./CLAUDE.md                   ← Project-level (team-shared conventions)
./server/CLAUDE.md            ← Directory-level (backend-specific rules)
./client/CLAUDE.md            ← Directory-level (frontend-specific rules)
```

Claude Code reads ALL applicable CLAUDE.md files and merges them. Project-level is the most important for team collaboration.

### Context Engineering Best Practices

1. **Be specific in CLAUDE.md** — "Use Zod for validation" is better than "validate inputs"
2. **Include anti-patterns** — "NEVER use console.log, use Winston" prevents bad habits
3. **Reference architecture** — Claude Code performs better when it knows the big picture
4. **Keep it updated** — Update CLAUDE.md as decisions evolve
5. **Use @ mentions** — `@server/src/services/retrieval/pipeline.ts` adds exactly one file to context
6. **Compact at 50-70%** — Don't wait until context is full

---

## 9. Custom Commands (Quick Reference)

| Command | File | Usage |
|---|---|---|
| `/project:ingest` | `.claude/commands/ingest.md` | `/project:ingest 500` |
| `/project:test` | `.claude/commands/test.md` | `/project:test server` |
| `/project:add-drug` | `.claude/commands/add-drug.md` | `/project:add-drug "Lipitor"` |
| `/project:check-interaction` | `.claude/commands/check-interaction.md` | `/project:check-interaction "ibuprofen, lisinopril"` |
| `/project:review` | `.claude/commands/review.md` | `/project:review server/src/services/` |

---

## 10. MCP Servers (Quick Reference)

| MCP Server | Purpose | Config Key |
|---|---|---|
| `@anthropic-ai/mcp-playwright` | Browser automation for E2E testing | `playwright` |
| `@anthropic-ai/mcp-filesystem` | Enhanced file system access | `filesystem` |
| Custom `chroma-mcp.ts` | Expose vector store as MCP tool | `chroma` |

---

## 11. GitHub Integration (Quick Reference)

| Feature | How |
|---|---|
| Create PR from Claude Code | Ask Claude Code to create a PR; it uses `gh` CLI |
| Automated PR review | GitHub Action with `claude-code -p` (print mode) |
| Conventional commits | husky + commitlint enforce `feat:`, `fix:`, `chore:` prefixes |
| Pre-commit quality | lint-staged runs prettier + eslint on staged files |

---

## 12. Subagents, Skills & Plugins (Quick Reference)

| Concept | Location | Purpose |
|---|---|---|
| **Skills** | `.claude/skills/*.md` | Reusable instructions Claude auto-applies |
| **Subagents** | Spawned in conversation | Isolated context for heavy tasks |
| **Custom Commands** | `.claude/commands/*.md` | Prompt templates invoked with `/project:name` |
| **Hooks** | `.claude/hooks/*.sh` | Shell scripts on lifecycle events |
| **Plugins** | External packages | Shared skills distributed via npm/git |
| **CLAUDE.md** | Project root | Persistent project context |

### Where to Find Skills

- **Official Anthropic course on Skills:** https://anthropic.skilljar.com (course: "Introduction to Agent Skills")
- **Community skills marketplace:** Search GitHub for `claude-code-skills`
- **Create your own:** `.claude/skills/SKILL.md` with frontmatter (`name`, `description`)
- **Enterprise distribution:** Managed settings push skills org-wide

---

## 13. Hooks (Quick Reference)

| Hook Event | When It Fires | Use Case |
|---|---|---|
| PreCommit | Before Claude Code commits | Run tests, block if failing |
| PostEdit | After Claude Code edits a file | Auto-format, auto-lint |
| PreToolUse | Before a tool call executes | Block dangerous commands |
| PostToolUse | After a tool call completes | Log actions, notify |

---

## 14. Demo Script — 4 Cases

### Demo 1: Common Interaction (Basic RAG Accuracy)
- **Input:** Ibuprofen + Lisinopril
- **Expected:** Major interaction — NSAIDs reduce antihypertensive effect
- **Proves:** Basic retrieval + citation accuracy

### Demo 2: Multi-Drug Complex Query
- **Input:** Warfarin + Fish Oil + Vitamin E + Aspirin
- **Expected:** Multiple bleeding risk interactions
- **Proves:** Multi-hop retrieval, query decomposition

### Demo 3: No Known Interaction (Anti-Hallucination)
- **Input:** Acetaminophen + Atorvastatin
- **Expected:** "No significant interaction found"
- **Proves:** System doesn't hallucinate — vanilla LLMs often fabricate "liver concerns" here

### Demo 4: Brand Name Resolution
- **Input:** "Motrin" + "Prinivil"
- **Expected:** Same as Demo 1 (resolved via RxNorm)
- **Proves:** Synonym resolution layer works transparently

---

## 15. CCA Foundations Exam Alignment

Your project covers these CCA exam domains:

| Domain | Weight | What Your Project Covers |
|---|---|---|
| **D1: Agentic Architecture** | 27% | RAG pipeline as an agentic loop (plan → retrieve → rank → generate → cite) |
| **D2: Tool Design & MCP** | 18% | MCP server for ChromaDB, Playwright MCP for testing, tool boundary design |
| **D3: Claude Code Config** | 20% | CLAUDE.md hierarchy, custom commands, GitHub integration, hooks, -p flag |
| **D4: Prompt Engineering** | 20% | System prompt with citation enforcement, structured output with Zod, confidence calibration |
| **D5: Context Management** | 15% | /compact and /clear strategies, @ mentions, CLAUDE.md as persistent context |

### Key Exam Tips from This Project

1. **`-p` flag** = non-interactive mode for CI/CD. Without it, jobs hang.
2. **CLAUDE.md hierarchy** = user → project → directory. Project-level is team-shared.
3. **Context window** = compact at 50-70%, clear at 90%+.
4. **Subagents vs. Skills** = subagents have isolated context; skills run in main context.
5. **MCP primitives** = Tools (actions), Resources (data), Prompts (templates).
6. **Hooks vs. Commands** = hooks are shell scripts on lifecycle events; commands are prompt templates.
7. **Anti-patterns tested on exam:** stuffing everything in one prompt, not using CLAUDE.md, ignoring context limits, running CI without `-p` flag.

---

## 16. Resources & Links

### Anthropic Official (Free)

| Resource | URL |
|---|---|
| Claude Code in Action (Skilljar) | https://anthropic.skilljar.com/claude-code-in-action |
| Introduction to Agent Skills | https://anthropic.skilljar.com/introduction-to-agent-skills |
| Introduction to Subagents | https://anthropic.skilljar.com/ (check "Introduction to sub-agents in Claude Code") |
| Building with the Claude API | https://anthropic.skilljar.com/claude-with-the-anthropic-api |
| Intro to MCP | https://anthropic.skilljar.com/ (search "Intro to Model Context Protocol") |
| MCP Advanced Topics | https://anthropic.skilljar.com/ (search "MCP: Advanced Topics") |
| All 13 Anthropic Academy courses | https://anthropic.skilljar.com/ |
| CCA Foundations Access Request | https://anthropic.skilljar.com/claude-certified-architect-foundations-access-request |
| Claude Partner Network | https://claude.com/partners |

### Data Sources

| Resource | URL |
|---|---|
| openFDA API | https://open.fda.gov/apis/ |
| RxNorm API | https://rxnav.nlm.nih.gov/REST/ |
| DailyMed | https://dailymed.nlm.nih.gov/dailymed/ |
| DrugBank Open Data | https://go.drugbank.com/releases/latest#open-data |

### Community Study Materials

| Resource | URL |
|---|---|
| CCA Study Guide (GitHub) | https://github.com/paullarionov/claude-certified-architect |
| Claude Certifications (Free) | https://claudecertifications.com/ |
| Claude Code Ultimate Guide | https://github.com/FlorianBruniaux/claude-code-ultimate-guide |

### Angular + Express.js Documentation

| Resource | URL |
|---|---|
| Angular 19 Docs | https://angular.dev/ |
| Angular Material | https://material.angular.io/ |
| NgRx Docs | https://ngrx.io/ |
| Express.js Guide | https://expressjs.com/ |
| LangChain.js Docs | https://js.langchain.com/ |
| ChromaDB Docs | https://docs.trychroma.com/ |

---

## Implementation Order (Summary)

| Step | Phase | Claude Code Curriculum Module | Time |
|---|---|---|---|
| 0 | Read theory modules | Introduction, What is a coding assistant?, Course Overview | 1 hr |
| 1 | Install Claude Code + init project | Claude Code setup, Project setup | 1-2 hr |
| 2 | Create CLAUDE.md + practice context | Adding context, Controlling context | 1 hr |
| 3 | Build Express.js backend (6 sub-steps) | Making changes, Claude Code in action | 8-12 hr |
| 4 | Build Angular 19 frontend | Making changes | 6-8 hr |
| 5 | Create custom commands | Custom commands | 1 hr |
| 6 | Configure MCP servers | MCP servers with Claude Code | 2-3 hr |
| 7 | GitHub integration + CI/CD | GitHub integration | 2-3 hr |
| 8 | Skills, subagents, hooks (bonus) | Hooks and the SDK | 3-4 hr |
| 9 | Demo cases + polish | (practical application) | 2-3 hr |
| **Total** | | **57%+ of Claude Code in Action** | **~25-35 hr** |

---

*End of combined project brief + learning guide. Paste this into a new Claude Code session to begin building. Start with Phase 0 (theory), then Phase 1 (setup), and work through sequentially.*
