'use client';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowUpDown, Star, Search, ChevronRight } from 'lucide-react';
import { useTerminal } from './Terminal';
import { Panel, Delta, Spark, Tabs } from './ui';
import { cityLink, marketName, money, type Market } from '@/lib/api';
type Sort = 'market' | 'price' | '1D' | '7D' | '30D';
export function Markets({ saved = false }: { saved?: boolean }) {
  const { data, favorites, toggle } = useTerminal();
  const [sort, setSort] = useState<Sort>('price');
  const [reverse, setReverse] = useState(true);
  const [filter, setFilter] = useState('');
  const [tab, setTab] = useState(saved ? 'Watchlist' : 'All markets');
  const rows = data.snapshot.filter(
    (m) =>
      (tab === 'All markets' || favorites.includes(m.market)) &&
      m.market.toLowerCase().includes(filter.toLowerCase()),
  );
  rows.sort((a, b) => {
    if (a[sort] == null || b[sort] == null) return Number(a[sort] == null) - Number(b[sort] == null);
    return (
      (reverse ? -1 : 1) *
      (sort === 'market' ? a.market.localeCompare(b.market) : Number(a[sort]) - Number(b[sort]))
    );
  });
  const order = (s: Sort) => {
    setReverse(sort === s ? !reverse : s !== 'market');
    setSort(s);
  };
  return (
    <Panel
      title={saved ? 'Saved markets' : 'City prices'}
      tools={
        <div className="row">
          {!saved && <Tabs options={['All markets', 'Watchlist']} value={tab} onChange={setTab} />}
          <label className="filter">
            <Search size={14} />
            <input
              type="search"
              aria-label="Filter cities"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter cities"
            />
          </label>
        </div>
      }
    >
      {rows.length ? (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {(['market', 'price', '1D', '7D', '30D'] as const).map((k) => (
                  <th key={k} aria-sort={sort === k ? (reverse ? 'descending' : 'ascending') : 'none'}>
                    <button onClick={() => order(k)}>
                      {k === 'market' ? 'Market' : k === 'price' ? 'Price / 100' : k}{' '}
                      <ArrowUpDown size={12} />
                    </button>
                  </th>
                ))}
                <th>30-day trend</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => (
                <tr key={m.market}>
                  <td>
                    <button
                      className="star"
                      aria-label={'Watch ' + m.market}
                      aria-pressed={favorites.includes(m.market)}
                      onClick={() => toggle(m.market)}
                    >
                      <Star size={15} fill={favorites.includes(m.market) ? 'currentColor' : 'none'} />
                    </button>
                    <Link href={cityLink(m.market)}>{m.market}</Link>
                  </td>
                  <td>{money(m.price)}</td>
                  {(['1D', '7D', '30D'] as const).map((k) => (
                    <td key={k}>
                      <Delta value={m[k]} />
                    </td>
                  ))}
                  <td>
                    <Spark values={m.trend} color={(m['30D'] ?? 0) < 0 ? 'var(--red)' : 'var(--green)'} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="empty">
          {filter ? (
            'No matching cities.'
          ) : (
            <>
              Star a city in{' '}
              <Link className="gold" href="/dashboard">
                City prices
              </Link>{' '}
              to track it here.
            </>
          )}
        </p>
      )}
    </Panel>
  );
}
export function Movers() {
  const { data } = useTerminal();
  const [period, set] = useState<'1D' | '7D' | '30D'>('1D');
  const sorted = data.snapshot
    .filter((m) => m[period] != null && m[period] !== 0)
    .sort((a, b) => Math.abs(b[period]!) - Math.abs(a[period]!));
  return (
    <Panel
      title="Market movers"
      extra="movers"
      tools={<Tabs options={['1D', '7D', '30D'] as const} value={period} onChange={set} />}
    >
      <div className="move-list">
        {sorted.slice(0, 6).map((m: Market) => (
          <Link key={m.market} href={cityLink(m.market)}>
            <span>{marketName(m.market)}</span>
            <strong>{money(m.price, 0)}</strong>
            <Delta value={m[period]} />
            <ChevronRight size={14} />
          </Link>
        ))}
        {!sorted.length && <p className="empty">No price changes for this period.</p>}
      </div>
      <Link className="map-link" href="/map">
        Explore market map <ChevronRight size={15} />
      </Link>
    </Panel>
  );
}
