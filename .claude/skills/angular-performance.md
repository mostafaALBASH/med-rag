# Angular Performance

## Trigger
Activate when: optimizing bundle size, improving Core Web Vitals, implementing lazy loading, using @defer, configuring NgOptimizedImage, profiling change detection, adding Web Workers, or discussing SSR performance.

## Core Patterns

### 1. Core Web Vitals Targets
| Metric | Target | Angular Strategy |
|--------|--------|-----------------|
| LCP (Largest Contentful Paint) | < 2.5s | SSR + NgOptimizedImage + priority |
| FID/INP (Interaction to Next Paint) | < 200ms | OnPush + Signals + Zoneless |
| CLS (Cumulative Layout Shift) | < 0.1 | NgOptimizedImage width/height + skeleton loaders |
| TTFB (Time to First Byte) | < 800ms | SSR + server caching |

### 2. @defer — Template-Level Lazy Loading
```html
<!-- Lazy load citation cards only when visible in viewport -->
@defer (on viewport; prefetch on idle) {
  <app-citation-card [citation]="citation" />
} @placeholder (minimum 200ms) {
  <div class="skeleton skeleton-card"></div>
} @loading (after 100ms; minimum 500ms) {
  <mat-spinner diameter="24" />
} @error {
  <span>Failed to load citation</span>
}
```

```html
<!-- Defer heavy chart until user interacts -->
@defer (on interaction(chartTrigger)) {
  <app-confidence-chart [data]="chartData" />
} @placeholder {
  <button #chartTrigger mat-button>Show Chart</button>
}
```

### 3. NgOptimizedImage — LCP Optimization
```typescript
import { NgOptimizedImage } from '@angular/common';

@Component({
  imports: [NgOptimizedImage],
  template: `
    <!-- priority: preloads as <link rel="preload"> — use for above-fold images -->
    <img ngSrc="/assets/logo.png" width="200" height="60" priority alt="MedRAG" />

    <!-- Responsive with srcset -->
    <img ngSrc="/assets/drug-icon.png" width="48" height="48"
         sizes="(max-width: 768px) 48px, 96px" alt="" />
  `
})
```

### 4. Lazy-Loaded Routes with NX Libs
```typescript
// apps/web/src/app/app.routes.ts
export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('@med-rag/feat/landing').then(m => m.LandingPageComponent)
  },
  {
    path: 'interaction',
    loadChildren: () =>
      import('@med-rag/feat/chat').then(m => m.CHAT_ROUTES)
  },
];
```

### 5. Bundle Analysis in NX
```bash
# Build with stats
nx build web --stats-json

# Analyze with webpack-bundle-analyzer
npx webpack-bundle-analyzer dist/apps/web/browser/stats.json

# Or use source-map-explorer
npx source-map-explorer dist/apps/web/browser/*.js
```

**Budget limits** in `project.json`:
```json
{
  "budgets": [
    { "type": "initial", "maximumWarning": "500kb", "maximumError": "1mb" },
    { "type": "anyComponentStyle", "maximumWarning": "2kb", "maximumError": "4kb" }
  ]
}
```

### 6. OnPush + Signals — Minimal Change Detection
```typescript
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Pure signal reads — only this component re-checks when signals change -->
    <div>{{ drugCount() }} drugs | {{ confidence() }}</div>
  `
})
export class ResultSummaryComponent {
  private store = inject(Store);
  drugCount = toSignal(this.store.select(selectDrugCount), { initialValue: 0 });
  confidence = toSignal(this.store.select(selectConfidence), { initialValue: null });
}
```

### 7. Web Worker for Embedding Computation
```typescript
// embedding.worker.ts
/// <reference lib="webworker" />
import { pipeline } from '@xenova/transformers';

let pipe: any = null;

addEventListener('message', async ({ data }) => {
  if (!pipe) pipe = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
  const result = await pipe(data.texts, { pooling: 'mean', normalize: true });
  postMessage({ embeddings: Array.from(result.data) });
});

// Service using the worker
@Injectable({ providedIn: 'root' })
export class EmbeddingWorkerService {
  private worker = new Worker(new URL('./embedding.worker', import.meta.url));

