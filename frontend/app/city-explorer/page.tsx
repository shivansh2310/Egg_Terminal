'use client';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { dateLabel, money, number, cityLink, startOf, type Price } from '@/lib/api';
import { useFeed, useTerminal } from '@/components/Terminal';
import { Heading, Panel, Select, Result, Stat, Period, Export } from '@/components/ui';
import { Series } from '@/components/Chart';

export default function Explorer() {
  const { data, filled } = useTerminal();
  const query = useSearchParams(),
    router = useRouter();
  const category = query.get('category') === 'PREVAILING' ? 'PREVAILING' : 'NECC';
  const available = data.quality.filter((q) => q.category === category);
  const market = available.find((q) => q.market === query.get('market')) || available[0];
  const [days, setDays] = useState(365);
  const prices = useFeed<{ data: Price[] }>('/prices', {
    category,
    market: market.market,
    exact: true,
    start_date: startOf(market.last_date, days),
    end_date: market.last_date,
    limit: 10000,
  });
  return (
    <>
      <Heading
        title="City explorer"
        subtitle="Explore published quotes and seasonal patterns · ₹ per 100 eggs"
      >
        <Export name={market.market + '-' + category} rows={prices.data?.data || []} />
      </Heading>
      <div className="controls">
        <Select
          label="Category"
          options={['NECC', 'PREVAILING']}
          value={category}
          onChange={(c) => router.replace(cityLink('', c))}
        />
        <Select
          label="Market"
          options={available.map((q) => q.market)}
          value={market.market}
          onChange={(m) => router.replace(cityLink(m, category))}
        />
      </div>
      {market.status !== 'Current' && (
        <div className="notice">
          {market.status} market · Last reported {dateLabel(market.last_date)}. History ends on the last
          observed date.
        </div>
      )}
      <Result query={prices}>
        {({ data: rows }) => {
          const present = rows.filter((r) => r.price != null);
          const estimated = present.filter((r) => r.is_imputed);
          const average = (a: Price[]) =>
            a.length ? a.reduce((s, p) => s + (p.price || 0), 0) / a.length : null;
          const months = Array.from({ length: 12 }, (_, i) =>
            new Date(2020, i, 1).toLocaleString('en', { month: 'short' }),
          );
          return (
            <>
              <div className="stats">
                <Stat
                  label="Last reported"
                  value={money(market.last_price)}
                  detail={dateLabel(market.last_date)}
                />
                <Stat label="Average" value={money(average(present))} detail="Selected period" />
                <Stat
                  label="Observed"
                  value={number(present.length - estimated.length, 0)}
                  detail={rows.length + ' calendar days'}
                />
                <Stat
                  label="Estimates included"
                  value={estimated.length}
                  detail={rows.length - present.length + ' missing days'}
                />
              </div>
              <Panel title={market.market + ' · ' + category} tools={<Period days={days} set={setDays} />}>
                <Series
                  dates={rows.map((r) => r.date)}
                  lines={[{ name: 'Price', data: rows.map((r) => r.price), area: true }]}
                />
                <p className="note">
                  {filled
                    ? 'Includes linear estimates only inside gaps up to three days. Download the CSV to inspect each fill method.'
                    : 'Showing observed prices. Missing quotes appear as gaps.'}
                </p>
              </Panel>
              <Panel title="Average by month">
                <Series
                  dates={months}
                  labels
                  zoom={false}
                  height={250}
                  lines={[
                    {
                      name: 'Monthly mean',
                      bar: true,
                      data: months.map((_, i) =>
                        average(present.filter((p) => Number(p.date.slice(5, 7)) === i + 1)),
                      ),
                    },
                  ]}
                />
              </Panel>
            </>
          );
        }}
      </Result>
    </>
  );
}
