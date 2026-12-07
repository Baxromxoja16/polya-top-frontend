import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { APP_CONFIG } from '@core/config/app-config';
import { addDays, isLocalDate, startOfMonth, todayIn } from '../utils/dates';

export interface PeriodValue {
  from: string | null;
  to: string | null;
}

type Preset = '7' | '30' | '90' | '365' | 'mtd' | 'custom';

/**
 * Davr tanlash (shahar kunlari, ikkala chegara kiradi). `null/null` — backend standarti
 * (oxirgi 30 kun), URL toza qoladi.
 */
@Component({
  selector: 'app-period-filter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatFormFieldModule, MatSelectModule, MatInputModule],
  template: `
    <mat-form-field appearance="outline" subscriptSizing="dynamic" class="preset">
      <mat-label>Davr</mat-label>
      <mat-select [value]="preset()" (valueChange)="choose($event)">
        <mat-option value="7">Oxirgi 7 kun</mat-option>
        <mat-option value="30">Oxirgi 30 kun</mat-option>
        <mat-option value="90">Oxirgi 90 kun</mat-option>
        <mat-option value="mtd">Shu oy</mat-option>
        <mat-option value="365">Oxirgi 12 oy</mat-option>
        <mat-option value="custom">Boshqa…</mat-option>
      </mat-select>
    </mat-form-field>
    @if (preset() === 'custom') {
      <mat-form-field appearance="outline" subscriptSizing="dynamic" class="date">
        <mat-label>Dan</mat-label>
        <input
          matInput
          type="date"
          [value]="effective().from"
          [max]="effective().to"
          (change)="setFrom($any($event.target).value)"
        />
      </mat-form-field>
      <mat-form-field appearance="outline" subscriptSizing="dynamic" class="date">
        <mat-label>Gacha</mat-label>
        <input
          matInput
          type="date"
          [value]="effective().to"
          [min]="effective().from"
          [max]="today()"
          (change)="setTo($any($event.target).value)"
        />
      </mat-form-field>
    }
  `,
  styles: `
    :host {
      display: contents;
    }
    .preset {
      width: 180px;
    }
    .date {
      width: 170px;
    }
  `,
})
export class PeriodFilter {
  private readonly zone = inject(APP_CONFIG).timeZone;

  readonly from = input<string | null>(null);
  readonly to = input<string | null>(null);
  readonly changed = output<PeriodValue>();

  protected readonly today = computed(() => todayIn(this.zone));

  /** URL'da yo'q bo'lsa — backend standarti: bugun bilan tugaydigan 30 kun */
  protected readonly effective = computed(() => {
    const to = isLocalDate(this.to()) ? this.to()! : this.today();
    const from = isLocalDate(this.from()) ? this.from()! : addDays(to, -29);
    return { from, to };
  });

  protected readonly preset = computed<Preset>(() => {
    if (!this.from() && !this.to()) return '30';
    const { from, to } = this.effective();
    if (to !== this.today()) return 'custom';
    if (from === startOfMonth(to)) return 'mtd';
    for (const n of [7, 30, 90, 365] as const) {
      if (from === addDays(to, -(n - 1))) return String(n) as Preset;
    }
    return 'custom';
  });

  protected choose(p: Preset): void {
    const to = this.today();
    switch (p) {
      case '30':
        return this.changed.emit({ from: null, to: null });
      case 'mtd':
        return this.changed.emit({ from: startOfMonth(to), to });
      case 'custom':
        // Joriy davrdan boshlab tahrirlash; to = kecha — "custom" holati ko'rinib turadi
        return this.changed.emit({ from: addDays(to, -30), to: addDays(to, -1) });
      default:
        return this.changed.emit({ from: addDays(to, -(Number(p) - 1)), to });
    }
  }

  protected setFrom(v: string): void {
    if (isLocalDate(v)) this.changed.emit({ from: v, to: this.effective().to });
  }

  protected setTo(v: string): void {
    if (isLocalDate(v)) this.changed.emit({ from: this.effective().from, to: v });
  }
}
