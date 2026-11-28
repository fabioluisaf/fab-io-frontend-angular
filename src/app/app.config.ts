import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  isDevMode,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding, withViewTransitions } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { routes } from './app.routes';
import { AccountService } from './core/account';
import { apiInterceptor } from './core/api-interceptor';
import { AppUpdates } from './core/app-updates';
import { provideAppLocale } from './core/locale';
import { FontSizeService } from './core/font-size';
import { ThemeService } from './core/theme';
import { tagViewTransitionTypes } from './core/view-transition-types';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideAppLocale(),
    provideAppInitializer(() => {
      inject(ThemeService);
      inject(FontSizeService);
      inject(AppUpdates);
      inject(AccountService)
        .load()
        .subscribe({ error: () => undefined });
    }),
    provideHttpClient(withInterceptors([apiInterceptor])),
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withViewTransitions({
        skipInitialTransition: true,
        onViewTransitionCreated: tagViewTransitionTypes,
      }),
    ),
  ],
};
