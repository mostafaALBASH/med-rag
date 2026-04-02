# Interview Cheatsheet — MedRAG Showcase

_Every architectural decision in this project is here, with the Q&A to defend it._

---

## NX Monorepo

**Q: Why did you choose NX over a plain npm workspace?**
> Three things you can't get from npm workspaces alone:
> 1. **Module boundaries** — `@nx/enforce-module-boundaries` in ESLint prevents architecture drift at lint time. A `scope:shared` lib can never import from `scope:feat`. Violations are caught in the IDE, not in code review.
> 2. **Affected commands** — `nx affected:test` only runs tests for projects that changed and their dependents. On a 10-project graph, a PR that only touches `libs/shared/api-interfaces` doesn't rebuild the Angular app or run the RAG API tests.
> 3. **Computation cache** — repeated builds/tests are instant when inputs haven't changed. In CI, this means the second run of any unchanged project takes <1 second.

**Q: What is `libs/shared/api-interfaces` and why is it a major interview point?**
> It's the single source of truth for the HTTP contract between the Angular app and the Express API. Both apps import `CheckInteractionRequest`, `CheckInteractionResponse`, and `API_ROUTES` from this lib. If the backend changes an endpoint path, the TypeScript compiler catches every stale reference in the frontend. No duplication. No drift. This is the textbook monorepo benefit.

**Q: How do you enforce module boundaries?**
> NX tags on `project.json` (`scope:shared`, `scope:feat`, `scope:data-access`, `scope:app`) + `depConstraints` in `eslint.config.js`. For example:
> - `scope:shared` can only depend on `scope:shared`
> - `scope:feat` can depend on `scope:shared` and `scope:data-access`
> - `scope:app` can depend on everything
> Running `nx lint` catches violations before CI.

---

## Angular SSR

**Q: Why use SSR for this app?**
> Two reasons: (1) **SEO** — the drug interaction page has medically relevant content that benefits from being indexed. An empty Angular shell won't be indexed correctly. (2) **Performance** — LCP is dramatically faster when the browser receives pre-rendered HTML instead of waiting for JS to bootstrap and fetch data.

**Q: What is hydration and why does it matter?**
> Without hydration, Angular tears down the server-rendered DOM and re-renders the entire page after JS loads — causing a flash of blank content. With `provideClientHydration()`, Angular re-attaches event listeners to the existing server DOM in place. `withEventReplay()` captures user interactions (clicks, keystrokes) that happen before hydration completes and replays them — preventing lost input.

**Q: How do you handle relative URLs on the SSR server?**
> The Angular SSR server runs in Node.js and has no browser context. A relative URL like `/api/interactions/check` has no hostname. The `absoluteUrlInterceptor` uses `isPlatformServer(PLATFORM_ID)` to detect the server environment and prepends the full RAG API URL from `libs/shared/config/getRagApiUrl()`. On the browser, the request is unchanged and the dev proxy handles it.

**Q: Why is `server.ts` a thin rendering layer with no business logic?**
> Separation of concerns. The Angular SSR server does one thing: render Angular components to HTML. The RAG pipeline (vector search, LLM calls, synonym resolution) is independently deployable, independently scalable, and independently testable in `apps/rag-api`. If I embedded RAG logic in `server.ts`, I'd couple rendering performance to LLM latency and lose the ability to scale them independently.

**Q: What is `RenderMode.Prerender` vs `RenderMode.Server`?**
> - **Prerender**: HTML is generated once at build time and served as a static file. Used for the landing page (stable content, best Lighthouse scores).
> - **Server**: HTML is rendered per-request on the Node.js server. Used for the interaction page (dynamic content per user query).
> - **CSR**: No server rendering — browser renders from scratch. Used for highly interactive, post-auth sections that don't need SEO.

---

## RAG Pipeline

**Q: Walk me through the RAG pipeline.**
> Five stages:
> 1. **Synonym resolution** — brand names → generic via RxNorm API (p-queue rate limiting, 24h node-cache). "Motrin" → "ibuprofen".
> 2. **Embedding** — query is converted to a 384-dim vector using all-MiniLM-L6-v2 running locally in Node.js via `@xenova/transformers`. Zero API latency, zero cost per query.
> 3. **Vector search** — ChromaDB retrieves top-20 chunks from `drug_labels`, filtered by resolved drug names. Cosine distance.
> 4. **Re-ranking** — `cross-encoder/ms-marco-MiniLM-L6-v2` scores each query-document pair holistically, keeping top-5. More accurate than bi-encoder because it reads query+document together.
> 5. **Generation** — Claude receives top-5 chunks as context with a strict system prompt, streams tokens via SSE, every claim cites [1][2].

**Q: Why section-based chunking?**
> FDA drug labels have well-defined semantic sections: `drug_interactions`, `warnings`, `contraindications`. Each section is a complete unit of meaning. Token-window chunking would cut a drug interaction description mid-sentence. Section-based chunking also enables precise metadata filtering — when checking warfarin interactions, I only retrieve `section_type: drug_interactions` chunks, ignoring pharmacokinetics and dosage sections.

