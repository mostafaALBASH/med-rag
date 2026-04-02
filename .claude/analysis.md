# Codebase Analysis — Medicine RAG Interaction Checker

_Generated: 2026-04-02 | Phase 1 & 2 of ultra-think-prompt.md execution_

---

## Phase 1: Discovery Findings

### Project Structure (current state)
```
c:\ws\med_rag\
├── client/              ← Angular 19 frontend (skeleton ~1%)
├── server/              ← Express backend (skeleton ~1%)
├── data/
│   ├── demo-cases.json  ← 4 test scenarios (NSAIDs, warfarin, acetaminophen, brand names)
│   └── synonyms.json    ← empty (populated by RxNorm lookups)
├── package.json         ← npm workspaces: ["server", "client"]
├── CLAUDE.md            ← project conventions
└── ultra-think-prompt.md ← NX migration master plan
```

### Frontend (client/)
- **Angular version:** 19.2.0
- **Architecture:** Standalone components only (no NgModules)
- **State:** NgRx 21.1 + Effects
- **UI:** Angular Material 19 + Tailwind CSS 3.4
- **Tests:** Jasmine/Karma (unit), Cypress 15 (E2E)
- **PWA:** ServiceWorker configured via `ngsw-config.json`
- **Implementation status:** ~1% (only scaffold)
  - `app.routes.ts`: EMPTY (no routes defined)
  - `app/services/`: EMPTY (`.gitkeep` only)
  - `app/store/`: EMPTY (`.gitkeep` only)
  - `app/components/`: EMPTY directories (debug-panel, drug-input, result-panel)
  - `app/models/`: EMPTY

### Backend (server/)
- **Runtime:** Express 5 + TypeScript (NodeNext modules)
- **LLM:** @anthropic-ai/sdk 0.81, @langchain/anthropic 1.3
- **Embeddings:** @xenova/transformers 2.17 (local, no API calls)
- **Vector DB:** chromadb 3.4
- **Validation:** Zod 4.3
- **Logging:** Winston 3.19
- **Tests:** Jest + Supertest
- **Implementation status:** ~1% (only health endpoint)
  - `server/src/index.ts`: health endpoint only
  - `server/src/config/index.ts`: TODO comment only
  - All services EMPTY: retrieval/, generation/, ingestion/, synonyms/
  - `server/src/routes/`: EMPTY
  - `server/src/middleware/`: EMPTY
  - `server/src/models/`: EMPTY

### No NX Setup
- No `nx.json`
- No `workspace.json`
- No `apps/` or `libs/` directories

---

## Phase 2: Analysis

### A. Angular SSR Readiness ✅ EXCELLENT

- **Angular 19.2** — SSR support via `@angular/ssr` is first-class
- **Standalone components** — optimal for SSR (no module overhead)
- **Browser-only API usage: ZERO** — all services/components are empty, no SSR blockers
- **Change detection: OnPush** prescribed in CLAUDE.md — ideal for SSR
- **ServiceWorker** — needs careful SSR coexistence config (exclude `index.html` from SW)
- **Routes: empty** — no route-level rendering strategy yet, clean slate

**SSR readiness: 10/10** (no migration work needed, it's greenfield)

### B. NX Monorepo Readiness ✅ EXCELLENT

**Code extractable into shared libs:**
- DTOs / API contracts (0 currently, need to create)
- HTTP service (0 currently, need to create)
- Theme/design tokens
- RxNorm/openFDA type definitions

**Migration approach: `create-nx-workspace` (not `nx init`)**
- Rationale: current layout (`client/`, `server/`) doesn't match NX convention (`apps/`). Fresh workspace gives clean NX scaffold.
- Risk: LOW — only ~50 lines of actual application code exist
- TS version constraint: server uses TS 6.0.2, client uses TS 5.7.2 — `tsconfig.base.json` must not prescribe version

**Proposed NX workspace:**
```
apps/web/           (Angular SSR — moved from client/)
apps/rag-api/       (Express RAG — moved from server/)
libs/shared/api-interfaces/   (new)
libs/shared/config/           (new)
libs/shared/ui/               (new)
libs/shared/models/           (new)
libs/shared/utils/            (new)
libs/feat/chat/               (new)
libs/feat/rag-core/           (new — optional, if logic is shared)
libs/data-access/api/         (new)
```

### C. UI/UX Showcase Assessment

**Current UI rating: 1/10**
- Only a placeholder Angular default template exists
- No application UI has been implemented

**UI framework:** Angular Material 19 + Tailwind CSS — excellent combination for showcase

**Strategy for impressive UI:**
1. Design tokens as CSS custom properties (interview: "theme system")
2. Dark/light toggle via `afterNextRender` (SSR-safe localStorage read)
3. Streaming token display with `EventSource` + NgRx signal store (wow factor: real-time RAG)
4. Markdown rendering via `ngx-markdown` + code highlighting via `ngx-highlightjs`
5. Citation cards showing FDA label source, section type, confidence
6. Skeleton loaders during retrieval (UX polish)
7. Split pane layout (drug input sidebar | results main area) via `angular-split`
8. Route transition animations

---

## Key Interview Talking Points (Identified During Analysis)

1. **`create-nx-workspace` choice** — deliberately chose NX architecture over extending npm workspaces to enable module boundaries and affected commands
2. **Section-based chunking** — semantic boundaries preserved from FDA labels
3. **Local embeddings** — no API call for embedding, @xenova runs in Node.js
4. **TransferState pattern** — prevents duplicate HTTP on SSR hydration
5. **Server-safe interceptor** — absolute URLs on server, relative in browser, single source via `libs/shared/config`
6. **SSE streaming** — real-time LLM token display using EventSource
7. **Confidence threshold** — explicit `not_found` response prevents hallucination
8. **Module boundaries** — `@nx/enforce-module-boundaries` ESLint rule enforced at lint time
