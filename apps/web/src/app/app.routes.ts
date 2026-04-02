import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/landing/landing.component').then((m) => m.LandingComponent),
    data: {
      title: 'MedRAG — AI Drug Interaction Checker',
      description: 'Check drug interactions using FDA drug label data, powered by RAG and Claude AI.',
    },
  },
  {
    path: 'interaction',
    // INTERVIEW: Lazy-loaded feature route — the interaction page is a separate JS chunk.
    // Combined with @defer inside the component, this minimizes the initial bundle.
    loadChildren: () =>
      import('./features/interaction/interaction.routes').then((m) => m.INTERACTION_ROUTES),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
