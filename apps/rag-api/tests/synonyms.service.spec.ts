import { jest } from '@jest/globals';
import axios from 'axios';

jest.mock('axios');
jest.mock('p-queue', () => {
  class PQueue {
    add(fn: () => unknown) { return fn(); }
  }
  return { __esModule: true, default: PQueue };
});
const mockAxios = axios as jest.Mocked<typeof axios>;

describe('SynonymsService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should resolve brand name to generic name when RxNorm lookup succeeds', async () => {
    mockAxios.get
      .mockResolvedValueOnce({ data: { idGroup: { rxnormId: ['5640'] } } })  // rxcui lookup
      .mockResolvedValueOnce({                                                   // generic name lookup
        data: {
          propConceptGroup: {
            propConcept: [{ propValue: 'ibuprofen' }],
          },
        },
      });

    const { resolveGenericName } = await import('../src/services/synonyms/synonyms.service.js');
    const result = await resolveGenericName('Motrin');
    expect(result).toBe('ibuprofen');
    expect(mockAxios.get).toHaveBeenCalledTimes(2);
  });

  it('should return normalized input when RxNorm returns no rxcui', async () => {
    mockAxios.get.mockResolvedValueOnce({ data: { idGroup: {} } });

    const { resolveGenericName } = await import('../src/services/synonyms/synonyms.service.js');
    const result = await resolveGenericName('UnknownDrug');
    expect(result).toBe('unknowndrug');
  });

  it('should return normalized input when RxNorm request fails', async () => {
    mockAxios.get.mockRejectedValueOnce(new Error('Network error'));

    const { resolveGenericName } = await import('../src/services/synonyms/synonyms.service.js');
    const result = await resolveGenericName('Aspirin');
    expect(result).toBe('aspirin');
  });

  it('should resolve multiple drug names in parallel', async () => {
    // Two brand names resolved independently
    mockAxios.get
      .mockResolvedValueOnce({ data: { idGroup: { rxnormId: ['202433'] } } })
      .mockResolvedValueOnce({ data: { propConceptGroup: { propConcept: [{ propValue: 'warfarin' }] } } })
      .mockResolvedValueOnce({ data: { idGroup: { rxnormId: ['5640'] } } })
      .mockResolvedValueOnce({ data: { propConceptGroup: { propConcept: [{ propValue: 'ibuprofen' }] } } });

    const { resolveMultiple } = await import('../src/services/synonyms/synonyms.service.js');
    const results = await resolveMultiple(['Coumadin', 'Motrin']);
    expect(results).toEqual(['warfarin', 'ibuprofen']);
  });
});
