import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSortModule } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { type AdminBookingRow, BOOKING_ORIGINS, BOOKING_STATUSES } from '@core/api/types';
import { BOOKING_ORIGIN, BOOKING_STATUS } from '@core/i18n/labels';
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
import { readList, tableState } from '@shared/utils/url-state';
import { AdminApi } from '../data/admin-api';
import { periodFilter } from '../data/admin-filters';
import { FilterBar } from '../ui/filter-bar';
import { PersonCell } from '../ui/person-cell';
import { SearchField } from '../ui/search-field';

/** URL'dagi kesim (boshqa sahifadan kelganda): olib tashlash mumkin bo'lgan chip */
const SCOPES = [
  { key: 'venueId', label: 'Stadion' },
  { key: 'ownerId', label: 'Owner' },
  { key: 'playerId', label: 'O‘yinchi' },
] as const;

/** Frontend TZ 3.5 — barcha bandlov va so'rovlar, istalgan kesimda */
@Component({
  selector: 'app-bookings-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeader,
    FilterBar,
    SearchField,
    LoadState,
    PersonCell,
    StatusChip,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatChipsModule,
    MatIconModule,
    MatButtonModule,
    MatTooltipModule,
    DateTimePipe,
    MinutesPipe,
    MoneyPipe,
    PhonePipe,
    RelativePipe,
  ],
  template: `
    <app-page-header
      title="Bandlovlar"
      subtitle="So‘rovlar, qo‘lda va doimiy bron bandlovlari — holat tarixi bilan"
    />
    <app-filter-bar
      [period]="!allTime()"
      [from]="filter.from()"
      [to]="filter.to()"
      [cityId]="filter.cityId()"
      (periodChange)="filter.setPeriod($event)"
      (cityChange)="filter.setCity($event)"
    >
      <mat-form-field subscriptSizing="dynamic" class="sel-wide">
        <mat-label>Holat</mat-label>
        <mat-select
          multiple
          [value]="statuses()"
          (valueChange)="table.patch({ status: $event.join(',') })"
        >
          @for (s of allStatuses; track s) {
            <mat-option [value]="s">{{ statusText[s].text }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
      <mat-form-field subscriptSizing="dynamic" class="sel">
        <mat-label>Manba</mat-label>
        <mat-select
          [value]="table.get('origin') ?? ''"
          (valueChange)="table.patch({ origin: $event })"
        >
          <mat-option value="">Hammasi</mat-option>
          @for (o of origins; track o) {
            <mat-option [value]="o">{{ originText[o].text }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
      @if (!allTime()) {
        <mat-form-field subscriptSizing="dynamic" class="sel">
          <mat-label>Davr bo‘yicha</mat-label>
          <mat-select
            [value]="table.get('dateField') ?? 'createdAt'"
            (valueChange)="table.patch({ dateField: $event === 'createdAt' ? null : $event })"
          >
            <mat-option value="createdAt">Yuborilgan vaqt</mat-option>
            <mat-option value="start">O‘yin vaqti</mat-option>
          </mat-select>
        </mat-form-field>
      }
      <mat-slide-toggle
        [checked]="allTime()"
        (change)="table.patch({ allTime: $event.checked ? 'true' : null })"
        >Butun vaqt</mat-slide-toggle
      >
      <app-search-field
        label="Kod yoki telefon"
        [value]="table.get('q')"
        (valueChange)="table.patch({ q: $event })"
      />
    </app-filter-bar>

    @if (scopes().length) {
      <mat-chip-set class="scopes" aria-label="Kesim">
        @for (s of scopes(); track s.key) {
          <mat-chip (removed)="clearScope(s.key)">
            {{ s.label }}: {{ s.name }}
            <button matChipRemove [attr.aria-label]="s.label + ' filtrini olib tashlash'">
              <mat-icon>cancel</mat-icon>
            </button>
          </mat-chip>
        }
      </mat-chip-set>
    }

    <app-load-state [resource]="res" [hasData]="!!page()">
      @if (page(); as p) {
        <div class="table-card">
          <div class="table-scroll">
            <table
              mat-table
              [dataSource]="p.items"
              matSort
              [matSortActive]="table.sort()"
              [matSortDirection]="table.order()"
              matSortDisableClear
              (matSortChange)="table.onSort($event)"
            >
              <ng-container matColumnDef="code">
                <th mat-header-cell *matHeaderCellDef>Kod</th>
                <td mat-cell *matCellDef="let r">
                  <code>{{ r.code }}</code>
                  <div><app-status-chip kind="origin" [value]="r.origin" /></div>
                </td>
              </ng-container>
              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef>Holat</th>
                <td mat-cell *matCellDef="let r">
                  <app-status-chip kind="booking" [value]="r.status" />
                  @if (r.rejectReason === 'SLOT_TAKEN') {
                    <div class="small muted">slot band bo‘lib qoldi</div>
                  }
                  @if (r.lateCancel) {
                    <div class="small bad-text">kech bekor</div>
                  }
                </td>
              </ng-container>
              <ng-container matColumnDef="venue">
                <th mat-header-cell *matHeaderCellDef>Stadion</th>
                <td mat-cell *matCellDef="let r" class="venue">
                  <div>{{ r.venue.name }}</div>
                  <div class="small muted">{{ r.pitch.name }}</div>
                </td>
              </ng-container>
              <ng-container matColumnDef="start">
                <th mat-header-cell *matHeaderCellDef mat-sort-header="start">O‘yin vaqti</th>
                <td mat-cell *matCellDef="let r" class="nowrap">
                  {{ r.start | dt: 'datetime' : r.timeZone }}
                  <div class="small muted">{{ r.end | dt: 'time' : r.timeZone }} gacha</div>
                </td>
              </ng-container>
              <ng-container matColumnDef="player">
                <th mat-header-cell *matHeaderCellDef>O‘yinchi</th>
                <td mat-cell *matCellDef="let r">
                  @if (r.player) {
                    <app-person-cell [person]="r.player" />
                  } @else if (r.guest) {
                    <div>{{ r.guest.name }} <span class="small muted">(mehmon)</span></div>
                    <div class="small muted">{{ r.guest.phone | phone }}</div>
                  } @else {
                    —
                  }
                </td>
              </ng-container>
              <ng-container matColumnDef="owner">
                <th mat-header-cell *matHeaderCellDef>Owner</th>
                <td mat-cell *matCellDef="let r">
                  <app-person-cell [person]="r.owner" [compact]="true" />
                </td>
              </ng-container>
              <ng-container matColumnDef="createdAt">
                <th mat-header-cell *matHeaderCellDef mat-sort-header="createdAt">Yuborilgan</th>
                <td mat-cell *matCellDef="let r" class="nowrap small">
                  {{ r.createdAt | dt: 'short' : r.timeZone }}
                </td>
              </ng-container>
              <ng-container matColumnDef="response">
                <th mat-header-cell *matHeaderCellDef mat-sort-header="responseMinutes">Javob</th>
                <td mat-cell *matCellDef="let r" class="small">
                  @if (r.status === 'PENDING') {
                    <span [matTooltip]="'Muddati: ' + (r.expiresAt | dt: 'short' : r.timeZone)"
                      >tugaydi {{ r.expiresAt | relative }}</span
                    >
                  } @else if (r.decidedAt) {
                    <div>{{ r.responseMinutes | minutes }}</div>
                    <app-person-cell [person]="r.decidedBy" [compact]="true" fallback="tizim" />
                  } @else {
                    <span class="muted">—</span>
                  }
                </td>
              </ng-container>
              <ng-container matColumnDef="price">
                <th mat-header-cell *matHeaderCellDef mat-sort-header="price" class="num">Narx</th>
                <td mat-cell *matCellDef="let r" class="num nowrap">{{ r.price | money }}</td>
              </ng-container>

              <tr mat-header-row *matHeaderRowDef="columns; sticky: true"></tr>
              <tr
                mat-row
                *matRowDef="let r; columns: columns"
                class="clickable"
                tabindex="0"
                (click)="open(r)"
                (keydown.enter)="open(r)"
              ></tr>
              <tr class="mat-row" *matNoDataRow>
                <td class="mat-cell muted" [attr.colspan]="columns.length">Bandlovlar topilmadi</td>
              </tr>
            </table>
          </div>
          <mat-paginator
            [length]="p.total"
            [pageIndex]="table.pageIndex()"
            [pageSize]="table.limit()"
            [pageSizeOptions]="[25, 50, 100, 200]"
            (page)="table.onPage($event)"
            showFirstLastButtons
          />
        </div>
      }
    </app-load-state>
  `,
  styles: `
    .sel {
      width: 170px;
    }
    .sel-wide {
      width: 220px;
    }
    .scopes {
      display: block;
      margin: -8px 0 16px;
    }
    .nowrap {
      white-space: nowrap;
    }
    .venue {
      min-width: 140px;
    }
    code {
      white-space: nowrap;
      font: var(--mat-sys-label-large);
      font-family: ui-monospace, 'Roboto Mono', monospace;
    }
  `,
})
export class BookingsPage {
  private readonly api = inject(AdminApi);
  private readonly router = inject(Router);
  protected readonly filter = periodFilter();
  protected readonly table = tableState({ sort: 'createdAt' });

