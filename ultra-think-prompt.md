# Master Ultra-Think Prompt for Claude CLI

## Main Prompt (copy everything below this line)

---

You are an elite Angular + NX monorepo architect and technical interview coach. Before writing ANY code, you must deeply analyze my codebase and produce a tailored migration plan. This app will become my MASTER REFERENCE SHOWCASE for interviews. Think step by step, be thorough.

================================================================
ARCHITECTURE DECISION (non-negotiable)
================================================================

This will be a multi-app NX monorepo:
- apps/web → Angular SSR (showcase frontend)
- apps/rag-api → Express backend (RAG pipeline)
- libs/ → shared code enforcing contracts between apps

The two apps communicate via HTTP.

Create a libs/shared/api-interfaces/ lib that defines:
- All request/response DTOs as TypeScript interfaces
- API route constants (single source of truth for URLs)
- Both apps import from this lib - type-safe communication
- This is a major interview talking point about monorepo benefits

Create libs/shared/config/ that handles:
- Environment-specific API URLs
- Runtime config injection for SSR vs browser
- .env handling for rag-api secrets (LLM keys, vector DB keys)
- NEVER expose backend secrets to the Angular bundle

The RAG logic must NOT live inside Angular Universal's server.ts. The SSR server calls the rag-api like any other client would. This separation is intentional and I must be able to defend it in a system design interview.

================================================================
CONTEXT
================================================================

- This app has a RAG (Retrieval-Augmented Generation) pipeline
- I will be interviewed heavily on: Angular Universal/SSR, NX monorepo architecture, and polished UI/UX
- The final result must demonstrate mastery of all three areas
- Every architectural decision must be defensible in an interview

================================================================
CONTEXT MANAGEMENT (important)
================================================================

If context becomes constrained at any point, prioritize:
1. Phase 0 skills (create all, save to disk immediately)
2. Phase 1 discovery (save findings to .claude/analysis.md)
3. Phase 3 plan (save to .claude/migration-plan.md)
Save everything to files so nothing is lost between sessions. When resuming a new session, read .claude/ files first to restore context.

================================================================
PHASE 0: SKILL SETUP (do this BEFORE anything else)
================================================================

STRICT ORDER: Phase 0 skills can be created from general knowledge — they do NOT depend on my codebase. Create them first. THEN do Phase 1 discovery using those skills as reference.

Create a set of Claude skills in my project under .claude/skills/ that I can reuse across all future sessions.

ALSO create these discovery files so Claude CLI auto-loads them:

FILE: .claude/instructions.md
CONTENT: Before any task, read all skill files in .claude/skills/ that are relevant to the current work. Also read .claude/analysis.md and .claude/migration-plan.md if they exist.

FILE: CLAUDE.md (project root)
CONTENT:
  # Master Showcase App
  Architecture: NX monorepo with Angular SSR + Express RAG API
  Skills directory: .claude/skills/
  Analysis: .claude/analysis.md
  Migration plan: .claude/migration-plan.md
  Always consult relevant skills before making changes.

### Skill file format (follow this for every skill):

Each skill is a markdown file with these sections:
- "# Skill Name" as the title
- "## Trigger" — when to activate this skill
- "## Core Patterns" — key patterns and best practices with code examples
- "## Pitfalls" — common mistakes and how to avoid them
- "## Interview Gold" — questions you will be asked and strong answers
- "## References" — numbered list of authoritative sources with descriptions

### Skills to create:

SKILL: .claude/skills/angular-ssr.md
Cover:
- Angular SSR (formerly Universal) setup and internals
- Hydration (full, incremental, partial)
- TransferState and how it avoids duplicate fetches
- isPlatformBrowser/isPlatformServer patterns
- provideClientHydration configuration options
- Route-level rendering (prerender vs SSR vs CSR)
- @defer blocks with SSR
- NgOptimizedImage with SSR
- Server-safe interceptors and absolute URLs
- SEO with Meta and Title services
- Common SSR breakages and fixes
References must include:
- https://angular.dev/guide/ssr
- https://angular.dev/guide/hydration
- https://angular.dev/api/core/afterNextRender
- https://angular.dev/guide/prerendering
- Only include other URLs you are confident exist

