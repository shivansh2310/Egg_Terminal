'use client';
import { useId, type ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight, Download, TriangleAlert } from 'lucide-react';
import { type Value, number } from '@/lib/api';
export function Delta({ value, compact = false }: { value: Value; compact?: boolean }) {
  if (value == null) return <span className="muted">—</span>;
  const Icon = value > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`delta ${value > 0 ? 'positive' : value < 0 ? 'negative' : 'muted'}`}>
      {value !== 0 && (compact ? value > 0 ? '▲' : '▼' : <Icon size={15} />)}
      {number(Math.abs(value))}%
    </span>
  );
}
export function Spark({ values, color = 'var(--green)' }: { values: Value[]; color?: string }) {
  const id = useId().replaceAll(':', '');
  const present = values.filter((v): v is number => v != null);
  if (!present.length) return null;
  const min = Math.min(...present),
    max = Math.max(...present);
  const path = values
    .map((v, i) =>
      v == null
        ? ''
        : `${values[i - 1] == null ? 'M' : 'L'}${(i * 100) / (values.length - 1 || 1)} ${max === min ? 20 : 37 - ((v - min) / (max - min)) * 33}`,
    )
    .join(' ');
  return (
    <svg viewBox="0 0 100 40" className="spark" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor={color} stopOpacity=".24" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {present.length === values.length && <path d={path + ' L100 40 H0 Z'} fill={'url(#' + id + ')'} />}
      <path
        d={path}
        stroke={color}
        fill="none"
        strokeWidth="1.7"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
export function Heading({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children?: ReactNode;
}) {
  return (
    <div className="heading">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {children}
    </div>
  );
}
export function Panel({
  title,
  tools,
  children,
  extra = '',
}: {
  title: string;
  tools?: ReactNode;
  children: ReactNode;
  extra?: string;
}) {
  return (
    <section className={'panel ' + extra}>
      <div className="panel-head">
        <h2>{title}</h2>
        {tools}
      </div>
      {children}
    </section>
  );
}
export function Stat({
  label,
  value,
  detail,
  children,
}: {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="stat">
      <span>{label}</span>
      <strong>{value}</strong>
      <div>{detail}</div>
      {children}
    </div>
  );
}
export function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (v: string) => void;
}) {
  return (
    <label className="field">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}
export function Tabs<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: readonly T[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="tabs">
      {options.map((o) => (
        <button key={o} aria-pressed={value === o} onClick={() => onChange(o)}>
          {o}
        </button>
      ))}
    </div>
  );
}
export function Period({ days, set }: { days: number; set: (n: number) => void }) {
  const periods: Record<string, number> = {
    '1M': 30,
    '3M': 90,
    '6M': 180,
    '1Y': 365,
    '5Y': 1825,
    All: 10000,
  };
  return (
    <Tabs
      options={Object.keys(periods)}
      value={Object.keys(periods).find((k) => periods[k] === days) || '1Y'}
      onChange={(k) => set(periods[k])}
    />
  );
}
export function Loading() {
  return (
    <div className="loading" role="status">
      <span className="sr-only">Loading market data</span>
      <i />
      <i />
      <i />
    </div>
  );
}
export function Failure({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <div className="notice" role="alert">
      <TriangleAlert size={18} />
      {error.message === 'Failed to fetch'
        ? 'Cannot reach the price API. Check the connection or retry.'
        : error.message}
      <button className="btn" onClick={() => retry()}>
        Retry
      </button>
    </div>
  );
}
export function Result<T>({
  query,
  children,
}: {
  query: { error: Error | null; data?: T; refetch: () => void };
  children: (d: T) => ReactNode;
}) {
  if (query.error) return <Failure error={query.error} retry={query.refetch} />;
  return query.data == null ? <Loading /> : <>{children(query.data)}</>;
}
export function Export({ rows, name }: { rows: object[]; name: string }) {
  function download() {
    const columns = Object.keys(rows[0]);
    const csv = [columns, ...rows.map((row) => Object.values(row))]
      .map((row) => row.map((v) => '"' + String(v ?? '').replaceAll('"', '""') + '"').join(','))
      .join('\r\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name + '.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <button className="btn" disabled={!rows.length} onClick={download}>
      <Download size={15} />
      Export CSV
    </button>
  );
}
