import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { RequestFunnel } from '@core/api/types';
import { formatMinutes, formatNumber, formatPercent } from '@shared/format/format';
import { KpiCard } from '@shared/ui/kpi-card';

/**
 * So'rov voronkasi (frontend TZ 3.1): o'yinchi so'rovlari va ularga Owner munosabati.
 * Havolalar bandlovlar ro'yxatiga mos filtr bilan olib boradi.
 */
@Component({
  selector: 'app-funnel-summary',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [KpiCard],
  template: `
    @let f = funnel();
    <div class="grid">
      <app-kpi-card
        label="So‘rovlar"
        [value]="n(f.requests)"
        [link]="link()"
        [linkQuery]="q('')"
        help="O‘yinchi bot/web orqali yuborgan so‘rovlar (qo‘lda va doimiy bron haftalari kirmaydi)"
      />
      <app-kpi-card
        label="Tasdiqlangan"
        [value]="n(f.confirmed)"
        [link]="link()"
        [linkQuery]="q('CONFIRMED,COMPLETED,NO_SHOW,CANCELLED_BY_OWNER,CANCELLED_BY_PLAYER')"
        help="Owner tasdiqlagan (keyin o‘ynalgan yoki bekor bo‘lgan bo‘lsa ham)"
      />
      <app-kpi-card
        label="Rad etilgan"
        [value]="n(f.rejectedByOwner)"
        [link]="link()"
        [linkQuery]="q('REJECTED')"
        [hint]="f.slotTaken ? 'Slot band bo‘lib qoldi: ' + n(f.slotTaken) : null"
      />
      <app-kpi-card
        label="Javobsiz qoldi"
        [value]="n(f.expired)"
        [link]="link()"
        [linkQuery]="q('EXPIRED')"
        help="Owner muddat ichida javob bermagan — e’tiborsizlik"
      />
      <app-kpi-card
        label="Hozir kutilmoqda"
        [value]="n(f.pending)"
        [link]="link()"
        [linkQuery]="q('PENDING')"
      />
      <app-kpi-card
        label="Qaytarib olingan"
        [value]="n(f.withdrawn)"
        help="O‘yinchi javobni kutmasdan bekor qilgan"
      />
      <app-kpi-card
        label="Javob berish"
        [value]="p(f.responseRate)"
        help="(tasdiq + rad + band) / (so‘rovlar − kutilayotgan − qaytarib olingan)"
      />
      <app-kpi-card
        label="E’tiborsizlik"
        [value]="p(f.ignoreRate)"
        help="Javobsiz qolganlar ulushi"
      />
      <app-kpi-card
        label="Konversiya"
        [value]="p(f.conversion)"
        help="Tasdiqlangan / barcha so‘rovlar"
      />
      <app-kpi-card
        label="Javob vaqti (median)"
        [value]="m(f.responseMinutes.median)"
        [hint]="'p90: ' + m(f.responseMinutes.p90)"
      />
    </div>
  `,
  styles: `
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
      gap: 12px;
    }
  `,
})
export class FunnelSummary {
  readonly funnel = input.required<RequestFunnel>();
  /** Bandlovlar ro'yxatiga filtr: `{ venueId }`, `{ ownerId }` yoki `{ playerId }` */
  readonly scope = input<Record<string, string> | null>(null);
  readonly period = input<{ from: string | null; to: string | null } | null>(null);

  protected readonly link = computed(() => (this.scope() ? '/admin/bookings' : null));

  protected q(status: string): Record<string, string> {
    const p = this.period();
    return {
      ...this.scope(),
      origin: 'REQUEST',
      ...(status ? { status } : {}),
      ...(p?.from ? { from: p.from } : {}),
      ...(p?.to ? { to: p.to } : {}),
    };
  }

  protected readonly n = (v: number) => formatNumber(v);
  protected readonly p = formatPercent;
  protected readonly m = formatMinutes;
}