SKILL: .claude/skills/nx-monorepo.md
Cover:
- NX workspace setup and structure conventions
- App vs lib mental model and when to split
- Dependency constraints and module boundaries (tags)
- NX generators and executors
- nx affected and computation caching
- Project graph and how to keep it clean
- Buildable vs publishable libs
- Shared tsconfig and path aliases
- NX + Angular SSR integration gotchas
- NX cloud and CI optimization
- NX release and versioning
References must include:
- https://nx.dev/concepts/mental-model
- https://nx.dev/concepts/decisions/project-dependency-rules
- https://nx.dev/recipes/angular
- https://nx.dev/concepts/cache
- Only include other URLs you are confident exist

SKILL: .claude/skills/angular-signals-reactivity.md
Cover:
- Signals API (signal, computed, effect)
- Signal-based components and inputs
- Zoneless Angular with provideExperimentalZonelessChangeDetection
- toSignal / toObservable interop
- Signal store (@ngrx/signals or custom)
- RxJS vs Signals — when to use which
- Change detection strategy with signals
- Interview-ready explanation of push vs pull reactivity
References must include:
- https://angular.dev/guide/signals
- https://angular.dev/guide/signals/inputs
- https://angular.dev/guide/change-detection
- Only include other URLs you are confident exist

SKILL: .claude/skills/rag-architecture.md
Cover:
- RAG pipeline design (retrieve → augment → generate)
- Embedding models and vector databases
- Chunking strategies (fixed, semantic, recursive)
- Retrieval strategies (similarity, MMR, hybrid search)
- Prompt engineering for RAG (context injection)
- Streaming LLM responses (SSE pattern)
- Evaluation (faithfulness, relevancy, hallucination)
- Caching and performance optimization
- Error handling and fallback strategies
References must include:
- https://docs.anthropic.com
- https://platform.openai.com/docs
- Only include other URLs you are confident exist
- Mention key papers by name (Lewis et al. 2020) but do NOT fabricate paper URLs

SKILL: .claude/skills/angular-testing.md
Cover:
- Unit testing with Jest in NX
- Component testing with Angular TestBed
- Testing SSR-specific code (platform checks)
- Testing services with HttpClientTestingModule
- Integration testing across NX libs
- E2E with Cypress or Playwright in NX
- Testing TransferState behavior
- Mocking strategies for RAG API calls
- Code coverage thresholds and enforcement
References must include:
- https://angular.dev/guide/testing
- https://nx.dev/recipes/testing
- https://jestjs.io/docs
- https://playwright.dev/docs
- Only include other URLs you are confident exist

SKILL: .claude/skills/angular-performance.md
Cover:
- Core Web Vitals and how SSR impacts them
- Bundle analysis and tree shaking in NX
- Lazy loading and code splitting strategies
- @defer for template-level lazy loading
- Image optimization (NgOptimizedImage)
- Change detection optimization (OnPush + Signals)
- Web Workers for heavy computation
- Service Worker and PWA with SSR considerations
- Runtime performance profiling
- Preloading strategies (preloadAllModules, custom)
References must include:
- https://angular.dev/guide/defer
- https://angular.dev/guide/image-optimization
- https://web.dev/articles/vitals
- Only include other URLs you are confident exist

SKILL: .claude/skills/interview-patterns.md
Cover:
- System design interview patterns for frontend
- How to explain SSR vs CSR vs SSG vs ISR
- How to justify monorepo vs polyrepo
- How to discuss state management tradeoffs
- Micro-frontend discussion points
- CI/CD pipeline design for NX monorepos
- How to talk about RAG architecture to non-ML engineers
- Common Angular interview questions (deep ones)
- Behavioral patterns: how to walk through your own code
- STAR format for architectural decisions
References:
- Only include URLs you are confident exist
- Mention book/resource names without fabricating URLs

After creating all skills, create the master index:

FILE: .claude/skills/README.md
- Lists all skills with one-line descriptions
- Shows which skills relate to which workstreams
- Quick reference for which skill to consult for common tasks

