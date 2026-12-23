'use client';
import { useState } from 'react';
import { useFeed, useTerminal } from '@/components/Terminal';
import { Heading, Panel, Result, Stat, Select, Export } from '@/components/ui';
import { Series } from '@/components/Chart';
import { type Forecast, type Price, money, number, startOf, dateLabel } from '@/lib/api';
const models: Record<string, string> = {
  'Seasonal naive': 'seasonal_naive',
  'Exponential smoothing': 'exponential_smoothing',
  ARIMA: 'arima',
};
export default function Forecasts() {
  const { data } = useTerminal();
  const options = data.snapshot.map((q) => q.market).sort();
  const [city, set] = useState('Namakkal'),
    [model, choose] = useState('Seasonal naive'),
    [horizon, h] = useState('7');
  const market = options.includes(city) ? city : options[0];
  const latest = data.latest.date;
  const forecast = useFeed<Forecast>('/analytics/forecast', {
    market,
    model: models[model],
    horizon,
    start_date: startOf(latest, 1095),
  });
  const history = useFeed<{ data: Price[] }>('/prices', {
    market,
    category: 'NECC',
    exact: true,
    start_date: startOf(latest, 60),
  });
  return (
    <>
      <Heading
        title="Price forecasts"
        subtitle="Daily projections in ₹ per 100 eggs · Training uses past observations only."
      />
      <div className="controls">
        <Select label="Market" value={market} options={options} onChange={set} />
        <Select label="Model" value={model} options={Object.keys(models)} onChange={choose} />
        <Select label="Horizon (days)" value={horizon} options={['7', '14', '30']} onChange={h} />
      </div>
      <Result query={forecast}>
        {({ metrics, forecast: f, folds }) => (
          <>
            <div className="stats">
              <Stat
                label="Final forecast"
                value={money(f.at(-1)?.forecast)}
                detail={dateLabel(f[f.length - 1].date)}
              />
              <Stat label="Mean absolute error" value={money(metrics.MAE)} detail="Backtest MAE" />
              <Stat label="Root mean squared error" value={money(metrics.RMSE)} detail="Backtest RMSE" />
              <Stat label="Percentage error" value={number(metrics.MAPE) + '%'} detail="Backtest MAPE" />
            </div>
            <Panel title={market + ' · ' + horizon + ' days'} tools={<Export rows={f} name="forecast" />}>
              <Result query={history}>
                {({ data: r }) => (
                  <Series
                    dates={[...r, ...f].map((p) => p.date)}
                    lines={[
                      { name: 'History', data: [...r.map((p) => p.price), ...f.map(() => null)] },
                      ...(['forecast', 'upper', 'lower'] as const).map((key, i) => ({
                        name: ['Forecast', 'Upper', 'Lower'][i],
                        data: [
                          ...r.map((p, j) => (!i && j === r.length - 1 ? p.price : null)),
                          ...f.map((p) => p[key]),
                        ],
                        color: i ? '#778da5' : '#38d4a2',
                        dashed: i > 0,
                      })),
                    ]}
                  />
                )}
              </Result>
              <p className="note">
                Backtest errors cover {folds} successive {horizon}-day periods, scored on published prices.
                Models may carry a past quote forward up to three days in training. Interval lines show
                approximate uncertainty from historical errors.
              </p>
            </Panel>
          </>
        )}
      </Result>
    </>
  );
}
