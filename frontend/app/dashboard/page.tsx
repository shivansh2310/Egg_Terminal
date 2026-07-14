'use client';
import { useEffect, useState } from 'react';
import { api, IndexRecord, MarketSnapshot } from '@/lib/api';
import dynamic from 'next/dynamic';

const Plot = dynamic(() => import('react-plotly.js'), { ssr: false });

export default function Dashboard() {
  const [indexData, setIndexData] = useState<IndexRecord[]>([]);
  const [snapshot, setSnapshot] = useState<MarketSnapshot[]>([]);
  const [latest, setLatest] = useState<IndexRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const [idxRes, snapRes] = await Promise.all([api.index(), api.snapshot()]);
        setIndexData(idxRes.index);
        setLatest(idxRes.latest);
        setSnapshot(snapRes.snapshot);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load data');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) return <div className="text-center py-12">Loading market data...</div>;
  if (error) return <div className="text-red-400 py-12">Error: {error}</div>;

  const high = snapshot.reduce((a, b) => (a.price > b.price ? a : b), snapshot[0]);
  const low = snapshot.reduce((a, b) => (a.price < b.price ? a : b), snapshot[0]);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-2">Indian Egg Market Terminal</h1>
      <p className="text-sm text-gray-400 mb-6">NECC market intelligence &middot; Equal-weighted national benchmark</p>

      <div className="grid grid-cols-5 gap-4 mb-6">
        <div className="metric-card">
          <div className="text-xs text-gray-400">National Index</div>
          <div className="text-xl font-bold">{latest?.index.toFixed(2) ?? '—'}</div>
          <div className={`text-sm ${latest && latest.return >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {latest ? `${(latest.return * 100).toFixed(2)}%` : '—'}
          </div>
        </div>
        <div className="metric-card">
          <div className="text-xs text-gray-400">Average Price</div>
          <div className="text-xl font-bold">₹{latest?.price.toFixed(2) ?? '—'}</div>
        </div>
        <div className="metric-card">
          <div className="text-xs text-gray-400">Highest Market</div>
          <div className="text-xl font-bold">{high?.market ?? '—'}</div>
          <div className="text-sm">₹{high?.price.toFixed(2) ?? '—'}</div>
        </div>
        <div className="metric-card">
          <div className="text-xs text-gray-400">Lowest Market</div>
          <div className="text-xl font-bold">{low?.market ?? '—'}</div>
          <div className="text-sm">₹{low?.price.toFixed(2) ?? '—'}</div>
        </div>
        <div className="metric-card">
          <div className="text-xs text-gray-400">30D Volatility</div>
          <div className="text-xl font-bold">{latest?.volatility ? `${(latest.volatility * 100).toFixed(1)}%` : '—'}</div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 chart-container">
          <h2 className="text-lg font-semibold mb-3">National Egg Index</h2>
          {indexData.length > 0 && (
            <Plot
              data={[{
                x: indexData.map(d => d.date),
                y: indexData.map(d => d.index),
                type: 'scatter',
                mode: 'lines',
                fill: 'tozeroy',
                fillcolor: 'rgba(245,182,66,0.15)',
                line: { color: '#f5b642' },
              }]}
              layout={{
                paper_bgcolor: '#101f2b',
                plot_bgcolor: '#101f2b',
                font: { color: '#e8edf2' },
                xaxis: { gridcolor: '#243746', title: null },
                yaxis: { gridcolor: '#243746', title: 'Index (base 100)' },
                margin: { l: 50, r: 20, t: 10, b: 40 },
                height: 350,
              }}
              config={{ displayModeBar: false }}
              useResizeHandler
              style={{ width: '100%' }}
            />
          )}
        </div>
        <div className="chart-container">
          <h2 className="text-lg font-semibold mb-3">Market Movers</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-400 border-b border-[#243746]">
                <th className="text-left py-1">Market</th>
                <th className="text-right py-1">Price</th>
                <th className="text-right py-1">1D</th>
              </tr>
            </thead>
            <tbody>
              {snapshot.slice(0, 8).map((s) => (
                <tr key={s.market} className="border-b border-[#243746]/50">
                  <td className="py-1">{s.market}</td>
                  <td className="text-right">₹{s.price.toFixed(2)}</td>
                  <td className={`text-right ${s['1D'] >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {s['1D'].toFixed(2)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="chart-container mt-6">
        <h2 className="text-lg font-semibold mb-3">Latest City Prices</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-gray-400 border-b border-[#243746]">
              <th className="text-left py-1">Market</th>
              <th className="text-right py-1">Price</th>
              <th className="text-right py-1">1D</th>
              <th className="text-right py-1">7D</th>
              <th className="text-right py-1">30D</th>
            </tr>
          </thead>
          <tbody>
            {snapshot.map((s) => (
              <tr key={s.market} className="border-b border-[#243746]/50">
                <td className="py-1">{s.market}</td>
                <td className="text-right">₹{s.price.toFixed(2)}</td>
                <td className={`text-right ${s['1D'] >= 0 ? 'text-green-400' : 'text-red-400'}`}>{s['1D'].toFixed(2)}%</td>
                <td className={`text-right ${s['7D'] >= 0 ? 'text-green-400' : 'text-red-400'}`}>{s['7D'].toFixed(2)}%</td>
                <td className={`text-right ${s['30D'] >= 0 ? 'text-green-400' : 'text-red-400'}`}>{s['30D'].toFixed(2)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
