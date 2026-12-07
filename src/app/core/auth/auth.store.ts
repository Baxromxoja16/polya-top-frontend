import { HttpClient, HttpContext, HttpContextToken } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import type { Me, Role, TokenPair } from '../api/types';
import { APP_CONFIG } from '../config/app-config';

/** Interceptor token qo'shmaydi va 401'da refresh qilmaydi (auth endpointlari uchun) */
export const SKIP_AUTH = new HttpContextToken<boolean>(() => false);

const REFRESH_KEY = 'polya.refreshToken';
/** Access token muddati tugashidan shuncha oldin yangilanadi */
const EARLY_REFRESH_MS = 30_000;

export type AuthStatus = 'unknown' | 'authenticated' | 'anonymous';

/**
 * Sessiya holati (frontend TZ 2.1). Access token faqat xotirada (XSS'da localStorage'dan
 * o'g'irlanmaydi), refresh token — localStorage'da (sahifa yangilanganda sessiya tiklanadi).
 * Refresh bir vaqtda faqat bitta (single-flight): parallel 401'lar bitta rotatsiyani kutadi —
 * backend refresh token'ni qayta ishlatishni o'g'irlik deb biladi va oilani bekor qiladi.
 */
@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly api = inject(APP_CONFIG).apiUrl;

  private readonly _user = signal<Me | null>(null);
  private readonly _status = signal<AuthStatus>('unknown');
  private accessToken: string | null = null;
  private expiresAt = 0;
  private refreshing: Promise<boolean> | null = null;

  readonly user = this._user.asReadonly();
  readonly status = this._status.asReadonly();
  readonly isAuthenticated = computed(() => this._status() === 'authenticated');
  readonly roles = computed<readonly Role[]>(() => this._user()?.roles ?? []);

  hasRole(...roles: Role[]): boolean {
    const mine = this.roles();
    return roles.some((r) => mine.includes(r));
  }

  /** Ilova ishga tushganda: saqlangan refresh token bo'lsa sessiyani tiklaydi */
  async restore(): Promise<void> {
    if (!this.storedRefreshToken()) {
      this._status.set('anonymous');
      return;
    }
    if (await this.refresh()) await this.loadMe();
  }

  /** Botdagi `/web` bergan bir martalik kod bilan kirish */
  async signInWithCode(code: string): Promise<void> {
    const tokens = await firstValueFrom(
      this.http.post<TokenPair>(`${this.api}/auth/code`, { code }, { context: skipAuth() }),
    );
    this.setTokens(tokens);
    await this.loadMe();
  }

  /** Amaldagi access token; muddati tugay deb qolgan bo'lsa avval yangilaydi */
  async validAccessToken(): Promise<string | null> {
    if (this.accessToken && Date.now() < this.expiresAt - EARLY_REFRESH_MS) return this.accessToken;
    if (!this.storedRefreshToken()) return this.accessToken;
    return (await this.refresh()) ? this.accessToken : null;
  }

  /** Single-flight rotatsiya. `false` — sessiya tugadi (holat tozalandi) */
  refresh(): Promise<boolean> {
    this.refreshing ??= this.doRefresh().finally(() => (this.refreshing = null));
    return this.refreshing;
  }

  async logout(): Promise<void> {
    if (this.accessToken) {
      // Barcha qurilmalardan chiqish; tarmoq xatosi chiqishga to'sqinlik qilmaydi
      await firstValueFrom(
        this.http.post<void>(`${this.api}/auth/logout`, null, {
          context: skipAuth(),
          headers: { authorization: `Bearer ${this.accessToken}` },
        }),
      ).catch(() => undefined);
    }
    this.clear();
    await this.router.navigateByUrl('/login');
  }

  /** Server sessiyani qabul qilmadi (refresh ham o'tmadi) — login'ga, qaytish manzili bilan */
  sessionExpired(): void {
    this.clear();
    const returnUrl = this.router.url;
    void this.router.navigate(['/login'], {
      queryParams: returnUrl.startsWith('/login') ? {} : { returnUrl, expired: 1 },
    });
  }

  private async doRefresh(): Promise<boolean> {
    const refreshToken = this.storedRefreshToken();
    if (!refreshToken) {
      this.clear();
      return false;
    }
    try {
      const tokens = await firstValueFrom(
        this.http.post<TokenPair>(
          `${this.api}/auth/refresh`,
          { refreshToken },
          { context: skipAuth() },
        ),
      );
      this.setTokens(tokens);
      return true;
    } catch {
      this.clear();
      return false;
    }
  }

  private async loadMe(): Promise<void> {
    try {
      const me = await firstValueFrom(this.http.get<Me>(`${this.api}/me`));
      this._user.set(me);
      this._status.set('authenticated');
    } catch (e) {
      this.clear();
      throw e;
    }
  }

  private setTokens(t: TokenPair): void {
    this.accessToken = t.accessToken;
    this.expiresAt = Date.now() + t.expiresIn * 1000;
    localStorage.setItem(REFRESH_KEY, t.refreshToken);
  }

  private storedRefreshToken(): string | null {
    return localStorage.getItem(REFRESH_KEY);
  }

  private clear(): void {
    this.accessToken = null;
    this.expiresAt = 0;
    localStorage.removeItem(REFRESH_KEY);
    this._user.set(null);
    this._status.set('anonymous');
  }
}

function skipAuth(): HttpContext {
  return new HttpContext().set(SKIP_AUTH, true);
}