  protected readonly allStatuses = BOOKING_STATUSES;
  protected readonly statusText = BOOKING_STATUS;
  protected readonly origins = BOOKING_ORIGINS;
  protected readonly originText = BOOKING_ORIGIN;

  protected readonly statuses = computed(() => readList(this.table.params(), 'status'));
  protected readonly allTime = computed(() => this.table.get('allTime') === 'true');

  protected readonly res = this.api.bookings(() => ({
    ...this.filter.params(),
    ...this.table.tableParams(),
    status: this.statuses(),
    origin: this.table.get('origin'),
    venueId: this.table.get('venueId'),
    ownerId: this.table.get('ownerId'),
    playerId: this.table.get('playerId'),
    dateField: this.table.get('dateField'),
    allTime: this.allTime() ? 'true' : null,
    q: this.table.get('q'),
  }));
  protected readonly page = latest(this.res);

  /** Kesim nomi — birinchi qatordan (alohida so'rovsiz) */
  protected readonly scopes = computed(() => {
    const first = this.page()?.items[0];
    return SCOPES.filter((s) => this.table.get(s.key)).map((s) => ({
      ...s,
      name:
        (s.key === 'venueId'
          ? first?.venue.name
          : s.key === 'ownerId'
            ? first?.owner?.name
            : first?.player?.name) ?? '…' + this.table.get(s.key)!.slice(-6),
    }));
  });

  protected readonly columns = [
    'code',
    'status',
    'venue',
    'start',
    'player',
    'owner',
    'createdAt',
    'response',
    'price',
  ];

  protected clearScope(key: string): void {
    void this.table.patch({ [key]: null });
  }

  protected open(r: AdminBookingRow): void {
    void this.router.navigate(['/admin/bookings', r.id]);
  }
}
