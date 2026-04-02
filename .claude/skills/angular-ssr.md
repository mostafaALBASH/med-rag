# Angular SSR (Server-Side Rendering)

## Trigger
Activate when: adding SSR to an Angular app, configuring hydration, handling platform-specific code, setting up TransferState, configuring route-level rendering, or debugging SSR issues.

## Core Patterns

### 1. Enable SSR in NX Angular App
```bash
nx g @nx/angular:setup-ssr web
# Generates: server.ts, app.config.server.ts, main.server.ts
```

### 2. app.config.server.ts — Merge server-specific providers
```typescript
import { mergeApplicationConfig, ApplicationConfig } from '@angular/core';
import { provideServerRendering } from '@angular/platform-server';
import { appConfig } from './app.config';

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(),
    // Server-only providers here
  ]
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
```

### 3. app.config.ts — Enable hydration
```typescript
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideClientHydration(withEventReplay()), // prevents duplicate API calls on hydration
    provideHttpClient(withFetch()),
  ]
};
```

### 4. TransferState — Avoid duplicate server/client HTTP calls
```typescript
// In NgRx effect or service
import { TransferState, makeStateKey } from '@angular/core';

const INTERACTION_KEY = makeStateKey<InteractionResult>('interaction-result');

@Injectable()
export class InteractionEffects {
  loadInteraction$ = createEffect(() =>
    this.actions$.pipe(
      ofType(InteractionActions.check),
      switchMap(({ drugs }) => {
        const cached = this.transferState.get(INTERACTION_KEY, null);
        if (cached) {
          this.transferState.remove(INTERACTION_KEY);
          return of(InteractionActions.checkSuccess({ result: cached }));
        }
        return this.api.check(drugs).pipe(
          tap(result => {
            if (isPlatformServer(this.platformId)) {
              this.transferState.set(INTERACTION_KEY, result);
            }
          }),
          map(result => InteractionActions.checkSuccess({ result }))
        );
      })
    )
  );
  constructor(
    private actions$: Actions,
    private api: InteractionApiService,
    private transferState: TransferState,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}
}
```

### 5. isPlatformBrowser / isPlatformServer guards
```typescript
import { isPlatformBrowser, isPlatformServer } from '@angular/common';
import { PLATFORM_ID, inject } from '@angular/core';

@Component({ ... })
export class ThemeToggleComponent {
  private platformId = inject(PLATFORM_ID);

  ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      const saved = localStorage.getItem('theme'); // safe: browser only
    }
  }
}
```

### 6. afterNextRender — Run code only after first browser render
```typescript
import { afterNextRender } from '@angular/core';

constructor() {
  afterNextRender(() => {
    // Safe to use DOM APIs, localStorage, window, etc.
    this.theme.set(localStorage.getItem('theme') ?? 'light');
  });
}
```

### 7. Server-safe HTTP Interceptor (absolute URLs on server)
```typescript
import { HttpInterceptorFn } from '@angular/common/http';
import { inject, PLATFORM_ID } from '@angular/core';
import { isPlatformServer } from '@angular/common';
import { getRagApiUrl } from '@med-rag/shared/config';

export const absoluteUrlInterceptor: HttpInterceptorFn = (req, next) => {
  const platformId = inject(PLATFORM_ID);
  if (isPlatformServer(platformId) && req.url.startsWith('/')) {
    const absoluteReq = req.clone({ url: `${getRagApiUrl()}${req.url}` });
    return next(absoluteReq);
  }
  return next(req);
};
```

### 8. Route-level Rendering Strategy
```typescript
// app.routes.ts
import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'interaction', renderMode: RenderMode.Server }, // dynamic
  { path: '**', renderMode: RenderMode.Server },
];
```

### 9. SEO — Meta and Title per route
```typescript
import { Meta, Title } from '@angular/platform-browser';

@Component({ ... })
export class InteractionPageComponent {
  private meta = inject(Meta);
  private title = inject(Title);

  ngOnInit() {
    this.title.setTitle('Drug Interaction Checker | MedRAG');
    this.meta.updateTag({ name: 'description', content: 'AI-powered drug interaction checker using FDA labels' });
    this.meta.updateTag({ property: 'og:title', content: 'Drug Interaction Checker' });
  }
}
```

### 10. NgOptimizedImage with SSR
```typescript
import { NgOptimizedImage } from '@angular/common';

@Component({
  imports: [NgOptimizedImage],
  template: `<img ngSrc="/assets/logo.png" width="200" height="60" priority />`
})
```

### 11. @defer with SSR
```html
<!-- Deferred blocks are prerendered on server by default in Angular 19 -->
@defer (on viewport) {
  <app-citation-card [citation]="citation" />
} @placeholder {
  <div class="skeleton"></div>
}
```

## Pitfalls

1. **window/document/localStorage in constructors** — crashes server. Use `afterNextRender` or `isPlatformBrowser` guards.
2. **Relative URLs on server** — the SSR Express server has no hostname context. Always prepend absolute URL using the server-safe interceptor.
3. **Missing TransferState** — without it, every HTTP request made during SSR runs again in the browser (double fetching).
4. **ServiceWorker + SSR conflict** — the SW intercepts ALL requests. Configure `ngsw-config.json` to exclude SSR routes, or serve `index.csr.html` for non-SSR paths.
5. **Third-party libs with DOM access** — wrap in `isPlatformBrowser` or use dynamic import in `afterNextRender`.
6. **Shared state between requests** — services are NOT re-created between SSR requests (they are singletons). Never store request-specific state in services; use DI scopes or transfer state.
7. **`withEventReplay()` required** — without this option in `provideClientHydration`, click events fired before hydration completes are lost.

## Interview Gold

**Q: Why use Angular SSR?**
A: Three reasons: (1) SEO — search crawlers get fully rendered HTML; (2) Performance — First Contentful Paint is faster because the browser receives rendered HTML instead of a blank shell; (3) Core Web Vitals — LCP improves significantly for content-heavy pages.

**Q: What is TransferState and why does it matter?**
A: TransferState is a key-value store serialized into the HTML during SSR and read back by the browser on bootstrap. Without it, every HTTP call made during server rendering runs again in the browser — wasting bandwidth and causing flickering. With TransferState, the browser rehydrates from the serialized state.

**Q: What is hydration and what does `withEventReplay()` do?**
A: Hydration is the process of attaching Angular's event listeners and change detection to the already-rendered server DOM (instead of re-rendering). `withEventReplay()` captures user interactions (clicks, keystrokes) that happen before hydration completes and replays them afterward — preventing lost interactions.

**Q: How do you handle browser-only APIs in SSR?**
A: Three strategies: (1) `isPlatformBrowser(platformId)` guard in ngOnInit/ngAfterViewInit; (2) `afterNextRender` lifecycle hook which only runs in the browser after the first render; (3) Abstract browser APIs behind a service with server/browser implementations using Angular DI.

**Q: Why is the RAG logic NOT in Angular's server.ts?**
A: Separation of concerns and independent deployability. The Angular SSR server is a rendering layer — its job is to run Angular and return HTML. Embedding business logic (vector search, LLM calls) into it couples two very different concerns. The rag-api is independently scalable, testable, and deployable. The Angular SSR server calls it over HTTP just like the browser does.

## References

- https://angular.dev/guide/ssr
- https://angular.dev/guide/hydration
- https://angular.dev/api/core/afterNextRender
- https://angular.dev/guide/prerendering
- https://angular.dev/guide/ssr#configuring-server-side-rendering
- Angular docs on TransferState: https://angular.dev/api/core/TransferState
