// INTERVIEW: Section-based chunking — each chunk is one section of one FDA drug label.
// We preserve semantic boundaries defined by the FDA (drug_interactions, warnings, etc.)
// rather than splitting by arbitrary token counts, which would destroy context.
import axios from 'axios';
import { pipeline } from '@xenova/transformers';
import { ChromaClient } from 'chromadb';
import { logger } from '../../utils/logger.js';
import { env } from '../../config/index.js';
import type { SectionType } from '@med-rag/shared-api-interfaces';

const OPENFDA_BASE = 'https://api.fda.gov/drug/label.json';
const COLLECTION_NAME = 'drug_labels';

// FDA label sections we want to index
const TARGET_SECTIONS: SectionType[] = [
  'drug_interactions',
  'warnings',
  'contraindications',
  'precautions',
  'adverse_reactions',
  'boxed_warning',
];

// openFDA field names for each section
const SECTION_FIELD_MAP: Record<SectionType, string> = {
  drug_interactions: 'drug_interactions',
  warnings: 'warnings',
  contraindications: 'contraindications',
  precautions: 'precautions',
  adverse_reactions: 'adverse_reactions',
  boxed_warning: 'boxed_warning',
};

let embedder: any = null;

async function getEmbedder() {
  if (!embedder) {
    logger.info('Loading embedding model for ingestion...');
    embedder = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
  }
  return embedder;
}

async function fetchFdaLabel(drugName: string): Promise<any[]> {
  try {
    const res = await axios.get(OPENFDA_BASE, {
      params: { search: `openfda.generic_name:"${drugName}"`, limit: 3 },
      timeout: 10000,
    });
    return res.data?.results ?? [];
  } catch {
    logger.warn(`No FDA label found for: ${drugName}`);
    return [];
  }
}

export async function ingestDrug(genericName: string): Promise<number> {
  const client = new ChromaClient({ path: env.CHROMA_URL });
  const col = await client.getOrCreateCollection({
    name: COLLECTION_NAME,
    metadata: { 'hnsw:space': 'cosine' },
  });

  const labels = await fetchFdaLabel(genericName);
  if (labels.length === 0) {
    logger.warn(`No labels to ingest for: ${genericName}`);
    return 0;
  }

  const embed = await getEmbedder();
  let chunksIngested = 0;

  for (const label of labels) {
    const brandNames = label.openfda?.brand_name?.join(', ') ?? '';
    const ndcCode = label.openfda?.product_ndc?.[0] ?? '';
    const setId = label.set_id ?? `${genericName}-${Date.now()}`;

    for (const sectionType of TARGET_SECTIONS) {
      const fieldName = SECTION_FIELD_MAP[sectionType];
      const sectionText = label[fieldName]?.[0];
      if (!sectionText) continue;

      const id = `${setId}_${sectionType}`;
      const embedding = await embed(sectionText, { pooling: 'mean', normalize: true });

      await col.upsert({
        ids: [id],
        embeddings: [Array.from(embedding.data) as number[]],
        documents: [sectionText],
        metadatas: [{
          drug_name: genericName.toLowerCase(),
          brand_names: brandNames,
          section_type: sectionType,
          ndc_code: ndcCode,
          source_url: `https://dailymed.nlm.nih.gov/dailymed/search.cfm?query=${encodeURIComponent(genericName)}`,
          last_updated: new Date().toISOString(),
        }],
      });

      chunksIngested++;
      logger.info(`Ingested: ${genericName} / ${sectionType} (${sectionText.length} chars)`);
    }
  }

  return chunksIngested;
}

export async function ingestMultiple(drugs: string[]): Promise<void> {
  logger.info(`Starting ingestion for ${drugs.length} drugs: ${drugs.join(', ')}`);
  let total = 0;
  for (const drug of drugs) {
    const count = await ingestDrug(drug);
    total += count;
  }
  logger.info(`Ingestion complete. Total chunks: ${total}`);
}
