// INTERVIEW: On the Node.js SSR server, relative URLs like '/api/interactions/check' have no
// hostname context — the server doesn't know what host to resolve them against.
// This interceptor detects isPlatformServer() and prepends the absolute rag-api URL.
// On the browser, isPlatformServer() is false → the URL is left unchanged → proxy handles it.
// The URL is sourced from libs/shared/config (getRagApiUrl()) — never hardcoded here.
import { HttpInterceptorFn } from '@angular/common/http';
import { inject, PLATFORM_ID } from '@angular/core';
import { isPlatformServer } from '@angular/common';
import { getRagApiUrl } from '@med-rag/shared/config';

export const absoluteUrlInterceptor: HttpInterceptorFn = (req, next) => {
  const platformId = inject(PLATFORM_ID);

  // Only transform relative API URLs on the server
  if (isPlatformServer(platformId) && req.url.startsWith('/api')) {
    const baseUrl = getRagApiUrl();
    const absoluteReq = req.clone({ url: `${baseUrl}${req.url}` });
    return next(absoluteReq);
  }

  return next(req);
};
