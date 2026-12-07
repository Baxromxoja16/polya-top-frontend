import { BreakpointObserver } from '@angular/cdk/layout';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatMenuModule } from '@angular/material/menu';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { map } from 'rxjs';
import { AuthStore } from '../auth/auth.store';
import { ROLE } from '../i18n/labels';
import { navigationFor } from './navigation';
import { ThemeService } from './theme.service';

/** Kirgan foydalanuvchi qobig'i: yon menyu (rol bo'yicha), yuqori panel, sahifa */
@Component({
  selector: 'app-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavModule,
    MatToolbarModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    MatMenuModule,
    MatTooltipModule,
  ],
  template: `
    <mat-sidenav-container class="container">
      <mat-sidenav
        #nav
        [mode]="compact() ? 'over' : 'side'"
        [opened]="!compact()"
        class="sidenav"
        aria-label="Asosiy menyu"
      >
        <a class="brand" routerLink="/">
          <mat-icon aria-hidden="true">sports_soccer</mat-icon>
          <span>Polya.top</span>
        </a>
        @for (section of sections(); track section.title) {
          <h2 class="section-title">{{ section.title }}</h2>
          <mat-nav-list>
            @for (item of section.items; track item.path) {
              <a
                mat-list-item
                [routerLink]="item.path"
                routerLinkActive
                #rla="routerLinkActive"
                [routerLinkActiveOptions]="{ exact: !!item.exact }"
                [activated]="rla.isActive"
                [attr.aria-current]="rla.isActive ? 'page' : null"
                (click)="compact() && nav.close()"
              >
                <mat-icon matListItemIcon aria-hidden="true">{{ item.icon }}</mat-icon>
                <span matListItemTitle>{{ item.label }}</span>
              </a>
            }
          </mat-nav-list>
        }
      </mat-sidenav>

      <mat-sidenav-content>
        <mat-toolbar class="toolbar">
          @if (compact()) {
            <button mat-icon-button (click)="nav.toggle()" aria-label="Menyuni ochish">
              <mat-icon>menu</mat-icon>
            </button>
          }
          <span class="spacer"></span>
          <button
            mat-icon-button
            (click)="theme.cycle()"
            [matTooltip]="themeLabel()"
            [attr.aria-label]="themeLabel()"
          >
            <mat-icon>{{ themeIcon() }}</mat-icon>
          </button>
          @if (auth.user(); as user) {
            <button mat-button [matMenuTriggerFor]="userMenu" class="user">
              <mat-icon>account_circle</mat-icon>
              {{ user.displayName ?? 'Foydalanuvchi' }}
            </button>
            <mat-menu #userMenu="matMenu">
              <div class="menu-info" role="presentation">
                <span>ID {{ user.telegramId }}</span>
                <span>{{ roleText() }}</span>
              </div>
              <button mat-menu-item (click)="auth.logout()">
                <mat-icon>logout</mat-icon>
                <span>Chiqish (barcha qurilmalar)</span>
              </button>
            </mat-menu>
          }
        </mat-toolbar>
        <main class="content">
          <router-outlet />
        </main>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  styles: `
    .container {
      height: 100dvh;
    }
    .sidenav {
      width: 256px;
      padding: 8px 0;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px 20px 8px;
      font: var(--mat-sys-title-large);
      color: var(--mat-sys-primary);
      text-decoration: none;
    }
    .section-title {
      margin: 16px 20px 0;
      font: var(--mat-sys-label-medium);
      color: var(--mat-sys-on-surface-variant);
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }
    .toolbar {
      position: sticky;
      top: 0;
      z-index: 2;
      background: var(--mat-sys-surface);
      border-bottom: 1px solid var(--mat-sys-outline-variant);
    }
    .spacer {
      flex: 1;
    }
    .menu-info {
      display: flex;
      flex-direction: column;
      padding: 8px 16px;
      font: var(--mat-sys-body-small);
      color: var(--mat-sys-on-surface-variant);
    }
    .content {
      padding: 24px;
      max-width: 1600px;
      margin: 0 auto;
    }
    @media (max-width: 600px) {
      .content {
        padding: 16px 12px;
      }
      .user {
        max-width: 160px;
        overflow: hidden;
      }
    }
  `,
})
export class Shell {
  protected readonly auth = inject(AuthStore);
  protected readonly theme = inject(ThemeService);

  protected readonly compact = toSignal(
    inject(BreakpointObserver)
      .observe('(max-width: 959px)')
      .pipe(map((s) => s.matches)),
    { initialValue: false },
  );
  protected readonly sections = computed(() => navigationFor(this.auth.roles()));
  protected readonly roleText = computed(() =>
    this.auth
      .roles()
      .map((r) => ROLE[r].text)
      .join(', '),
  );
  protected readonly themeIcon = computed(
    () =>
      ({ system: 'brightness_auto', light: 'light_mode', dark: 'dark_mode' })[this.theme.mode()],
  );
  protected readonly themeLabel = computed(
    () =>
      ({
        system: 'Mavzu: tizim bo‘yicha',
        light: 'Mavzu: yorug‘',
        dark: 'Mavzu: qorong‘i',
      })[this.theme.mode()],
  );
}
