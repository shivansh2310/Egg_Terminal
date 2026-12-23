'use client';
import { useState } from 'react';
import { useFeed, useTerminal } from '@/components/Terminal';
import { usePair } from '@/components/Pair';
import { Heading, Panel, Result, Select } from '@/components/ui';
import { Series, Chart } from '@/components/Chart';
import { startOf, type Value } from '@/lib/api';
export default function Volatility() {
  const { data } = useTerminal();
  const [window, set] = useState('30');
  const pair = usePair();
  const ranking = useFeed<{ volatility_ranking: { market: string; volatility: number }[] }>(
    '/analytics/volatility',
    { window: 90, start_date: startOf(data.latest.date, 90) },
  );
  const series = useFeed<{ rolling_volatility: { date: string; market: string; volatility: Value }[] }>(
    '/analytics/rolling-volatility',
    {
      window,
      start_date: startOf(data.latest.date, 366 + Number(window)),
      market_a: pair.a,
      market_b: pair.b,
    },
  );
  return (
    <>
      <Heading title="Volatility" subtitle="Annualized standard deviation of daily returns · 365 days" />
      <div className="controls">
        {pair.controls}
        <Select
          label="Rolling days"
          options={['7', '14', '30', '60', '90']}
          value={window}
          onChange={set}
        />
      </div>
      <Panel title="Rolling volatility">
        <Result query={series}>
          {({ rolling_volatility: rows }) => {
            const dates = Array.from(new Set(rows.map((r) => r.date)))
              .sort()
              .slice(-365);
            const lines = [pair.a, pair.b].map((name) => {
              const byDay = new Map(
                rows.filter((r) => r.market === name).map((r) => [r.date, r.volatility]),
              );
              return {
                name,
                data: dates.map((date) => {
                  const v = byDay.get(date);
                  return v == null ? null : v * 100;
                }),
              };
            });
            return <Series lines={lines} dates={dates} percent />;
          }}
        </Result>
      </Panel>
      <Panel title="90-day ranking">
        <Result query={ranking}>
          {({ volatility_ranking: r }) => (
            <Chart
              label="90-day volatility ranking"
              height={Math.max(240, r.length * 27)}
              option={{
                grid: { top: 10, left: 12, right: 60, bottom: 30, containLabel: true },
                xAxis: {
                  type: 'value',
                  axisLabel: { formatter: '{value}%' },
                  splitLine: { lineStyle: { color: '#26313f' } },
                },
                yAxis: { type: 'category', data: r.map((x) => x.market), inverse: true },
                series: [
                  {
                    type: 'bar',
                    data: r.map((x) => +(100 * x.volatility).toFixed(1)),
                    barWidth: 12,
                    label: { show: true, position: 'right', formatter: '{c}%', color: '#ccd6e0' },
                  },
                ],
              }}
            />
          )}
        </Result>
      </Panel>
    </>
  );
}
