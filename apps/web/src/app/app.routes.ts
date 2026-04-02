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
    // INTERVIEW: loadChildren points to the feat/chat lib — apps/web is a thin shell.
    // The CHAT_ROUTES live in @med-rag/feat/chat, making the feature independently reusable.
    loadChildren: () =>
      import('@med-rag/feat/chat').then((m) => m.CHAT_ROUTES),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
