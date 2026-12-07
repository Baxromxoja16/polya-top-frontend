import { type Signal, linkedSignal } from '@angular/core';
import type { Resource } from '@angular/core';

/** `load-state` uchun kerakli minimal resurs ko'rinishi (httpResource mos keladi) */
export interface ResourceLike {
  isLoading: Signal<boolean>;
  error: Signal<Error | undefined>;
  hasValue(): boolean;
  reload(): boolean;
}

/**
 * Oxirgi muvaffaqiyatli qiymat. Filtr o'zgarib qayta yuklanayotganda eski ma'lumot ko'rinib turadi
 * (sahifa "sakramaydi"), xato bo'lsa ham `value()` otilmaydi.
 */
export function latest<T>(res: Resource<T>): Signal<T | undefined> {
  return linkedSignal<{ ok: boolean; value: T | undefined }, T | undefined>({
    source: () =>
      res.hasValue() ? { ok: true, value: res.value() } : { ok: false, value: undefined },
    computation: (next, prev) => (next.ok ? next.value : prev?.value),
  });
}
