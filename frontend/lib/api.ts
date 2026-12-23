const URL_ROOT = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000').replace(/\/$/, '');
export type Params = Record<string, string | number | boolean | undefined>;
export type Value = number | null;
export async function get<T>(path: string, params: Params = {}, signal?: AbortSignal): Promise<T> {
  const url = new URL(URL_ROOT + path);
  for (const [k, v] of Object.entries(params)) if (v !== undefined) url.searchParams.set(k, String(v));
  const response = await fetch(url, { signal });
  if (!response.ok) {
    const message = (await response.json().catch(() => ({}))).detail;
    throw new Error(typeof message === 'string' ? message : 'Price service returned ' + response.status);
  }
  return response.json();
}
export type Market = {
  market: string;
  price: number;
  '1D': Value;
  '7D': Value;
  '30D': Value;
  trend: Value[];
};
export type Quality = {
  market: string;
  category: string;
  first_date: string;
  last_date: string;
  last_price: number;
  days_since_observation: number;
  observed: number;
  estimated: number;
  missing: number;
  status: 'Current' | 'Stale' | 'Inactive';
};
export type Meta = { market: string; latitude: number; longitude: number };
export type Point = { date: string; index: Value; price: Value; volatility: Value };
export type Dashboard = {
  latest: Point & { return: Value; coverage: number };
  history: Point[];
  base_date: string;
  snapshot: Market[];
  markets: Meta[];
  quality: Quality[];
  last_refreshed: string;
};
export type Price = {
  date: string;
  market: string;
  category: string;
  price: Value;
  price_raw: Value;
  is_imputed: boolean;
  fill_method: string;
};
export type Forecast = {
  market: string;
  model: string;
  metrics: Record<string, number>;
  folds: number;
  forecast: { date: string; forecast: number; lower: number; upper: number }[];
};
export type Stress = {
  date: string;
  score: Value;
  regime: string | null;
  volatility: Value;
  dispersion: Value;
  decoupling: Value;
  divergence: Value;
};
export type Network = {
  nodes: { id: string }[];
  edges: { source: string; target: string; correlation: number }[];
  centrality: { market: string; degree: number; betweenness: number; eigenvector: number }[];
};
export const number = (v: Value | undefined, digits = 2) =>
  v == null || !Number.isFinite(v)
    ? '—'
    : v.toLocaleString('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const money = (v: Value | undefined, digits = 2) => (v == null ? '—' : '₹' + number(v, digits));
export const dateLabel = (day: string, year = true) =>
  new Date(day + 'T00:00:00Z').toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: year ? 'numeric' : undefined,
    timeZone: 'UTC',
  });
export function startOf(end: string, days: number) {
  return new Date(Date.parse(end) - (days - 1) * 86400000).toISOString().slice(0, 10);
}
export function change(a: Value | undefined, b: Value | undefined): Value {
  return a == null || !b ? null : (a / b - 1) * 100;
}
export const marketName = (name: string) => name.replace(/\s+\(CC\)$/, '');
export const cityLink = (market: string, category = 'NECC') =>
  '/city-explorer?' + new URLSearchParams({ market, category }).toString();
