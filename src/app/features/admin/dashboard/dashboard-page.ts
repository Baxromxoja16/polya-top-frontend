import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import type { AdminOverview, AdminTimeseries } from '@core/api/types';
import { WEEKDAYS } from '@core/i18n/labels';
import {
  formatCompactMoney,
  formatLocalDate,
  formatMinutes,
  formatMoney,
  formatNumber,
  formatPercent,
  percentChange,
} from '@shared/format/format';
import { DateTimePipe, RelativePipe } from '@shared/format/pipes';
import { lineByDay, stackedBarsByDay, weekHourHeatmap } from '@shared/ui/chart/builders';
import { ChartCard, type ChartTable } from '@shared/ui/chart/chart-card';
import { OUTCOME_SLOTS } from '@shared/ui/chart/tokens';
import { KpiCard } from '@shared/ui/kpi-card';
import { LoadState } from '@shared/ui/load-state';
import { PageHeader } from '@shared/ui/page-header';
import { latest } from '@shared/utils/resource';
import { AdminApi } from '../data/admin-api';
import { periodFilter } from '../data/admin-filters';
import { FilterBar } from '../ui/filter-bar';
import { PersonCell } from '../ui/person-cell';

const OUTCOMES = [
  { key: 'confirmed', name: 'Tasdiqlangan' },
  { key: 'expired', name: 'Javobsiz qoldi' },
  { key: 'rejectedByOwner', name: 'Rad etilgan' },
  { key: 'slotTaken', name: 'Slot band bo‘lib qoldi' },
  { key: 'withdrawn', name: 'Qaytarib olingan' },
  { key: 'pending', name: 'Kutilmoqda' },
] as const;

/** Frontend TZ 3.2 — platforma holati bir qarashda */
@Component({
  selector: 'app-dashboard-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeader,
    FilterBar,
    LoadState,
    KpiCard,
    ChartCard,
    PersonCell,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    DateTimePipe,
    RelativePipe,
  ],
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.scss',
})
export class DashboardPage {
  private readonly api = inject(AdminApi);
  protected readonly filter = periodFilter();

  protected readonly overviewRes = this.api.overview(() => this.filter.params());
  protected readonly seriesRes = this.api.timeseries(() => this.filter.params());
  protected readonly heatRes = this.api.heatmap(() => this.filter.params());
  protected readonly attentionRes = this.api.attention();

  protected readonly ov = latest(this.overviewRes);
  protected readonly ts = latest(this.seriesRes);
  protected readonly heat = latest(this.heatRes);
  protected readonly attention = latest(this.attentionRes);

  protected readonly periodText = computed(() => {
    const o = this.ov();
    return o
      ? `${formatLocalDate(o.period.from)} — ${formatLocalDate(o.period.to)} · ${o.period.timeZone}`
      : null;
  });

  protected readonly attentionCount = computed(() => {
    const a = this.attention();
    if (!a) return 0;
    return (
      a.pendingVenues.length +
      a.pendingRequests.length +
      a.slowOwners.length +
      a.expiringPremium.length +
      (a.moderationQueue ? 1 : 0)
    );
  });

  protected readonly kpi = computed(() => {
    const o = this.ov();
    return o ? buildKpi(o) : null;
  });

  // ------------------------------------------------------------------ grafiklar
  protected readonly requestsChart = computed(() => {
    const t = this.ts();
    if (!t) return null;
    const dates = t.points.map((p) => p.date);
    return {
      spec: stackedBarsByDay({
        dates,
        totalLabel: 'So‘rovlar',
        series: OUTCOMES.map((o) => ({
          name: o.name,
          slot: OUTCOME_SLOTS[o.key],
          data: t.points.map((p) => p[o.key]),
        })),
      }),
      empty: t.points.every((p) => p.requests === 0),
      table: {
        head: ['Sana', 'So‘rovlar', ...OUTCOMES.map((o) => o.name)],
        rows: t.points.map((p) => [
          formatLocalDate(p.date),
          p.requests,
          ...OUTCOMES.map((o) => p[o.key]),
        ]),
      } satisfies ChartTable,
    };
  });

