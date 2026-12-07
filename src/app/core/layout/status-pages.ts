import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { AuthStore } from '../auth/auth.store';

const styles = `
  :host { display: grid; place-items: center; min-height: 60vh; text-align: center; padding: 24px; }
  mat-icon { font-size: 56px; width: 56px; height: 56px; color: var(--mat-sys-on-surface-variant); }
  h1 { font: var(--mat-sys-headline-small); margin: 16px 0 8px; }
  p { color: var(--mat-sys-on-surface-variant); max-width: 480px; }
`;

@Component({
  selector: 'app-forbidden-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatIconModule],
  template: `
    <div>
      <mat-icon aria-hidden="true">lock</mat-icon>
      <h1>Ruxsat yo‘q</h1>
      <p>Bu bo‘lim sizning rolingiz uchun emas. Boshqa akkaunt bilan kirish uchun chiqing.</p>
      <button mat-flat-button (click)="auth.logout()">Chiqish</button>
    </div>
  `,
  styles,
})
export class ForbiddenPage {
  protected readonly auth = inject(AuthStore);
}

@Component({
  selector: 'app-not-found-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatIconModule, RouterLink],
  template: `
    <div>
      <mat-icon aria-hidden="true">explore_off</mat-icon>
      <h1>Sahifa topilmadi</h1>
      <p>Havola noto‘g‘ri yoki sahifa ko‘chirilgan.</p>
      <a mat-flat-button routerLink="/">Bosh sahifa</a>
    </div>
  `,
  styles,
})
export class NotFoundPage {}

/** Keyingi bosqich panellari uchun vaqtinchalik sahifa */
@Component({
  selector: 'app-coming-soon-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule],
  template: `
    <div>
      <mat-icon aria-hidden="true">construction</mat-icon>
      <h1>Tez orada</h1>
      <p>
        Bu panel keyingi bosqichda qo‘shiladi. Hozircha barcha amallar Telegram bot orqali ishlaydi.
      </p>
    </div>
  `,
  styles,
})
export class ComingSoonPage {}
