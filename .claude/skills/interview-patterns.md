# Interview Patterns

## Trigger
Activate when: preparing interview answers, explaining architectural decisions, writing interview cheatsheets, discussing system design, or adding interview-oriented comments to code.

## Core Patterns

### 1. STAR Format for Architectural Decisions
```
Situation: What was the problem/context?
Task: What did you need to achieve?
Action: What specific decision did you make?
Result: What was the outcome/benefit?
```

Example:
> "The existing app used a plain npm workspace. SSR I needed was complex to retrofit into the existing Angular setup. I decided to migrate to NX monorepo with `create-nx-workspace`. This gave us enforced module boundaries (detected 3 circular deps on day 1), affected commands that cut CI time by 60%, and a clean path to add SSR through the NX Angular generator."

### 2. How to Explain SSR vs CSR vs SSG vs ISR

| Strategy | When to Use | Trade-off |
|----------|-------------|-----------|
| **SSR** | Dynamic content (personalized, real-time) | Server load, TTFB |
| **CSR** | Highly interactive, behind auth | SEO blind, slow FCP |
| **SSG** | Static content (docs, marketing) | Stale data, rebuild on change |
| **ISR** | Mostly static with periodic updates | Complexity, CDN dependency |

For this app: "The interaction query page is SSR (dynamic, SEO-valuable medical content). The landing page is Prerender (static). The chat interface is CSR (highly interactive, behind user session)."

### 3. How to Justify Monorepo vs Polyrepo

**Monorepo wins when:**
- Teams share code (DTOs, UI components, utilities)
- Atomic commits across multiple packages
- You want a single lint/test/build pipeline
- You need to enforce API contracts between apps

**Polyrepo wins when:**
- Teams are fully independent with no shared code
- Different release cadences
- Different tech stacks
- Regulatory/compliance separation required

For this app: "The Angular frontend and Express backend share TypeScript DTOs in `libs/shared/api-interfaces`. Without a monorepo, we'd either duplicate the types or publish an npm package for every DTO change. The monorepo makes type-safe end-to-end contracts trivial."

### 4. State Management Tradeoffs

| Option | Complexity | Use Case |
|--------|-----------|----------|
| Local signals | Low | Form state, toggle, local UI |
| Signal Store | Medium | Feature-level state, 1-3 components |
| NgRx full | High | App-wide state, DevTools, Effects |

"I use NgRx for the interaction results because: (1) Multiple components need to read the same state (result panel, confidence badge, citation list). (2) The async flow (loading → success/failure) benefits from Effects with clear action trail. (3) Redux DevTools make debugging time-travel easy during demos."

### 5. How to Explain RAG Architecture to Non-ML Engineers
"Think of it as a smart search + summarize pipeline. Instead of asking an AI to memorize all drug interactions (which would be outdated and hallucinated), we store the actual FDA drug labels in a database. When you ask about warfarin + aspirin, we: (1) Find the 5 most relevant FDA label sections about those two drugs. (2) Give those sections to Claude as context. (3) Claude summarizes and cites. It's like a very fast medical librarian who reads the relevant pages before answering."

### 6. How to Walk Through Your Own Code in an Interview

1. **Start with the data flow**, not the file structure
2. **Mention the key decision** for each layer ("I chose section-based chunking because...")
3. **Reference trade-offs you considered** ("I evaluated token-window chunking but rejected it because...")
4. **Have numbers ready**: embedding dimensions (384), confidence thresholds (0.8/0.5), re-ranking top-k (5 from 20)
5. **Point to interview-annotated comments** in code: `// INTERVIEW: cross-encoder re-ranking — why this is more accurate than bi-encoder`

### 7. Common Deep Angular Questions

**Q: Explain Angular's change detection mechanism.**
A: "Zone.js monkey-patches async operations and notifies Angular to run change detection after each one. Angular then walks the component tree from root, checking each component for changes. With OnPush, Angular only checks a component if its inputs changed or an async pipe emitted. With signals, change detection is surgery-precise — only components that read a changed signal are rechecked."

**Q: What is the difference between `inject()` and constructor injection?**
A: "`inject()` is a function that can be called anywhere in injection context (constructor, field initializer, factory function, guards, interceptors). Constructor injection is tied to class constructors. `inject()` enables modern patterns like: injection in standalone functions, DI in `computed()` blocks when using signal stores, and injection in `@defer` prefetch triggers."

**Q: What are Angular standalone components?**
A: "In NgModule architecture, components must be declared in a module that manages their dependencies. Standalone components declare their own imports directly in the `@Component` decorator. Benefits: no boilerplate NgModules, tree-shakeable imports, easier lazy loading, simpler testing (no module setup). Angular 19 defaults to standalone — `ng generate` no longer creates modules."

**Q: Explain hydration and why it matters.**
A: "Without hydration, Angular destroys the server-rendered DOM and rebuilds it from scratch after JS loads — causing a flash of blank content. With hydration (`provideClientHydration`), Angular re-uses the existing server DOM, attaches event listeners in place, and avoids re-rendering. `withEventReplay()` captures clicks/keystrokes before hydration completes and replays them after, preventing lost interactions."

### 8. CI/CD Pipeline Design for NX Monorepos
```yaml
# Key optimization: nx affected
- name: Get affected projects
  run: npx nx show projects --affected --base=origin/main --head=HEAD > affected.txt

- name: Test affected
  run: npx nx affected:test --base=origin/main --head=HEAD --parallel=3

- name: Build affected
  run: npx nx affected:build --base=origin/main --head=HEAD
```

**Talking point:** "Without `nx affected`, every CI run rebuilds and retests all 10+ libs even if only one changed. With affected commands, PRs that only touch `libs/feat/chat` only test the chat lib and the web app — not the rag-api or other libs."

### 9. Micro-Frontend Discussion
"This app is NOT a micro-frontend because both apps (web and rag-api) are not frontend apps — rag-api is a backend service. If the app scaled to multiple independent frontend teams (e.g., a drug lookup UI and a clinical decision support UI), I'd consider Module Federation with NX. But for a two-person team with one frontend, the overhead of module federation (runtime sharing, versioning, independent deployment) isn't justified."

### 10. Security Discussion Points
- **Never expose ANTHROPIC_API_KEY to Angular bundle** → it lives in `.env` on the server, `libs/shared/config` returns API URLs (not keys)
- **Rate limiting** on `/api/interactions/check` → prevents abuse of Claude API
- **Zod validation** on all request bodies → prevents injection and unexpected input
- **Helmet** on Express → sets secure HTTP headers (CSP, HSTS, etc.)
- **No PII stored** → interaction queries are not logged with user identity

## Interview Gold (Meta-Advice)

**Before any code walkthrough:**
- Open `nx graph` in browser — shows the dependency graph visually. Impressive opening.
- Have a demo running locally — live demo > slides every time.
- Know your numbers: bundle size, test coverage %, Lighthouse score.

**When asked "what would you do differently?"**
- "I'd add incremental hydration for the citation cards — they're the heaviest part of the page and don't need server rendering."
- "I'd add OpenTelemetry tracing across the RAG pipeline so I can see which step is slowest."
- "I'd evaluate switching to @ngrx/signals for the chat feature state — it's simpler than full NgRx for a single-feature state slice."

## References
- "Designing Data-Intensive Applications" by Martin Kleppmann (system design mental models)
- "Clean Architecture" by Robert Martin (dependency rule, use case layers)
- Angular Style Guide: https://angular.dev/style-guide
- NX blog on monorepo patterns: https://nx.dev/blog
