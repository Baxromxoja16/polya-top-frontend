import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LoadState } from '@shared/ui/load-state';
import { PageHeader } from '@shared/ui/page-header';
import { latest } from '@shared/utils/resource';
import { AdminCitiesStore } from '../data/admin-filters';

/**
 * Frontend TZ 3.12 — shaharlar va hududlar. Tahrirlash hozircha botda (`/cities`, `/addcity`),
 * bu yerda — holat va sonlar.
 */
@Component({
  selector: 'app-cities-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeader, LoadState, RouterLink],
  template: `
    <app-page-header title="Shaharlar" subtitle="Tahrirlash — botda: /cities, /addcity" />
    <app-load-state [resource]="store.resource" [hasData]="!!cities()">
      @if (cities(); as list) {
        <div class="grid">
          @for (c of list; track c.id) {
            <section class="panel">
              <header>
                <h2>{{ c.name.uz }}</h2>
                <span class="small" [class.bad-text]="!c.isActive">{{
                  c.isActive ? 'faol' : 'nofaol'
                }}</span>
              </header>
              <p class="small muted">{{ c.name.ru }} · {{ c.timeZone }} · /{{ c.slug }}</p>
              <dl>
                <dt>Foydalanuvchilar</dt>
                <dd>
                  <a routerLink="/admin/users" [queryParams]="{ cityId: c.id }">{{ c.users }}</a>
                </dd>
                <dt>Faol stadionlar</dt>
                <dd>
                  <a
                    routerLink="/admin/venues"
                    [queryParams]="{ cityId: c.id, status: 'APPROVED' }"
                    >{{ c.venues['APPROVED'] ?? 0 }}</a
                  >
                </dd>
                <dt>Ko‘rib chiqilmoqda</dt>
                <dd>{{ c.venues['PENDING_REVIEW'] ?? 0 }}</dd>
                <dt>Bloklangan</dt>
                <dd>{{ c.venues['BLOCKED'] ?? 0 }}</dd>
                <dt>Orientirlar</dt>
                <dd>{{ c.landmarks }}</dd>
              </dl>
              @if (c.districts.length) {
                <h3>Hududlar</h3>
                <p class="small">
                  @for (d of c.districts; track d.id) {
                    <span [class.muted]="!d.isActive"
                      >{{ d.name.uz }}{{ d.isActive ? '' : ' (nofaol)' }}</span
                    >{{ $last ? '' : ', ' }}
                  }
                </p>
              }
            </section>
          }
        </div>
      }
    </app-load-state>
  `,
  styles: `
    @use 'detail';

    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 16px;
    }
    header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
    }
    header h2 {
      margin: 0;
    }
  `,
})
export class CitiesPage {
  protected readonly store = inject(AdminCitiesStore);
  protected readonly cities = latest(this.store.resource);
}
