'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import dynamic from 'next/dynamic';

const Plot = dynamic(() => import('react-plotly.js'), { ssr: false });

export default function Spreads() {
  const [markets, setMarkets] = useState<string[]>([]);
  const [marketA, setMarketA] = useState('');
  const [marketB, setMarketB] = useState('');
  const [spread, setSpread] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.markets().then(res => {
      setMarkets(res.markets);
      if (res.markets.length >= 2) {
        setMarketA(res.markets[0]);
        setMarketB(res.markets[1]);
      }
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!marketA || !marketB) return;
    api.spread({ market_a: marketA, market_b: marketB }).then(res => setSpread(res.spread));
  }, [marketA, marketB]);

  if (loading) return <div className="py-12 text-center">Loading...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Market Spreads</h1>
      <div className="mb-4 flex gap-4">
        <div>
          <label className="text-sm text-gray-400 mr-2">Market A:</label>
          <select value={marketA} onChange={e => setMarketA(e.target.value)} className="bg-[#101f2b] border border-[#243746] rounded px-3 py-2 text-sm">
            {markets.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div>
          <label className="text-sm text-gray-400 mr-2">Market B:</label>
          <select value={marketB} onChange={e => setMarketB(e.target.value)} className="bg-[#101f2b] border border-[#243746] rounded px-3 py-2 text-sm">
            {markets.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
      </div>
      <div className="chart-container">
        <h2 className="text-lg font-semibold mb-3">{marketA} - {marketB} Spread</h2>
        {spread.length > 0 && (
          <Plot
            data={[
              {
                x: spread.map(s => s.date as string),
                y: spread.map(s => s.spread as number),
                type: 'scatter',
                mode: 'lines',
                name: 'Spread',
                line: { color: '#f5b642' },
              },
              {
                x: spread.map(s => s.date as string),
                y: spread.map(s => (s.z_score as number) ?? null),
                type: 'scatter',
                mode: 'lines',
                name: 'Z-Score',
                line: { color: '#4fc3f7' },
                yaxis: 'y2',
              },
            ]}
            layout={{
              paper_bgcolor: '#101f2b',
              plot_bgcolor: '#101f2b',
              font: { color: '#e8edf2' },
              xaxis: { gridcolor: '#243746', title: null },
              yaxis: { gridcolor: '#243746', title: 'Spread (₹)', side: 'left' },
              yaxis2: { gridcolor: '#243746', title: 'Z-Score', overlaying: 'y', side: 'right' },
              legend: { orientation: 'h', y: -0.2 },
              margin: { l: 60, r: 60, t: 10, b: 40 },
              height: 400,
            }}
            config={{ displayModeBar: false }}
            useResizeHandler
            style={{ width: '100%' }}
          />
        )}
      </div>
    </div>
  );
}
