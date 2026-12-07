import type { Routes } from '@angular/router';

/**
 * Owner paneli (frontend TZ 7, F2): o'z stadionlari statistikasi, so'rovlar navbati, jadval.
 * Backend'da `/owner/*` endpointlari qo'shilgach shu yerda sahifalar paydo bo'ladi; admin
 * bo'limidagi `shared/ui` komponentlari (kpi-card, chart-card, filter) qayta ishlatiladi.
 */
export const OWNER_ROUTES: Routes = [
  {
    path: '',
    title: 'Owner paneli',
    loadComponent: () => import('@core/layout/status-pages').then((m) => m.ComingSoonPage),
  },
];
