import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  type MatDialog,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { firstValueFrom } from 'rxjs';

export interface ActionDialogData {
  title: string;
  /** Oqibatlari: kimga xabar boradi, nima bekor bo'ladi */
  message: string;
  confirmText: string;
  /** Qaytarib bo'lmaydigan / zararli amal — qizil tugma */
  danger?: boolean;
  /** Sabab maydoni (foydalanuvchiga xabarda ko'rsatiladi) */
  reason?: 'required' | 'optional';
  /** Kunlar soni maydoni (PREMIUM uzaytirish) */
  days?: { initial: number; min: number; max: number };
}

export interface ActionDialogResult {
  reason?: string;
  days?: number;
}

@Component({
  selector: 'app-action-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  template: `
    <h2 mat-dialog-title>{{ data.title }}</h2>
    <mat-dialog-content>
      <p class="message">{{ data.message }}</p>
      @if (data.days; as d) {
        <mat-form-field appearance="outline" class="full">
          <mat-label>Kunlar</mat-label>
          <input
            matInput
            type="number"
            [min]="d.min"
            [max]="d.max"
            [value]="days()"
            (input)="days.set(+$any($event.target).value)"
          />
          <mat-hint>{{ d.min }}–{{ d.max }} kun</mat-hint>
        </mat-form-field>
      }
      @if (data.reason) {
        <mat-form-field appearance="outline" class="full">
          <mat-label>Sabab{{ data.reason === 'optional' ? ' (ixtiyoriy)' : '' }}</mat-label>
          <textarea
            matInput
            rows="3"
            maxlength="500"
            [value]="reason()"
            (input)="reason.set($any($event.target).value)"
          ></textarea>
          <mat-hint align="end">{{ reason().length }}/500</mat-hint>
        </mat-form-field>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Bekor</button>
      <button
        mat-flat-button
        [class.danger]="data.danger"
        [disabled]="!valid()"
        (click)="confirm()"
      >
        {{ data.confirmText }}
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .message {
      white-space: pre-line;
      margin-top: 0;
    }
    .full {
      width: 100%;
    }
    .danger {
      --mat-button-filled-container-color: var(--mat-sys-error);
      --mat-button-filled-label-text-color: var(--mat-sys-on-error);
    }
  `,
})
export class ActionDialog {
  protected readonly data = inject<ActionDialogData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<ActionDialog, ActionDialogResult>);

  protected readonly reason = signal('');
  protected readonly days = signal(this.data.days?.initial ?? 0);
  protected readonly valid = computed(() => {
    if (this.data.reason === 'required' && !this.reason().trim()) return false;
    const d = this.data.days;
    if (d && !(Number.isInteger(this.days()) && this.days() >= d.min && this.days() <= d.max))
      return false;
    return true;
  });

  protected confirm(): void {
    if (!this.valid()) return;
    const reason = this.reason().trim();
    this.ref.close({
      ...(this.data.reason && reason ? { reason } : {}),
      ...(this.data.days ? { days: this.days() } : {}),
    });
  }
}

/** Dialogni ochadi; bekor qilinsa `null` */
export async function askAction(
  dialog: MatDialog,
  data: ActionDialogData,
): Promise<ActionDialogResult | null> {
  const ref = dialog.open<ActionDialog, ActionDialogData, ActionDialogResult>(ActionDialog, {
    data,
    width: '480px',
    autoFocus: data.reason || data.days ? 'first-tabbable' : 'dialog',
  });
  return (await firstValueFrom(ref.afterClosed())) ?? null;
}