  embed(texts: string[]): Observable<number[][]> {
    return new Observable(observer => {
      this.worker.postMessage({ texts });
      this.worker.onmessage = ({ data }) => {
        observer.next(data.embeddings);
        observer.complete();
      };
    });
  }
}
```

### 8. Preloading Strategy
```typescript
// app.config.ts — preload all lazy modules after initial load
import { PreloadAllModules } from '@angular/router';

provideRouter(routes, withPreloading(PreloadAllModules))

// Custom strategy: preload only high-priority routes
export class SelectivePreloadingStrategy implements PreloadingStrategy {
  preload(route: Route, load: () => Observable<any>): Observable<any> {
    return route.data?.['preload'] ? load() : of(null);
  }
}
```

### 9. Service Worker + SSR Performance (PWA)
```typescript
// ngsw-config.json — cache API responses
{
  "dataGroups": [{
    "name": "drug-labels-api",
    "urls": ["/api/interactions/**"],
    "cacheConfig": {
      "strategy": "freshness",
      "maxSize": 100,
      "maxAge": "1h",
      "timeout": "3s"
    }
  }]
}
```

### 10. SSR Response Caching (Express middleware)
```typescript
// Cache SSR-rendered pages for static content
import NodeCache from 'node-cache';

const ssrCache = new NodeCache({ stdTTL: 300 }); // 5 min

app.use((req, res, next) => {
  if (req.method !== 'GET') return next();
  const cached = ssrCache.get<string>(req.url);
  if (cached) {
    res.setHeader('X-Cache', 'HIT');
    return res.send(cached);
  }
  const originalSend = res.send.bind(res);
  res.send = (body) => {
    if (res.statusCode === 200) ssrCache.set(req.url, body);
    return originalSend(body);
  };
  next();
});
```

## Pitfalls

1. **`priority` on below-fold images** — triggers unnecessary preloads, increasing bandwidth. Only use `priority` for the LCP image (first visible image).
2. **`@defer` blocking SSR** — by default, deferred blocks ARE rendered during SSR in Angular 19. Use `hydrate on idle` to opt out if the content is non-critical.
3. **Zone.js + third-party timers** — chart.js, D3, and other libs that use `setTimeout` trigger change detection. Move them into `runOutsideAngular()` using `NgZone`.
4. **Large initial bundle** — always lazy-load feature libs. The initial bundle should only contain the shell layout and routing.
5. **Unsubscribed observables in OnPush** — even with OnPush, a leaked subscription can cause memory issues. Always use `toSignal()` or `async pipe` (both auto-unsubscribe).

## Interview Gold

**Q: How does Angular SSR improve Core Web Vitals?**
A: "SSR impacts three vitals: (1) LCP — instead of shipping an empty HTML shell that requires JS to render, SSR ships fully populated HTML. The browser paints content without waiting for JS download+parse+execute. (2) CLS — we avoid layout shifts because content dimensions are known from the server HTML, especially with `NgOptimizedImage` which requires explicit width/height. (3) FCP — first meaningful paint happens as soon as HTML arrives."

**Q: What is `@defer` and when do you use it?**
A: "`@defer` is Angular's template-level lazy loading — it code-splits the component into a separate JS chunk loaded on demand. I use it for: (1) Below-fold content (trigger: `on viewport`); (2) Heavy third-party components like charts (trigger: `on interaction`); (3) Non-critical UI like modals and tooltips (trigger: `on idle`). Unlike route-level lazy loading, `@defer` works within a single component template."

**Q: What is your bundle size strategy?**
A: "Three layers: (1) Route-level lazy loading — every page is a separate chunk, initial bundle only contains the app shell. (2) `@defer` — within pages, heavy components like charts and markdown renderers are deferred. (3) Tree shaking — I import only used parts of Angular Material. I set webpack budgets in `project.json` to fail the build if initial bundle exceeds 500KB."

## References

- https://angular.dev/guide/defer
- https://angular.dev/guide/image-optimization
- https://web.dev/articles/vitals
- https://angular.dev/guide/lazy-loading
- https://angular.dev/guide/service-worker-intro
