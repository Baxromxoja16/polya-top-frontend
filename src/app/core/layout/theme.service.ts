import { DOCUMENT } from '@angular/common';
import { Injectable, computed, effect, inject, signal } from '@angular/core';

export type ThemeMode = 'system' | 'light' | 'dark';
const KEY = 'polya.theme';

/**
 * Yorug'/qorong'i mavzu. `system` — OS sozlamasi. Material `color-scheme` orqali, grafiklar
 * `isDark` signali orqali (qorong'i uchun alohida tanlangan ranglar — avtomatik teskari emas).
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly doc = inject(DOCUMENT);
  private readonly media = this.doc.defaultView?.matchMedia('(prefers-color-scheme: dark)');
  private readonly systemDark = signal(this.media?.matches ?? false);

  readonly mode = signal<ThemeMode>((localStorage.getItem(KEY) as ThemeMode | null) ?? 'system');
  readonly isDark = computed(() =>
    this.mode() === 'system' ? this.systemDark() : this.mode() === 'dark',
  );

  constructor() {
    this.media?.addEventListener('change', (e) => this.systemDark.set(e.matches));
    effect(() => {
      const mode = this.mode();
      const root = this.doc.documentElement;
      root.style.colorScheme = mode === 'system' ? 'light dark' : mode;
      if (mode === 'system') root.removeAttribute('data-theme');
      else root.setAttribute('data-theme', mode);
      localStorage.setItem(KEY, mode);
    });
  }

  cycle(): void {
    const order: ThemeMode[] = ['system', 'light', 'dark'];
    this.mode.update((m) => order[(order.indexOf(m) + 1) % order.length]!);
  }
}
