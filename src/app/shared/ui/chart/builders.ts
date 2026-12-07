import type { EChartsOption } from 'echarts';
import { WEEKDAYS, WEEKDAYS_SHORT } from '@core/i18n/labels';
import { formatLocalDate, formatNumber } from '../../format/format';
import type { ChartTokens } from './tokens';

/**
 * ECharts option quruvchilari — mark spec'lar bir joyda: ingichka belgilar, 4px yumaloq uch,
 * 2px chiziq, segmentlar orasida 2px fon oralig'i, xira grid, bitta o'q (dual-axis yo'q).
 */
export type ChartSpec = (t: ChartTokens) => EChartsOption;

export interface SeriesDef {
  name: string;
  /** Kategorik slot (0-based) — entitetga bog'langan */
  slot: number;
  data: number[];
}

type Fmt = (v: number) => string;

function base(t: ChartTokens): EChartsOption {
  return {
    backgroundColor: 'transparent',
    textStyle: { fontFamily: t.font, color: t.textMuted },
    animationDuration: 300,
    aria: { enabled: true },
    grid: { left: 8, right: 16, top: 40, bottom: 8, containLabel: true },
  };
}

function tooltipBase(t: ChartTokens): EChartsOption['tooltip'] {
  return {
    backgroundColor: t.surface,
    borderColor: t.axis,
    borderWidth: 1,
    textStyle: { color: t.text, fontFamily: t.font, fontSize: 12 },
    extraCssText: 'box-shadow: 0 4px 16px rgba(0,0,0,.12); border-radius: 8px;',
    confine: true,
  };
}

function legend(t: ChartTokens): EChartsOption['legend'] {
  return {
    top: 0,
    left: 0,
    icon: 'roundRect',
    itemWidth: 12,
    itemHeight: 12,
    itemGap: 16,
    textStyle: { color: t.textMuted, fontFamily: t.font },
  };
}

function categoryAxis(t: ChartTokens, dates: string[]): EChartsOption['xAxis'] {
  return {
    type: 'category',
    data: dates.map((d) => formatLocalDate(d, false)),
    axisLine: { lineStyle: { color: t.axis } },
    axisTick: { show: false },
    axisLabel: { color: t.textMuted, hideOverlap: true },
  };
}

function valueAxis(t: ChartTokens, fmt: Fmt): EChartsOption['yAxis'] {
  return {
    type: 'value',
    minInterval: 1,
    splitLine: { lineStyle: { color: t.grid, type: 'solid' } },
    axisLabel: { color: t.textMuted, formatter: (v: number) => fmt(v) },
  };
}

const swatch = (color: string) =>
  `<span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${color};margin-right:6px"></span>`;

interface AxisParam {
  seriesName: string;
  value: number;
  color: string;
  axisValueLabel: string;
  dataIndex: number;
}

/** Kunlar bo'yicha yig'ma ustunlar (masalan, so'rovlar natija bo'yicha) */
export function stackedBarsByDay(opts: {
  dates: string[];
  series: SeriesDef[];
  fmt?: Fmt;
  totalLabel?: string;
}): ChartSpec {
  const fmt = opts.fmt ?? ((v) => formatNumber(v));
  return (t) => {
    const last = opts.series.length - 1;
    return {
      ...base(t),
      legend: legend(t),
      tooltip: {
        ...tooltipBase(t),
        trigger: 'axis',
        axisPointer: {
          type: 'shadow',
          shadowStyle: { color: t.dark ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.04)' },
        },
        formatter: (raw: unknown) => {
          const ps = raw as AxisParam[];
          if (!ps.length) return '';
          const total = ps.reduce((s, p) => s + (p.value || 0), 0);
          const date = formatLocalDate(opts.dates[ps[0]!.dataIndex]);
          const rows = ps
            .filter((p) => p.value)
            .map((p) => `${swatch(p.color)}${p.seriesName}: <b>${fmt(p.value)}</b>`)
            .join('<br/>');
          return `<b>${date}</b><br/>${rows || 'Yo‘q'}<br/>${opts.totalLabel ?? 'Jami'}: <b>${fmt(total)}</b>`;
        },
      },
      xAxis: categoryAxis(t, opts.dates),
      yAxis: valueAxis(t, fmt),
      series: opts.series.map((s, i) => ({
        type: 'bar',
        name: s.name,
        stack: 'total',
        data: s.data,
        barMaxWidth: 28,
        color: t.series[s.slot],
        itemStyle: {
          // 2px fon oralig'i segmentlar orasida; yuqori uch yumaloq
          borderColor: t.surface,
          borderWidth: 1,
          borderRadius: i === last ? [4, 4, 0, 0] : 0,
        },
        emphasis: { focus: 'series' },
      })),
    };
  };
}

