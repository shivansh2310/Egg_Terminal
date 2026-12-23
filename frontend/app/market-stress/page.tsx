'use client';
import { useState } from 'react';
import { useFeed, useTerminal } from '@/components/Terminal';
import { Heading, Panel, Result, Stat, Select, Period, Export } from '@/components/ui';
import { Series } from '@/components/Chart';
import { number, startOf, type Stress } from '@/lib/api';
export default function StressPage() {
  const { data } = useTerminal();
  const [days, set] = useState(365),
    [window, change] = useState('90');
  const query = useFeed<{ stress: Stress[] }>('/analytics/stress', {
    window,
    start_date: startOf(data.latest.date, days + 730 + Number(window)),
  });
  return (
    <>
      <Heading
        title="Market stress"
        subtitle="Composite stress percentile relative to a rolling year of market conditions."
      >
        <Period days={days} set={set} />
      </Heading>
      <Select
        label="Risk window (days)"
        value={window}
        onChange={change}
        options={['14', '30', '60', '90']}
      />
      <Result query={query}>
        {({ stress }) => {
          const rows = stress.slice(-days),
            last = rows.at(-1);
          if (last?.score == null) return <p>Insufficient data to estimate stress for this date.</p>;
          return (
            <>
              <div className="stats">
                <Stat label="Stress score" value={number(last.score, 1) + ' / 100'} detail={last.date} />
                <Stat
                  label="Market regime"
                  value={
                    <span className={last.score > 80 ? 'negative' : last.score > 60 ? 'gold' : 'positive'}>
                      {last.regime}
                    </span>
                  }
                  detail="Watch above 60 · Stress above 80"
                />
                <Stat
                  label="Price dispersion"
                  value={number((last.dispersion ?? 0) * 100) + '%'}
                  detail="Across reporting markets"
                />
              </div>
              <Panel title="Stress history" tools={<Export rows={rows} name="market-stress" />}>
                <Series
                  dates={rows.map((r) => r.date)}
                  lines={[{ name: 'Score out of 100', data: rows.map((r) => r.score), area: true }]}
                />
              </Panel>
              <div className="split">
                {(['volatility', 'dispersion', 'decoupling', 'divergence'] as const).map((k) => (
                  <Panel title={k[0].toUpperCase() + k.slice(1)} key={k}>
                    <Series
                      dates={rows.map((r) => r.date)}
                      lines={[{ name: k, data: rows.map((r) => (r[k] == null ? null : r[k] * 100)) }]}
                      percent
                      height={200}
                      zoom={false}
                    />
                  </Panel>
                ))}
              </div>
            </>
          );
        }}
      </Result>
    </>
  );
}
