// INTERVIEW: SSE (Server-Sent Events) streaming — the LLM generates tokens incrementally.
// We stream each token to the client as it's generated rather than waiting for completion.
// This gives the "typing" effect that makes AI interfaces feel alive.
// Angular consumes the SSE stream via EventSource and buffers tokens in the NgRx store.
import Anthropic from '@anthropic-ai/sdk';
import type { Response } from 'express';
import { logger } from '../../utils/logger.js';
import { env } from '../../config/index.js';
import type { RetrievedChunk } from '../retrieval/retrieval.service.js';
import type {
  CheckInteractionResponse,
  Citation,
  DrugInteraction,
  ConfidenceLevel,
} from '@med-rag/shared/api-interfaces';

const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

// INTERVIEW: System prompt engineering for RAG — constrain the model to the retrieved context.
// The key rules: cite every claim [1][2], never fabricate, state "not found" when context is absent.
const SYSTEM_PROMPT = `You are a clinical pharmacology assistant specializing in drug interactions.
You answer questions using ONLY the provided FDA drug label context.

Rules:
- Cite EVERY claim with [1], [2], etc. corresponding to the provided context chunks
- Structure your response as: Summary → Mechanism → Clinical Significance → Management
- Use severity levels: major, moderate, minor, or none
- If the context does not contain relevant interaction information, respond: "Based on available FDA label data, no significant interaction information was found for this combination. This does not constitute medical advice — consult a pharmacist or physician."
- NEVER fabricate drug interactions not present in the provided context
- Be concise and clinically accurate`;

function buildContextText(chunks: RetrievedChunk[]): string {
  return chunks
    .map(
      (c, i) =>
        `[${i + 1}] ${c.metadata.drug_name.toUpperCase()} — ${c.metadata.section_type.replace(/_/g, ' ')}\nSource: ${c.metadata.source_url}\n\n${c.content}`
    )
    .join('\n\n---\n\n');
}

// Streaming SSE response — each token written as 'data: {...}\n\n'
export async function streamInteractionCheck(
  drugs: string[],
  chunks: RetrievedChunk[],
  confidence: ConfidenceLevel,
  res: Response
): Promise<void> {
  // INTERVIEW: Set SSE headers before streaming begins.
  // Cache-Control: no-cache prevents buffering. Connection: keep-alive keeps the stream open.
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // Disable nginx buffering
  res.flushHeaders();

  if (confidence === 'not_found' || chunks.length === 0) {
    const fallback = 'Based on available FDA label data, no significant interaction information was found for this combination. This does not constitute medical advice — consult a pharmacist or physician.';
    res.write(`data: ${JSON.stringify({ type: 'token', token: fallback })}\n\n`);
    res.write(`data: ${JSON.stringify({ type: 'done', citations: [], confidence: 'not_found', summary: fallback, generated_text: fallback })}\n\n`);
    res.end();
    return;
  }

  const contextText = buildContextText(chunks);

  try {
    const stream = await client.messages.stream({
      model: 'claude-opus-4-6',
      max_tokens: 1500,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: `Check drug interactions between: ${drugs.join(', ')}\n\nFDA Label Context:\n${contextText}`,
        },
      ],
    });

    let fullText = '';

    for await (const event of stream) {
      if (
        event.type === 'content_block_delta' &&
        event.delta.type === 'text_delta'
      ) {
        const token = event.delta.text;
        fullText += token;
        res.write(`data: ${JSON.stringify({ type: 'token', token })}\n\n`);
      }
    }

    // Send final event with complete result
    const citations: Citation[] = chunks.map((c, i) => ({
      index: i + 1,
      drug_name: c.metadata.drug_name,
      brand_names: c.metadata.brand_names ?? '',
      section_type: c.metadata.section_type as Citation['section_type'],
      source_url: c.metadata.source_url,
      last_updated: c.metadata.last_updated,
      relevance_score: c.score,
    }));

    const finalPayload: Omit<CheckInteractionResponse, 'interactions'> & { type: string } = {
      type: 'done',
      citations,
      confidence,
      summary: fullText.split('\n')[0] ?? '',
      generated_text: fullText,
    };

    res.write(`data: ${JSON.stringify(finalPayload)}\n\n`);
    res.end();

    logger.info(`Generation complete: ${drugs.join('+')} — ${confidence} confidence, ${fullText.length} chars`);
  } catch (err) {
    logger.error('Generation failed', { err });
    res.write(`data: ${JSON.stringify({ type: 'error', error: 'Generation failed' })}\n\n`);
    res.end();
  }
}

// Non-streaming version for REST endpoint (used in tests)
export async function generateInteractionCheck(
  drugs: string[],
  chunks: RetrievedChunk[],
  confidence: ConfidenceLevel
): Promise<CheckInteractionResponse> {
  if (confidence === 'not_found' || chunks.length === 0) {
    return {
      interactions: [],
      citations: [],
      confidence: 'not_found',
      summary: 'No significant interaction information found in FDA label data.',
      generated_text:
        'Based on available FDA label data, no significant interaction information was found for this combination. This does not constitute medical advice.',
    };
  }

  const contextText = buildContextText(chunks);

  const message = await client.messages.create({
    model: 'claude-opus-4-6',
    max_tokens: 1500,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: `Check drug interactions between: ${drugs.join(', ')}\n\nFDA Label Context:\n${contextText}`,
      },
    ],
  });

  const text = message.content[0]?.type === 'text' ? message.content[0].text : '';
  const citations: Citation[] = chunks.map((c, i) => ({
    index: i + 1,
    drug_name: c.metadata.drug_name,
    brand_names: c.metadata.brand_names ?? '',
    section_type: c.metadata.section_type as Citation['section_type'],
    source_url: c.metadata.source_url,
    last_updated: c.metadata.last_updated,
    relevance_score: c.score,
  }));

  return {
    interactions: [], // structured parsing can be added in a future iteration
    citations,
    confidence,
    summary: text.split('\n')[0] ?? '',
    generated_text: text,
  };
}
