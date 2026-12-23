'use client';
import { useState } from 'react';
import { useFeed, useTerminal } from '@/components/Terminal';
import { Heading, Panel, Period, Export, Delta, Spark, Stat, Loading, Failure } from '@/components/ui';
import { Movers, Markets } from '@/components/Markets';
import { Series } from '@/components/Chart';
import { change, money, marketName, number, type Point, startOf, dateLabel } from '@/lib/api';

export default function Dashboard() {
  const { data } = useTerminal();
  const { latest, snapshot, history } = data;
  const [days, set] = useState(365);
  const extra = useFeed<{ index: Point[] }>(
    '/analytics/index',
    { start_date: startOf(latest.date, days) },
    days > 365,
  );
  const points = days <= 365 ? history.slice(-days) : extra.data?.index || [];
  const sorted = [...snapshot].sort((a, b) => a.price - b.price);
  const lo = sorted[0],
    hi = sorted[sorted.length - 1];
  const periodChange = change(latest.index, points[0]?.index);
  return (
    <>
      <Heading
        title="Market overview"
        subtitle={`NECC suggested prices across ${latest.coverage} markets · ₹ per 100 eggs`}
      >
        <Export
          name={'necc-' + latest.date}
          rows={snapshot.map((m) => ({
            date: latest.date,
            market: m.market,
            price: m.price,
            '1D': m['1D'],
            '7D': m['7D'],
            '30D': m['30D'],
          }))}
        />
      </Heading>
      <div className="stats">
        <Stat
          label="Average price"
          value={money(latest.price)}
          detail={
            <>
              <Delta value={change(latest.price, history.at(-2)?.price)} /> vs yesterday
            </>
          }
        >
          <Spark values={history.slice(-31).map((p) => p.price)} color="var(--gold)" />
        </Stat>
        {hi &&
          lo &&
          [hi, lo].map((m, i) => (
            <Stat
              key={i}
              label={i ? 'Lowest price' : 'Highest price'}
              value={money(m.price, 0)}
              detail={
                <>
                  {marketName(m.market)} <Delta value={m['1D']} />
                </>
              }
            >
              <Spark values={m.trend} color={i ? '#66b5fc' : 'var(--green)'} />
            </Stat>
          ))}
        <Stat
          label="30-day volatility"
          value={latest.volatility == null ? '—' : number(latest.volatility * 100, 1) + '%'}
          detail="Annualized"
        >
          <Spark values={history.slice(-31).map((p) => p.volatility)} color="#b097f5" />
        </Stat>
      </div>
      <div className="overview">
        <Panel title="National Egg Index" tools={<Period days={days} set={set} />} extra="benchmark">
          <div className="quote">
            <strong>{number(latest.index)}</strong>
            <Delta value={periodChange} />
            {points.length > 0 && <small>since {dateLabel(points[0].date)}</small>}
          </div>
          {days > 365 && extra.error ? (
            <Failure error={extra.error} retry={extra.refetch} />
          ) : !points.length ? (
            <Loading />
          ) : (
            <Series
              dates={points.map((p) => p.date)}
              lines={[{ name: 'National index', data: points.map((p) => p.index), area: true }]}
              height={256}
              zoom={false}
            />
          )}
        </Panel>
        <Movers />
      </div>
      <Markets />
    </>
  );
}
