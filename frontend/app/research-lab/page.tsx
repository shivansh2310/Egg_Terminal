'use client';
import { useState } from 'react';
import { Heading, Tabs, Panel, Select, Stat, Result, Export } from '@/components/ui';
import { useFeed, useTerminal } from '@/components/Terminal';
import { usePair } from '@/components/Pair';
import { Series } from '@/components/Chart';
import { number, startOf, type Value, money } from '@/lib/api';

type PCA = {
  observations: number;
  variance_explained: { component: string; explained_variance: number; cumulative_variance: number }[];
  loadings: (Record<string, number> & { market: string })[];
};
type Cointegration = { statistic: number; p_value: number; cointegrated: boolean };
type Break = { date: string; score: number; before: number; after: number };
type Regime = { date: string; volatility: Value; regime: string | null };

export default function Research() {
  const { data } = useTerminal();
  const [tab, choose] = useState('PCA'),
    [years, setYears] = useState('5'),
    [city, setCity] = useState('Namakkal');
  const markets = data.snapshot.map((m) => m.market).sort();
  const market = markets.includes(city) ? city : markets[0];
  const pair = usePair();
  const start_date = startOf(data.latest.date, 365 * Number(years));
  const pca = useFeed<PCA>('/analytics/pca', { start_date }, tab === 'PCA');
  const coin = useFeed<Cointegration>(
    '/analytics/cointegration',
    { start_date, ...pair.params },
    tab === 'Cointegration',
  );
  const breaks = useFeed<{ breaks: Break[] }>(
    '/analytics/structural-breaks',
    { start_date, market },
    tab === 'Structural breaks',
  );
  const regimes = useFeed<{ regimes: Regime[] }>(
    '/analytics/volatility-regimes',
    { start_date, market },
    tab === 'Volatility regimes',
  );
  return (
    <>
      <Heading
        title="Research lab"
        subtitle="Explore shared market movements, long-term relationships and shifts in prices."
      >
        <Select label="History (years)" options={['1', '2', '5', '10']} value={years} onChange={setYears} />
      </Heading>
      <Tabs
        options={['PCA', 'Cointegration', 'Structural breaks', 'Volatility regimes']}
        value={tab}
        onChange={choose}
      />
      {tab === 'PCA' && (
        <Result query={pca}>
          {({ variance_explained: v, loadings, observations }) =>
            !v.length ? (
              <p className="notice">
                PCA needs at least two varying markets with 30 common daily returns. Try a longer period.
              </p>
            ) : (
              <>
                <Panel title="Principal components · variance explained">
                  <p className="note">
                    {loadings.length} markets · {number(observations, 0)} common trading days. PCA requires
                    80% return coverage and excludes dates with missing returns.
                  </p>
                  <Series
                    dates={v.map((r) => r.component)}
                    labels
                    height={250}
                    zoom={false}
                    percent
                    lines={[
                      { name: 'Individual', bar: true, data: v.map((r) => 100 * r.explained_variance) },
                      { name: 'Cumulative', data: v.map((r) => 100 * r.cumulative_variance) },
                    ]}
                  />
                </Panel>
                <Panel title="Market loadings" tools={<Export rows={loadings} name="pca" />}>
                  <div className="scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>Market</th>
                          {v.map((r) => (
                            <th key={r.component}>{r.component}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {loadings.map((l) => (
                          <tr key={l.market}>
                            <td>{l.market}</td>
                            {v.map(({ component: c }) => (
                              <td key={c} className={l[c] > 0 ? 'positive' : 'negative'}>
                                {number(l[c], 4)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Panel>
              </>
            )
          }
        </Result>
      )}
      {tab === 'Cointegration' && (
        <>
          <div className="controls">{pair.controls}</div>
          <Result query={coin}>
            {(c) => (
              <div className="stats">
                <Stat label="Engle–Granger statistic" value={number(c.statistic, 4)} />
                <Stat label="P-value" value={c.p_value < 0.0001 ? '< 0.0001' : number(c.p_value, 4)} />
                <Stat
                  label="Result at 5%"
                  value={c.cointegrated ? 'Cointegrated' : 'Inconclusive'}
                  detail="Uses overlapping price levels"
                />
              </div>
            )}
          </Result>
        </>
      )}
      {tab !== 'PCA' && tab !== 'Cointegration' && (
        <div className="controls">
          <Select label="Market" options={markets} value={market} onChange={setCity} />
        </div>
      )}
      {tab === 'Structural breaks' && (
        <Result query={breaks}>
          {({ breaks: r }) => (
            <Panel
              title="Shifts between 60-day windows"
              tools={<Export name="structural-breaks" rows={r} />}
            >
              {!r.length ? (
                <p className="empty">No level shifts detected.</p>
              ) : (
                <div className="scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Prior mean</th>
                        <th>Recent mean</th>
                        <th>Shift score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...r].reverse().map((b) => (
                        <tr key={b.date}>
                          <td>{b.date}</td>
                          <td>{money(b.before)}</td>
                          <td>{money(b.after)}</td>
                          <td>{number(b.score)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
          )}
        </Result>
      )}
      {tab === 'Volatility regimes' && (
        <Result query={regimes}>
          {({ regimes: r }) => (
            <Panel
              title={'60-day volatility · ' + (r.at(-1)?.regime || 'Unclassified')}
              tools={<Export name="regimes" rows={r} />}
            >
              <Series
                percent
                dates={r.map((p) => p.date)}
                lines={['Low', 'Normal', 'High'].map((name, i) => ({
                  name,
                  bar: true,
                  color: ['#55aaff', '#3ecfae', '#fa7d89'][i],
                  data: r.map((p) =>
                    p.regime === name && p.volatility != null ? p.volatility * 100 : null,
                  ),
                }))}
              />
              <p className="note">
                Regimes are grouped by the lower and upper thirds of observed volatility during the selected
                period.
              </p>
            </Panel>
          )}
        </Result>
      )}
    </>
  );
}
