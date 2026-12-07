import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  inject,
  input,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router, RouterLink } from '@angular/router';
import { AuthStore } from '@core/auth/auth.store';
import { homeFor } from '@core/auth/guards';
import { toAppError } from '@core/http/app-error';
import { normalizeCode } from './login-page';

/** Botdagi havola: `/auth/callback?code=…` — kod avtomatik kiritiladi */
@Component({
  selector: 'app-callback-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatProgressSpinnerModule, MatButtonModule, RouterLink],
  template: `
    <main class="wrap">
      @if (error(); as e) {
        <div role="alert">
          <h1>Kirib bo‘lmadi</h1>
          <p>{{ e }}</p>
          <a mat-flat-button routerLink="/login">Kodni qo‘lda kiritish</a>
        </div>
      } @else {
        <mat-spinner diameter="40" aria-label="Kirilmoqda" />
      }
    </main>
  `,
  styles: `
    .wrap {
      min-height: 100dvh;
      display: grid;
      place-items: center;
      text-align: center;
      padding: 16px;
    }
  `,
})
export class CallbackPage implements OnInit {
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);

  readonly code = input<string>();
  protected readonly error = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    const code = normalizeCode(this.code() ?? '');
    if (!code) {
      await this.router.navigateByUrl('/login');
      return;
    }
    try {
      await this.auth.signInWithCode(code);
      // Kod URL'da qolmasin (tarix, ulashish)
      await this.router.navigateByUrl(homeFor(this.auth.roles()), { replaceUrl: true });
    } catch (e) {
      this.error.set(toAppError(e).message);
    }
  }
}
