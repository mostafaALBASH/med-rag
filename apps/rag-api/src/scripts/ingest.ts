#!/usr/bin/env tsx
// Usage: tsx apps/rag-api/src/scripts/ingest.ts warfarin aspirin ibuprofen
// Or: tsx apps/rag-api/src/scripts/ingest.ts  (uses demo drugs)
import { ingestMultiple } from '../services/ingestion/ingestion.service.js';
import { logger } from '../utils/logger.js';

const DEMO_DRUGS = [
  'warfarin',
  'aspirin',
  'ibuprofen',
  'lisinopril',
  'atorvastatin',
  'acetaminophen',
  'omeprazole',
  'metoprolol',
];

const drugs = process.argv.slice(2).length > 0
  ? process.argv.slice(2)
  : DEMO_DRUGS;

ingestMultiple(drugs)
  .then(() => {
    logger.info('Ingestion script completed successfully');
    process.exit(0);
  })
  .catch((err) => {
    logger.error('Ingestion script failed', { err });
    process.exit(1);
  });
