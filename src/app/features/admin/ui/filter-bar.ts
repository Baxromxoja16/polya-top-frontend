import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { PeriodFilter, type PeriodValue } from '@shared/ui/period-filter';
import { AdminCitiesStore } from '../data/admin-filters';

/**
 * Bitta filtr qatori — sahifadagi barcha grafik va jadvallar shu kesim bo'yicha.
 * Davr va shahar ixtiyoriy; sahifa o'z filtrlarini `ng-content` bilan qo'shadi.
 */
@Component({
  selector: 'app-filter-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PeriodFilter, MatFormFieldModule, MatSelectModule],
  template: `
    @if (period()) {
      <app-period-filter [from]="from()" [to]="to()" (changed)="periodChange.emit($event)" />
    }
    @if (city()) {
      <mat-form-field appearance="outline" subscriptSizing="dynamic" class="city">
        <mat-label>Shahar</mat-label>
        <mat-select [value]="cityId() ?? ''" (valueChange)="cityChange.emit($event || null)">
          <mat-option value="">Barcha shaharlar</mat-option>
          @for (c of cities.list(); track c.id) {
            <mat-option [value]="c.id">{{ c.name.uz }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
    }
    <ng-content />
  `,
  styles: `
    :host {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px;
      margin-bottom: 20px;
    }
    .city {
      width: 200px;
    }
  `,
})
export class FilterBar {
  protected readonly cities = inject(AdminCitiesStore);

  readonly period = input(true);
  readonly city = input(true);
  readonly from = input<string | null>(null);
  readonly to = input<string | null>(null);
  readonly cityId = input<string | null>(null);
  readonly periodChange = output<PeriodValue>();
  readonly cityChange = output<string | null>();
}
