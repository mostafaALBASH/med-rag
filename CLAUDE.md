# Medicine RAG Interaction Checker — Master Showcase App

## Project Overview
A RAG-based medicine interaction safety checker. Users input medication names,
the system retrieves relevant FDA drug label sections from a vector store,
re-ranks them, and generates a cited, structured response.

This is a **master interview showcase** demonstrating: NX monorepo architecture, Angular 19 SSR, and a production-grade RAG pipeline.

## Architecture (NX Monorepo — Target State)
```
apps/web/                    ← Angular 19 SSR frontend
apps/rag-api/                ← Express RAG backend
libs/shared/api-interfaces/  ← DTOs + API route constants (type-safe contracts)
libs/shared/config/          ← env handling, runtime config injection (SSR-safe)
libs/shared/ui/              ← reusable UI components
libs/shared/models/          ← shared interfaces and types
libs/shared/utils/           ← pure utility functions
libs/feat/chat/              ← RAG chat feature module
libs/data-access/api/        ← HTTP services + NgRx state
```

- **Frontend:** Angular 19 + SSR + Angular Material + Tailwind CSS + NgRx
- **Backend:** Express.js + TypeScript (NodeNext modules)
- **RAG Pipeline:** @xenova/transformers → ChromaDB → cross-encoder re-ranking → Claude API (SSE streaming)
- **Data Sources:** openFDA API, RxNorm API, DailyMed

The RAG logic lives in `apps/rag-api/` — NOT in Angular's `server.ts`. The Angular SSR server calls rag-api over HTTP like the browser does. This separation is intentional and architecturally defensible.

## Skills Directory
`.claude/skills/` — consult relevant skills before making changes.
See `.claude/skills/README.md` for index.

## Context Files
- `.claude/analysis.md` — codebase discovery and analysis findings
- `.claude/migration-plan.md` — NX migration plan (created during migration)
- `.claude/interview-cheatsheet.md` — Q&A pairs for interview prep

## Code Conventions
- TypeScript strict mode everywhere (both apps and all libs)
- Standalone Angular components with OnPush change detection
- Angular signals for local state; NgRx for shared app state
- Backend: Express routes in `apps/rag-api/src/routes/`, business logic in `apps/rag-api/src/services/`
- Frontend: One component per feature folder, lazy-loaded routes
- Use Zod for all API request/response validation
- Use Winston for server logging (never console.log in production code)
- Use RxJS Observables in Angular services (never raw Promises)
- NgRx for all shared state (interaction results, loading states, drug list)
- All API responses: `{ success: boolean, data?: T, error?: string }`
- HTTP calls in NgRx Effects, NEVER in components

## Testing
- Backend: Jest + Supertest
- Frontend: Jest (via NX preset) for unit; Cypress for E2E
- Every new service must have a corresponding `.spec.ts` file
- Mock all external APIs (openFDA, RxNorm, ChromaDB, Anthropic)

## Key RAG Decisions
- Chunking strategy: Section-based (not token-window). Each chunk = one section of one drug label
- Embedding model: all-MiniLM-L6-v2 via @xenova/transformers (runs locally — no API calls)
- Re-ranker: cross-encoder/ms-marco-MiniLM-L6-v2 via @xenova/transformers
- Synonym resolution happens at query time, not index time (RxNorm API + 24h cache)
- Confidence scoring: high (>0.8), medium (>0.5), low (<0.5), not_found (<0.2)
- Never fabricate interactions — if confidence is not_found, return safe fallback message
- Every claim cites [1], [2] referencing context chunks

## Important Paths
- openFDA endpoint: https://api.fda.gov/drug/label.json
- RxNorm endpoint: https://rxnav.nlm.nih.gov/REST/
- ChromaDB collection name: "drug_labels"
- API route constants: `@med-rag/shared/api-interfaces` (single source of truth)

## Skill Usage Policy — Always Apply Relevant Skills

Before starting ANY task, scan all skills in .claude/skills/ to find every skill that matches the current request. Always apply ALL relevant skills together. Never skip this step.

### Skill Categories and When to Apply:

**UX/UI & Design:**
agentic-ux-design-relationship-centric-inter..., bencium-aeo, bencium-controlled-ux-designer, bencium-impact-designer, bencium-innovative-ux-designer, brand-guidelines, design-audit, frontend-design, human-architect-mindset, negentropy-lens, renaissance-architecture, ui-typography, vanity-engineering-review
→ Apply on ANY frontend, styling, layout, design system, UX review, or visual task.

**Angular Specific:**
angular-component, ngrx-store, angular-signals-reactivity.md, angular-ssr.md, angular-testing.md, angular-performance.md, nx-monorepo.md, express-route
→ Apply on ANY Angular component, state management, SSR, routing, testing, or performance task.

**Code Quality & Testing:**
api-testing, webapp-testing, bencium-code-conventions, angular-testing.md
→ Apply on ANY testing, debugging, code review, or quality task.

**Architecture & Patterns:**
renaissance-architecture, rag-architecture.md, rag-pipeline, human-architect-mindset, negentropy-lens
→ Apply on ANY architecture decisions, system design, or structural refactoring.

**DevOps & Tooling:**
ci-cd, mcp-builder, skill-creator, nx-monorepo.md
→ Apply on ANY build, deploy, pipeline, or tooling task.

**Communication & Process:**
adaptive-communication, interview-patterns.md, analysis.md
→ Apply on ANY documentation, communication, planning, or interview prep task.

**API & Backend:**
claude-api, express-route, api-testing
→ Apply on ANY API design, backend route, or integration task.

### Rules:
1. ALWAYS scan skills before starting work — no exceptions.
2. Apply EVERY matching skill, not just one.
3. If a task spans multiple categories, combine skills from all relevant categories.
4. After completing a task, list which skills you applied so I can verify.
5. If you're unsure whether a skill applies, apply it anyway — better to over-apply than miss one.
6. Also check the standalone .md files in .claude/skills/ root — they contain important Angular and architecture guidelines.