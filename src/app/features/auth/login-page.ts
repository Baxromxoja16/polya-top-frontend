import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Router } from '@angular/router';
import { AuthStore } from '@core/auth/auth.store';
import { homeFor, safeReturnUrl } from '@core/auth/guards';
import { APP_CONFIG } from '@core/config/app-config';
import { toAppError } from '@core/http/app-error';

/** Kod: 10 belgi (Crockford base32), `ABCD-EFGH-JK` ko'rinishida terilishi mumkin */
const CODE_RE = /^[0-9A-Z]{10}$/;
export const normalizeCode = (v: string) => v.toUpperCase().replace(/[\s-]/g, '');

/**
 * Kirish (frontend TZ 2.1): parol yo'q — Telegram akkaunt egaligi bot orqali tasdiqlanadi.
 * Botda `/web` → bir martalik kod (5 daqiqa) → shu yerga.
 */
@Component({
  selector: 'app-login-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
  ],
  template: `
    <main class="wrap">
      <section class="card" aria-labelledby="title">
        <div class="brand"><mat-icon aria-hidden="true">sports_soccer</mat-icon> Polya.top</div>
        <h1 id="title">Web panelga kirish</h1>
        @if (expired()) {
          <p class="notice" role="status">Sessiya tugadi. Qaytadan kiring.</p>
        }
        <ol class="steps">
          <li>
            Telegram’da botni oching
            @if (botUrl) {
              — <a [href]="botUrl" target="_blank" rel="noopener">botga o‘tish</a>
            }
          </li>
          <li><b>/web</b> buyrug‘ini yuboring yoki <b>🖥 Web panel</b> tugmasini bosing</li>
          <li>Bot bergan kodni shu yerga kiriting (5 daqiqa amal qiladi)</li>
        </ol>
        <form (submit)="$event.preventDefault(); submit()">
          <mat-form-field class="full">
            <mat-label>Kirish kodi</mat-label>
            <input
              matInput
              autocomplete="one-time-code"
              autocapitalize="characters"
              spellcheck="false"
              placeholder="ABCD-EFGH-JK"
              [value]="code()"
              (input)="code.set($any($event.target).value)"
              [disabled]="busy()"
              aria-describedby="code-error"
            />
          </mat-form-field>
          @if (error()) {
            <p id="code-error" class="error" role="alert">{{ error() }}</p>
          }
          <button mat-flat-button class="full" type="submit" [disabled]="!valid() || busy()">
            Kirish
          </button>
          @if (busy()) {
            <mat-progress-bar mode="indeterminate" />
          }
        </form>
        <p class="note">
          Hozircha panel adminlar uchun. Owner va o‘yinchilar paneli keyingi bosqichda.
        </p>
      </section>
    </main>
  `,
  styles: `
    .wrap {
      min-height: 100dvh;
      display: grid;
      place-items: center;
      padding: 16px;
      background: var(--mat-sys-surface-container-low);
    }
    .card {
      width: min(440px, 100%);
      padding: 32px;
      border-radius: 24px;
      background: var(--mat-sys-surface);
      border: 1px solid var(--mat-sys-outline-variant);
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 8px;
      font: var(--mat-sys-title-large);
      color: var(--mat-sys-primary);
    }
    h1 {
      font: var(--mat-sys-headline-small);
      margin: 16px 0;
    }
    .steps {
      padding-left: 20px;
      margin: 0 0 20px;
      line-height: 1.7;
    }
    .full {
      width: 100%;
    }
    input {
      font-family: ui-monospace, 'Roboto Mono', monospace;
      letter-spacing: 0.1em;
      font-size: 18px;
    }
    .error {
      margin: -8px 0 12px;
      color: var(--mat-sys-error);
    }
    .notice {
      padding: 8px 12px;
      border-radius: 8px;
      background: var(--app-warn-bg);
    }
    .note {
      margin: 20px 0 0;
      font: var(--mat-sys-body-small);
      color: var(--mat-sys-on-surface-variant);
    }
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  protected readonly botUrl = inject(APP_CONFIG).botUrl;

  /** Query param'lar (withComponentInputBinding) */
  readonly returnUrl = input<string>();
  readonly expired = input<string>();

  protected readonly code = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly valid = computed(() => CODE_RE.test(normalizeCode(this.code())));

  async submit(): Promise<void> {
    if (!this.valid() || this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    try {
      await this.auth.signInWithCode(normalizeCode(this.code()));
      await this.router.navigateByUrl(
        safeReturnUrl(this.returnUrl()) ?? homeFor(this.auth.roles()),
      );
    } catch (e) {
      this.error.set(toAppError(e).message);
    } finally {
      this.busy.set(false);
    }
  }
}
