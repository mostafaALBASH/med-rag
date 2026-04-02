// INTERVIEW: main.server.ts is the SSR entry point.
// It bootstraps Angular with the server-specific config (app.config.server.ts)
// which merges in provideServerRendering() alongside the browser config.
// INTERVIEW: In Angular 19, bootstrapApplication accepts a BootstrapContext as a third
// argument. CommonEngine passes this context when invoking the bootstrap function — we
// must forward it, otherwise Angular throws NG0401 (Missing Platform).
import { bootstrapApplication, type BootstrapContext } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';
import { config } from './app/app.config.server';

const bootstrap = (context: BootstrapContext) => bootstrapApplication(AppComponent, config, context);

export default bootstrap;