/** Bitta qator vaqt bo'yicha (chiziq + yengil maydon). Legend yo'q — sarlavha nomlaydi */
export function lineByDay(opts: {
  dates: string[];
  name: string;
  data: number[];
  fmt?: Fmt;
  slot?: number;
}): ChartSpec {
  const fmt = opts.fmt ?? ((v) => formatNumber(v));
  return (t) => {
    const color = t.series[opts.slot ?? 0]!;
    return {
      ...base(t),
      grid: { left: 8, right: 16, top: 16, bottom: 8, containLabel: true },
      tooltip: {
        ...tooltipBase(t),
        trigger: 'axis',
        axisPointer: { type: 'line', lineStyle: { color: t.axis } },
        formatter: (raw: unknown) => {
          const p = (raw as AxisParam[])[0];
          if (!p) return '';
          return `<b>${formatLocalDate(opts.dates[p.dataIndex])}</b><br/>${swatch(color)}${opts.name}: <b>${fmt(p.value)}</b>`;
        },
      },
      xAxis: {
        ...(categoryAxis(t, opts.dates) as object),
        boundaryGap: false,
      } as EChartsOption['xAxis'],
      yAxis: valueAxis(t, fmt),
      series: [
        {
          type: 'line',
          name: opts.name,
          data: opts.data,
          color,
          lineStyle: { width: 2 },
          showSymbol: false,
          symbolSize: 8,
          smooth: false,
          areaStyle: { opacity: t.dark ? 0.18 : 0.1 },
          emphasis: { itemStyle: { borderColor: t.surface, borderWidth: 2 } },
        },
      ],
    };
  };
}

/** Gavjum soatlar: hafta kuni × soat (ketma-ket bitta tus) */
export function weekHourHeatmap(opts: {
  cells: { weekday: number; hour: number; games: number }[];
  valueName?: string;
}): ChartSpec {
  return (t) => {
    const withData = opts.cells.filter((c) => c.games > 0).map((c) => c.hour);
    const minH = Math.min(6, ...withData);
    const maxH = Math.max(23, ...withData);
    const hours = Array.from({ length: maxH - minH + 1 }, (_, i) => minH + i);
    const max = Math.max(1, ...opts.cells.map((c) => c.games));
    const byKey = new Map(opts.cells.map((c) => [`${c.weekday}:${c.hour}`, c.games]));
    const data: [number, number, number][] = [];
    for (let wd = 1; wd <= 7; wd++) {
      for (const h of hours) data.push([h - minH, wd - 1, byKey.get(`${wd}:${h}`) ?? 0]);
    }
    const name = opts.valueName ?? 'O‘yinlar';
    return {
      ...base(t),
      grid: { left: 8, right: 16, top: 8, bottom: 48, containLabel: true },
      tooltip: {
        ...tooltipBase(t),
        trigger: 'item',
        formatter: (raw: unknown) => {
          const p = raw as { value: [number, number, number] };
          const [x, y, v] = p.value;
          const h = hours[x]!;
          return `<b>${WEEKDAYS[y]}, ${String(h).padStart(2, '0')}:00–${String(h + 1).padStart(2, '0')}:00</b><br/>${name}: <b>${formatNumber(v)}</b>`;
        },
      },
      xAxis: {
        type: 'category',
        data: hours.map((h) => String(h).padStart(2, '0')),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: t.textMuted },
        splitArea: { show: false },
      },
      yAxis: {
        type: 'category',
        data: [...WEEKDAYS_SHORT],
        inverse: true,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: t.textMuted },
      },
      visualMap: {
        type: 'continuous',
        min: 0,
        max,
        calculable: false,
        orient: 'horizontal',
        left: 'center',
        bottom: 0,
        itemHeight: 160,
        itemWidth: 10,
        text: [formatNumber(max), '0'],
        textStyle: { color: t.textMuted },
        inRange: { color: [...t.sequential] },
        outOfRange: { color: t.empty },
      },
      series: [
        {
          type: 'heatmap',
          name,
          data: data.map(([x, y, v]) =>
            v === 0 ? { value: [x, y, v], itemStyle: { color: t.empty } } : [x, y, v],
          ),
          itemStyle: { borderColor: t.surface, borderWidth: 2, borderRadius: 4 },
          emphasis: { itemStyle: { borderColor: t.text, borderWidth: 1 } },
        },
      ],
    };
  };
}

/** Bitta qator gorizontal ustunlar (kategoriyalar tartibsiz bo'lsa — bitta rang) */
export function horizontalBars(opts: {
  labels: string[];
  data: number[];
  name: string;
  fmt?: Fmt;
}): ChartSpec {
  const fmt = opts.fmt ?? ((v) => formatNumber(v));
  return (t) => ({
    ...base(t),
    grid: { left: 8, right: 48, top: 8, bottom: 8, containLabel: true },
    tooltip: {
      ...tooltipBase(t),
      trigger: 'item',
      formatter: (raw: unknown) => {
        const p = raw as { name: string; value: number; color: string };
        return `<b>${p.name}</b><br/>${opts.name}: <b>${fmt(p.value)}</b>`;
      },
    },
    xAxis: { type: 'value', show: false },
    yAxis: {
      type: 'category',
      data: opts.labels,
      inverse: true,
      axisLine: { lineStyle: { color: t.axis } },
      axisTick: { show: false },
      axisLabel: { color: t.text },
    },
    series: [
      {
        type: 'bar',
        name: opts.name,
        data: opts.data,
        color: t.series[0],
        barMaxWidth: 20,
        itemStyle: { borderRadius: [0, 4, 4, 0] },
        label: {
          show: true,
          position: 'right',
          color: t.textMuted,
          formatter: (p: { value: unknown }) => fmt(Number(p.value)),
        },
      },
    ],
  });
}
