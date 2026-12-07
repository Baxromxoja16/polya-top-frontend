import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { type LabelKind, label } from '@core/i18n/labels';

/** Holat yorlig'i: rangli nuqta + matn (rang yolg'iz ma'no tashimaydi) */
@Component({
  selector: 'app-status-chip',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="chip" [class]="'tone-' + l().tone"
    ><i aria-hidden="true"></i>{{ l().text }}</span
  >`,
  styles: `
    .chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 2px 10px 2px 8px;
      border-radius: 999px;
      font: var(--mat-sys-label-medium);
      white-space: nowrap;
      background: var(--chip-bg);
      color: var(--mat-sys-on-surface);
    }
    i {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--chip-dot);
    }
    .tone-neutral {
      --chip-bg: var(--mat-sys-surface-container-high);
      --chip-dot: var(--mat-sys-outline);
    }
    .tone-info {
      --chip-bg: var(--app-info-bg);
      --chip-dot: var(--app-info);
    }
    .tone-good {
      --chip-bg: var(--app-good-bg);
      --chip-dot: var(--app-good);
    }
    .tone-warn {
      --chip-bg: var(--app-warn-bg);
      --chip-dot: var(--app-warn);
    }
    .tone-bad {
      --chip-bg: var(--app-bad-bg);
      --chip-dot: var(--app-bad);
    }
  `,
})
export class StatusChip {
  readonly kind = input.required<LabelKind>();
  readonly value = input.required<string>();
  protected readonly l = computed(() => label(this.kind(), this.value()));
}
