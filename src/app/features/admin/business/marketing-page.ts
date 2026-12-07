import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { DateTimePipe, PercentPipe } from '@shared/format/pipes';
import { LoadState } from '@shared/ui/load-state';
import { PageHeader } from '@shared/ui/page-header';
import { latest } from '@shared/utils/resource';
import { AdminApi } from '../data/admin-api';
import { PersonCell } from '../ui/person-cell';

const KIND: Record<string, string> = { NEW_VENUES: 'Yangi polya', PROMOTION: 'Chegirma e’loni' };
const AUDIENCE: Record<string, string> = {
  ALL: 'Egalar va xodimlar',
  OWNERS: 'Egalar',
  STAFF: 'Xodimlar',
};
const STAT: Record<string, string> = {
  queued: 'navbatda',
  sent: 'yuborildi',
  skipped: 'limit',
  delivered: 'yetkazildi',
  blocked: 'bloklagan',
  failed: 'xato',
  clicked: 'bosgan',
  optedOut: 'o‘chirgan',
};

/** Frontend TZ 3.10 — kampaniyalar (MK) va Ownerlarga xabarlar (AD-6) */
@Component({
  selector: 'app-marketing-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeader,
    LoadState,
    PersonCell,
    RouterLink,
    MatTooltipModule,
    DateTimePipe,
    PercentPipe,
  ],
  template: `
    <app-page-header
      title="Marketing"
      subtitle="Bloklash ulushi 2% dan oshsa — kampaniya to‘xtatiladi (MK). Oxirgi yozuvlar."
    />
    <app-load-state [resource]="res" [hasData]="!!data()">
      @if (data(); as d) {
        <h2 class="section">Kampaniyalar</h2>
        <div class="table-card">
          <div class="table-scroll">
            <table class="simple">
              <thead>
                <tr>
                  <th>Tur</th>
                  <th>Stadionlar</th>
                  <th>Shahar</th>
                  <th>Holat</th>
                  <th>Natija</th>
                  <th class="num">Bloklash</th>
                  <th>Sana</th>
                </tr>
              </thead>
              <tbody>
                @for (c of d.campaigns; track c.id) {
                  <tr>
                    <td>{{ kind(c.kind) }}</td>
                    <td>
                      @for (v of c.venues; track v.id) {
                        <a [routerLink]="['/admin/venues', v.id]">{{ v.name }}</a>{{
                          $last ? '' : ', '
                        }}
                      }
                    </td>
                    <td>{{ c.city ?? '—' }}</td>
                    <td>{{ c.status }}</td>
                    <td class="small">{{ statsText(c.stats) }}</td>
                    <td class="num" [class.bad-text]="(c.blockRate ?? 0) > 2">
                      {{ c.blockRate | pct }}
                    </td>
                    <td class="small">{{ c.createdAt | dt: 'short' }}</td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="7" class="muted">Kampaniyalar yo‘q</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        <h2 class="section">Ownerlarga xabarlar</h2>
        <div class="table-card">
          <div class="table-scroll">
            <table class="simple">
              <thead>
                <tr>
                  <th>Matn</th>
                  <th>Auditoriya</th>
                  <th class="num">Oluvchilar</th>
                  <th>Natija</th>
                  <th>Kim</th>
                  <th>Sana</th>
                </tr>
              </thead>
              <tbody>
                @for (b of d.broadcasts; track b.id) {
                  <tr>
                    <td class="text" [matTooltip]="b.text">
                      {{ b.hasPhoto ? '🖼 ' : '' }}{{ b.text }}
                    </td>
                    <td>{{ audience(b.audience) }}</td>
                    <td class="num">{{ b.recipients }}</td>
                    <td class="small">{{ statsText(b.stats) }}</td>
                    <td><app-person-cell [person]="b.createdBy" [compact]="true" /></td>
                    <td class="small">{{ b.createdAt | dt: 'short' }}</td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="6" class="muted">Xabarlar yuborilmagan</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }
    </app-load-state>
  `,
  styles: `
    @use 'detail';

    .table-card {
      padding: 4px 8px;
    }
    .text {
      max-width: 360px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .num {
      text-align: right;
    }
  `,
})
export class MarketingPage {
  protected readonly res = inject(AdminApi).campaigns();
  protected readonly data = latest(this.res);

  protected kind = (k: string) => KIND[k] ?? k;
  protected audience = (a: string) => AUDIENCE[a] ?? a;
  protected statsText(s: Record<string, number>): string {
    return (
      Object.entries(s)
        .map(([k, n]) => `${STAT[k] ?? k} ${n}`)
        .join(' · ') || '—'
    );
  }
}
