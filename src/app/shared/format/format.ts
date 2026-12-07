/**
 * Formatlash — sof funksiyalar (pipe'lar, grafik tooltip'lari va testlar bir xil ishlatadi).
 * `null`/`undefined` — "ma'lumot yo'q" belgisi (`—`), hech qachon `0`.
 */
export const DASH = '—';

const intFmt = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
const decFmt = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });

/** 1 234 567 (bo'sh joy bilan, O'zbekistonda odatiy) */
export function formatNumber(value: number | null | undefined, decimals = 0): string {
  if (value == null) return DASH;
  return (decimals ? decFmt : intFmt).format(value).replace(/[\u00a0\u202f]/g, ' ');
}

/** 150 000 so'm */
export function formatMoney(value: number | null | undefined): string {
  return value == null ? DASH : `${formatNumber(value)} so‘m`;
}

/** 1,2 mln / 450 ming — KPI va o'qlar uchun qisqa ko'rinish */
export function formatCompactMoney(value: number | null | undefined): string {
  if (value == null) return DASH;
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) return `${formatNumber(value / 1_000_000_000, 1)} mlrd`;
  if (abs >= 1_000_000) return `${formatNumber(value / 1_000_000, 1)} mln`;
  if (abs >= 1_000) return `${formatNumber(value / 1_000)} ming`;
  return formatNumber(value);
}

/** 66,7% */
export function formatPercent(value: number | null | undefined): string {
  return value == null ? DASH : `${formatNumber(value, 1)}%`;
}

/** Daqiqalar → `45 daq`, `2 soat 5 daq`, `1 kun 3 soat` */
export function formatMinutes(value: number | null | undefined): string {
  if (value == null) return DASH;
  const m = Math.round(value);
  if (m < 60) return `${m} daq`;
  const h = Math.floor(m / 60);
  if (h < 24) return m % 60 ? `${h} soat ${m % 60} daq` : `${h} soat`;
  const d = Math.floor(h / 24);
  return h % 24 ? `${d} kun ${h % 24} soat` : `${d} kun`;
}

/** +998901234567 → +998 90 123 45 67 */
export function formatPhone(value: string | null | undefined): string {
  if (!value) return DASH;
  const m = /^\+?998(\d{2})(\d{3})(\d{2})(\d{2})$/.exec(value);
  return m ? `+998 ${m[1]} ${m[2]} ${m[3]} ${m[4]}` : value;
}

const dtCache = new Map<string, Intl.DateTimeFormat>();
function dtf(timeZone: string, opts: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = `${timeZone}|${JSON.stringify(opts)}`;
  let f = dtCache.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat('ru-RU', { timeZone, ...opts });
    dtCache.set(key, f);
  }
  return f;
}

export type DateStyle = 'datetime' | 'date' | 'time' | 'short';

/** UTC ISO vaqtni shahar zonasida ko'rsatadi: `07.12.2026 18:00` */
export function formatDate(
  iso: string | null | undefined,
  timeZone: string,
  style: DateStyle = 'datetime',
): string {
  if (!iso) return DASH;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const opts: Record<DateStyle, Intl.DateTimeFormatOptions> = {
    datetime: {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    },
    date: { day: '2-digit', month: '2-digit', year: 'numeric' },
    time: { hour: '2-digit', minute: '2-digit' },
    short: { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' },
  };
  return dtf(timeZone, opts[style]).format(d);
}

/** Mahalliy sana `2026-12-07` → `07.12` (grafik o'qi) yoki `07.12.2026` */
export function formatLocalDate(date: string | null | undefined, withYear = true): string {
  if (!date) return DASH;
  const [y, m, d] = date.split('-');
  return withYear ? `${d}.${m}.${y}` : `${d}.${m}`;
}

/** `5 daq oldin`, `3 soat oldin`, `2 kundan keyin` */
export function formatRelative(iso: string | null | undefined, now = Date.now()): string {
  if (!iso) return DASH;
  const diffMin = Math.round((new Date(iso).getTime() - now) / 60_000);
  const abs = Math.abs(diffMin);
  const text =
    abs < 1
      ? 'hozir'
      : abs < 60
        ? `${abs} daq`
        : abs < 60 * 24
          ? `${Math.round(abs / 60)} soat`
          : `${Math.round(abs / 1440)} kun`;
  if (text === 'hozir') return text;
  return diffMin < 0 ? `${text} oldin` : `${text}dan keyin`;
}

/** O'zgarish, %: oldingi 0 bo'lsa — `null` (cheksiz o'sish ma'nosiz) */
export function percentChange(current: number | null, previous: number | null): number | null {
  if (current == null || previous == null || previous === 0) return null;
  return ((current - previous) / previous) * 100;
}
