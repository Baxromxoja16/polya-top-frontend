/**
 * ECharts — faqat ishlatiladigan qismlar (tree-shaking). Lazy yuklanadi: grafik birinchi marta
 * ko'rinayotganda alohida chunk sifatida keladi, login va boshqa sahifalar og'irlashmaydi.
 */
import { BarChart, HeatmapChart, LineChart } from 'echarts/charts';
import {
  AriaComponent,
  GridComponent,
  LegendComponent,
  TooltipComponent,
  VisualMapComponent,
} from 'echarts/components';
import * as echarts from 'echarts/core';
import { SVGRenderer } from 'echarts/renderers';

echarts.use([
  BarChart,
  LineChart,
  HeatmapChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  VisualMapComponent,
  AriaComponent,
  SVGRenderer,
]);

export default echarts;
