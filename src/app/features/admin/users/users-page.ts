import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatSortModule } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { type AdminUserRow, ROLES } from '@core/api/types';
import { ROLE } from '@core/i18n/labels';
import { DateTimePipe, PhonePipe } from '@shared/format/pipes';
import { LoadState } from '@shared/ui/load-state';
import { PageHeader } from '@shared/ui/page-header';
import { StatusChip } from '@shared/ui/status-chip';
import { latest } from '@shared/utils/resource';
import { tableState } from '@shared/utils/url-state';
import { AdminApi } from '../data/admin-api';
import { FilterBar } from '../ui/filter-bar';
import { SearchField } from '../ui/search-field';

/** Frontend TZ 3.6 — foydalanuvchilar: rol, holat, botni bloklaganlar, ishonchlilik */
@Component({
  selector: 'app-users-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeader,
    FilterBar,
    SearchField,
    LoadState,
    StatusChip,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatSelectModule,
    MatTooltipModule,
    DateTimePipe,
    PhonePipe,
  ],
  template: `
    <app-page-header title="Foydalanuvchilar" />
    <app-filter-bar
      [period]="false"
      [cityId]="table.get('cityId')"
      (cityChange)="table.patch({ cityId: $event })"
    >
      <mat-form-field subscriptSizing="dynamic" class="sel">
        <mat-label>Rol</mat-label>
        <mat-select [value]="table.get('role') ?? ''" (valueChange)="table.patch({ role: $event })">
          <mat-option value="">Hammasi</mat-option>
          @for (r of roles; track r) {
            <mat-option [value]="r">{{ roleText[r].text }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
      <mat-form-field subscriptSizing="dynamic" class="sel">
        <mat-label>Holat</mat-label>
        <mat-select
          [value]="table.get('status') ?? ''"
          (valueChange)="table.patch({ status: $event })"
        >
          <mat-option value="">Hammasi</mat-option>
          <mat-option value="ACTIVE">Faol</mat-option>
          <mat-option value="BLOCKED">Bloklangan</mat-option>
        </mat-select>
      </mat-form-field>
      <mat-form-field subscriptSizing="dynamic" class="sel">
        <mat-label>Bot</mat-label>
        <mat-select
          [value]="table.get('botBlocked') ?? ''"
          (valueChange)="table.patch({ botBlocked: $event })"
        >
          <mat-option value="">Hammasi</mat-option>
          <mat-option value="true">Botni bloklagan</mat-option>
          <mat-option value="false">Botda faol</mat-option>
        </mat-select>
      </mat-form-field>
      <mat-form-field subscriptSizing="dynamic" class="sel">
        <mat-label>Telefon</mat-label>
        <mat-select
          [value]="table.get('hasPhone') ?? ''"
          (valueChange)="table.patch({ hasPhone: $event })"
        >
          <mat-option value="">Hammasi</mat-option>
          <mat-option value="true">Telefon bor</mat-option>
          <mat-option value="false">Telefon yo‘q</mat-option>
        </mat-select>
      </mat-form-field>
      <app-search-field
        label="Ism, @username, telefon, ID"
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
                <th mat-header-cell *matHeaderCellDef mat-sort-header="name">Ism</th>
                <td mat-cell *matCellDef="let r">
                  <div class="name">{{ r.name }}</div>
                  <div class="small muted">
                    @if (r.username) {
                      &#64;{{ r.username }} ·
                    }
                    ID {{ r.telegramId ?? '—' }}
                  </div>
                </td>
              </ng-container>
              <ng-container matColumnDef="phone">
                <th mat-header-cell *matHeaderCellDef>Telefon</th>
                <td mat-cell *matCellDef="let r" class="nowrap">{{ r.phone | phone }}</td>
              </ng-container>
              <ng-container matColumnDef="roles">
                <th mat-header-cell *matHeaderCellDef>Rollar</th>
                <td mat-cell *matCellDef="let r">
                  <div class="chips">
                    @for (role of r.roles; track role) {
                      <app-status-chip kind="role" [value]="role" />
                    }
                  </div>
                </td>
              </ng-container>
              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef>Holat</th>
                <td mat-cell *matCellDef="let r">
                  <app-status-chip kind="user" [value]="r.status" />
                  @if (r.botBlocked) {
                    <div
                      class="small bad-text"
                      [matTooltip]="'Botni bloklagan: ' + (r.botBlockedAt | dt)"
                    >
                      botni bloklagan
                    </div>
                  }
                </td>
              </ng-container>
              <ng-container matColumnDef="bookings">
                <th mat-header-cell *matHeaderCellDef class="num">Bandlovlar</th>
                <td mat-cell *matCellDef="let r" class="num">{{ r.bookings }}</td>
              </ng-container>
              <ng-container matColumnDef="reputation">
                <th mat-header-cell *matHeaderCellDef>Ishonchlilik</th>
                <td mat-cell *matCellDef="let r" class="small">
                  o‘ynagan {{ r.reputation.completed }} · kelmagan
                  <span [class.bad-text]="r.reputation.noShow > 0">{{ r.reputation.noShow }}</span>
                  @if (r.reputation.unreliable) {
                    <div class="bad-text">⚠ ishonchsiz</div>
                  }
                </td>
              </ng-container>
              <ng-container matColumnDef="createdAt">
                <th mat-header-cell *matHeaderCellDef mat-sort-header="createdAt">
                  Ro‘yxatdan o‘tgan
                </th>
                <td mat-cell *matCellDef="let r" class="small nowrap">
                  {{ r.createdAt | dt: 'date' }}
                </td>
              </ng-container>
              <ng-container matColumnDef="botBlockedAt">
                <th mat-header-cell *matHeaderCellDef mat-sort-header="botBlockedAt">
                  Botni bloklagan
                </th>
                <td mat-cell *matCellDef="let r" class="small nowrap">
                  {{ r.botBlockedAt | dt: 'date' }}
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
                  Foydalanuvchilar topilmadi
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
  styles: `
    .sel {
      width: 160px;
    }
    .name {
      font-weight: 500;
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }
    .nowrap {
      white-space: nowrap;
    }
  `,
})
export class UsersPage {
  private readonly api = inject(AdminApi);
  private readonly router = inject(Router);
  protected readonly table = tableState({ sort: 'createdAt' });
  protected readonly roles = ROLES;
  protected readonly roleText = ROLE;

  protected readonly res = this.api.users(() => ({
    ...this.table.tableParams(),
    role: this.table.get('role'),
    status: this.table.get('status'),
    botBlocked: this.table.get('botBlocked'),
    hasPhone: this.table.get('hasPhone'),
    cityId: this.table.get('cityId'),
    q: this.table.get('q'),
  }));
  protected readonly page = latest(this.res);

  protected readonly columns = [
    'name',
    'phone',
    'roles',
    'status',
    'bookings',
    'reputation',
    'createdAt',
    'botBlockedAt',
  ];

  protected open(r: AdminUserRow): void {
    void this.router.navigate(['/admin/users', r.id]);
  }
}
