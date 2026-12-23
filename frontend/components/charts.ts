import * as echarts from 'echarts/core';
import { BarChart, LineChart, HeatmapChart, GraphChart, ScatterChart } from 'echarts/charts';
import {
  GridComponent,
  TooltipComponent,
  DataZoomComponent,
  LegendComponent,
  VisualMapComponent,
  GeoComponent,
  MarkLineComponent,
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
echarts.use([
  BarChart,
  LineChart,
  HeatmapChart,
  GraphChart,
  ScatterChart,
  GridComponent,
  TooltipComponent,
  DataZoomComponent,
  LegendComponent,
  VisualMapComponent,
  GeoComponent,
  MarkLineComponent,
  CanvasRenderer,
]);
export { echarts };
