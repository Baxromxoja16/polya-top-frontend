import type { Routes } from '@angular/router';
import { authGuard, guestGuard, homeRedirectGuard, roleGuard } from './core/auth/guards';
import { Shell } from './core/layout/shell';

/**
 * Har bir rol — alohida lazy area (`features/<rol>`). Yangi panel qo'shish: shu yerga bitta
 * route + `core/layout/navigation.ts`ga menyu bo'limi + `homeFor()`.
 */
export const routes: Routes = [
  {
    path: 'login',
    title: 'Kirish',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login-page').then((m) => m.LoginPage),
  },
  {
    path: 'auth/callback',
    title: 'Kirish',
    loadComponent: () => import('./features/auth/callback-page').then((m) => m.CallbackPage),
  },
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', canActivate: [homeRedirectGuard], children: [] },
      {
        path: 'admin',
        canActivate: [roleGuard('ADMIN')],
        loadChildren: () => import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
      },
      {
        path: 'owner',
        canActivate: [roleGuard('OWNER', 'STAFF')],
        loadChildren: () => import('./features/owner/owner.routes').then((m) => m.OWNER_ROUTES),
      },
      {
        path: 'app',
        loadChildren: () => import('./features/player/player.routes').then((m) => m.PLAYER_ROUTES),
      },
      {
        path: 'forbidden',
        title: 'Ruxsat yo‘q',
        loadComponent: () => import('./core/layout/status-pages').then((m) => m.ForbiddenPage),
      },
    ],
  },
  {
    path: '**',
    title: 'Topilmadi',
    loadComponent: () => import('./core/layout/status-pages').then((m) => m.NotFoundPage),
  },
];
