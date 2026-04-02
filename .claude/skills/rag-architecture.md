# RAG Architecture

## Trigger
Activate when: implementing retrieval pipeline, working with embeddings or vector databases, chunking strategy, re-ranking, SSE streaming, LLM prompt engineering for RAG, or evaluating RAG quality.

## Core Patterns

### 1. RAG Pipeline Overview
```
User Input (drug names)
    ↓
[Synonym Resolution] → RxNorm API (brand → generic, normalize names)
    ↓
[Query Embedding] → all-MiniLM-L6-v2 (384-dim vectors)
    ↓
[Vector Search] → ChromaDB similarity search (top-k: 20)
    ↓
[Re-ranking] → cross-encoder/ms-marco-MiniLM-L6-v2 (reorder by relevance)
    ↓
[Context Assembly] → top-5 chunks, metadata, confidence score
    ↓
[Generation] → Claude API with injected context + system prompt
    ↓
[Streaming Response] → SSE to client with citations [1],[2]
```

### 2. Section-Based Chunking (NOT token-window)
```typescript
// Each chunk = one section of one drug label
interface DrugLabelChunk {
  id: string;
  content: string;              // The section text
  metadata: {
    drug_name: string;          // Generic name, lowercase
    brand_names: string;        // Comma-separated
    section_type: SectionType;  // 'drug_interactions' | 'warnings' | 'contraindications' | ...
    ndc_code: string;
    source_url: string;         // DailyMed link
    last_updated: string;       // ISO date
  };
}

type SectionType =
  | 'drug_interactions'
  | 'warnings'
  | 'contraindications'
  | 'precautions'
  | 'adverse_reactions'
  | 'boxed_warning';
```

Why section-based over token-window?
- Preserves semantic boundaries (a drug interaction section is a complete thought)
- Enables metadata filtering (search only `section_type: 'drug_interactions'`)
- Token-window chunks split mid-sentence, losing context

### 3. Embedding Service (Local — @xenova/transformers)
```typescript
import { pipeline } from '@xenova/transformers';

@Injectable({ providedIn: 'root' })
export class EmbeddingService {
  private pipe: any = null;

  async initialize(): Promise<void> {
    this.pipe = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
  }

  async embed(texts: string[]): Promise<number[][]> {
    if (!this.pipe) await this.initialize();
    const output = await this.pipe(texts, { pooling: 'mean', normalize: true });
    return Array.from({ length: texts.length }, (_, i) =>
      Array.from(output[i].data)
    );
  }
}
```

### 4. ChromaDB Integration
```typescript
import { ChromaClient, Collection } from 'chromadb';

const COLLECTION_NAME = 'drug_labels';

@Injectable({ providedIn: 'root' })
export class VectorStoreService {
  private client = new ChromaClient({ path: process.env['CHROMA_URL'] });
  private collection: Collection | null = null;

  async getCollection(): Promise<Collection> {
    if (!this.collection) {
      this.collection = await this.client.getOrCreateCollection({
        name: COLLECTION_NAME,
        metadata: { 'hnsw:space': 'cosine' }
      });
    }
    return this.collection;
  }

  async query(embedding: number[], topK = 20, drugNames?: string[]): Promise<QueryResult> {
    const col = await this.getCollection();
    const where = drugNames
      ? { drug_name: { $in: drugNames } }
      : undefined;

    return col.query({
      queryEmbeddings: [embedding],
      nResults: topK,
      where,
      include: ['documents', 'metadatas', 'distances']
    });
  }
}
```

### 5. Re-ranking with Cross-Encoder
```typescript
import { pipeline } from '@xenova/transformers';

@Injectable({ providedIn: 'root' })
export class RerankerService {
  private pipe: any = null;

  async initialize() {
    this.pipe = await pipeline('text-classification', 'Xenova/ms-marco-MiniLM-L6-v2');
  }

  async rerank(query: string, chunks: RetrievedChunk[]): Promise<RankedChunk[]> {
    if (!this.pipe) await this.initialize();

    const pairs = chunks.map(c => [query, c.content]);
    const scores = await this.pipe(pairs, { top_k: undefined });

    return chunks
      .map((chunk, i) => ({ ...chunk, score: scores[i].score }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5); // keep top-5
  }
}
```

### 6. Confidence Scoring
```typescript
type ConfidenceLevel = 'high' | 'medium' | 'low' | 'not_found';

function computeConfidence(topScore: number): ConfidenceLevel {
  if (topScore > 0.8) return 'high';
  if (topScore > 0.5) return 'medium';
  if (topScore > 0.2) return 'low';
  return 'not_found'; // NEVER fabricate — return not_found
}
```

### 7. Generation Service with SSE Streaming
```typescript
import Anthropic from '@anthropic-ai/sdk';
import { Response } from 'express';

@Injectable({ providedIn: 'root' })
export class GenerationService {
  private client = new Anthropic({ apiKey: process.env['ANTHROPIC_API_KEY'] });

  async streamInteractionCheck(
    drugs: string[],
    context: RankedChunk[],
    res: Response
  ): Promise<void> {
    const contextText = context
      .map((c, i) => `[${i + 1}] ${c.metadata.drug_name} (${c.metadata.section_type}):\n${c.content}`)
      .join('\n\n---\n\n');

    // Set SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const stream = await this.client.messages.stream({
      model: 'claude-opus-4-6',
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages: [{
        role: 'user',
        content: `Check interactions between: ${drugs.join(', ')}\n\nContext:\n${contextText}`
      }]
    });

    for await (const chunk of stream) {
      if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
        res.write(`data: ${JSON.stringify({ token: chunk.delta.text })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true, citations: context.map(c => c.metadata) })}\n\n`);
    res.end();
  }
}
```

