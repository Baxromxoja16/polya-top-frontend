import { Injectable, computed, inject } from '@angular/core';
import type { AdminCity } from '@core/api/types';
import { urlState } from '@shared/utils/url-state';
import { AdminApi } from './admin-api';

/** Shaharlar ro'yxati — filtrlar uchun, admin bo'limida bir marta yuklanadi */
@Injectable({ providedIn: 'root' })
export class AdminCitiesStore {
  readonly resource = inject(AdminApi).cities();
  readonly list = computed<AdminCity[]>(() =>
    this.resource.hasValue() ? this.resource.value() : [],
  );
  readonly byId = computed(() => new Map(this.list().map((c) => [c.id, c])));
}

/**
 * Davr + shahar filtri (URL'da: `from`, `to`, `cityId`). Hisobot sahifalari shu signalni
 * API parametrlariga qo'shadi.
 */
export function periodFilter() {
  const url = urlState();
  const from = computed(() => url.get('from'));
  const to = computed(() => url.get('to'));
  const cityId = computed(() => url.get('cityId'));
  return {
    url,
    from,
    to,
    cityId,
    params: computed(() => ({ from: from(), to: to(), cityId: cityId() })),
    setPeriod: (v: { from: string | null; to: string | null }) => url.patch(v),
    setCity: (id: string | null) => url.patch({ cityId: id }),
  };
}
