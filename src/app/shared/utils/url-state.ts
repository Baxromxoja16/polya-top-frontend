import { computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import type { Sort } from '@angular/material/sort';
import type { PageEvent } from '@angular/material/paginator';
import { ActivatedRoute, type ParamMap, Router } from '@angular/router';

export type QueryValue = string | number | boolean | null | undefined;
export type QueryPatch = Record<string, QueryValue>;

/**
 * Sahifa holati URL'da (frontend TZ 5.3): filtr, saralash, sahifa — havola bilan ulashiladi,
 * "orqaga" ishlaydi. Komponent maydoni sifatida chaqiriladi (injection context).
 */
export function urlState() {
  const route = inject(ActivatedRoute);
  const router = inject(Router);
  const params = toSignal(route.queryParamMap, { initialValue: route.snapshot.queryParamMap });

  const get = (key: string): string | null => params().get(key);

  /** Filtr o'zgarsa sahifa boshiga (`offset`) qaytadi */
  const patch = (values: QueryPatch, opts: { keepPage?: boolean } = {}) => {
    const queryParams: Record<string, string | null> = {};
    for (const [k, v] of Object.entries(values)) {
      queryParams[k] = v === undefined || v === null || v === '' || v === false ? null : String(v);
    }
    if (!opts.keepPage && !('offset' in values)) queryParams['offset'] = null;
    return router.navigate([], {
      relativeTo: route,
      queryParams,
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  };

  return { params, get, patch };
}

export interface TableDefaults {
  sort: string;
  order?: 'asc' | 'desc';
  limit?: number;
}

/** Jadval: saralash + sahifalash (offset) + filtrlar URL'da */
export function tableState(defaults: TableDefaults) {
  const url = urlState();
  const sort = computed(() => url.get('sort') ?? defaults.sort);
  const order = computed(
    () => (url.get('order') as 'asc' | 'desc' | null) ?? defaults.order ?? 'desc',
  );
  const limit = computed(() => toInt(url.get('limit'), defaults.limit ?? 25));
  const offset = computed(() => toInt(url.get('offset'), 0));
  const pageIndex = computed(() => Math.floor(offset() / limit()));

  return {
    ...url,
    sort,
    order,
    limit,
    offset,
    pageIndex,
    /** API'ga ketadigan jadval parametrlari */
    tableParams: computed(() => ({
      sort: sort(),
      order: order(),
      limit: limit(),
      offset: offset(),
    })),
    onSort(e: Sort) {
      void url.patch({
        sort: e.direction ? e.active : null,
        order: e.direction || null,
      });
    },
    onPage(e: PageEvent) {
      void url.patch(
        { limit: e.pageSize, offset: e.pageIndex * e.pageSize || null },
        { keepPage: true },
      );
    },
  };
}

function toInt(raw: string | null, fallback: number): number {
  const n = raw == null ? NaN : Number.parseInt(raw, 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

/** Faqat qiymati bor parametrlar (HttpParams uchun) */
export function cleanParams(
  values: Record<string, QueryValue | readonly string[]>,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(values)) {
    if (v === undefined || v === null || v === '') continue;
    if (Array.isArray(v)) {
      if (v.length) out[k] = v.join(',');
    } else out[k] = String(v);
  }
  return out;
}

export function readList(map: ParamMap, key: string): string[] {
  return (map.get(key) ?? '').split(',').filter(Boolean);
}
