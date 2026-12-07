import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { LINEUP_STATUSES } from '@core/api/types';
import { LINEUP_STATUS } from '@core/i18n/labels';
import { DateTimePipe, MoneyPipe } from '@shared/format/pipes';
import { LoadState } from '@shared/ui/load-state';
import { PageHeader } from '@shared/ui/page-header';
import { StatusChip } from '@shared/ui/status-chip';
import { latest } from '@shared/utils/resource';
import { tableState } from '@shared/utils/url-state';
import { AdminApi } from '../data/admin-api';
import { periodFilter } from '../data/admin-filters';
import { FilterBar } from '../ui/filter-bar';
import { PersonCell } from '../ui/person-cell';

const LEVEL: Record<string, string> = { CASUAL: 'Havaskor', MEDIUM: 'O‘rta', STRONG: 'Kuchli' };
const REQ: Record<string, string> = {
  PENDING: 'kutmoqda',
  ACCEPTED: 'qabul',
  DECLINED: 'rad',
  WITHDRAWN: 'qaytarib olgan',
  EXPIRED: 'muddati o‘tgan',
  LEFT: 'chiqib ketgan',
  REMOVED: 'chiqarilgan',
};

/** Frontend TZ 3.8 — "O'yinchi qidiryapmiz" e'lonlari: to'ladimi, kim qo'shildi */
@Component({
  selector: 'app-lineups-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeader,
    FilterBar,
    LoadState,
    StatusChip,
    PersonCell,
    RouterLink,
    MatTableModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatSelectModule,
    MatTooltipModule,
    DateTimePipe,
    MoneyPipe,
  ],
  template: `
    <app-page-header title="O‘yinchi qidiryapmiz" subtitle="E’lonlar — davr: e’lon berilgan kun" />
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
    </app-filter-bar>

    <app-load-state [resource]="res" [hasData]="!!page()">
      @if (page(); as p) {
        <div class="table-card">
          <div class="table-scroll">
            <table mat-table [dataSource]="p.items">
              <ng-container matColumnDef="code">
                <th mat-header-cell *matHeaderCellDef>E’lon</th>
                <td mat-cell *matCellDef="let r">
                  <code>{{ r.code }}</code>
                  @if (r.note) {
                    <div class="small muted note" [matTooltip]="r.note">{{ r.note }}</div>
                  }
                </td>
              </ng-container>
              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef>Holat</th>
                <td mat-cell *matCellDef="let r">
                  <app-status-chip kind="lineup" [value]="r.status" />
                </td>
              </ng-container>
              <ng-container matColumnDef="seats">
                <th mat-header-cell *matHeaderCellDef class="num">Joy</th>
                <td mat-cell *matCellDef="let r" class="num">
                  <b>{{ r.accepted }}</b> / {{ r.needed }}
                </td>
              </ng-container>
              <ng-container matColumnDef="requests">
                <th mat-header-cell *matHeaderCellDef>So‘rovlar</th>
                <td mat-cell *matCellDef="let r" class="small">{{ requestsText(r.requests) }}</td>
              </ng-container>
              <ng-container matColumnDef="game">
                <th mat-header-cell *matHeaderCellDef>O‘yin</th>
                <td mat-cell *matCellDef="let r">
                  <a [routerLink]="['/admin/venues', r.venue.id]">{{ r.venue.name }}</a>
                  <div class="small muted">{{ r.startAt | dt: 'short' }} · {{ r.pitch.name }}</div>
                </td>
              </ng-container>
              <ng-container matColumnDef="terms">
                <th mat-header-cell *matHeaderCellDef>Shartlar</th>
                <td mat-cell *matCellDef="let r" class="small">
                  {{ r.level ? (level[r.level] ?? r.level) : 'Har qanday daraja' }}
                  <div class="muted">
                    {{ r.costPerPerson ? (r.costPerPerson | money) + ' / kishi' : 'tekin' }}
                  </div>
                </td>
              </ng-container>
              <ng-container matColumnDef="author">
                <th mat-header-cell *matHeaderCellDef>Muallif</th>
                <td mat-cell *matCellDef="let r"><app-person-cell [person]="r.author" /></td>
              </ng-container>
              <ng-container matColumnDef="createdAt">
                <th mat-header-cell *matHeaderCellDef>Berilgan</th>
                <td mat-cell *matCellDef="let r" class="small">{{ r.createdAt | dt: 'short' }}</td>
              </ng-container>
              <tr mat-header-row *matHeaderRowDef="columns; sticky: true"></tr>
              <tr mat-row *matRowDef="let r; columns: columns"></tr>
              <tr class="mat-row" *matNoDataRow>
                <td class="mat-cell muted" [attr.colspan]="columns.length">E’lonlar yo‘q</td>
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
    .note {
      max-width: 220px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  `,
})
export class LineupsPage {
  private readonly api = inject(AdminApi);
  protected readonly filter = periodFilter();
  protected readonly table = tableState({ sort: 'createdAt' });
  protected readonly statuses = LINEUP_STATUSES;
  protected readonly statusText = LINEUP_STATUS;
  protected readonly level = LEVEL;

  protected readonly res = this.api.lineups(() => ({
    ...this.filter.params(),
    limit: this.table.limit(),
    offset: this.table.offset(),
    order: this.table.order(),
    status: this.table.get('status'),
    venueId: this.table.get('venueId'),
    authorId: this.table.get('authorId'),
  }));
  protected readonly page = latest(this.res);
  protected readonly columns = [
    'code',
    'status',
    'seats',
    'requests',
    'game',
    'terms',
    'author',
    'createdAt',
  ];

  protected requestsText(r: Record<string, number>): string {
    const parts = Object.entries(r)
      .filter(([, n]) => n > 0)
      .map(([k, n]) => `${REQ[k] ?? k} ${n}`);
    return parts.length ? parts.join(', ') : '—';
  }
}
