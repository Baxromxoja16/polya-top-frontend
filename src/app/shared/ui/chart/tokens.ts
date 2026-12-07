/**
 * Grafik ranglari — dataviz reference palette (validator: light va dark ikkalasi PASS,
 * qo'shni juftliklar CVD ΔE ≥ 10). Light'da 4 slot 3:1 dan past — shuning uchun har bir
 * grafikda jadval ko'rinishi bor. Qorong'i rejim — o'sha tuslarning alohida tanlangan pog'onalari.
 * Brend ranglari kelsa — faqat shu fayl almashtiriladi va validator qayta ishga tushiriladi.
 */
export interface ChartTokens {
  dark: boolean;
  surface: string;
  text: string;
  textMuted: string;
  grid: string;
  axis: string;
  /** Kategorik slotlar — qat'iy tartibda, aylantirilmaydi */
  series: readonly string[];
  /** Ketma-ket (magnituda) shkala: kichikdan kattaga */
  sequential: readonly string[];
  /** Heatmap'da "0" katagi */
  empty: string;
  font: string;
}

const FONT = 'Roboto, system-ui, -apple-system, "Segoe UI", sans-serif';

export const LIGHT: ChartTokens = {
  dark: false,
  surface: '#ffffff',
  text: '#191919',
  textMuted: '#666666',
  grid: '#e7e7e7',
  axis: '#c2c2c2',
  series: ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'],
  sequential: ['#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e'],
  empty: '#f3f3f3',
  font: FONT,
};

export const DARK: ChartTokens = {
  dark: true,
  surface: '#191919',
  text: '#efefef',
  textMuted: '#9c9c9c',
  grid: '#303030',
  axis: '#474747',
  series: ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'],
  // Qorong'i fonda "nolga yaqin" fonga singadi, katta qiymat yorqinroq
  sequential: ['#0e3d7e', '#0f4a96', '#1b64be', '#257de0', '#338ced', '#6aabf1', '#9dc8f7'],
  empty: '#232323',
  font: FONT,
};

/**
 * Entitet → slot (rang ma'noni kuzatadi, tartibni emas). So'rov natijalari butun ilovada
 * bir xil rangda: filtr ba'zilarini yashirsa ham qolganlari rangini saqlaydi.
 */
export const OUTCOME_SLOTS = {
  confirmed: 0,
  expired: 1,
  rejectedByOwner: 2,
  slotTaken: 3,
  withdrawn: 4,
  pending: 5,
} as const;
