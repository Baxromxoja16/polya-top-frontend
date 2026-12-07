import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { toAppError } from '@core/http/app-error';
import type { ResourceLike } from '../utils/resource';

/**
 * Resurs holati: yuklanish (ingichka chiziq, eski ma'lumot xira), xato (matn + requestId +
 * "Qayta urinish"), bo'sh. Ma'lumot bor bo'lsa — kontent ko'rinadi.
 */
@Component({
  selector: 'app-load-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatProgressBarModule, MatButtonModule, MatIconModule],
  template: `
    <div class="bar" aria-hidden="true">
      @if (resource().isLoading()) {
        <mat-progress-bar mode="indeterminate" />
      }
    </div>
    @if (error(); as e) {
      <div class="error" role="alert">
        <mat-icon aria-hidden="true">error</mat-icon>
        <div class="text">
          <strong>{{ e.message }}</strong>
          @if (e.requestId) {
            <small>So‘rov ID: {{ e.requestId }}</small>
          }
        </div>
        <button mat-stroked-button (click)="resource().reload()">Qayta urinish</button>
      </div>
    }
    @if (hasData()) {
      <div
        class="content"
        [class.stale]="resource().isLoading()"
        [attr.aria-busy]="resource().isLoading()"
      >
        <ng-content />
      </div>
    } @else if (resource().isLoading()) {
      <div class="placeholder" aria-busy="true">Yuklanmoqda…</div>
    } @else if (!error()) {
      <div class="placeholder">{{ empty() }}</div>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    .bar {
      height: 4px;
      margin-bottom: 4px;
    }
    .content {
      transition: opacity 120ms;
    }
    .stale {
      opacity: 0.6;
    }
    .error {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 16px;
      margin-bottom: 16px;
      border-radius: 12px;
      background: var(--mat-sys-error-container);
      color: var(--mat-sys-on-error-container);
    }
    .text {
      flex: 1;
      display: flex;
      flex-direction: column;
    }
    .placeholder {
      padding: 48px 16px;
      text-align: center;
      color: var(--mat-sys-on-surface-variant);
    }
  `,
})
export class LoadState {
  readonly resource = input.required<ResourceLike>();
  /** Ko'rsatiladigan ma'lumot bormi (odatda `latest()` signali) */
  readonly hasData = input.required<boolean>();
  readonly empty = input('Ma’lumot yo‘q');

  protected readonly error = computed(() => {
    const e = this.resource().error();
    return e ? toAppError(e) : null;
  });
}
