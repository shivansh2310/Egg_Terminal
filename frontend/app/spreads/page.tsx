'use client';
import { useState } from 'react';
import { useFeed, useTerminal } from '@/components/Terminal';
import { usePair } from '@/components/Pair';
import { Heading, Panel, Period, Result, Select, Export } from '@/components/ui';
import { Series } from '@/components/Chart';
import { money, number, startOf, type Value } from '@/lib/api';
export default function Spreads() {
  const { data } = useTerminal();
  const pair = usePair();
  const [days, set] = useState(365);
  const [window, change] = useState('30');
  const query = useFeed<{ spread: { date: string; spread: Value; z_score: Value }[] }>(
    '/analytics/spread',
    { ...pair.params, z_window: window, start_date: startOf(data.latest.date, days + Number(window)) },
  );
  return (
    <>
      <Heading title="Market spreads" subtitle="Difference between two markets · ₹ per 100 eggs">
        <Period days={days} set={set} />
      </Heading>
      <div className="controls">
        {pair.controls}
        <Select
          label="Z-score window (days)"
          options={['15', '30', '60', '90']}
          value={window}
          onChange={change}
        />
      </div>
      <Result query={query}>
        {({ spread }) => {
          const rows = spread.slice(-days),
            dates = rows.map((p) => p.date),
            latest = rows.at(-1);
          return (
            <>
              <Panel
                title={pair.a + ' − ' + pair.b + ' · ' + money(latest?.spread)}
                tools={<Export name="spread" rows={rows} />}
              >
                <Series
                  dates={dates}
                  lines={[{ name: 'Spread', data: rows.map((r) => r.spread), area: true }]}
                  height={290}
                />
              </Panel>
              <Panel title={'Rolling z-score · ' + number(latest?.z_score)}>
                <Series
                  dates={dates}
                  lines={[{ name: 'Z-score', color: '#57b5ff', data: rows.map((p) => p.z_score) }]}
                  height={250}
                />
              </Panel>
            </>
          );
        }}
      </Result>
    </>
  );
}
