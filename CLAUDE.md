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
