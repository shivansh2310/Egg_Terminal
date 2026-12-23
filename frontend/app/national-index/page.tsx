'use client';
import { useState } from 'react';
import { useFeed, useTerminal } from '@/components/Terminal';
import { Series } from '@/components/Chart';
import { dateLabel, startOf, type Point } from '@/lib/api';
import { Heading, Panel, Period, Result, Export } from '@/components/ui';

export default function National() {
  const { data } = useTerminal();
  const [days, set] = useState(365);
  const start_date = startOf(data.latest.date, days);
  const equal = useFeed<{ index: Point[] }>('/analytics/index', { start_date });
  const weighted = useFeed<{ index: Point[] }>('/analytics/index', { start_date, weighted: true });
  return (
    <>
      <Heading
        title="National Egg Index"
        subtitle={
          'Base 100 on ' +
          dateLabel(data.base_date) +
          ' · Daily changes compare markets reporting on both days.'
        }
      >
        <Period days={days} set={set} />
      </Heading>
      <Result query={equal}>
        {(a) => (
          <Result query={weighted}>
            {(b) => {
              const dates = a.index.map((i) => i.date);
              const lines = [a, b].map((r, i) => ({
                name: i ? 'Population proxy' : 'Equal weight',
                data: r.index.map((p) => p.index),
              }));
              const drawdown = lines.map((l) => {
                let peak = 0;
                return {
                  ...l,
                  data: l.data.map((v) => {
                    if (!v) return null;
                    peak = Math.max(peak, v);
                    return (v / peak - 1) * 100;
                  }),
                };
              });
              return (
                <>
                  <Panel
                    title="Benchmark comparison"
                    tools={
                      <Export
                        name="national-index"
                        rows={a.index.map((p, i) => ({ ...p, population_index: b.index[i]?.index }))}
                      />
                    }
                  >
                    <Series dates={dates} lines={lines} />
                    <p className="note">
                      Population weights are indicative estimates. Each series keeps its original base when
                      the visible period changes.
                    </p>
                  </Panel>
                  <Panel title="Drawdown from period peak">
                    <Series dates={dates} lines={drawdown} percent height={270} />
                  </Panel>
                </>
              );
            }}
          </Result>
        )}
      </Result>
    </>
  );
}
