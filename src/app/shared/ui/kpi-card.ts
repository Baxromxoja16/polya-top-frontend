import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { formatNumber } from '../format/format';

/** Qaysi yo'nalish yaxshi: so'rovlar o'sishi — yaxshi, javobsizlik o'sishi — yomon */
export type Better = 'up' | 'down' | 'none';

/**
 * Stat tile: bitta raqam — grafik shart emas. O'zgarish strelka + ishora + matn bilan
 * (rang yolg'iz ma'no tashimaydi).
 */
@Component({
  selector: 'app-kpi-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, MatTooltipModule, RouterLink],
  template: `
    <div class="head">
      <span class="label">{{ label() }}</span>
      @if (help()) {
        <mat-icon class="help" [matTooltip]="help()!" tabindex="0" [attr.aria-label]="help()"
          >info</mat-icon
        >
      }
    </div>
    @if (link()) {
      <a class="value" [routerLink]="link()" [queryParams]="linkQuery()">{{ value() }}</a>
    } @else {
      <span class="value">{{ value() }}</span>
    }
    @if (deltaView(); as d) {
      <span class="delta" [class]="d.cls">
        <mat-icon aria-hidden="true">{{ d.icon }}</mat-icon>
        {{ d.text }} <span class="muted">oldingi davrga</span>
      </span>
    }
    @if (hint()) {
      <span class="hint">{{ hint() }}</span>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 16px;
      border-radius: 16px;
      background: var(--mat-sys-surface-container-low);
      border: 1px solid var(--mat-sys-outline-variant);
      min-width: 0;
    }
    .head {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .label {
      font: var(--mat-sys-label-large);
      color: var(--mat-sys-on-surface-variant);
    }
    .help {
      font-size: 16px;
      width: 16px;
      height: 16px;
      color: var(--mat-sys-on-surface-variant);
      cursor: help;
    }
    .value {
      font: var(--mat-sys-headline-medium);
      font-size: clamp(22px, 4vw, 28px);
      color: var(--mat-sys-on-surface);
      text-decoration: none;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    a.value:hover {
      text-decoration: underline;
    }
    .delta {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      font: var(--mat-sys-label-medium);
    }
    .delta mat-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
    }
    .good {
      color: var(--app-good-text);
    }
    .bad {
      color: var(--app-bad-text);
    }
    .flat {
      color: var(--mat-sys-on-surface-variant);
    }
    .muted,
    .hint {
      color: var(--mat-sys-on-surface-variant);
      font: var(--mat-sys-body-small);
    }
  `,
})
export class KpiCard {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  /** O'zgarish, % (oldingi davrga) yoki punkt (`deltaUnit="pp"`) */
  readonly delta = input<number | null>(null);
  readonly deltaUnit = input<'%' | 'pp'>('%');
  readonly better = input<Better>('up');
  readonly hint = input<string | null>(null);
  readonly help = input<string | null>(null);
  readonly link = input<string | null>(null);
  readonly linkQuery = input<Record<string, string> | null>(null);

  protected readonly deltaView = computed(() => {
    const d = this.delta();
    if (d == null) return null;
    const rounded = Math.round(d * 10) / 10;
    const unit = this.deltaUnit() === 'pp' ? ' p.p.' : '%';
    if (rounded === 0) return { icon: 'trending_flat', text: `0${unit}`, cls: 'flat' };
    const up = rounded > 0;
    const better = this.better();
    const cls = better === 'none' ? 'flat' : up === (better === 'up') ? 'good' : 'bad';
    return {
      icon: up ? 'trending_up' : 'trending_down',
      text: `${up ? '+' : '−'}${formatNumber(Math.abs(rounded), 1)}${unit}`,
      cls,
    };
  });
}
