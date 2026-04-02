// INTERVIEW: Synonym resolution converts brand names to generic names at query time.
// "Motrin" → "ibuprofen", "Prinivil" → "lisinopril"
// We use RxNorm API because it's authoritative (NIH) and free.
// p-queue rate-limits our calls to 20 req/s (RxNorm limit).
// node-cache caches results 24h — brand/generic mappings are stable.
import axios from 'axios';
import NodeCache from 'node-cache';
import PQueue from 'p-queue';
import { logger } from '../../utils/logger.js';

const RXNORM_BASE = 'https://rxnav.nlm.nih.gov/REST';
const cache = new NodeCache({ stdTTL: 86400 }); // 24h TTL
const queue = new PQueue({ intervalCap: 20, interval: 1000 }); // 20 req/s

export async function resolveGenericName(name: string): Promise<string> {
  const normalized = name.toLowerCase().trim();
  const cached = cache.get<string>(normalized);
  if (cached) {
    logger.debug(`Synonym cache hit: ${name} → ${cached}`);
    return cached;
  }

  try {
    const generic = await queue.add(async () => {
      // Step 1: Get RxCUI for the drug name
      const rxcuiRes = await axios.get(`${RXNORM_BASE}/rxcui.json`, {
        params: { name, search: 2 },
        timeout: 5000,
      });
      const rxcui = rxcuiRes.data?.idGroup?.rxnormId?.[0];
      if (!rxcui) return normalized;

      // Step 2: Get the generic (RxNorm) name for this RxCUI
      const nameRes = await axios.get(`${RXNORM_BASE}/rxcui/${rxcui}/property.json`, {
        params: { propName: 'RxNorm Name' },
        timeout: 5000,
      });
      const generic = nameRes.data?.propConceptGroup?.propConcept?.[0]?.propValue;
      return generic ? generic.toLowerCase() : normalized;
    });

    cache.set(normalized, generic as string);
    logger.info(`Resolved: ${name} → ${generic}`);
    return generic as string;
  } catch (err) {
    logger.warn(`RxNorm lookup failed for "${name}", using as-is`, { err });
    return normalized;
  }
}

export async function resolveMultiple(names: string[]): Promise<string[]> {
  return Promise.all(names.map(resolveGenericName));
}