**Q: Why use a cross-encoder for re-ranking?**
> Bi-encoders (vector search) encode query and document independently, then compare by cosine distance. Fast, but approximate — they can't model query-document relationships. A cross-encoder reads the query and document together in a single forward pass, catching nuances like negation ("does NOT interact with"). Too slow for full-corpus search, but perfect for re-ranking a 20-item candidate list from vector search.

**Q: How do you prevent hallucination?**
> Three mechanisms: (1) Confidence threshold — if top re-rank score < 0.2, return "not_found" instead of generating. (2) System prompt hard rule — "NEVER fabricate interactions not present in the provided context." (3) Citation requirement — every claim must cite [n] from the provided chunks, making fabrication detectable. The `acetaminophen + atorvastatin` demo case is specifically designed to test this — the expected answer is "no significant interaction found."

**Q: Why are embeddings local instead of using an API?**
> Zero latency, zero cost, works offline. `@xenova/transformers` runs the ONNX-converted `all-MiniLM-L6-v2` directly in Node.js. For this use case (384-dim semantic search over FDA text), it's as good as API-based embeddings. No network round-trip on every query is a significant performance win.

---

## SSE Streaming

**Q: How does LLM streaming work end-to-end?**
> 1. Angular sends a POST to `/api/interactions/stream` with `fetch()` and reads the response body as a `ReadableStream`.
> 2. The Express route calls `client.messages.stream()` (Anthropic SDK) and iterates `content_block_delta` events.
> 3. Each token is written as `data: {"type":"token","token":"..."}\n\n` to the response.
> 4. Angular reads chunks via `reader.read()`, decodes, parses the `data:` lines, and accumulates tokens into the NgRx `streamBuffer` signal.
> 5. `ngx-markdown` renders the growing markdown string in real time.
> 6. When `{"type":"done"}` arrives, `checkSuccess` is dispatched with citations and final result.

**Q: Why use `fetch()` for streaming instead of `EventSource`?**
> `EventSource` only supports GET requests. The interaction check needs to send a JSON body (the drug list), which requires POST. `fetch()` with `ReadableStream` supports POST + streaming. The SSE protocol (`data: ...\n\n` format) is compatible with both.

---

## Angular Signals & State

**Q: Why NgRx instead of a signal store for this feature?**
> The interaction state (drug list, result, loading, streaming, stream buffer, error) is shared between the sidebar and main result area. NgRx gives us: Redux DevTools for time-travel debugging (great for demo), a clear action trail for the complex async flow (check → streaming → done/error), and Effects for the SSR server-side HTTP fallback. For a single-component state, I'd use signals directly.

**Q: Where do you use signals vs observables?**
> `toSignal()` converts NgRx selectors (Observables) to signals for template binding — no `async pipe` boilerplate, no subscription management. Local component state (drug form input, UI toggles) uses `signal()` directly. The HTTP streaming (ReadableStream API) uses native async/await. RxJS is reserved for operators like `debounceTime` in autocomplete and `switchMap` in Effects.

---

## Security

**Q: How do you protect the Anthropic API key?**
> The key lives in `apps/rag-api/.env` on the server and is never exposed to Angular bundles. `libs/shared/config/getRagApiUrl()` exports only the API base URL — not credentials. The Angular app calls `/api/*` endpoints on the rag-api; it never calls the Anthropic API directly.

**Q: What security middleware does the Express server use?**
> `helmet` (sets CSP, HSTS, X-Frame-Options, etc.), `cors` (restricts origins to known domains), `express-rate-limit` (10 req/min per IP on interaction endpoints to prevent Claude API abuse), and Zod validation on all request bodies (prevents injection via malformed input).

---

## File Map (Key Interview Locations)

| Concept | File |
|---------|------|
| Type-safe HTTP contracts | `libs/shared/api-interfaces/src/lib/interaction.dto.ts` |
| SSR URL injection | `libs/shared/config/src/lib/api-url.ts` |
| SSR config merge | `apps/web/src/app/app.config.server.ts` |
| Absolute URL interceptor | `apps/web/src/app/core/interceptors/absolute-url.interceptor.ts` |
| Route render strategies | `apps/web/src/app/app.routes.server.ts` |
| Module boundary ESLint | `eslint.config.js` |
| NX project graph | `nx.json` + each `project.json` |
| Two-stage retrieval | `apps/rag-api/src/services/retrieval/retrieval.service.ts` |
| SSE generation | `apps/rag-api/src/services/generation/generation.service.ts` |
| Synonym resolution | `apps/rag-api/src/services/synonyms/synonyms.service.ts` |
| NgRx store | `apps/web/src/app/store/interaction.{actions,reducer,effects}.ts` |
| Streaming UI | `apps/web/src/app/features/interaction/interaction-page.component.ts` |
| Design tokens | `apps/web/src/styles.scss` |
