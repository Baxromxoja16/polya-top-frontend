import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { WEEKDAYS, subscriptionSource } from '@core/i18n/labels';
import { formatCompactMoney, formatLocalDate, formatNumber } from '@shared/format/format';
import { DateTimePipe, MoneyPipe, NumPipe, PhonePipe } from '@shared/format/pipes';
import { lineByDay, stackedBarsByDay, weekHourHeatmap } from '@shared/ui/chart/builders';
import { ChartCard, type ChartTable } from '@shared/ui/chart/chart-card';
import { OUTCOME_SLOTS } from '@shared/ui/chart/tokens';
import { KpiCard } from '@shared/ui/kpi-card';
import { LoadState } from '@shared/ui/load-state';
import { PageHeader } from '@shared/ui/page-header';
import { StatusChip } from '@shared/ui/status-chip';
import { latest } from '@shared/utils/resource';
import { AdminActions } from '../data/admin-actions';
import { AdminApi } from '../data/admin-api';
import { periodFilter } from '../data/admin-filters';
import { FilterBar } from '../ui/filter-bar';
import { FunnelSummary } from '../ui/funnel-summary';
import { PersonCell } from '../ui/person-cell';

/** Frontend TZ 3.3 — stadion kartochkasi: profil, so'rovlar, grafiklar, amallar */
@Component({
  selector: 'app-venue-detail-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeader,
    FilterBar,
    LoadState,
    KpiCard,
    FunnelSummary,
    ChartCard,
    PersonCell,
    StatusChip,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    DateTimePipe,
    MoneyPipe,
    NumPipe,
    PhonePipe,
  ],
  templateUrl: './venue-detail-page.html',
  styleUrl: './venue-detail-page.scss',
})
export class VenueDetailPage {
  private readonly api = inject(AdminApi);
  protected readonly actions = inject(AdminActions);
  protected readonly filter = periodFilter();

  /** Route param (`:id`) */
  readonly id = input.required<string>();

  private readonly scoped = () => ({ ...this.filter.params(), cityId: null, venueId: this.id() });
  protected readonly res = this.api.venue(
    () => this.id(),
    () => this.filter.params(),
  );
  protected readonly seriesRes = this.api.timeseries(this.scoped);
  protected readonly heatRes = this.api.heatmap(this.scoped);
  protected readonly v = latest(this.res);
  private readonly ts = latest(this.seriesRes);
  private readonly heat = latest(this.heatRes);

  protected readonly compact = formatCompactMoney;
  protected readonly sourceText = subscriptionSource;
  protected readonly scope = computed(() => ({ venueId: this.id() }));
  protected readonly period = computed(() => ({ from: this.filter.from(), to: this.filter.to() }));

  protected readonly requestsChart = computed(() => {
    const t = this.ts();
    if (!t) return null;
    const outcomes = [
      ['confirmed', 'Tasdiqlangan'],
      ['expired', 'Javobsiz qoldi'],
      ['rejectedByOwner', 'Rad etilgan'],
      ['slotTaken', 'Slot band bo‘lib qoldi'],
      ['withdrawn', 'Qaytarib olingan'],
      ['pending', 'Kutilmoqda'],
    ] as const;
    return {
      spec: stackedBarsByDay({
        dates: t.points.map((p) => p.date),
        totalLabel: 'So‘rovlar',
        series: outcomes.map(([k, name]) => ({
          name,
          slot: OUTCOME_SLOTS[k],
          data: t.points.map((p) => p[k]),
        })),
      }),
      empty: t.points.every((p) => p.requests === 0),
      table: {
        head: ['Sana', 'So‘rovlar', ...outcomes.map(([, n]) => n)],
        rows: t.points.map((p) => [
          formatLocalDate(p.date),
          p.requests,
          ...outcomes.map(([k]) => p[k]),
        ]),
      } satisfies ChartTable,
    };
  });

  protected readonly gamesChart = computed(() => {
    const t = this.ts();
    if (!t) return null;
    return {
      spec: lineByDay({
        dates: t.points.map((p) => p.date),
        name: 'O‘yinlar',
        data: t.points.map((p) => p.games),
      }),
      empty: t.points.every((p) => p.games === 0),
      table: {
        head: ['Sana', 'O‘yinlar', 'Daromad'],
        rows: t.points.map((p) => [formatLocalDate(p.date), p.games, formatNumber(p.revenue)]),
      } satisfies ChartTable,
    };
  });

  protected readonly heatChart = computed(() => {
    const h = this.heat();
    if (!h) return null;
    return {
      spec: weekHourHeatmap({ cells: h.cells }),
      empty: h.cells.every((c) => c.games === 0),
      table: {
        head: ['Vaqt', 'O‘yinlar'],
        rows: h.cells
          .filter((c) => c.games > 0)
          .sort((a, b) => b.games - a.games)
          .map((c) => [
            `${WEEKDAYS[c.weekday - 1]}, ${String(c.hour).padStart(2, '0')}:00`,
            c.games,
          ]),
      } satisfies ChartTable,
    };
  });

  protected async act(kind: 'approve' | 'reject' | 'block' | 'unblock' | 'premium'): Promise<void> {
    const v = this.v();
    if (!v) return;
    const a = this.actions;
    const done = await {
      approve: () => a.approveVenue(v.id, v.name),
      reject: () => a.rejectVenue(v.id, v.name),
      block: () => a.blockVenue(v.id, v.name),
      unblock: () => a.unblockVenue(v.id, v.name),
      premium: () => a.extendPremium(v.id, v.name),
    }[kind]();
    if (done) this.res.reload();
  }
}
