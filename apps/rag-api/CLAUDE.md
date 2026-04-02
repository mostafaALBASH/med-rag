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
