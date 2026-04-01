---
name: api-testing
description: Write backend tests using Jest and Supertest for Express.js API endpoints. Use when the user asks to test routes, services, or middleware. Also trigger when writing unit tests for the retrieval pipeline, synonym resolution, or generation service.
---

# Backend Testing Conventions

## Rules
1. Every service file has a corresponding `.spec.ts` in `server/tests/`
2. Mock external APIs (openFDA, RxNorm) — never hit real APIs in tests
3. Use **jest.mock()** for module mocking
4. Use **supertest** for HTTP endpoint testing
5. Test both success and error paths
6. Mock ChromaDB responses for retrieval tests

## Mocking External APIs
```typescript
import axios from 'axios';
jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

mockedAxios.get.mockResolvedValue({
  data: { results: [{ /* mock FDA label */ }] }
});
```

## Test Structure
```typescript
describe('ServiceName', () => {
  describe('methodName', () => {
    it('should handle valid input', async () => { /* ... */ });
    it('should handle missing data gracefully', async () => { /* ... */ });
    it('should throw on invalid input', async () => { /* ... */ });
  });
});
```

## Mocking ChromaDB
```typescript
jest.mock('chromadb', () => ({
  ChromaClient: jest.fn().mockImplementation(() => ({
    getOrCreateCollection: jest.fn().mockResolvedValue({
      query: jest.fn().mockResolvedValue({
        documents: [['Sample drug interaction text']],
        metadatas: [[{ drug_name: 'aspirin', section_type: 'drug_interactions', source_url: 'https://dailymed.nlm.nih.gov/...' }]],
        distances: [[0.15]],
      }),
      add: jest.fn().mockResolvedValue(undefined),
    }),
  })),
}));
```

## Supertest Route Test Template
```typescript
import request from 'supertest';
import app from '../../src/index';

describe('POST /api/interactions/check', () => {
  beforeEach(() => jest.clearAllMocks());

  it('should return interaction results for valid medications', async () => {
    const res = await request(app)
      .post('/api/interactions/check')
      .send({ medications: ['aspirin', 'warfarin'] });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('confidence');
    expect(res.body.data).toHaveProperty('citations');
  });

  it('should return 400 when medications array is empty', async () => {
    const res = await request(app)
      .post('/api/interactions/check')
      .send({ medications: [] });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
```