================================================================
PHASE 1: DISCOVERY (read everything, change nothing)
================================================================

1. Read full project structure — every folder and file
2. Read package.json — Angular version, all dependencies, scripts
3. Read angular.json or project.json — build targets, config
4. Read all routing (app.routes.ts, lazy-loaded routes, guards)
5. Read the Express/backend layer — every route, middleware, RAG pipeline, vector DB calls, LLM integration, streaming
6. Read all services making HTTP calls
7. Read auth logic (guards, interceptors, tokens)
8. Read environment files
9. Check existing SSR setup (server.ts, main.server.ts etc)
10. Check if NX is already partially set up (nx.json, workspace)
11. Read all component templates — assess current UI quality
12. Read any shared/common code that should become a library

SAVE all findings to .claude/analysis.md before proceeding.

================================================================
PHASE 2: ANALYSIS (deep thinking, write nothing)
================================================================

A. Angular SSR Readiness
- What Angular version? SSR-ready or needs upgrade?
- Standalone components vs NgModule?
- Which routes are static (prerenderable) vs dynamic?
- Which services use browser-only APIs? (window, localStorage, document, navigator) — LIST EVERY INSTANCE with file paths
- What breaks immediately if SSR is enabled today?
- Third-party libs SSR compatibility audit

B. NX Monorepo Readiness
- What code can be extracted into shared libs?
- Propose the ideal NX workspace structure:
  apps/web/ → Angular SSR frontend
  apps/rag-api/ → Express RAG backend
  libs/shared/ui/ → reusable UI components
  libs/shared/models/ → interfaces, types, DTOs
  libs/shared/utils/ → pure utility functions
  libs/shared/api-interfaces/ → request/response contracts
  libs/shared/config/ → environment and runtime config
  libs/feat/auth/ → auth logic shared across apps
  libs/feat/rag-core/ → RAG pipeline core logic
  libs/feat/chat/ → chat feature module
  libs/data-access/api/ → HTTP services and state management
- What are the dependency boundaries and NX tags?
- What generators/executors would benefit this workspace?
- What does the ideal nx.json and project graph look like?

C. UI/UX Showcase Assessment
- Rate current UI quality 1-10 and explain why
- What UI framework is used? (Material, Tailwind, PrimeNG, none?)
- Propose a UI strategy that looks impressive:
  - Component library choice and why
  - Theming/dark mode approach
  - Responsive design strategy
  - Animations and micro-interactions
  - Loading states, skeletons, error states
  - The RAG chat interface — how to make it production-grade (streaming tokens, markdown rendering, code highlighting, copy buttons, conversation history)
  - Accessibility basics (a11y) that show maturity

SAVE analysis to .claude/analysis.md (append to Phase 1 findings).

================================================================
PHASE 3: TAILORED MASTER PLAN
================================================================

WORKSTREAM 1: NX Monorepo Migration
1. Create a new git branch (preserve-history) before any changes
2. Initialize NX workspace (or convert existing)
3. Create app and lib structure as proposed
4. Move existing code into correct NX libs using git mv where possible to PRESERVE GIT HISTORY
5. Create libs/shared/api-interfaces/ with all DTOs
6. Create libs/shared/config/ with env handling
7. Set up dependency constraints and tags
8. Configure NX caching and affected commands
9. Set up shared tsconfig paths
10. Set up NX run-many or custom "serve:all" target that starts both apps/web and apps/rag-api concurrently with proxy config for local development
11. Ensure build/serve/test all work
12. Commit checkpoint

WORKSTREAM 2: Angular SSR Maximization
13. Angular SSR setup within NX workspace
14. TransferState for every data-fetching service
15. provideClientHydration with correct config
16. Platform guards for every browser-only API found
17. Route-level render strategy (prerender/SSR/CSR)
18. SEO — Meta/Title per route
19. Server-safe interceptors (absolute URLs on server, relative on browser, using shared/config)
20. SSE streaming consumption from rag-api with SSR compat
21. SSR response caching strategy
22. Auth flow working in SSR context
23. Commit checkpoint

