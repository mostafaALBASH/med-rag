import request from 'supertest';
import { jest } from '@jest/globals';

// Mock all external services BEFORE importing app
jest.mock('../src/services/synonyms/synonyms.service.js', () => ({
  resolveMultiple: jest.fn(),
}));
jest.mock('../src/services/retrieval/retrieval.service.js', () => ({
  retrieve: jest.fn(),
}));
jest.mock('../src/services/generation/generation.service.js', () => ({
  generateInteractionCheck: jest.fn(),
  streamInteractionCheck: jest.fn(),
}));
jest.mock('../src/config/index.js', () => ({
  env: {
    PORT: 3001,
    NODE_ENV: 'test',
    ANTHROPIC_API_KEY: 'test-key',
    CHROMA_URL: 'http://localhost:8000',
    LOG_LEVEL: 'error',
  },
}));

import { resolveMultiple } from '../src/services/synonyms/synonyms.service.js';
import { retrieve } from '../src/services/retrieval/retrieval.service.js';
import { generateInteractionCheck } from '../src/services/generation/generation.service.js';

const mockResolve = resolveMultiple as jest.MockedFunction<typeof resolveMultiple>;
const mockRetrieve = retrieve as jest.MockedFunction<typeof retrieve>;
const mockGenerate = generateInteractionCheck as jest.MockedFunction<typeof generateInteractionCheck>;

describe('POST /api/interactions/check', () => {
  let app: any;

  beforeAll(async () => {
    app = (await import('../src/index.js')).default;
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return interaction result when valid drugs are provided', async () => {
    mockResolve.mockResolvedValue(['warfarin', 'aspirin']);
    mockRetrieve.mockResolvedValue({ chunks: [{ id: 'c1', content: 'test', score: 0.9, metadata: {} as any }], confidence: 'high' });
    mockGenerate.mockResolvedValue({
      interactions: [],
      citations: [],
      confidence: 'high',
      summary: 'Major interaction detected',
      generated_text: 'Warfarin + aspirin has major bleeding risk [1].',
    });

    const res = await request(app)
      .post('/api/interactions/check')
      .send({ drugs: ['warfarin', 'aspirin'] })
      .expect(200);

    expect(res.body).toMatchObject({ success: true, data: { confidence: 'high' } });
    expect(mockResolve).toHaveBeenCalledWith(['warfarin', 'aspirin']);
    expect(mockRetrieve).toHaveBeenCalledWith(
      'drug interaction between warfarin and aspirin',
      ['warfarin', 'aspirin']
    );
  });

  it('should return 400 when fewer than 2 drugs are provided', async () => {
    const res = await request(app)
      .post('/api/interactions/check')
      .send({ drugs: ['warfarin'] })
      .expect(400);

    expect(res.body).toMatchObject({ success: false });
    expect(mockResolve).not.toHaveBeenCalled();
  });

  it('should return 400 when drugs array is empty', async () => {
    const res = await request(app)
      .post('/api/interactions/check')
      .send({ drugs: [] })
      .expect(400);

    expect(res.body.success).toBe(false);
  });

  it('should return 400 when drugs field is missing', async () => {
    const res = await request(app)
      .post('/api/interactions/check')
      .send({})
      .expect(400);

    expect(res.body.success).toBe(false);
  });

  it('should return 500 when retrieval service throws', async () => {
    mockResolve.mockResolvedValue(['warfarin', 'ibuprofen']);
    mockRetrieve.mockRejectedValue(new Error('ChromaDB unavailable'));

    const res = await request(app)
      .post('/api/interactions/check')
      .send({ drugs: ['warfarin', 'ibuprofen'] })
      .expect(500);

    expect(res.body).toMatchObject({ success: false, error: 'Internal server error' });
  });
});