### 8. System Prompt for RAG
```typescript
const SYSTEM_PROMPT = `You are a clinical pharmacology assistant. You answer questions about drug interactions using ONLY the provided FDA drug label context.

Rules:
- Cite every claim with [1], [2], etc. referencing the context chunks
- If the context does not contain relevant information, respond: "Based on available FDA label data, no significant interaction was found. This does not constitute medical advice."
- NEVER fabricate interactions not present in the context
- Use severity levels: major, moderate, minor, none
- Structure: Summary → Mechanism → Clinical Significance → Management → Citations`;
```

### 9. SSE Client Consumption (Angular)
```typescript
@Injectable({ providedIn: 'root' })
export class InteractionStreamService {
  stream(drugs: string[]): Observable<StreamEvent> {
    return new Observable(observer => {
      const url = `${API_ROUTES.interactions.stream}?drugs=${drugs.join(',')}`;
      const es = new EventSource(url);

      es.onmessage = (event) => {
        const data = JSON.parse(event.data) as StreamEvent;
        observer.next(data);
        if (data.done) {
          es.close();
          observer.complete();
        }
      };

      es.onerror = (err) => {
        es.close();
        observer.error(err);
      };

      return () => es.close(); // teardown
    });
  }
}
```

### 10. RxNorm Synonym Resolution
```typescript
// Resolve brand names → generic names before querying ChromaDB
// Example: "Motrin" → "ibuprofen", "Prinivil" → "lisinopril"

async function resolveGenericName(name: string): Promise<string> {
  const cached = cache.get(name);
  if (cached) return cached;

  const url = `https://rxnav.nlm.nih.gov/REST/rxcui.json?name=${encodeURIComponent(name)}`;
  const res = await axios.get(url);
  const rxcui = res.data.idGroup?.rxnormId?.[0];
  if (!rxcui) return name.toLowerCase(); // fallback

  const genericUrl = `https://rxnav.nlm.nih.gov/REST/rxcui/${rxcui}/property.json?propName=RxNorm%20Name`;
  const genericRes = await axios.get(genericUrl);
  const generic = genericRes.data.propConceptGroup?.propConcept?.[0]?.propValue ?? name;

  cache.set(name, generic.toLowerCase(), 86400); // 24h TTL
  return generic.toLowerCase();
}
```

## Pitfalls

1. **Token-window chunking** — splits drug interaction descriptions mid-sentence. Section-based chunking preserves complete FDA-defined sections.
2. **Not filtering by drug name in ChromaDB** — without metadata filtering, re-ranker has to discard irrelevant results for other drugs. Always filter by drug_name in the query.
3. **Embedding at query time** — embedding is expensive. Cache query embeddings for identical drug name combinations.
4. **Hallucination** — the system prompt must explicitly prohibit fabrication. The confidence threshold check enforces this: if `not_found`, return a safe fallback message.
5. **SSE with Express 5** — Express 5 changed how streaming works. Ensure you call `res.flushHeaders()` before the stream loop.
6. **Re-ranker cold start** — @xenova/transformers downloads models on first use. Pre-initialize models at server startup, not on first request.
7. **ChromaDB connection** — ChromaDB must be running before the server starts. Add a health check that verifies ChromaDB connectivity.

## Interview Gold

**Q: Explain your RAG pipeline architecture.**
A: "Five stages: (1) Synonym resolution — brand name drug names are resolved to generic names via RxNorm so ChromaDB matches correctly. (2) Embedding — the query is converted to a 384-dimensional vector using all-MiniLM-L6-v2, running locally via @xenova/transformers — no API calls, no latency. (3) Vector search — ChromaDB retrieves the top-20 most similar chunks from drug_labels, filtered by the resolved drug names. (4) Re-ranking — a cross-encoder scores each query-chunk pair holistically (not just cosine similarity) and we keep the top-5. (5) Generation — Claude receives the top-5 chunks as context and generates a cited response via SSE streaming."

**Q: Why section-based chunking instead of token-window?**
A: "FDA drug labels have well-defined semantic sections: drug_interactions, warnings, contraindications. Each section is a complete unit of meaning. Token-window chunking would split a drug interaction description mid-sentence, destroying the semantic context. Section-based chunking also enables powerful metadata filtering — when checking warfarin interactions, I only retrieve chunks with `section_type: drug_interactions` or `warnings`, ignoring dosage and pharmacokinetics sections."

**Q: Why use a cross-encoder re-ranker after vector search?**
A: "Vector search uses bi-encoders — each document and query is encoded independently, then compared by cosine distance. This is fast but approximate. A cross-encoder processes the query and document together, understanding the relationship between them. This is more accurate but too slow to run on 50,000 documents. The two-stage approach gives us the best of both: fast retrieval from vector search, then precise scoring on the small candidate set."

**Q: How do you prevent hallucination?**
A: "Three mechanisms: (1) Confidence threshold — if no chunk scores above 0.2, we return 'not found' instead of generating. (2) System prompt constraint — explicitly instructs Claude to cite every claim with [1],[2] and to state when context is insufficient. (3) Source transparency — citations show exactly which FDA label section and which drug label version was used, making fabrication detectable."

## References

- RAG paper: Lewis et al. 2020 "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks" (search on arxiv)
- https://docs.anthropic.com
- ChromaDB docs: https://docs.trychroma.com
- @xenova/transformers: https://huggingface.co/docs/transformers.js
- RxNorm API: https://rxnav.nlm.nih.gov/REST/
