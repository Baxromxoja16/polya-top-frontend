import type { Routes } from '@angular/router';

/**
 * O'yinchilar uchun web (frontend TZ 7, F3): qidiruv, stadion kartochkasi, bo'sh vaqtlar,
 * bandlov — mavjud ochiq REST (`/venues`, `/pitches/:id/slots`, `/bookings`) ustida.
 */
export const PLAYER_ROUTES: Routes = [
  {
    path: '',
    title: 'Polya.top',
    loadComponent: () => import('@core/layout/status-pages').then((m) => m.ComingSoonPage),
  },
];