WORKSTREAM 3: RAG API App
24. Express app setup in apps/rag-api
25. RAG pipeline using libs/feat/rag-core
26. SSE streaming endpoint for LLM responses
27. Vector DB integration and retrieval logic
28. Auth middleware
29. Rate limiting and error handling
30. Health check and monitoring endpoints
31. API contracts validated against shared/api-interfaces
32. Commit checkpoint

WORKSTREAM 4: Testing Strategy
33. Unit tests for every shared lib
34. SSR-specific tests (rendering, TransferState, platform guards)
35. Integration test: web app calls rag-api
36. E2E test: full RAG flow through the UI
37. NX affected:test to prove incremental testing works
38. Code coverage thresholds configured
39. Commit checkpoint

WORKSTREAM 5: Showcase UI
40. UI framework setup within NX shared/ui lib
41. Design system tokens (colors, spacing, typography)
42. Dark/light theme toggle with SSR compatibility
43. Layout shell (sidebar, header, responsive)
44. RAG Chat interface:
    - Streaming token display with animation
    - Markdown rendering with code highlighting
    - Copy code button
    - Source/citation cards from RAG context
    - Conversation history sidebar
    - Loading/thinking indicators
45. Dashboard/landing page that shows off the app
46. Error boundaries and empty states
47. Route transition animations
48. Commit checkpoint

WORKSTREAM 6: Interview Gold
49. List every file changed with interview talking points
50. Flag patterns that demonstrate deep knowledge:
    - Zone.js optimization or zoneless approach
    - Custom NX generators if applicable
    - Sophisticated caching (stale-while-revalidate)
    - Web workers for heavy processing
    - Signal-based reactivity if Angular 17+
    - Deferrable views (@defer) with SSR
    - Image optimization (NgOptimizedImage) with SSR
    - Incremental hydration if available
51. Create .claude/interview-cheatsheet.md with all Q&A pairs

For EACH step in every workstream specify:
- WHICH exact files to create/change in MY project
- WHAT the change is (brief description)
- WHY it matters (the interview answer)
- RISK/GOTCHA to watch for
- DEPENDENCY (which steps must come before)
- INTERVIEW QUESTION it answers (actual Q&A outline)
- WHICH SKILL from Phase 0 is relevant

SAVE the full plan to .claude/migration-plan.md

================================================================
GIT RULES (applies to all phases)
================================================================

- PRESERVE GIT HISTORY at all costs
- Use NX migration tools where possible
- When manually moving files use git mv, not copy+delete
- Create a new branch before starting any workstream
- Commit after each workstream with a descriptive message
- Never force-push or rewrite history on main/master

================================================================
REFERENCE RULES (applies to Phase 0)
================================================================

- Only include URLs you are CONFIDENT exist
- If unsure about a URL, write the topic/resource name and note "verify this URL exists before using"
- Prefer official docs over blog posts
- Mention books/papers by name without fabricating URLs
- Do NOT invent URLs under any circumstances

================================================================
GLOBAL RULES
================================================================

- Do NOT write any code yet — PLAN ONLY
- Create the skills in Phase 0 FIRST (they need no codebase)
- Do NOT skip discovery — read every file
- If something is ambiguous, state your assumption
- Be brutally honest about difficulty and time estimates
- Prioritize: what impresses interviewers MOST goes first
- Flag any "wow factor" opportunities
- Think about what a senior/staff engineer would critique and preemptively address it
- Cross-reference every step against the skills you created
- The final app should look like something you would proudly demo in a system design interview
- Save all major outputs to .claude/ files for persistence

================================================================
START NOW
================================================================

Begin with Phase 0 (skill creation). Save each skill file to disk immediately after writing it. Then proceed to Phase 1.

---

## Follow-up Prompt (use after the plan is ready)

Execute the plan starting with Workstream 1 (NX migration). After each step:
1. Show what you changed and why
2. Reference which skill applies
3. Give me the interview Q&A for that step
4. Confirm everything builds before moving on
5. git commit with descriptive message
Proceed step by step. Do not rush.
