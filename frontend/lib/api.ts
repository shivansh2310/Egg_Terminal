const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

async function fetchJSON<T>(path: string, params?: Record<string, string | number | boolean | undefined>): Promise<T> {
  const url = new URL(`${API_URL}${path}`);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) url.searchParams.set(key, String(value));
    });
  }
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`API error: ${res.status} ${res.statusText}`);
  return res.json();
}

export interface PriceRecord {
  date: string;
  market: string;
  category: string;
  price: number;
}

export interface MarketSnapshot {
  market: string;
  price: number;
  '1D': number;
  '7D': number;
  '30D': number;
}

export interface IndexRecord {
  date: string;
  price: number;
  index: number;
  return: number;
  volatility: number;
}

export interface MarketMeta {
  market: string;
  latitude: number;
  longitude: number;
  population_weight: number;
}

export interface ForecastRecord {
  date: string;
  forecast: number;
  lower: number;
  upper: number;
}

export interface StressRecord {
  date: string;
  score: number;
  regime: string;
  volatility: number;
  dispersion: number;
  decoupling: number;
  divergence: number;
}

export const api = {
  health: () => fetchJSON<{ status: string; rows: number; min_date: string; max_date: string; last_refreshed: string; next_refresh: string }>('/health'),
  
  dateRange: () => fetchJSON<{ min_date: string; max_date: string }>('/prices/date-range'),
  
  markets: () => fetchJSON<{ markets: string[] }>('/prices/markets'),
  
  prices: (params?: { start_date?: string; end_date?: string; market?: string; category?: string; use_filled?: boolean; limit?: number; offset?: number }) =>
    fetchJSON<{ total: number; limit: number; offset: number; data: PriceRecord[] }>('/prices', params),
  
  metadata: () => fetchJSON<{ markets: MarketMeta[] }>('/analytics/metadata'),
  
  index: (params?: { start_date?: string; end_date?: string; weighted?: boolean }) =>
    fetchJSON<{ index: IndexRecord[]; latest: IndexRecord | null }>('/analytics/index', params),
  
  snapshot: (params?: { start_date?: string; end_date?: string }) =>
    fetchJSON<{ snapshot: MarketSnapshot[] }>('/analytics/snapshot', params),
  
  correlation: (params?: { start_date?: string; end_date?: string }) =>
    fetchJSON<{ markets: string[]; matrix: number[][] }>('/analytics/correlation', params),
  
  rollingCorrelation: (params: { market_a: string; market_b: string; window?: number; start_date?: string; end_date?: string }) =>
    fetchJSON<{ rolling_correlation: { date: string; correlation: number }[] }>('/analytics/rolling-correlation', params),
  
  volatility: (params?: { window?: number; start_date?: string; end_date?: string }) =>
    fetchJSON<{ volatility_ranking: { market: string; volatility: number; rank: number }[] }>('/analytics/volatility', params),
  
  rollingVolatility: (params?: { window?: number; start_date?: string; end_date?: string }) =>
    fetchJSON<{ rolling_volatility: Record<string, unknown>[] }>('/analytics/rolling-volatility', params),
  
  spread: (params: { market_a: string; market_b: string; z_window?: number; start_date?: string; end_date?: string }) =>
    fetchJSON<{ spread: Record<string, unknown>[] }>('/analytics/spread', params),
  
  forecast: (params: { market: string; horizon?: number; model?: string; start_date?: string; end_date?: string }) =>
    fetchJSON<{ market: string; model: string; metrics: Record<string, number>; forecast: ForecastRecord[] }>('/analytics/forecast', params),
  
  network: (params?: { kind?: string; threshold?: number; lag?: number; start_date?: string; end_date?: string }) =>
    fetchJSON<{ nodes: Record<string, unknown>[]; edges: Record<string, unknown>[]; centrality: Record<string, unknown>[] }>('/analytics/network', params),
  
  stress: (params?: { window?: number; start_date?: string; end_date?: string }) =>
    fetchJSON<{ stress: StressRecord[] }>('/analytics/stress', params),
  
  pca: (params?: { start_date?: string; end_date?: string }) =>
    fetchJSON<{ variance_explained: Record<string, unknown>[]; loadings: Record<string, unknown>[] }>('/analytics/pca', params),
  
  cointegration: (params: { market_a: string; market_b: string; start_date?: string; end_date?: string }) =>
    fetchJSON<{ statistic: number; p_value: number; cointegrated: boolean }>('/analytics/cointegration', params),
  
  structuralBreaks: (params: { market: string; window?: number; threshold?: number; start_date?: string; end_date?: string }) =>
    fetchJSON<{ market: string; breaks: Record<string, unknown>[] }>('/analytics/structural-breaks', params),
  
  volatilityRegimes: (params: { market: string; window?: number; start_date?: string; end_date?: string }) =>
    fetchJSON<{ market: string; regimes: Record<string, unknown>[] }>('/analytics/volatility-regimes', params),
};
