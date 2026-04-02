// INTERVIEW: Route-level render strategy — each route can be independently SSR, prerender, or CSR.
// RenderMode.Prerender: static HTML at build time (landing page — changes infrequently).
// RenderMode.Server: rendered per-request (interaction results — dynamic, user-specific).
// This is more granular than traditional SSR where everything is server-rendered.
import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  {
    path: '', // Landing page — static, prerender at build time
    renderMode: RenderMode.Prerender,
  },
  {
    path: 'interaction', // Drug interaction page — dynamic SSR per request
    renderMode: RenderMode.Server,
  },
  {
    path: '**', // All other routes — SSR fallback
    renderMode: RenderMode.Server,
  },
];
