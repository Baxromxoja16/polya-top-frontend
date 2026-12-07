import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { type AdminReviewRow, REVIEW_STATUSES } from '@core/api/types';
import { REVIEW_STATUS } from '@core/i18n/labels';
import { DateTimePipe } from '@shared/format/pipes';
import { LoadState } from '@shared/ui/load-state';
import { PageHeader } from '@shared/ui/page-header';
import { StatusChip } from '@shared/ui/status-chip';
import { latest } from '@shared/utils/resource';
import { tableState } from '@shared/utils/url-state';
import { AdminActions } from '../data/admin-actions';
import { AdminApi } from '../data/admin-api';
import { FilterBar } from '../ui/filter-bar';
import { PersonCell } from '../ui/person-cell';

/** Frontend TZ 3.9 — sharhlar va moderatsiya (RV-6) */
@Component({
  selector: 'app-reviews-page',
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
    MatSlideToggleModule,
    MatButtonModule,
    DateTimePipe,
  ],
  template: `
    <app-page-header
      title="Sharhlar"
      subtitle="Shikoyat yoki filtr bilan yashirilganlar — moderatsiya navbatida"
    />
    <app-filter-bar [period]="false" [city]="false">
      <mat-slide-toggle
        [checked]="queue()"
        (change)="table.patch({ queue: $event.checked ? 'true' : null })"
      >
        Faqat moderatsiya navbati
      </mat-slide-toggle>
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
              <ng-container matColumnDef="rating">
                <th mat-header-cell *matHeaderCellDef>Baho</th>
                <td
                  mat-cell
                  *matCellDef="let r"
                  class="stars"
                  [attr.aria-label]="r.rating + ' / 5'"
                >
                  {{ stars(r.rating) }}
                </td>
              </ng-container>
              <ng-container matColumnDef="text">
                <th mat-header-cell *matHeaderCellDef>Sharh</th>
                <td mat-cell *matCellDef="let r" class="text">
                  {{ r.text ?? '—' }}
                  @if (r.ownerReply; as rep) {
                    <div class="reply small"><b>Owner javobi:</b> {{ rep.text }}</div>
                  }
                </td>
              </ng-container>
              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef>Holat</th>
                <td mat-cell *matCellDef="let r">
                  <app-status-chip kind="review" [value]="r.status" />
                  @if (r.hiddenReason) {
                    <div class="small muted">{{ r.hiddenReason }}</div>
                  }
                  @if (r.reports) {
                    <div class="small bad-text">{{ r.reports }} ta shikoyat</div>
                  }
                </td>
              </ng-container>
              <ng-container matColumnDef="venue">
                <th mat-header-cell *matHeaderCellDef>Stadion</th>
                <td mat-cell *matCellDef="let r">
                  <a [routerLink]="['/admin/venues', r.venue.id]">{{ r.venue.name }}</a>
                </td>
              </ng-container>
              <ng-container matColumnDef="author">
                <th mat-header-cell *matHeaderCellDef>Muallif</th>
                <td mat-cell *matCellDef="let r">
                  <app-person-cell [person]="r.author" [compact]="true" />
                </td>
              </ng-container>
              <ng-container matColumnDef="createdAt">
                <th mat-header-cell *matHeaderCellDef>Sana</th>
                <td mat-cell *matCellDef="let r" class="small">{{ r.createdAt | dt: 'date' }}</td>
              </ng-container>
              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef>
                  <span class="visually-hidden">Amallar</span>
                </th>
                <td mat-cell *matCellDef="let r">
                  @if (r.status === 'HIDDEN') {
                    <button
                      mat-stroked-button
                      [disabled]="actions.busy()"
                      (click)="moderate(r, true)"
                    >
                      Ko‘rsatish
                    </button>
                  } @else if (r.status === 'VISIBLE') {
                    <button mat-button [disabled]="actions.busy()" (click)="moderate(r, false)">
                      Yashirish
                    </button>
                  }
                </td>
              </ng-container>
              <tr mat-header-row *matHeaderRowDef="columns; sticky: true"></tr>
              <tr mat-row *matRowDef="let r; columns: columns"></tr>
              <tr class="mat-row" *matNoDataRow>
                <td class="mat-cell muted" [attr.colspan]="columns.length">Sharhlar yo‘q</td>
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
    .stars {
      white-space: nowrap;
      color: var(--app-warn);
      letter-spacing: 1px;
    }
    .text {
      max-width: 420px;
      white-space: pre-line;
    }
    .reply {
      margin-top: 6px;
      padding-left: 8px;
      border-left: 2px solid var(--mat-sys-outline-variant);
    }
  `,
})
export class ReviewsPage {
  private readonly api = inject(AdminApi);
  protected readonly actions = inject(AdminActions);
  protected readonly table = tableState({ sort: 'createdAt' });
  protected readonly statuses = REVIEW_STATUSES;
  protected readonly statusText = REVIEW_STATUS;
  protected readonly queue = computed(() => this.table.get('queue') === 'true');

  protected readonly res = this.api.reviews(() => ({
    limit: this.table.limit(),
    offset: this.table.offset(),
    status: this.table.get('status'),
    queue: this.queue() ? 'true' : null,
    venueId: this.table.get('venueId'),
    authorId: this.table.get('authorId'),
  }));
  protected readonly page = latest(this.res);
  protected readonly columns = [
    'rating',
    'text',
    'status',
    'venue',
    'author',
    'createdAt',
    'actions',
  ];

  protected stars = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n);

  protected async moderate(r: AdminReviewRow, visible: boolean): Promise<void> {
    if (await this.actions.moderateReview(r.id, visible)) this.res.reload();
  }
}
