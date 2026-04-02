// INTERVIEW: mergeApplicationConfig() merges server-only providers with the shared browser config.
// provideServerRendering() enables Angular Universal rendering on the Express server.
// The Angular SSR server calls rag-api over HTTP — it does NOT contain RAG logic.
import { mergeApplicationConfig, ApplicationConfig } from '@angular/core';
import { provideServerRendering } from '@angular/platform-server';
import { provideServerRoutesConfig } from '@angular/ssr';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(),
    provideServerRoutesConfig(serverRoutes),
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
