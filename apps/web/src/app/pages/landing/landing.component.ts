// INTERVIEW: Landing page uses RenderMode.Prerender (see app.routes.server.ts).
// The HTML is generated once at build time and served as a static file.
// This gives near-zero TTFB and perfect Lighthouse SEO scores for the entry point.
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { NgOptimizedImage } from '@angular/common';

@Component({
  selector: 'app-landing',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatButtonModule, MatIconModule, MatCardModule, NgOptimizedImage],
  template: `
    <div class="landing-shell">
      <!-- Hero -->
      <header class="hero">
        <div class="hero-content">
          <div class="hero-badge">
            <mat-icon>science</mat-icon>
            <span>Powered by FDA Drug Labels + Claude AI</span>
          </div>
          <h1 class="hero-title">
            Drug Interaction<br />
            <span class="hero-accent">Safety Checker</span>
          </h1>
          <p class="hero-description">
            Enter two or more medications to check for interactions using
            authoritative FDA drug label data, retrieved and cited in real time.
          </p>
          <div class="hero-actions">
            <a mat-flat-button color="primary" routerLink="/interaction" class="cta-btn">
              <mat-icon>search</mat-icon>
              Check Interactions
            </a>
            <a mat-stroked-button color="primary" href="https://github.com" target="_blank" rel="noopener">
              <mat-icon>code</mat-icon>
              View Source
            </a>
          </div>
        </div>
        <div class="hero-visual" aria-hidden="true">
          <div class="pipeline-diagram">
            @for (step of pipelineSteps; track step.label) {
              <div class="pipeline-step">
                <div class="step-icon">
                  <mat-icon>{{ step.icon }}</mat-icon>
                </div>
                <div class="step-label">{{ step.label }}</div>
                <div class="step-detail">{{ step.detail }}</div>
              </div>
              @if (!$last) {
                <div class="pipeline-arrow">→</div>
              }
            }
          </div>
        </div>
      </header>

      <!-- Feature cards -->
      <section class="features">
        <h2 class="features-title">Built for Interview Showcase</h2>
        <div class="features-grid">
          @for (feature of features; track feature.title) {
            <mat-card class="feature-card" appearance="outlined">
              <mat-card-header>
                <mat-icon mat-card-avatar class="feature-icon">{{ feature.icon }}</mat-icon>
                <mat-card-title>{{ feature.title }}</mat-card-title>
              </mat-card-header>
              <mat-card-content>
                <p>{{ feature.description }}</p>
                <code class="feature-code">{{ feature.code }}</code>
              </mat-card-content>
            </mat-card>
          }
        </div>
      </section>

      <!-- Demo cases -->
      <section class="demo">
        <h2 class="features-title">Try These Examples</h2>
        <div class="demo-grid">
          @for (demo of demoCases; track demo.drugs) {
            <a class="demo-card" routerLink="/interaction"
               [queryParams]="{ drugs: demo.drugs.join(',') }">
              <div class="demo-drugs">
                @for (drug of demo.drugs; track drug; let last = $last) {
                  <span class="demo-drug-chip">{{ drug }}</span>
                  @if (!last) { <span class="demo-plus">+</span> }
                }
              </div>
              <div class="demo-meta">
                <span class="demo-severity" [class]="'severity-' + demo.severity">
                  {{ demo.severity }}
                </span>
                <span class="demo-desc">{{ demo.description }}</span>
              </div>
            </a>
          }
        </div>
      </section>
    </div>
  `,
  styleUrl: './landing.component.scss',
})
export class LandingComponent {
  readonly pipelineSteps = [
    { icon: 'medication', label: 'Drug Names', detail: 'Brand or generic' },
    { icon: 'sync_alt', label: 'RxNorm', detail: 'Synonym resolution' },
    { icon: 'search', label: 'ChromaDB', detail: 'Vector search' },
    { icon: 'sort', label: 'Re-rank', detail: 'Cross-encoder' },
    { icon: 'psychology', label: 'Claude AI', detail: 'Cited response' },
  ];

  readonly features = [
    {
      icon: 'account_tree',
      title: 'NX Monorepo',
      description: 'Module boundaries enforced at lint time. nx affected:test runs only changed projects.',
      code: '@nx/enforce-module-boundaries',
    },
    {
      icon: 'dns',
      title: 'Angular 19 SSR',
      description: 'Server-side rendering with TransferState, provideClientHydration, and route-level render strategies.',
      code: 'RenderMode.Prerender / Server',
    },
    {
      icon: 'hub',
      title: 'RAG Pipeline',
      description: 'Section-based chunking → all-MiniLM-L6-v2 embeddings → ChromaDB → cross-encoder re-ranking.',
      code: 'cross-encoder/ms-marco-MiniLM-L6-v2',
    },
    {
      icon: 'stream',
      title: 'SSE Streaming',
      description: 'LLM tokens stream to the client via Server-Sent Events. Angular consumes via EventSource + NgRx signals.',
      code: 'EventSource → NgRx store',
    },
  ];

  readonly demoCases = [
    { drugs: ['warfarin', 'aspirin'], severity: 'major', description: 'Bleeding risk' },
    { drugs: ['warfarin', 'amiodarone'], severity: 'major', description: 'INR increase' },
    { drugs: ['Motrin', 'Prinivil'], severity: 'major', description: 'Brand name resolution' },
    { drugs: ['acetaminophen', 'atorvastatin'], severity: 'none', description: 'Anti-hallucination test' },
  ];
}
