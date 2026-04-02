// INTERVIEW: SEO is a primary reason to use SSR. Search crawlers receive fully populated
// <title> and <meta> tags in the initial HTML response. Without SSR, crawlers get an
// empty shell and may not execute JS to discover meta tags.
import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';

interface SeoData {
  title: string;
  description: string;
  keywords?: string;
  ogImage?: string;
}

@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly meta = inject(Meta);
  private readonly title = inject(Title);
  private readonly router = inject(Router);

  updateSeo(data: SeoData): void {
    this.title.setTitle(data.title);
    this.meta.updateTag({ name: 'description', content: data.description });
    this.meta.updateTag({ property: 'og:title', content: data.title });
    this.meta.updateTag({ property: 'og:description', content: data.description });
    this.meta.updateTag({ property: 'og:type', content: 'website' });

    if (data.keywords) {
      this.meta.updateTag({ name: 'keywords', content: data.keywords });
    }
    if (data.ogImage) {
      this.meta.updateTag({ property: 'og:image', content: data.ogImage });
    }
  }

  // Auto-update SEO from route data
  initRouteBasedSeo(): void {
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe(() => {
        const route = this.router.routerState.snapshot.root.firstChild;
        const data = route?.data;
        if (data?.['title']) {
          this.updateSeo({
            title: data['title'],
            description: data['description'] ?? '',
          });
        }
      });
  }
}
