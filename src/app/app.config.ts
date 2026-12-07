import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import {
  type ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { MAT_FORM_FIELD_DEFAULT_OPTIONS } from '@angular/material/form-field';
import { MatIconRegistry } from '@angular/material/icon';
import { MatPaginatorIntl } from '@angular/material/paginator';
import { MAT_SNACK_BAR_DEFAULT_OPTIONS } from '@angular/material/snack-bar';
import {
  TitleStrategy,
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withRouterConfig,
} from '@angular/router';
import { environment } from '@env';
import { provideEchartsCore } from 'ngx-echarts';
import { routes } from './app.routes';
import { authInterceptor } from './core/auth/auth.interceptor';
import { AuthStore } from './core/auth/auth.store';
import { APP_CONFIG } from './core/config/app-config';
import { UzPaginatorIntl } from './core/i18n/paginator-intl';
import { ThemeService } from './core/layout/theme.service';
import { AppTitleStrategy } from './core/layout/title-strategy';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: APP_CONFIG, useValue: environment },
    provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top' }),
      withRouterConfig({ paramsInheritanceStrategy: 'always' }),
    ),
    { provide: TitleStrategy, useClass: AppTitleStrategy },
    // Sessiyani tiklash (refresh token) — guard'lar ishga tushishidan oldin
    provideAppInitializer(() =>
      inject(AuthStore)
        .restore()
        .catch(() => undefined),
    ),
    // mat-icon → Material Symbols (index.html'dagi shrift)
    provideAppInitializer(() => {
      inject(MatIconRegistry).setDefaultFontSetClass('material-symbols-outlined');
      inject(ThemeService); // mavzu ilova boshida (login sahifasida ham) qo'llanadi
    }),
    // ECharts faqat grafik birinchi kerak bo'lganda yuklanadi
    provideEchartsCore({
      echarts: () => import('./shared/ui/chart/echarts-setup').then((m) => m.default),
    }),
    { provide: MatPaginatorIntl, useClass: UzPaginatorIntl },
    { provide: MAT_FORM_FIELD_DEFAULT_OPTIONS, useValue: { appearance: 'outline' } },
    {
      provide: MAT_SNACK_BAR_DEFAULT_OPTIONS,
      useValue: { duration: 5000, verticalPosition: 'bottom' },
    },
  ],
};
