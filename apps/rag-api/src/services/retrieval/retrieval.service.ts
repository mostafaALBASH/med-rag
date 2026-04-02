// INTERVIEW: Two-stage retrieval: bi-encoder (fast, approximate) → cross-encoder (slow, precise).
// ChromaDB vector search retrieves top-20 candidates using cosine similarity (bi-encoder).
// Cross-encoder re-ranks them by scoring query+document together — more accurate but O(n).
// We keep only top-5 for the LLM context to stay within the context window.
import { ChromaClient, Collection } from 'chromadb';
import { pipeline } from '@xenova/transformers';
import { logger } from '../../utils/logger.js';
import { env } from '../../config/index.js';
import { scoreToConfidence } from '@med-rag/shared-utils';
import type { ConfidenceLevel } from '@med-rag/shared-api-interfaces';

const COLLECTION_NAME = 'drug_labels';
const RETRIEVAL_TOP_K = 20;
const RERANK_TOP_K = 5;

export interface RetrievedChunk {
  id: string;
  content: string;
  score: number;
  metadata: {
    drug_name: string;
    brand_names: string;
    section_type: string;
    ndc_code: string;
    source_url: string;
    last_updated: string;
  };
}

export interface RetrievalResult {
  chunks: RetrievedChunk[];
  confidence: ConfidenceLevel;
}

let chromaClient: ChromaClient | null = null;
let collection: Collection | null = null;
let embedder: any = null;
let reranker: any = null;
let rerankerUnavailable = false; // set true if model fails to load

// No-op embedding function: we always pass queryEmbeddings directly, so chromadb
// never calls this — but v3 requires one to avoid importing @chroma-core/default-embed.
const noopEmbeddingFn = {
  generate: async (_texts: string[]): Promise<number[][]> => [],
};

async function getCollection(): Promise<Collection> {
  if (!chromaClient) {
    // chromadb v3 deprecated the `path` shorthand — parse URL into host/port/ssl.
    const url = new URL(env.CHROMA_URL);
    chromaClient = new ChromaClient({
      host: url.hostname,
      port: parseInt(url.port) || (url.protocol === 'https:' ? 443 : 8000),
      ssl: url.protocol === 'https:',
    });
  }
  if (!collection) {
    collection = await chromaClient.getOrCreateCollection({
      name: COLLECTION_NAME,
      metadata: { 'hnsw:space': 'cosine' },
      embeddingFunction: noopEmbeddingFn,
    });
  }
  return collection;
}

// INTERVIEW: Local embedding — all-MiniLM-L6-v2 runs in Node.js via @xenova/transformers.
// No API call, no latency, no cost per query. 384-dimensional dense vectors.
async function embed(text: string): Promise<number[]> {
  if (!embedder) {
    logger.info('Loading embedding model: all-MiniLM-L6-v2');
    embedder = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
  }
  const output = await embedder(text, { pooling: 'mean', normalize: true });
  return Array.from(output.data) as number[];
}

// INTERVIEW: Cross-encoder scores query+document together — it "reads" the pair holistically.
// Bi-encoder (cosine similarity) compares pre-computed vectors independently.
// Cross-encoder is more accurate but too slow for full corpus; we run it on top-20 only.
// Falls back to cosine similarity ordering if the re-ranker model is unavailable.
async function rerank(query: string, chunks: RetrievedChunk[]): Promise<RetrievedChunk[]> {
  if (rerankerUnavailable) {
    logger.warn('Re-ranker unavailable, using cosine similarity ordering');
    return chunks.sort((a, b) => b.score - a.score).slice(0, RERANK_TOP_K);
  }

  if (!reranker) {
    try {
      logger.info('Loading re-ranker: cross-encoder/ms-marco-MiniLM-L6-v2');
      reranker = await pipeline('text-classification', 'Xenova/ms-marco-MiniLM-L6-v2');
    } catch (err) {
      logger.warn('Re-ranker failed to load, falling back to cosine similarity', { err });
      rerankerUnavailable = true;
      return chunks.sort((a, b) => b.score - a.score).slice(0, RERANK_TOP_K);
    }
  }

  const pairs = chunks.map((c) => [query, c.content]);
  const scores: Array<{ score: number }> = await reranker(pairs, { top_k: undefined });

  return chunks
    .map((chunk, i) => ({ ...chunk, score: scores[i]?.score ?? 0 }))
    .sort((a, b) => b.score - a.score)
    .slice(0, RERANK_TOP_K);
}

export async function retrieve(
  query: string,
  drugNames: string[]
): Promise<RetrievalResult> {
  let col: Collection;
  try {
    col = await getCollection();
  } catch (err) {
    logger.warn('ChromaDB unavailable, returning not_found', { err });
    return { chunks: [], confidence: 'not_found' };
  }

  const embedding = await embed(query);

  const results = await col.query({
    queryEmbeddings: [embedding],
    nResults: RETRIEVAL_TOP_K,
    where: drugNames.length > 0
      ? { drug_name: { $in: drugNames } }
      : undefined,
    include: ['documents', 'metadatas', 'distances'] as any,
  });

  const docs = results.documents?.[0] ?? [];
  const metas = results.metadatas?.[0] ?? [];
  const ids = results.ids?.[0] ?? [];

  const chunks: RetrievedChunk[] = docs.map((doc, i) => ({
    id: ids[i],
    content: doc ?? '',
    score: 1 - (results.distances?.[0]?.[i] ?? 1), // cosine distance → similarity
    metadata: (metas[i] ?? {}) as RetrievedChunk['metadata'],
  }));

  if (chunks.length === 0) {
    return { chunks: [], confidence: 'not_found' };
  }

  const ranked = await rerank(query, chunks);
  const topScore = ranked[0]?.score ?? 0;
  const confidence = scoreToConfidence(topScore);

  logger.info(`Retrieved ${ranked.length} chunks, top score: ${topScore.toFixed(3)}, confidence: ${confidence}`);
  return { chunks: ranked, confidence };
}
