import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { ThemeService } from '@core/layout/theme.service';
import { NgxEchartsDirective } from 'ngx-echarts';
import type { ChartSpec } from './builders';
import { DARK, LIGHT } from './tokens';

export interface ChartTable {
  head: string[];
  rows: (string | number)[][];
}

/**
 * Grafik kartochkasi: sarlavha, grafik (mavzuga mos ranglar), "Jadval" ko'rinishi —
 * qiymat faqat tooltip'da qolib ketmaydi (klaviatura, ekran o'quvchi, past kontrast).
 */
@Component({
  selector: 'app-chart-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgxEchartsDirective, MatButtonToggleModule],
  template: `
    <header>
      <div>
        <h2>{{ title() }}</h2>
        @if (subtitle()) {
          <p>{{ subtitle() }}</p>
        }
      </div>
      @if (table()) {
        <mat-button-toggle-group
          hideSingleSelectionIndicator
          [value]="view()"
          (change)="view.set($event.value)"
          aria-label="Ko‘rinish"
        >
          <mat-button-toggle value="chart">Grafik</mat-button-toggle>
          <mat-button-toggle value="table">Jadval</mat-button-toggle>
        </mat-button-toggle-group>
      }
    </header>
    @if (view() === 'chart' || !table()) {
      @if (empty()) {
        <div class="empty" [style.height.px]="height()">Bu davrda ma’lumot yo‘q</div>
      } @else {
        <div
          echarts
          class="chart"
          role="img"
          [attr.aria-label]="title()"
          [options]="options()"
          [style.height.px]="height()"
        ></div>
      }
    } @else if (table(); as tb) {
      <div class="table-wrap" [style.max-height.px]="height() + 40">
        <table>
          <thead>
            <tr>
              @for (h of tb.head; track $index) {
                <th scope="col">{{ h }}</th>
              }
            </tr>
          </thead>
          <tbody>
            @for (r of tb.rows; track $index) {
              <tr>
                @for (c of r; track $index) {
                  <td>{{ c }}</td>
                }
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styles: `
    :host {
      display: block;
      padding: 16px;
      border-radius: 16px;
      background: var(--app-chart-surface);
      border: 1px solid var(--mat-sys-outline-variant);
      min-width: 0;
    }
    header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      margin-bottom: 8px;
    }
    h2 {
      margin: 0;
      font: var(--mat-sys-title-medium);
    }
    p {
      margin: 2px 0 0;
      font: var(--mat-sys-body-small);
      color: var(--mat-sys-on-surface-variant);
    }
    .chart {
      width: 100%;
    }
    .empty {
      display: grid;
      place-items: center;
      color: var(--mat-sys-on-surface-variant);
    }
    .table-wrap {
      overflow: auto;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font: var(--mat-sys-body-small);
      font-variant-numeric: tabular-nums;
    }
    th,
    td {
      padding: 6px 8px;
      text-align: right;
      border-bottom: 1px solid var(--mat-sys-outline-variant);
      white-space: nowrap;
    }
    th:first-child,
    td:first-child {
      text-align: left;
    }
    th {
      position: sticky;
      top: 0;
      background: var(--app-chart-surface);
      color: var(--mat-sys-on-surface-variant);
    }
    mat-button-toggle-group {
      --mat-button-toggle-height: 32px;
      flex-shrink: 0;
    }
  `,
})
export class ChartCard {
  private readonly theme = inject(ThemeService);

  readonly title = input.required<string>();
  readonly subtitle = input<string | null>(null);
  readonly spec = input.required<ChartSpec>();
  readonly table = input<ChartTable | null>(null);
  readonly empty = input(false);
  readonly height = input(280);

  protected readonly view = signal<'chart' | 'table'>('chart');
  protected readonly options = computed(() => this.spec()(this.theme.isDark() ? DARK : LIGHT));
}