  protected readonly revenueChart = computed(() =>
    this.lineChart(this.ts(), 'revenue', 'Daromad', true),
  );
  protected readonly gamesChart = computed(() => this.lineChart(this.ts(), 'games', 'O‘yinlar'));
  protected readonly usersChart = computed(() =>
    this.lineChart(this.ts(), 'newUsers', 'Yangi foydalanuvchilar'),
  );

  protected readonly heatChart = computed(() => {
    const h = this.heat();
    if (!h) return null;
    const rows = [...h.cells]
      .filter((c) => c.games > 0)
      .sort((a, b) => b.games - a.games)
      .slice(0, 30)
      .map((c) => [`${WEEKDAYS[c.weekday - 1]}, ${String(c.hour).padStart(2, '0')}:00`, c.games]);
    return {
      spec: weekHourHeatmap({ cells: h.cells }),
      empty: h.cells.every((c) => c.games === 0),
      table: { head: ['Vaqt', 'O‘yinlar'], rows } satisfies ChartTable,
    };
  });

  private lineChart(
    t: AdminTimeseries | undefined,
    key: 'revenue' | 'games' | 'newUsers',
    name: string,
    money = false,
  ) {
    if (!t) return null;
    const dates = t.points.map((p) => p.date);
    const data = t.points.map((p) => p[key]);
    const fmt = money ? formatCompactMoney : (v: number) => formatNumber(v);
    return {
      spec: lineByDay({ dates, name, data, fmt }),
      empty: data.every((v) => v === 0),
      table: {
        head: ['Sana', name],
        rows: t.points.map((p) => [formatLocalDate(p.date), money ? formatMoney(p[key]) : p[key]]),
      } satisfies ChartTable,
    };
  }

  protected reloadAll(): void {
    this.overviewRes.reload();
    this.seriesRes.reload();
    this.heatRes.reload();
    this.attentionRes.reload();
  }
}

function pp(a: number | null, b: number | null): number | null {
  return a == null || b == null ? null : a - b;
}

function buildKpi(o: AdminOverview) {
  const r = o.requests;
  const rp = o.requestsPrevious;
  const g = o.games;
  const gp = o.gamesPrevious;
  return {
    requests: { value: formatNumber(r.requests), delta: percentChange(r.requests, rp.requests) },
    responseRate: {
      value: formatPercent(r.responseRate),
      delta: pp(r.responseRate, rp.responseRate),
    },
    ignoreRate: { value: formatPercent(r.ignoreRate), delta: pp(r.ignoreRate, rp.ignoreRate) },
    conversion: { value: formatPercent(r.conversion), delta: pp(r.conversion, rp.conversion) },
    median: {
      value: formatMinutes(r.responseMinutes.median),
      delta: percentChange(r.responseMinutes.median, rp.responseMinutes.median),
      hint: `p90: ${formatMinutes(r.responseMinutes.p90)}`,
    },
    expired: { value: formatNumber(r.expired), delta: percentChange(r.expired, rp.expired) },
    games: {
      value: formatNumber(g.total),
      delta: percentChange(g.total, gp.total),
      hint: `So‘rov ${formatNumber(g.byOrigin.REQUEST)} · qo‘lda ${formatNumber(g.byOrigin.MANUAL)} · doimiy ${formatNumber(g.byOrigin.STANDING)}`,
    },
    revenue: {
      value: formatCompactMoney(g.revenue),
      delta: percentChange(g.revenue, gp.revenue),
      hint: formatMoney(g.revenue),
    },
    noShow: { value: formatNumber(g.noShow), hint: `O‘ynaldi: ${formatNumber(g.completed)}` },
    newUsers: {
      value: formatNumber(o.users.new),
      delta: percentChange(o.users.new, o.users.newPrevious),
      hint: `Jami ${formatNumber(o.users.total)} · telefon bilan ${formatNumber(o.users.withPhone)}`,
    },
  };
}
