import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { BOOKING_STATUS, label } from '@core/i18n/labels';
import {
  DateTimePipe,
  MinutesPipe,
  MoneyPipe,
  PhonePipe,
  RelativePipe,
} from '@shared/format/pipes';
import { LoadState } from '@shared/ui/load-state';
import { PageHeader } from '@shared/ui/page-header';
import { StatusChip } from '@shared/ui/status-chip';
import { latest } from '@shared/utils/resource';
import { AdminApi } from '../data/admin-api';
import { PersonCell } from '../ui/person-cell';

/**
 * Frontend TZ 3.5 — bandlov kartochkasi: kim, qachon, nima qildi (audit). Shu slotga kelgan
 * boshqa so'rovlar navbati va o'yinchi ishonchliligi.
 */
@Component({
  selector: 'app-booking-detail-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeader,
    LoadState,
    StatusChip,
    PersonCell,
    RouterLink,
    MatIconModule,
    DateTimePipe,
    MinutesPipe,
    MoneyPipe,
    PhonePipe,
    RelativePipe,
  ],
  template: `
    <app-load-state [resource]="res" [hasData]="!!b()">
      @if (b(); as b) {
        <app-page-header
          [title]="'Bandlov ' + b.code"
          [back]="{ label: 'Bandlovlar', link: '/admin/bookings' }"
        >
          <div meta class="meta">
            <app-status-chip kind="booking" [value]="b.status" />
            <app-status-chip kind="origin" [value]="b.origin" />
            @if (b.seriesId) {
              <span class="small muted">doimiy bron haftasi</span>
            }
          </div>
        </app-page-header>

        <div class="info-grid">
          <section class="panel">
            <h2>O‘yin</h2>
            <dl>
              <dt>Stadion</dt>
              <dd>
                <a [routerLink]="['/admin/venues', b.venue.id]">{{ b.venue.name }}</a> ·
                {{ b.pitch.name }}
              </dd>
              <dt>Vaqt</dt>
              <dd>
                {{ b.start | dt: 'datetime' : b.timeZone }} — {{ b.end | dt: 'time' : b.timeZone }}
              </dd>
              <dt>Narx</dt>
              <dd>{{ b.price | money }}</dd>
              <dt>Yuborilgan</dt>
              <dd>{{ b.createdAt | dt: 'datetime' : b.timeZone }}</dd>
              @if (b.status === 'PENDING') {
                <dt>Javob muddati</dt>
                <dd>
                  {{ b.expiresAt | dt: 'datetime' : b.timeZone }} ({{ b.expiresAt | relative }})
                </dd>
              }
              @if (b.decidedAt) {
                <dt>Javob</dt>
                <dd>{{ b.responseMinutes | minutes }} ichida</dd>
              }
              @if (b.note) {
                <dt>Izoh</dt>
                <dd>{{ b.note }}</dd>
              }
            </dl>
          </section>
          <section class="panel">
            <h2>O‘yinchi</h2>
            @if (b.player) {
              <app-person-cell [person]="b.player" />
              @if (b.playerReputation; as r) {
                <p class="small">
                  O‘ynagan: <b>{{ r.completed }}</b> · Kelmagan:
                  <b [class.bad-text]="r.noShow > 0">{{ r.noShow }}</b> · Kech bekor:
                  <b>{{ r.lateCancel }}</b>
                </p>
              }
              <a
                class="small"
                routerLink="/admin/bookings"
                [queryParams]="{ playerId: b.player.id, allTime: 'true' }"
                >Barcha bandlovlari</a
              >
            } @else if (b.guest) {
              <p>{{ b.guest.name }} (mehmon, Owner kiritgan)<br />{{ b.guest.phone | phone }}</p>
            }
            <h3>Owner</h3>
            <app-person-cell [person]="b.owner" />
          </section>
        </div>

        <section class="panel">
          <h2>Holatlar tarixi</h2>
          <ol class="timeline">
            @for (h of b.history; track $index) {
              <li>
                <span class="dot" [class]="'tone-' + tone(h.to)" aria-hidden="true"></span>
                <div class="what">
                  <app-status-chip kind="booking" [value]="h.to" />
                  @if (h.from) {
                    <span class="small muted">← {{ statusText(h.from) }}</span>
                  }
                </div>
                <div class="who">
                  <app-status-chip kind="actor" [value]="h.actorRole" />
                  @if (h.by) {
                    <app-person-cell [person]="h.by" [compact]="true" />
                  }
                </div>
                <time class="small muted">{{ h.at | dt: 'datetime' : b.timeZone }}</time>
                @if (h.note) {
                  <p class="note">“{{ h.note }}”</p>
                }
              </li>
            }
          </ol>
        </section>

        @if (b.queue.length) {
          <section class="panel queue">
            <h2>Shu slotga boshqa so‘rovlar ({{ b.queue.length }})</h2>
            <table class="simple">
              <thead>
                <tr>
                  <th>Kod</th>
                  <th>Holat</th>
                  <th>O‘yinchi</th>
                  <th>Yuborilgan</th>
                </tr>
              </thead>
              <tbody>
                @for (q of b.queue; track q.id) {
                  <tr>
                    <td>
                      <a [routerLink]="['/admin/bookings', q.id]">{{ q.code }}</a>
                    </td>
                    <td><app-status-chip kind="booking" [value]="q.status" /></td>
                    <td><app-person-cell [person]="q.player" [compact]="true" /></td>
                    <td>{{ q.createdAt | dt: 'short' : b.timeZone }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </section>
        }
      }
    </app-load-state>
  `,
  styles: `
    @use 'detail';

    .timeline {
      list-style: none;
      margin: 0;
      padding: 0 0 0 20px;
      border-left: 2px solid var(--mat-sys-outline-variant);
    }
    .timeline li {
      position: relative;
      display: grid;
      grid-template-columns: minmax(180px, 1fr) minmax(200px, 1fr) auto;
      align-items: center;
      gap: 8px 16px;
      padding: 10px 0;
    }
    .dot {
      position: absolute;
      left: -27px;
      width: 12px;
      height: 12px;
      border-radius: 50%;
      border: 2px solid var(--mat-sys-surface);
      background: var(--mat-sys-outline);
    }
    .tone-good {
      background: var(--app-good);
    }
    .tone-bad {
      background: var(--app-bad);
    }
    .tone-warn {
      background: var(--app-warn);
    }
    .tone-info {
      background: var(--app-info);
    }
    .what,
    .who {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }
    .note {
      grid-column: 1 / -1;
      margin: 0;
      font-style: italic;
    }
    .queue {
      margin-top: 16px;
    }
    @media (max-width: 700px) {
      .timeline li {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class BookingDetailPage {
  private readonly api = inject(AdminApi);
  readonly id = input.required<string>();

  protected readonly res = this.api.booking(() => this.id());
  protected readonly b = latest(this.res);

  protected tone(status: string): string {
    return label('booking', status).tone;
  }

  protected statusText(status: string): string {
    return BOOKING_STATUS[status as keyof typeof BOOKING_STATUS]?.text ?? status;
  }
}
