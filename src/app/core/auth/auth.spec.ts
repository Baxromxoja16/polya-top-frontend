import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { APP_CONFIG } from '../config/app-config';
import { authInterceptor } from './auth.interceptor';
import { AuthStore } from './auth.store';
import { homeFor, safeReturnUrl } from './guards';

const API = '/api/v1';
const tokens = (n: number) => ({
  accessToken: `access-${n}`,
  refreshToken: `refresh-token-${n}-xxxxxxxx`,
  expiresIn: 900,
  tokenType: 'Bearer',
});
const me = {
  id: 'u1',
  telegramId: 1,
  displayName: 'Admin',
  phone: null,
  language: 'uz',
  roles: ['ADMIN'],
  cityId: null,
};

@Component({ template: '' })
class Blank {}

/** Mikrotask'lar (Promise zanjirlari) tugashini kutish */
const flush = () => new Promise((r) => setTimeout(r, 0));

describe('AuthStore + authInterceptor', () => {
  let http: HttpClient;
  let ctrl: HttpTestingController;
  let auth: AuthStore;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([{ path: 'login', component: Blank }]),
        { provide: APP_CONFIG, useValue: { apiUrl: API, botUrl: null, timeZone: 'Asia/Tashkent' } },
      ],
    });
    http = TestBed.inject(HttpClient);
    ctrl = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthStore);
  });

  afterEach(() => ctrl.verify());

  async function signIn(): Promise<void> {
    const p = auth.signInWithCode('ABCDEFGHJK');
    const req = ctrl.expectOne(`${API}/auth/code`);
    expect(req.request.headers.has('authorization')).toBe(false);
    expect(req.request.body).toEqual({ code: 'ABCDEFGHJK' });
    req.flush(tokens(1));
    await flush();
    const meReq = ctrl.expectOne(`${API}/me`);
    expect(meReq.request.headers.get('authorization')).toBe('Bearer access-1');
    meReq.flush(me);
    await p;
  }

  it('signs in with a one-time code and keeps only the refresh token in storage', async () => {
    await signIn();
    expect(auth.isAuthenticated()).toBe(true);
    expect(auth.hasRole('ADMIN')).toBe(true);
    expect(localStorage.getItem('polya.refreshToken')).toBe('refresh-token-1-xxxxxxxx');
    expect(JSON.stringify(localStorage)).not.toContain('access-1');
  });

  it('parallel 401s share ONE refresh, then each request is retried once', async () => {
    await signIn();
    const a = firstValueFrom(http.get(`${API}/admin/overview`));
    const b = firstValueFrom(http.get(`${API}/admin/attention`));
    await flush();
    ctrl
      .expectOne(`${API}/admin/overview`)
      .flush({ code: 'TOKEN_EXPIRED' }, { status: 401, statusText: 'x' });
    ctrl
      .expectOne(`${API}/admin/attention`)
      .flush({ code: 'TOKEN_EXPIRED' }, { status: 401, statusText: 'x' });
    await flush();

    const refresh = ctrl.match(`${API}/auth/refresh`);
    expect(refresh).toHaveLength(1);
    expect(refresh[0]!.request.body).toEqual({ refreshToken: 'refresh-token-1-xxxxxxxx' });
    refresh[0]!.flush(tokens(2));
    await flush();

    const retried = ctrl.match((r) => r.url.startsWith(`${API}/admin/`));
    expect(retried).toHaveLength(2);
    for (const r of retried) {
      expect(r.request.headers.get('authorization')).toBe('Bearer access-2');
      r.flush({ ok: true });
    }
    await expect(a).resolves.toEqual({ ok: true });
    await expect(b).resolves.toEqual({ ok: true });
  });

  it('a failed refresh ends the session', async () => {
    await signIn();
    const call = firstValueFrom(http.get(`${API}/admin/overview`));
    await flush();
    ctrl.expectOne(`${API}/admin/overview`).flush({}, { status: 401, statusText: 'x' });
    await flush();
    ctrl
      .expectOne(`${API}/auth/refresh`)
      .flush({ code: 'REFRESH_INVALID' }, { status: 401, statusText: 'x' });
    await expect(call).rejects.toBeTruthy();
    expect(auth.isAuthenticated()).toBe(false);
    expect(localStorage.getItem('polya.refreshToken')).toBeNull();
  });

  it('does not attach the token to foreign hosts', async () => {
    await signIn();
    const p = firstValueFrom(http.get('https://example.com/x'));
    const req = ctrl.expectOne('https://example.com/x');
    expect(req.request.headers.has('authorization')).toBe(false);
    req.flush({});
    await p;
  });
});

describe('navigation helpers', () => {
  it('home page follows the role', () => {
    expect(homeFor(['PLAYER', 'ADMIN'])).toBe('/admin');
    expect(homeFor(['PLAYER', 'OWNER'])).toBe('/owner');
    expect(homeFor(['PLAYER'])).toBe('/app');
  });

  it('returnUrl stays inside the app (no open redirect)', () => {
    expect(safeReturnUrl('/admin/owners?sort=ignoreRate')).toBe('/admin/owners?sort=ignoreRate');
    expect(safeReturnUrl('//evil.com')).toBeNull();
    expect(safeReturnUrl('https://evil.com')).toBeNull();
    expect(safeReturnUrl('/login')).toBeNull();
    expect(safeReturnUrl(undefined)).toBeNull();
  });
});
