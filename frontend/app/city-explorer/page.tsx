'use client';
import { useEffect, useState } from 'react';
import { api, PriceRecord } from '@/lib/api';
import dynamic from 'next/dynamic';

const Plot = dynamic(() => import('react-plotly.js'), { ssr: false });

export default function CityExplorer() {
  const [markets, setMarkets] = useState<string[]>([]);
  const [selected, setSelected] = useState('');
  const [prices, setPrices] = useState<PriceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.markets().then(res => {
      setMarkets(res.markets);
      if (res.markets.length > 0) setSelected(res.markets[0]);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!selected) return;
    api.prices({ market: selected, category: 'NECC', use_filled: true, limit: 10000 }).then(res => {
      setPrices(res.data);
    });
  }, [selected]);

  if (loading) return <div className="py-12 text-center">Loading...</div>;

  const latest = prices[prices.length - 1];
  const avg = prices.reduce((s, p) => s + p.price, 0) / prices.length;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">City Explorer</h1>
      <div className="mb-4">
        <label className="text-sm text-gray-400 mr-2">Market:</label>
        <select
          value={selected}
          onChange={e => setSelected(e.target.value)}
          className="bg-[#101f2b] border border-[#243746] rounded px-3 py-2 text-sm"
        >
          {markets.map(m => <option key={m} value={m}>{m}</option>)}
        </select>
      </div>
      {latest && (
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="metric-card">
            <div className="text-xs text-gray-400">Latest</div>
            <div className="text-xl font-bold">₹{latest.price.toFixed(2)}</div>
          </div>
          <div className="metric-card">
            <div className="text-xs text-gray-400">Mean</div>
            <div className="text-xl font-bold">₹{avg.toFixed(2)}</div>
          </div>
          <div className="metric-card">
            <div className="text-xs text-gray-400">Observations</div>
            <div className="text-xl font-bold">{prices.length}</div>
          </div>
        </div>
      )}
      {prices.length > 0 && (
        <div className="chart-container">
          <Plot
            data={[{ x: prices.map(p => p.date), y: prices.map(p => p.price), type: 'scatter', mode: 'lines', line: { color: '#f5b642' } }]}
            layout={{ paper_bgcolor: '#101f2b', plot_bgcolor: '#101f2b', font: { color: '#e8edf2' }, xaxis: { gridcolor: '#243746' }, yaxis: { gridcolor: '#243746', title: 'Price (₹)' }, margin: { l: 50, r: 20, t: 10, b: 40 }, height: 400 }}
            config={{ displayModeBar: false }}
            useResizeHandler
            style={{ width: '100%' }}
          />
        </div>
      )}
    </div>
  );
}
