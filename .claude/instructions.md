# Claude Code Instructions — Medicine RAG Showcase

Before any task, perform the following context restoration:

## 1. Read relevant skills

Check `.claude/skills/README.md` to identify which skill files apply to the current task, then read those skill files. Relevant skills are indicated by the "Workstream → Skill Mapping" table.

## 2. Restore project context (if files exist)

- Read `.claude/analysis.md` if it exists — contains codebase discovery findings
- Read `.claude/migration-plan.md` if it exists — contains the full NX migration plan

## 3. Architecture reminder

This app is an NX monorepo:
- `apps/web/` → Angular 19 SSR frontend
- `apps/rag-api/` → Express RAG backend
- `libs/shared/api-interfaces/` → DTOs + route constants (type-safe contracts)
- `libs/shared/config/` → env handling, runtime config injection
- `libs/shared/ui/` → reusable UI components
- `libs/feat/chat/` → RAG chat feature
- `libs/data-access/api/` → HTTP services + NgRx state

The RAG logic lives in `apps/rag-api/`, NOT in Angular's `server.ts`. The Angular SSR server calls `rag-api` over HTTP like any other client.

## 4. Code conventions

- TypeScript strict mode everywhere
- Standalone Angular components with OnPush
- Angular signals for local state, NgRx for shared state
- Zod for all request/response validation
- Winston for server logging (never console.log)
- RxJS Observables in Angular services (never raw Promises)
- Every new service must have a `.spec.ts` file
- Swagger-jsdoc on every Express route handler
- `{ success: boolean, data?: T, error?: string }` response format
