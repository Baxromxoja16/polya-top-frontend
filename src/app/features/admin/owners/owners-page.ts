import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatSortModule } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import type { AdminOwnerRow } from '@core/api/types';
import { MinutesPipe, MoneyPipe, NumPipe, PercentPipe, RelativePipe } from '@shared/format/pipes';
import { LoadState } from '@shared/ui/load-state';
import { PageHeader } from '@shared/ui/page-header';
import { latest } from '@shared/utils/resource';
import { tableState } from '@shared/utils/url-state';
import { AdminApi } from '../data/admin-api';
import { periodFilter } from '../data/admin-filters';
import { FilterBar } from '../ui/filter-bar';
import { PersonCell } from '../ui/person-cell';
import { SearchField } from '../ui/search-field';

/**
 * Frontend TZ 3.4 — Ownerlar: kimga so'rov kelyapti, kim javob beryapti, kim e'tiborsiz
 * qoldiryapti va qancha vaqtda javob beradi. Standart saralash — e'tiborsizlik (eng yomoni tepada).
 */
@Component({
  selector: 'app-owners-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeader,
    FilterBar,
    SearchField,
    LoadState,
    PersonCell,
    RouterLink,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    NumPipe,
    PercentPipe,
    MinutesPipe,
    MoneyPipe,
    RelativePipe,
  ],
  template: `
    <app-page-header
      title="Ownerlar"
      subtitle="So‘rovlarga munosabat: javob berish, e’tiborsizlik, javob vaqti. Davr — so‘rov yuborilgan kun."
    />
    <app-filter-bar
      [from]="filter.from()"
      [to]="filter.to()"
      [cityId]="filter.cityId()"
      (periodChange)="filter.setPeriod($event)"
      (cityChange)="filter.setCity($event)"
    >
      <app-search-field
        label="Ism, @username, telefon"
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
              <ng-container matColumnDef="owner">
                <th mat-header-cell *matHeaderCellDef mat-sort-header="name">Owner</th>
                <td mat-cell *matCellDef="let r"><app-person-cell [person]="r.owner" /></td>
              </ng-container>
              <ng-container matColumnDef="venues">
                <th mat-header-cell *matHeaderCellDef mat-sort-header="venues" class="num">
                  Stadion
                </th>
                <td mat-cell *matCellDef="let r" class="num">{{ r.venues }}</td>
              </ng-container>
              <ng-container matColumnDef="requests">
                <th mat-header-cell *matHeaderCellDef mat-sort-header="requests" class="num">
                  So‘rov
                </th>
                <td mat-cell *matCellDef="let r" class="num">
                  <a
                    [routerLink]="'/admin/bookings'"
                    [queryParams]="bq(r, '')"
                    (click)="$event.stopPropagation()"
                    >{{ r.requests.requests | num }}</a
                  >
                </td>
              </ng-container>
              <ng-container matColumnDef="confirmed">
                <th mat-header-cell *matHeaderCellDef class="num">Tasdiq</th>
                <td mat-cell *matCellDef="let r" class="num">{{ r.requests.confirmed | num }}</td>
              </ng-container>
              <ng-container matColumnDef="rejected">
                <th mat-header-cell *matHeaderCellDef class="num">Rad</th>
                <td
                  mat-cell
                  *matCellDef="let r"
                  class="num"
                  [matTooltip]="'Slot band bo‘lib qoldi: ' + r.requests.slotTaken"
                >
                  <a
                    [routerLink]="'/admin/bookings'"
                    [queryParams]="bq(r, 'REJECTED')"
                    (click)="$event.stopPropagation()"
                    >{{ r.requests.rejectedByOwner | num }}</a
                  >
                </td>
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
                  <a
                    [routerLink]="'/admin/bookings'"
                    [queryParams]="bq(r, 'EXPIRED')"
                    (click)="$event.stopPropagation()"
                    >{{ r.requests.expired | num }}</a
                  >
                </td>
              </ng-container>
              <ng-container matColumnDef="pending">
                <th mat-header-cell *matHeaderCellDef mat-sort-header="pending" class="num">
                  Hozir kutmoqda
                </th>
                <td mat-cell *matCellDef="let r" class="num">
                  @if (r.pendingNow) {
                    <a
                      [routerLink]="'/admin/bookings'"
                      [queryParams]="{
                        ownerId: r.owner.id,
                        status: 'PENDING',
                        allTime: 'true',
                        sort: 'expiresAt',
                        order: 'asc',
                      }"
                      (click)="$event.stopPropagation()"
                      >{{ r.pendingNow }}</a
                    >
                  } @else {
                    0
                  }
                </td>
              </ng-container>
              <ng-container matColumnDef="responseRate">
                <th mat-header-cell *matHeaderCellDef mat-sort-header="responseRate" class="num">
                  Javob berish
                </th>
                <td mat-cell *matCellDef="let r" class="num">
                  {{ r.requests.responseRate | pct }}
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
                <td
                  mat-cell
                  *matCellDef="let r"
                  class="num"
                  [matTooltip]="'p90: ' + (r.requests.responseMinutes.p90 | minutes)"
                >
                  {{ r.requests.responseMinutes.median | minutes }}
                </td>
              </ng-container>
              <ng-container matColumnDef="games">
                <th mat-header-cell *matHeaderCellDef class="num">O‘yinlar</th>
                <td
                  mat-cell
                  *matCellDef="let r"
                  class="num"
                  [matTooltip]="'Qo‘lda kiritilgan: ' + r.manualBookings"
                >
                  {{ r.games.total | num }}
                </td>
              </ng-container>
              <ng-container matColumnDef="revenue">
                <th mat-header-cell *matHeaderCellDef mat-sort-header="revenue" class="num">
                  Daromad
                </th>
                <td mat-cell *matCellDef="let r" class="num">{{ r.games.revenue | money }}</td>
              </ng-container>
              <ng-container matColumnDef="lastDecision">
                <th mat-header-cell *matHeaderCellDef>Oxirgi javob</th>
                <td mat-cell *matCellDef="let r" class="small muted">
                  {{ r.lastDecisionAt | relative }}
                </td>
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
                <td class="mat-cell muted" [attr.colspan]="columns.length">
                  Bu davrda Ownerlar topilmadi
                </td>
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
})
export class OwnersPage {
  private readonly api = inject(AdminApi);
  private readonly router = inject(Router);
  protected readonly filter = periodFilter();
  protected readonly table = tableState({ sort: 'ignoreRate' });

  protected readonly res = this.api.owners(() => ({
    ...this.filter.params(),
    ...this.table.tableParams(),
    q: this.table.get('q'),
  }));
  protected readonly page = latest(this.res);

  protected readonly columns = [
    'owner',
    'venues',
    'requests',
    'confirmed',
    'rejected',
    'expired',
    'pending',
    'responseRate',
    'ignoreRate',
    'responseMinutes',
    'games',
    'revenue',
    'lastDecision',
  ];

  /** Bandlovlar ro'yxatiga: shu Ownerning so'rovlari, shu davr */
  protected bq(r: AdminOwnerRow, status: string): Record<string, string> {
    const q: Record<string, string> = { ownerId: r.owner.id, origin: 'REQUEST' };
    if (status) q['status'] = status;
    const from = this.filter.from();
    const to = this.filter.to();
    if (from) q['from'] = from;
    if (to) q['to'] = to;
    return q;
  }

  protected open(r: AdminOwnerRow): void {
    void this.router.navigate(['/admin/users', r.owner.id]);
  }
}
