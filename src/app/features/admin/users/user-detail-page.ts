import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { DateTimePipe, PhonePipe } from '@shared/format/pipes';
import { KpiCard } from '@shared/ui/kpi-card';
import { LoadState } from '@shared/ui/load-state';
import { PageHeader } from '@shared/ui/page-header';
import { StatusChip } from '@shared/ui/status-chip';
import { latest } from '@shared/utils/resource';
import { AdminActions } from '../data/admin-actions';
import { AdminApi } from '../data/admin-api';
import { FunnelSummary } from '../ui/funnel-summary';

/**
 * Frontend TZ 3.6 — foydalanuvchi kartochkasi. Owner bo'lsa — uning stadionlariga kelgan
 * so'rovlarga munosabati (umr bo'yi), o'yinchi sifatida — o'z so'rovlari taqdiri.
 */
@Component({
  selector: 'app-user-detail-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeader,
    LoadState,
    StatusChip,
    KpiCard,
    FunnelSummary,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    DateTimePipe,
    PhonePipe,
  ],
  template: `
    <app-load-state [resource]="res" [hasData]="!!u()">
      @if (u(); as u) {
        <app-page-header
          [title]="u.name"
          [back]="{ label: 'Foydalanuvchilar', link: '/admin/users' }"
        >
          <div meta class="meta">
            <app-status-chip kind="user" [value]="u.status" />
            @for (r of u.roles; track r) {
              <app-status-chip kind="role" [value]="r" />
            }
            @if (u.botBlocked) {
              <span class="small bad-text"
                >botni bloklagan ({{ u.botBlockedAt | dt: 'date' }})</span
              >
            }
            @if (u.reputation.unreliable) {
              <span class="small bad-text">⚠ ishonchsiz o‘yinchi</span>
            }
          </div>
          @if (!u.roles.includes('ADMIN')) {
            @if (u.status === 'ACTIVE') {
              <button
                mat-stroked-button
                class="danger"
                [disabled]="actions.busy()"
                (click)="block()"
              >
                <mat-icon>block</mat-icon> Bloklash
              </button>
            } @else {
              <button mat-stroked-button [disabled]="actions.busy()" (click)="unblock()">
                <mat-icon>lock_open</mat-icon> Blokdan chiqarish
              </button>
            }
          }
        </app-page-header>

        <div class="info-grid">
          <section class="panel">
            <h2>Profil</h2>
            <dl>
              <dt>Telegram</dt>
              <dd>
                ID {{ u.telegramId ?? '—' }}
                @if (u.username) {
                  ·
                  <a [href]="'https://t.me/' + u.username" target="_blank" rel="noopener"
                    >&#64;{{ u.username }}</a
                  >
                }
              </dd>
              <dt>Ism (Telegram)</dt>
              <dd>{{ u.firstName }} {{ u.lastName ?? '' }}</dd>
              @if (u.customName) {
                <dt>O‘zi kiritgan ism</dt>
                <dd>{{ u.customName }}</dd>
              }
              <dt>Telefon</dt>
              <dd>
                @if (u.phone) {
                  <a [href]="'tel:' + u.phone">{{ u.phone | phone }}</a>
                  <span class="small muted">{{ u.phoneVerifiedAt ? ' · tasdiqlangan' : '' }}</span>
                } @else {
                  —
                }
              </dd>
              <dt>Til</dt>
              <dd>{{ u.language }}</dd>
              <dt>Marketing</dt>
              <dd>{{ u.marketingOptOut ? 'o‘chirgan' : 'yoqilgan' }}</dd>
              <dt>Ro‘yxatdan o‘tgan</dt>
              <dd>{{ u.createdAt | dt }}</dd>
            </dl>
          </section>
          <section class="panel">
            <h2>Faoliyat</h2>
            <div class="mini-kpis">
              <app-kpi-card
                label="Bandlovlar"
                [value]="'' + u.bookings"
                link="/admin/bookings"
                [linkQuery]="{ playerId: u.id, allTime: 'true' }"
              />
              <app-kpi-card
                label="Kelgusi"
                [value]="'' + u.futureActiveBookings"
                link="/admin/bookings"
                [linkQuery]="{
                  playerId: u.id,
                  status: 'PENDING,CONFIRMED',
                  allTime: 'true',
                  sort: 'start',
                  order: 'asc',
                }"
              />
              <app-kpi-card
                label="O‘ynagan / kelmagan"
                [value]="u.reputation.completed + ' / ' + u.reputation.noShow"
                [hint]="'Kech bekor: ' + u.reputation.lateCancel"
              />
              <app-kpi-card
                label="Doimiy bronlar"
                [value]="'' + u.standingActive"
                link="/admin/standing"
                [linkQuery]="{ playerId: u.id }"
              />
              <app-kpi-card
                label="E’lonlar"
                [value]="'' + u.lineupsAuthored"
                link="/admin/lineups"
                [linkQuery]="{ authorId: u.id }"
              />
              <app-kpi-card
                label="Sharhlar"
                [value]="'' + u.reviewsWritten"
                link="/admin/reviews"
                [linkQuery]="{ authorId: u.id }"
              />
            </div>
          </section>
        </div>

        @if (u.ownedVenues.length || u.staffVenues.length) {
          <section class="panel">
            <h2>Stadionlari</h2>
            <ul class="venues">
              @for (v of u.ownedVenues; track v.id) {
                <li>
                  <a [routerLink]="['/admin/venues', v.id]">{{ v.name }}</a>
                  <app-status-chip kind="venue" [value]="v.status" />
                  <span class="small muted">egasi</span>
                </li>
              }
              @for (v of u.staffVenues; track v.id) {
                <li>
                  <a [routerLink]="['/admin/venues', v.id]">{{ v.name }}</a>
                  <app-status-chip kind="venue" [value]="v.status" />
                  <span class="small muted">xodim</span>
                </li>
              }
            </ul>
          </section>
        }

        @if (u.asOwner; as f) {
          <h2 class="section">Owner sifatida: kelgan so‘rovlarga munosabati (butun vaqt)</h2>
          <app-funnel-summary [funnel]="f" [scope]="{ ownerId: u.id, allTime: 'true' }" />
        }

        <h2 class="section">O‘yinchi sifatida: yuborgan so‘rovlari (butun vaqt)</h2>
        <app-funnel-summary [funnel]="u.asPlayer" [scope]="{ playerId: u.id, allTime: 'true' }" />
      }
    </app-load-state>
  `,
  styles: `
    @use 'detail';

    .mini-kpis {
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    }
    .venues {
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .venues li {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      padding: 6px 0;
    }
  `,
})
export class UserDetailPage {
  private readonly api = inject(AdminApi);
  protected readonly actions = inject(AdminActions);
  readonly id = input.required<string>();

  protected readonly res = this.api.user(() => this.id());
  protected readonly u = latest(this.res);

  protected async block(): Promise<void> {
    const u = this.u();
    if (u && (await this.actions.blockUser(u.id, u.name))) this.res.reload();
  }

  protected async unblock(): Promise<void> {
    const u = this.u();
    if (u && (await this.actions.unblockUser(u.id, u.name))) this.res.reload();
  }
}
