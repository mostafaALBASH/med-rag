---
name: rag-pipeline
description: Work on the RAG retrieval pipeline for the medicine interaction checker. Use this skill whenever the user mentions retrieval, embeddings, vector search, ChromaDB, re-ranking, chunking, ingestion, or anything related to the RAG architecture. Also trigger for synonym resolution, drug name lookup, or RxNorm integration.
---

# RAG Pipeline Architecture

## Pipeline Stages
1. **Query Preprocessing** → extract drug names, resolve synonyms via RxNorm
2. **Metadata-Filtered Vector Search** → ChromaDB with section_type filter
3. **Cross-Encoder Re-Ranking** → ms-marco-MiniLM via @xenova/transformers
4. **Citation Extraction** → assign [1], [2] references with source URLs

## Key Technical Decisions
- **Chunking:** Section-based, NOT token-window. Each chunk = one section of one drug label.
- **Embedding model:** all-MiniLM-L6-v2 via @xenova/transformers (local, free)
- **Vector store:** ChromaDB with metadata filtering
- **Re-ranker:** cross-encoder/ms-marco-MiniLM-L6-v2 (local, free)
- **Synonym resolution:** RxNorm API at query time, cached with node-cache (24h TTL)

## ChromaDB Collection Schema
```
Collection: "drug_labels"
Metadata fields:
  - drug_name: string (generic name, lowercase)
  - brand_names: string (comma-separated)
  - section_type: enum ["drug_interactions", "warnings", "contraindications", "adverse_reactions", "dosage_and_administration"]
  - ndc_code: string
  - source_url: string (DailyMed link)
  - last_updated: string (ISO date)
```

## Confidence Scoring
- **High (>0.8):** Top chunk explicitly mentions both queried drugs
- **Medium (>0.5):** Mentions one drug + the other's drug class
- **Low (<0.5):** No chunk mentions both → return "not found" (NEVER fabricate)

## API Endpoints Used
- openFDA: `https://api.fda.gov/drug/label.json?search=openfda.generic_name:"{name}"&limit=5`
- RxNorm: `https://rxnav.nlm.nih.gov/REST/rxcui.json?name={name}&search=2`
- RxNorm ingredient: `https://rxnav.nlm.nih.gov/REST/rxcui/{rxcui}/related.json?tty=IN`

## Anti-Hallucination Rules
- NEVER generate interaction data not present in retrieved chunks
- If retrieval confidence is low, explicitly say "No data found"
- Every claim in the generated response MUST cite a specific chunk reference
