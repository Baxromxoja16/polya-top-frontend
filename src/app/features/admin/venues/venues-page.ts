import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatSortModule } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { type AdminVenueRow, VENUE_STATUSES } from '@core/api/types';
import { VENUE_STATUS } from '@core/i18n/labels';
import { DateTimePipe, MinutesPipe, MoneyPipe, NumPipe, PercentPipe } from '@shared/format/pipes';
import { LoadState } from '@shared/ui/load-state';
import { PageHeader } from '@shared/ui/page-header';
import { StatusChip } from '@shared/ui/status-chip';
import { latest } from '@shared/utils/resource';
import { tableState } from '@shared/utils/url-state';
import { AdminApi } from '../data/admin-api';
import { periodFilter } from '../data/admin-filters';
import { FilterBar } from '../ui/filter-bar';
import { PersonCell } from '../ui/person-cell';
import { SearchField } from '../ui/search-field';

/** Frontend TZ 3.3 — stadionlar va ularning so'rovlarga munosabati */
@Component({
  selector: 'app-venues-page',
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
    MatTooltipModule,
    NumPipe,
    PercentPipe,
    MinutesPipe,
    MoneyPipe,
    DateTimePipe,
  ],
  template: `
    <app-page-header
      title="Stadionlar"
      subtitle="Ko‘rsatkichlar tanlangan davr uchun (so‘rov yuborilgan kun)"
    />
    <app-filter-bar
      [from]="filter.from()"
      [to]="filter.to()"
      [cityId]="filter.cityId()"
      (periodChange)="filter.setPeriod($event)"
      (cityChange)="filter.setCity($event)"
    >
      <mat-form-field subscriptSizing="dynamic" class="sel">
        <mat-label>Holat</mat-label>
        <mat-select
          [value]="table.get('status') ?? ''"
          (valueChange)="table.patch({ status: $event })"
        >
          <mat-option value="">Hammasi</mat-option>
          @for (s of statuses; track s) {
            <mat-option [value]="s">{{ statusText[s].text }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
      <mat-form-field subscriptSizing="dynamic" class="sel">
        <mat-label>Tarif</mat-label>
        <mat-select [value]="table.get('plan') ?? ''" (valueChange)="table.patch({ plan: $event })">
          <mat-option value="">Hammasi</mat-option>
          <mat-option value="FREE">FREE</mat-option>
          <mat-option value="PREMIUM">PREMIUM</mat-option>
        </mat-select>
      </mat-form-field>
      <app-search-field
        label="Nomi yoki slug"
        [value]="table.get('q')"
        (valueChange)="table.patch({ q: $event })"
      />
    </app-filter-bar>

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
              <ng-container matColumnDef="name">
                <th mat-header-cell *matHeaderCellDef mat-sort-header="name">Stadion</th>
                <td mat-cell *matCellDef="let r">
                  <div class="name">{{ r.name }}</div>
                  <div class="small muted">{{ r.city?.name ?? '—' }} · {{ r.pitches }} maydon</div>
                </td>
              </ng-container>
              <ng-container matColumnDef="owner">
                <th mat-header-cell *matHeaderCellDef>Owner</th>
                <td mat-cell *matCellDef="let r"><app-person-cell [person]="r.owner" /></td>
              </ng-container>
              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef>Holat</th>
                <td mat-cell *matCellDef="let r">
                  <app-status-chip kind="venue" [value]="r.status" />
                  @if (r.plan === 'PREMIUM') {
                    <div
                      class="small muted"
                      [matTooltip]="'PREMIUM ' + (r.premiumUntil | dt: 'date') + ' gacha'"
                    >
                      ★ PREMIUM
                    </div>
                  }
                </td>
              </ng-container>
              <ng-container matColumnDef="completeness">
                <th mat-header-cell *matHeaderCellDef mat-sort-header="completeness" class="num">
                  Profil
                </th>
                <td mat-cell *matCellDef="let r" class="num">{{ r.completeness }}%</td>
              </ng-container>
              <ng-container matColumnDef="requests">
                <th mat-header-cell *matHeaderCellDef mat-sort-header="requests" class="num">
                  So‘rov
                </th>
                <td mat-cell *matCellDef="let r" class="num">{{ r.requests.requests | num }}</td>
              </ng-container>
              <ng-container matColumnDef="confirmed">
                <th mat-header-cell *matHeaderCellDef mat-sort-header="confirmed" class="num">
                  Tasdiq
                </th>
                <td mat-cell *matCellDef="let r" class="num">{{ r.requests.confirmed | num }}</td>
              </ng-container>
              <ng-container matColumnDef="expired">
                <th mat-header-cell *matHeaderCellDef mat-sort-header="expired" class="num">
                  Javobsiz
                </th>
                <td
                  mat-cell
                  *matCellDef="let r"
                  class="num"
                  [class.bad-text]="r.requests.expired > 0"
                >
                  {{ r.requests.expired | num }}
                </td>
              </ng-container>
              <ng-container matColumnDef="ignoreRate">
                <th mat-header-cell *matHeaderCellDef mat-sort-header="ignoreRate" class="num">
                  E’tiborsizlik
                </th>
                <td
                  mat-cell
                  *matCellDef="let r"
                  class="num"
                  [class.bad-text]="(r.requests.ignoreRate ?? 0) >= 20"
                >
                  {{ r.requests.ignoreRate | pct }}
                </td>
              </ng-container>
              <ng-container matColumnDef="responseMinutes">
                <th mat-header-cell *matHeaderCellDef mat-sort-header="responseMinutes" class="num">
                  Javob vaqti
                </th>
                <td mat-cell *matCellDef="let r" class="num">
                  {{ r.requests.responseMinutes.median | minutes }}
                </td>
              </ng-container>
              <ng-container matColumnDef="pending">
                <th mat-header-cell *matHeaderCellDef mat-sort-header="pending" class="num">
                  Kutmoqda
                </th>
                <td mat-cell *matCellDef="let r" class="num">{{ r.pendingNow }}</td>
              </ng-container>
              <ng-container matColumnDef="games">
                <th mat-header-cell *matHeaderCellDef class="num">O‘yinlar</th>
                <td mat-cell *matCellDef="let r" class="num">{{ r.games.total | num }}</td>
              </ng-container>
              <ng-container matColumnDef="revenue">
                <th mat-header-cell *matHeaderCellDef mat-sort-header="revenue" class="num">
                  Daromad
                </th>
                <td mat-cell *matCellDef="let r" class="num">{{ r.games.revenue | money }}</td>
              </ng-container>
              <ng-container matColumnDef="rating">
                <th mat-header-cell *matHeaderCellDef mat-sort-header="rating" class="num">
                  Reyting
                </th>
                <td mat-cell *matCellDef="let r" class="num">
                  {{ r.rating.count ? (r.rating.average | num: 1) + ' ★' : '—' }}
                  <div class="small muted">{{ r.rating.count }} sharh</div>
                </td>
              </ng-container>
              <ng-container matColumnDef="createdAt">
                <th mat-header-cell *matHeaderCellDef mat-sort-header="createdAt">Qo‘shilgan</th>
                <td mat-cell *matCellDef="let r" class="small">{{ r.createdAt | dt: 'date' }}</td>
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
                <td class="mat-cell muted" [attr.colspan]="columns.length">Stadionlar topilmadi</td>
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
      width: 180px;
    }
    .name {
      font-weight: 500;
    }
  `,
})
export class VenuesPage {
  private readonly api = inject(AdminApi);
  private readonly router = inject(Router);
  protected readonly filter = periodFilter();
  protected readonly table = tableState({ sort: 'requests' });
  protected readonly statuses = VENUE_STATUSES;
  protected readonly statusText = VENUE_STATUS;

  protected readonly res = this.api.venues(() => ({
    ...this.filter.params(),
    ...this.table.tableParams(),
    status: this.table.get('status'),
    plan: this.table.get('plan'),
    ownerId: this.table.get('ownerId'),
    q: this.table.get('q'),
  }));
  protected readonly page = latest(this.res);

  protected readonly columns = [
    'name',
    'owner',
    'status',
    'completeness',
    'requests',
    'confirmed',
    'expired',
    'ignoreRate',
    'responseMinutes',
    'pending',
    'games',
    'revenue',
    'rating',
    'createdAt',
  ];

  protected open(r: AdminVenueRow): void {
    void this.router.navigate(['/admin/venues', r.id], { queryParams: this.filter.params() });
  }
}
