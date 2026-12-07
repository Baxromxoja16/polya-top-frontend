import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import type { AdminSubscriptionRow } from '@core/api/types';
import { subscriptionSource } from '@core/i18n/labels';
import { DateTimePipe } from '@shared/format/pipes';
import { LoadState } from '@shared/ui/load-state';
import { PageHeader } from '@shared/ui/page-header';
import { StatusChip } from '@shared/ui/status-chip';
import { latest } from '@shared/utils/resource';
import { tableState } from '@shared/utils/url-state';
import { AdminActions } from '../data/admin-actions';
import { AdminApi } from '../data/admin-api';
import { PersonCell } from '../ui/person-cell';

/** Frontend TZ 3.11 — PREMIUM obunalar: kim, qachongacha, kim faollashtirgan */
@Component({
  selector: 'app-subscriptions-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeader,
    LoadState,
    StatusChip,
    PersonCell,
    RouterLink,
    MatTableModule,
    MatPaginatorModule,
    MatButtonModule,
    MatButtonToggleModule,
    DateTimePipe,
  ],
  template: `
    <app-page-header
      title="Obunalar"
      subtitle="PREMIUM (to‘lov hozircha qo‘lda: stadion kartochkasidan uzaytiriladi)"
    />
    <mat-button-toggle-group
      class="states"
      [value]="table.get('state') ?? ''"
      (change)="table.patch({ state: $event.value })"
      aria-label="Obuna holati"
    >
      <mat-button-toggle value="">Hammasi</mat-button-toggle>
      <mat-button-toggle value="active">Faol</mat-button-toggle>
      <mat-button-toggle value="expiring">7 kunda tugaydi</mat-button-toggle>
      <mat-button-toggle value="expired">Tugagan</mat-button-toggle>
    </mat-button-toggle-group>

    <app-load-state [resource]="res" [hasData]="!!page()">
      @if (page(); as p) {
        <div class="table-card">
          <div class="table-scroll">
            <table mat-table [dataSource]="p.items">
              <ng-container matColumnDef="venue">
                <th mat-header-cell *matHeaderCellDef>Stadion</th>
                <td mat-cell *matCellDef="let r">
                  <a [routerLink]="['/admin/venues', r.venue.id]">{{ r.venue.name }}</a>
                  <div><app-status-chip kind="venue" [value]="r.venue.status" /></div>
                </td>
              </ng-container>
              <ng-container matColumnDef="owner">
                <th mat-header-cell *matHeaderCellDef>Owner</th>
                <td mat-cell *matCellDef="let r"><app-person-cell [person]="r.owner" /></td>
              </ng-container>
              <ng-container matColumnDef="plan">
                <th mat-header-cell *matHeaderCellDef>Tarif</th>
                <td mat-cell *matCellDef="let r">
                  {{ r.plan }}
                  <div class="small muted">{{ source(r.source) }}</div>
                </td>
              </ng-container>
              <ng-container matColumnDef="period">
                <th mat-header-cell *matHeaderCellDef>Davr</th>
                <td mat-cell *matCellDef="let r" class="small">
                  {{ r.startsAt | dt: 'date' }} — {{ r.endsAt | dt: 'date' }}
                </td>
              </ng-container>
              <ng-container matColumnDef="daysLeft">
                <th mat-header-cell *matHeaderCellDef class="num">Qoldi</th>
                <td mat-cell *matCellDef="let r" class="num" [class.bad-text]="r.daysLeft <= 7">
                  {{ r.daysLeft > 0 ? r.daysLeft + ' kun' : 'tugagan' }}
                </td>
              </ng-container>
              <ng-container matColumnDef="by">
                <th mat-header-cell *matHeaderCellDef>Faollashtirgan</th>
                <td mat-cell *matCellDef="let r">
                  <app-person-cell [person]="r.activatedBy" [compact]="true" fallback="tizim" />
                </td>
              </ng-container>
              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef>
                  <span class="visually-hidden">Amallar</span>
                </th>
                <td mat-cell *matCellDef="let r">
                  @if (r.venue.status === 'APPROVED') {
                    <button mat-stroked-button [disabled]="actions.busy()" (click)="extend(r)">
                      Uzaytirish
                    </button>
                  }
                </td>
              </ng-container>
              <tr mat-header-row *matHeaderRowDef="columns; sticky: true"></tr>
              <tr mat-row *matRowDef="let r; columns: columns"></tr>
              <tr class="mat-row" *matNoDataRow>
                <td class="mat-cell muted" [attr.colspan]="columns.length">Obunalar yo‘q</td>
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
    .states {
      margin-bottom: 20px;
    }
  `,
})
export class SubscriptionsPage {
  private readonly api = inject(AdminApi);
  protected readonly actions = inject(AdminActions);
  protected readonly table = tableState({ sort: 'endsAt' });

  protected readonly res = this.api.subscriptions(() => ({
    limit: this.table.limit(),
    offset: this.table.offset(),
    state: this.table.get('state'),
  }));
  protected readonly page = latest(this.res);
  protected readonly columns = ['venue', 'owner', 'plan', 'period', 'daysLeft', 'by', 'actions'];

  protected source = subscriptionSource;

  protected async extend(r: AdminSubscriptionRow): Promise<void> {
    if (await this.actions.extendPremium(r.venue.id, r.venue.name)) this.res.reload();
  }
}
