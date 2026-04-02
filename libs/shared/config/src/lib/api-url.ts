// INTERVIEW: This lib solves the SSR absolute URL problem.
// On the server (Node.js), relative URLs like '/api/...' have no hostname context.
// getRagApiUrl() returns the full URL on server, empty string on browser (relative works there).
// Angular's HTTP interceptor uses this to prepend the URL on the server side.

// Declare process for SSR compatibility — only accessed on Node.js side
declare const process: { env: Record<string, string | undefined> };

export function getRagApiUrl(): string {
  // Node.js environment (SSR server) — needs absolute URL to call rag-api
  if (typeof window === 'undefined') {
    return process.env['RAG_API_URL'] ?? 'http://localhost:3000';
  }
  // Browser environment — relative URL works via proxy or same-origin
  return '';
}

export function getPort(): number {
  return parseInt(process.env['PORT'] ?? '3000', 10);
}

export function isProduction(): boolean {
  return process.env['NODE_ENV'] === 'production';
}
