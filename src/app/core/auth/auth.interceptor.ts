import { HttpErrorResponse, type HttpInterceptorFn, type HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { APP_CONFIG } from '../config/app-config';
import { AuthStore, SKIP_AUTH } from './auth.store';

const withToken = (req: HttpRequest<unknown>, token: string | null) =>
  token ? req.clone({ setHeaders: { authorization: `Bearer ${token}` } }) : req;

/**
 * API so'rovlariga `Authorization` qo'shadi. 401 bo'lsa bitta refresh (single-flight) va bitta
 * qayta urinish; refresh ham o'tmasa — sessiya tugadi, login sahifasiga.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const api = inject(APP_CONFIG).apiUrl;
  if (req.context.get(SKIP_AUTH) || !isApiRequest(req.url, api)) return next(req);

  const auth = inject(AuthStore);
  return from(auth.validAccessToken()).pipe(
    switchMap((token) => next(withToken(req, token))),
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401) {
        return throwError(() => error);
      }
      return from(auth.refresh()).pipe(
        switchMap((ok) => {
          if (!ok) {
            auth.sessionExpired();
            return throwError(() => error);
          }
          return from(auth.validAccessToken()).pipe(switchMap((t) => next(withToken(req, t))));
        }),
      );
    }),
  );
};

function isApiRequest(url: string, api: string): boolean {
  return url.startsWith(api);
}
