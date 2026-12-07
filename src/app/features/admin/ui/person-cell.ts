import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { AdminPerson } from '@core/api/types';
import { PhonePipe } from '@shared/format/pipes';

/** Odam: ism (kartochkaga havola), @username (Telegram'ga), telefon */
@Component({
  selector: 'app-person-cell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, PhonePipe],
  template: `
    @if (person(); as p) {
      <a class="name" [routerLink]="['/admin/users', p.id]" (click)="$event.stopPropagation()">{{
        p.name
      }}</a>
      @if (!compact()) {
        <span class="meta">
          @if (p.username) {
            <a
              [href]="'https://t.me/' + p.username"
              target="_blank"
              rel="noopener"
              (click)="$event.stopPropagation()"
              >&#64;{{ p.username }}</a
            >
          }
          @if (p.phone) {
            <a [href]="'tel:' + p.phone" (click)="$event.stopPropagation()">{{
              p.phone | phone
            }}</a>
          }
        </span>
      }
    } @else {
      <span class="none">{{ fallback() }}</span>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      min-width: 140px;
    }
    .name {
      color: var(--mat-sys-on-surface);
      font-weight: 500;
      text-decoration: none;
    }
    .name:hover {
      text-decoration: underline;
    }
    .meta {
      display: flex;
      flex-wrap: wrap;
      gap: 0 8px;
      font: var(--mat-sys-body-small);
    }
    .meta a {
      white-space: nowrap;
      color: var(--mat-sys-on-surface-variant);
      text-decoration: none;
    }
    .meta a:hover {
      text-decoration: underline;
    }
    .none {
      color: var(--mat-sys-on-surface-variant);
    }
  `,
})
export class PersonCell {
  readonly person = input<AdminPerson | null>(null);
  readonly compact = input(false);
  readonly fallback = input('—');
}
