'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import dynamic from 'next/dynamic';

const Plot = dynamic(() => import('react-plotly.js'), { ssr: false });

export default function Volatility() {
  const [ranking, setRanking] = useState<{ market: string; volatility: number; rank: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.volatility({ window: 90 }).then(res => {
      setRanking(res.volatility_ranking);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="py-12 text-center">Loading...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Volatility Ranking (90-day)</h1>
      <div className="chart-container">
        <Plot
          data={[{ x: ranking.map(r => r.market), y: ranking.map(r => r.volatility * 100), type: 'bar', marker: { color: '#f5b642' } }]}
          layout={{ paper_bgcolor: '#101f2b', plot_bgcolor: '#101f2b', font: { color: '#e8edf2' }, xaxis: { tickangle: -45, gridcolor: '#243746' }, yaxis: { gridcolor: '#243746', title: 'Annualized Volatility (%)' }, margin: { l: 50, r: 20, t: 10, b: 80 }, height: 400 }}
          config={{ displayModeBar: false }}
          useResizeHandler
          style={{ width: '100%' }}
        />
      </div>
    </div>
  );
}
