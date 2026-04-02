// INTERVIEW: provideClientHydration(withEventReplay()) is critical.
// Without it: Angular destroys the SSR DOM and rebuilds from scratch → flash of blank.
// withEventReplay(): captures clicks/keystrokes before hydration completes and replays them.
// provideHttpClient(withFetch()): uses the Fetch API instead of XMLHttpRequest — required for SSR.
import { ApplicationConfig, provideZoneChangeDetection, isDevMode } from '@angular/core';
import { provideRouter, withPreloading, PreloadAllModules } from '@angular/router';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideServiceWorker } from '@angular/service-worker';
import { provideStore } from '@ngrx/store';
import { provideEffects } from '@ngrx/effects';
import { provideMarkdown } from 'ngx-markdown';
import { routes } from './app.routes';
import { absoluteUrlInterceptor } from './core/interceptors/absolute-url.interceptor';
import { interactionFeature } from './store/interaction.reducer';
import { InteractionEffects } from './store/interaction.effects';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes, withPreloading(PreloadAllModules)),
    // INTERVIEW: hydration re-uses server DOM instead of rebuilding. withEventReplay() = no lost clicks.
    provideClientHydration(withEventReplay()),
    // INTERVIEW: withFetch() is required for SSR — XMLHttpRequest is browser-only.
    // absoluteUrlInterceptor prepends the rag-api base URL on the server side.
    provideHttpClient(withFetch(), withInterceptors([absoluteUrlInterceptor])),
    provideStore({ [interactionFeature.name]: interactionFeature.reducer }),
    provideEffects([InteractionEffects]),
    provideMarkdown(),
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
