import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import type { Role } from '../api/types';
import { AuthStore } from './auth.store';

/** Kirmagan foydalanuvchi — login'ga, qaytish manzili bilan */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthStore);
  return auth.isAuthenticated()
    ? true
    : inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

/** Rol talab qiladi; yo'q bo'lsa — "ruxsat yo'q" sahifasi */
export const roleGuard =
  (...roles: Role[]): CanActivateFn =>
  () =>
    inject(AuthStore).hasRole(...roles) ? true : inject(Router).createUrlTree(['/forbidden']);

/** Login sahifasi: allaqachon kirgan bo'lsa — o'z bosh sahifasiga */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthStore);
  return auth.isAuthenticated() ? inject(Router).parseUrl(homeFor(auth.roles())) : true;
};

/** `/` — rolga qarab bosh sahifa */
export const homeRedirectGuard: CanActivateFn = () => {
  const auth = inject(AuthStore);
  return inject(Router).parseUrl(auth.isAuthenticated() ? homeFor(auth.roles()) : '/login');
};

/** Rolga qarab bosh sahifa: yangi rol paneli qo'shilsa — shu yerga bitta qator */
export function homeFor(roles: readonly Role[]): string {
  if (roles.includes('ADMIN')) return '/admin';
  if (roles.includes('OWNER') || roles.includes('STAFF')) return '/owner';
  return '/app';
}

/** Faqat ilova ichidagi yo'l (open redirect'ga qarshi) */
export function safeReturnUrl(url: string | undefined): string | null {
  return url && url.startsWith('/') && !url.startsWith('//') && !url.startsWith('/login')
    ? url
    : null;
}
