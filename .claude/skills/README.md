# Skills Index — Medicine RAG Showcase

## Skills Directory

| Skill File | Description | When to Consult |
|-----------|-------------|----------------|
| [angular-ssr.md](angular-ssr.md) | Angular SSR setup, hydration, TransferState, platform guards, SEO | Adding/debugging SSR, configuring hydration, handling browser-only APIs |
| [nx-monorepo.md](nx-monorepo.md) | NX workspace mental model, app vs lib, module boundaries, affected commands, caching | Creating apps/libs, configuring tags, running CI, explaining NX decisions |
| [angular-signals-reactivity.md](angular-signals-reactivity.md) | Signals API, computed, effect, signal inputs, zoneless, toSignal/toObservable | Local component state, converting RxJS to signals, change detection optimization |
| [rag-architecture.md](rag-architecture.md) | RAG pipeline design, embeddings, ChromaDB, re-ranking, SSE streaming, confidence scoring | Any RAG pipeline work, retrieval service, generation service, chunking strategy |
| [angular-testing.md](angular-testing.md) | Jest in NX, TestBed, NgRx effect tests, SSR platform tests, TransferState tests, Cypress | Writing any test — unit, integration, E2E, SSR-specific |
| [angular-performance.md](angular-performance.md) | Core Web Vitals, @defer, NgOptimizedImage, bundle analysis, lazy loading, Web Workers | Performance optimization, bundle size reduction, LCP improvement |
| [interview-patterns.md](interview-patterns.md) | System design answers, STAR format, SSR vs CSR vs SSG, monorepo justification, common Q&A | Interview prep, code comments, architectural decision write-ups |

## Workstream → Skill Mapping

| Workstream | Primary Skills |
|-----------|---------------|
| NX Migration | nx-monorepo |
| Angular SSR | angular-ssr, angular-performance |
| RAG API | rag-architecture, (see express-route skill) |
| Testing | angular-testing |
| Showcase UI | angular-signals-reactivity, angular-performance, (see angular-component skill) |
| Interview Prep | interview-patterns + all skills |

## Quick Reference — Common Tasks

| Task | Read This |
|------|-----------|
| Add a new lib to the monorepo | nx-monorepo § Generate Apps and Libs |
| Fix "window is not defined" in SSR | angular-ssr § isPlatformBrowser / afterNextRender |
| Avoid duplicate HTTP on hydration | angular-ssr § TransferState |
| Make a component signal-based | angular-signals-reactivity § Signal-Based Inputs |
| Test an NgRx effect | angular-testing § NgRx Effect Tests |
| Explain the RAG pipeline in interview | rag-architecture § Interview Gold |
| Justify NX in interview | nx-monorepo § Interview Gold |
| Improve LCP score | angular-performance § NgOptimizedImage + SSR |
| Defer a heavy component | angular-performance § @defer |
