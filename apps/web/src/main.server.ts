// INTERVIEW: main.server.ts is the SSR entry point.
// It bootstraps Angular with the server-specific config (app.config.server.ts)
// which merges in provideServerRendering() alongside the browser config.
import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';
import { config } from './app/app.config.server';

const bootstrap = () => bootstrapApplication(AppComponent, config);

export default bootstrap;
