'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Heading, Stat, Panel, Tabs, Export } from '@/components/ui';
import { useFeed, useTerminal } from '@/components/Terminal';
import { cityLink, dateLabel, number, money } from '@/lib/api';
export default function Quality() {
  const { data } = useTerminal();
  const [tab, set] = useState('NECC');
  const health = useFeed<{
    last_refresh_failed: boolean;
    last_refresh_attempt: string | null;
    last_refreshed: string;
  }>('/health');
  const rows = data.quality
    .filter((q) => q.category === tab)
    .sort((a, b) => b.days_since_observation - a.days_since_observation);
  return (
    <>
      <Heading title="Data quality" subtitle={'Latest market report · ' + dateLabel(data.latest.date)}>
        <Export rows={rows} name={tab + '-coverage'} />
      </Heading>
      {health.data?.last_refresh_failed && (
        <p className="notice" role="alert">
          The last refresh failed. Showing the previous verified data.
        </p>
      )}
      {health.error && (
        <p className="notice" role="status">
          Unable to check the last refresh.
        </p>
      )}
      <Tabs value={tab} options={['NECC', 'PREVAILING']} onChange={set} />
      <div className="stats">
        <Stat
          label="Reporting on latest date"
          value={rows.filter((r) => r.status === 'Current').length + ' / ' + rows.length}
          detail={dateLabel(data.latest.date)}
        />
        {(['observed', 'estimated', 'missing'] as const).map((k, i) => (
          <Stat
            label={['Observed prices', 'Short-gap estimates', 'Unfilled gaps'][i]}
            key={k}
            value={number(
              rows.reduce((s, r) => s + r[k], 0),
              0,
            )}
            detail="Within reporting periods"
          />
        ))}
      </div>
      <Panel title="Reporting history">
        <p className="note">
          Only gaps of one to three days between two observations can be estimated. No prices are extended
          before the first or after the last quote. Markets without a report for over 30 days are marked
          inactive.{' '}
          {health.data && (
            <>
              Snapshot loaded{' '}
              {new Date(health.data.last_refreshed).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}{' '}
              IST.
            </>
          )}
        </p>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {[
                  'Market',
                  'Status',
                  'Last quote',
                  'Last reported',
                  'Days since',
                  'First reported',
                  'Observed',
                  'Estimated',
                  'Missing',
                ].map((c) => (
                  <th key={c}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((q) => (
                <tr key={q.market}>
                  <td>
                    <Link href={cityLink(q.market, tab)}>{q.market}</Link>
                  </td>
                  <td
                    className={
                      q.status === 'Current' ? 'positive' : q.status === 'Inactive' ? 'muted' : 'gold'
                    }
                  >
                    {q.status}
                  </td>
                  <td>{money(q.last_price, 0)}</td>
                  <td>{q.last_date}</td>
                  <td>{q.days_since_observation}</td>
                  <td>{q.first_date}</td>
                  <td>{q.observed}</td>
                  <td>{q.estimated}</td>
                  <td>{q.missing}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}
