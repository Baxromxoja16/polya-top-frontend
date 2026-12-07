import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { STANDING_STATUSES } from '@core/api/types';
import { STANDING_STATUS, WEEKDAYS } from '@core/i18n/labels';
import { DateTimePipe, LocalDatePipe, PhonePipe } from '@shared/format/pipes';
import { LoadState } from '@shared/ui/load-state';
import { PageHeader } from '@shared/ui/page-header';
import { StatusChip } from '@shared/ui/status-chip';
import { latest } from '@shared/utils/resource';
import { tableState } from '@shared/utils/url-state';
import { AdminApi } from '../data/admin-api';
import { FilterBar } from '../ui/filter-bar';
import { PersonCell } from '../ui/person-cell';

/** Frontend TZ 3.7 — doimiy bronlar (har hafta bir vaqtda) */
@Component({
  selector: 'app-standing-page',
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
    DateTimePipe,
    LocalDatePipe,
    PhonePipe,
  ],
  template: `
    <app-page-header
      title="Doimiy bronlar"
      subtitle="Har hafta bir xil kun va soatda o‘ynaydigan jamoalar"
    />
    <app-filter-bar [period]="false" [city]="false">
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
                <th mat-header-cell *matHeaderCellDef>Kod</th>
                <td mat-cell *matCellDef="let r">
                  <code>{{ r.code }}</code>
                  <div class="small muted">
                    {{ r.source === 'OWNER' ? 'Owner ochgan' : 'O‘yinchi so‘ragan' }}
                  </div>
                </td>
              </ng-container>
              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef>Holat</th>
                <td mat-cell *matCellDef="let r">
                  <app-status-chip kind="standing" [value]="r.status" />
                  @if (r.terminateReason) {
                    <div class="small muted">{{ r.terminateReason }}</div>
                  }
                </td>
              </ng-container>
              <ng-container matColumnDef="slot">
                <th mat-header-cell *matHeaderCellDef>Vaqt</th>
                <td mat-cell *matCellDef="let r">
                  {{ weekday(r.weekday) }}, {{ pad(r.hour) }}:00–{{ pad(r.hour + r.hours) }}:00
                  <div class="small muted">
                    {{ r.startsOn | localDate }} —
                    {{ r.endsOn ? (r.endsOn | localDate) : 'muddatsiz' }}
                  </div>
                </td>
              </ng-container>
              <ng-container matColumnDef="venue">
                <th mat-header-cell *matHeaderCellDef>Stadion</th>
                <td mat-cell *matCellDef="let r">
                  <a [routerLink]="['/admin/venues', r.venue.id]">{{ r.venue.name }}</a>
                  <div class="small muted">{{ r.pitch.name }}</div>
                </td>
              </ng-container>
              <ng-container matColumnDef="player">
                <th mat-header-cell *matHeaderCellDef>O‘yinchi</th>
                <td mat-cell *matCellDef="let r">
                  @if (r.player) {
                    <app-person-cell [person]="r.player" />
                  } @else if (r.guest) {
                    {{ r.guest.name }}
                    <span class="small muted">(mehmon) {{ r.guest.phone | phone }}</span>
                  }
                </td>
              </ng-container>
              <ng-container matColumnDef="createdAt">
                <th mat-header-cell *matHeaderCellDef>Yaratilgan</th>
                <td mat-cell *matCellDef="let r" class="small">{{ r.createdAt | dt: 'date' }}</td>
              </ng-container>
              <ng-container matColumnDef="weeks">
                <th mat-header-cell *matHeaderCellDef></th>
                <td mat-cell *matCellDef="let r">
                  <a
                    class="small"
                    routerLink="/admin/bookings"
                    [queryParams]="{
                      venueId: r.venue.id,
                      origin: 'STANDING',
                      allTime: 'true',
                      dateField: 'start',
                      sort: 'start',
                    }"
                    >Haftalar</a
                  >
                </td>
              </ng-container>
              <tr mat-header-row *matHeaderRowDef="columns; sticky: true"></tr>
              <tr mat-row *matRowDef="let r; columns: columns"></tr>
              <tr class="mat-row" *matNoDataRow>
                <td class="mat-cell muted" [attr.colspan]="columns.length">Doimiy bronlar yo‘q</td>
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
      width: 200px;
    }
  `,
})
export class StandingPage {
  private readonly api = inject(AdminApi);
  protected readonly table = tableState({ sort: 'createdAt' });
  protected readonly statuses = STANDING_STATUSES;
  protected readonly statusText = STANDING_STATUS;

  protected readonly res = this.api.standing(() => ({
    limit: this.table.limit(),
    offset: this.table.offset(),
    status: this.table.get('status'),
    venueId: this.table.get('venueId'),
    playerId: this.table.get('playerId'),
  }));
  protected readonly page = latest(this.res);
  protected readonly columns = ['code', 'status', 'slot', 'venue', 'player', 'createdAt', 'weeks'];

  protected weekday = (d: number) => WEEKDAYS[d - 1] ?? '?';
  protected pad = (h: number) => String(h % 24).padStart(2, '0');
}
