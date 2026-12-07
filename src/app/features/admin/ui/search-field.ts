import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  output,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';

/** Qidiruv maydoni: 350 ms debounce, Enter — darhol, ✕ — tozalash */
@Component({
  selector: 'app-search-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatFormFieldModule, MatInputModule, MatIconModule, MatButtonModule],
  template: `
    <mat-form-field subscriptSizing="dynamic" class="search">
      <mat-icon matPrefix aria-hidden="true">search</mat-icon>
      <mat-label>{{ label() }}</mat-label>
      <input
        #box
        matInput
        type="search"
        [value]="value() ?? ''"
        (input)="schedule(box.value)"
        (keydown.enter)="emitNow(box.value)"
      />
      @if (box.value) {
        <button
          matSuffix
          mat-icon-button
          aria-label="Tozalash"
          (click)="box.value = ''; emitNow('')"
        >
          <mat-icon>close</mat-icon>
        </button>
      }
    </mat-form-field>
  `,
  styles: `
    .search {
      width: 280px;
      max-width: 100%;
    }
  `,
})
export class SearchField {
  readonly label = input('Qidirish');
  readonly value = input<string | null>(null);
  readonly valueChange = output<string | null>();

  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected schedule(v: string): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.emitNow(v), 350);
  }

  protected emitNow(v: string): void {
    clearTimeout(this.timer);
    const next = v.trim() || null;
    if (next !== (this.value() ?? null)) this.valueChange.emit(next);
  }
}
