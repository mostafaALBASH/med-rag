import { config } from 'dotenv';
import { z } from 'zod';

config(); // load .env

// INTERVIEW: Zod validates env vars at startup — fail fast with a clear error message
// rather than crashing at runtime when the key is first used.
const envSchema = z.object({
  ANTHROPIC_API_KEY: z.string().min(1, 'ANTHROPIC_API_KEY is required'),
  OPENFDA_API_KEY: z.string().optional().default(''),
  CHROMA_URL: z.string().url().default('http://localhost:8000'),
  PORT: z.coerce.number().int().positive().default(3000),
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'http', 'debug']).default('info'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  RAG_API_URL: z.string().url().default('http://localhost:3000'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:\n', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export type Env = typeof env;
