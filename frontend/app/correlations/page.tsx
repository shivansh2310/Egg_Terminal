'use client';
import { useState } from 'react';
import { useFeed, useTerminal } from '@/components/Terminal';
import { usePair } from '@/components/Pair';
import { Heading, Panel, Result, Select, Period } from '@/components/ui';
import { Series, Chart } from '@/components/Chart';
import { startOf, type Value } from '@/lib/api';
export default function Correlations() {
  const { data } = useTerminal();
  const [days, set] = useState(365),
    [window, change] = useState('30');
  const pair = usePair();
  const start_date = startOf(data.latest.date, days);
  const matrix = useFeed<{ markets: string[]; matrix: Value[][] }>('/analytics/correlation', {
    start_date: startOf(data.latest.date, days + 1),
  });
  const rolling = useFeed<{ rolling_correlation: { date: string; correlation: Value }[] }>(
    '/analytics/rolling-correlation',
    { ...pair.params, start_date: startOf(data.latest.date, days + Number(window)), window },
  );
  return (
    <>
      <Heading
        title="Correlations"
        subtitle="Pearson correlations between daily market returns · Red indicates negative correlation."
      >
        <Period days={days} set={set} />
      </Heading>
      <Panel title="Rolling correlation">
        <div className="controls note">
          {pair.controls}
          <Select
            label="Window (days)"
            value={window}
            options={['14', '30', '60', '90']}
            onChange={change}
          />
        </div>
        <Result query={rolling}>
          {({ rolling_correlation: rows }) => (
            <Series
              height={245}
              dates={rows.slice(-days).map((r) => r.date)}
              lines={[{ name: 'Correlation', data: rows.slice(-days).map((r) => r.correlation) }]}
            />
          )}
        </Result>
      </Panel>
      <Panel title="Market matrix">
        <Result query={matrix}>
          {({ markets, matrix }) => (
            <div className="scroll">
              <div style={{ minWidth: 720 }}>
                <Chart
                  label="Return correlation matrix"
                  height={660}
                  option={{
                    grid: { left: 122, bottom: 128, top: 14, right: 40, containLabel: false },
                    xAxis: {
                      type: 'category',
                      data: markets,
                      axisLabel: { rotate: 55, interval: 0, fontSize: 10 },
                    },
                    yAxis: {
                      type: 'category',
                      data: markets,
                      inverse: true,
                      axisLabel: { interval: 0, fontSize: 10 },
                    },
                    tooltip: {
                      trigger: 'item',
                      formatter: (item) => {
                        const [x, y, v] = ('value' in item ? item.value : []) as number[];
                        return markets[x] + ' × ' + markets[y] + ' · ' + v;
                      },
                    },
                    visualMap: {
                      min: -1,
                      max: 1,
                      show: false,
                      inRange: { color: ['#f06a80', '#242f40', '#25cda1'] },
                    },
                    series: [
                      {
                        type: 'heatmap',
                        data: matrix.flatMap((row, i) =>
                          row.flatMap((v, j) => (v == null ? [] : [[j, i, +v.toFixed(3)]])),
                        ),
                      },
                    ],
                  }}
                />
              </div>
            </div>
          )}
        </Result>
        <p className="note">
          Requires 30 overlapping returns. Cells with insufficient variation or coverage are blank. Period
          starts {start_date}.
        </p>
      </Panel>
    </>
  );
}
