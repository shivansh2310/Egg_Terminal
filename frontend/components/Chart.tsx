'use client';
import { useEffect, useRef, useState } from 'react';
import type { EChartsOption } from 'echarts';
import type { Value } from '@/lib/api';
import { dateLabel, number } from '@/lib/api';
import { Loading } from './ui';
export const palette = ['#ffbb47', '#54b2ff', '#30d4aa', '#b19bff', '#fb7b87', '#92d8eb'];
export function Chart({
  option,
  height = 350,
  label,
  click,
}: {
  option: EChartsOption;
  height?: number;
  label: string;
  click?: (name: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const node = box.current!;
    let disposed = false;
    let cleanup = () => {};
    import('./charts')
      .then(({ echarts }) => {
        if (disposed) return;
        const chart = echarts.init(node, undefined, { renderer: 'canvas' });
        chart.setOption({
          color: palette,
          animation: false,
          backgroundColor: 'transparent',
          textStyle: { fontFamily: 'Inter Variable, sans-serif', color: '#a2afc2' },
          grid: { top: 22, bottom: 30, left: 12, right: 20, containLabel: true },
          tooltip: {
            trigger: 'axis',
            renderMode: 'richText',
            confine: true,
            backgroundColor: '#192432',
            borderColor: '#344256',
            textStyle: { color: '#fff' },
          },
          ...option,
        });
        if (click) chart.on('click', (e) => click(e.name));
        const observer = new ResizeObserver(() => chart.resize());
        observer.observe(node);
        cleanup = () => {
          observer.disconnect();
          chart.dispose();
        };
        setLoaded(true);
      })
      .catch(() => {
        if (!disposed) setFailed(true);
      });
    return () => {
      disposed = true;
      cleanup();
    };
  }, [option, click]);
  return (
    <div className="chart" style={{ height }}>
      {failed ? <p>Could not load this chart. Reload to try again.</p> : !loaded && <Loading />}
      <div ref={box} role="img" aria-label={label} style={{ height: '100%', width: '100%' }} />
    </div>
  );
}
export type Line = {
  name: string;
  data: Value[];
  color?: string;
  area?: boolean;
  dashed?: boolean;
  bar?: boolean;
};
export function Series({
  dates,
  lines,
  height = 350,
  zoom = true,
  labels = false,
  percent = false,
}: {
  dates: string[];
  lines: Line[];
  height?: number;
  zoom?: boolean;
  labels?: boolean;
  percent?: boolean;
}) {
  if (!dates.length || !lines.some((l) => l.data.some((x) => x != null)))
    return <p className="empty">No observations in this period.</p>;
  return (
    <Chart
      height={height}
      label={lines.map((l) => l.name).join(', ')}
      option={{
        grid: {
          top: lines.length > 1 ? 44 : 16,
          left: 10,
          right: 22,
          bottom: zoom ? 42 : 10,
          containLabel: true,
        },
        legend: {
          show: lines.length > 1,
          top: 0,
          left: 12,
          textStyle: { color: '#aab7c8' },
          type: 'scroll',
        },
        xAxis: {
          type: 'category',
          data: dates,
          boundaryGap: labels,
          axisTick: { show: false },
          axisLine: { show: false },
          axisLabel: {
            hideOverlap: true,
            margin: 14,
            color: '#8c99ad',
            formatter: (v: string) => (labels ? v : dateLabel(v, dates.length > 365)),
          },
        },
        yAxis: {
          type: 'value',
          scale: true,
          splitNumber: 5,
          axisLabel: { color: '#8c99ad', formatter: (v: number) => v + (percent ? '%' : '') },
          splitLine: { lineStyle: { color: '#26313f', type: 'dashed' } },
        },
        dataZoom: zoom
          ? [
              { type: 'inside', zoomOnMouseWheel: 'ctrl' },
              {
                type: 'slider',
                height: 16,
                bottom: 6,
                borderColor: 'transparent',
                backgroundColor: '#17222f',
                fillerColor: '#ffbb4722',
                showDetail: false,
                handleStyle: { color: '#ffbb47' },
                brushSelect: false,
              },
            ]
          : [],
        series: lines.map((l, i) => {
          const color = l.color || palette[i % palette.length];
          return {
            name: l.name,
            data: l.data,
            type: l.bar ? ('bar' as const) : ('line' as const),
            showSymbol: false,
            connectNulls: false,
            sampling: 'lttb' as const,
            itemStyle: { color },
            lineStyle: { color, width: 2, type: l.dashed ? ('dashed' as const) : ('solid' as const) },
            tooltip: {
              valueFormatter: (v: unknown) => (v == null ? '—' : number(Number(v)) + (percent ? '%' : '')),
            },
            areaStyle: l.area
              ? {
                  color: {
                    type: 'linear' as const,
                    x: 0,
                    x2: 0,
                    y: 0,
                    y2: 1,
                    colorStops: [
                      { offset: 0, color: color + '60' },
                      { offset: 1, color: color + '02' },
                    ],
                  },
                }
              : undefined,
          };
        }),
      }}
    />
  );
}
