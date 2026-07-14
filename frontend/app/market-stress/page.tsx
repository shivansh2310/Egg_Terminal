'use client';
import { useEffect, useState } from 'react';
import { api, StressRecord } from '@/lib/api';
import dynamic from 'next/dynamic';

const Plot = dynamic(() => import('react-plotly.js'), { ssr: false });

export default function MarketStress() {
  const [stress, setStress] = useState<StressRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.stress({ window: 90 }).then(res => {
      setStress(res.stress);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="py-12 text-center">Loading...</div>;

  const latest = stress[stress.length - 1];

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Market Stress Index</h1>
      {latest && (
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="metric-card">
            <div className="text-xs text-gray-400">Current Stress</div>
            <div className="text-xl font-bold">{(latest.score * 100).toFixed(1)}%</div>
          </div>
          <div className="metric-card">
            <div className="text-xs text-gray-400">Regime</div>
            <div className={`text-xl font-bold ${latest.regime === 'Stress' ? 'text-red-400' : latest.regime === 'Watch' ? 'text-yellow-400' : 'text-green-400'}`}>
              {latest.regime}
            </div>
          </div>
        </div>
      )}
      <div className="chart-container">
        <Plot
          data={[{ x: stress.map(s => s.date), y: stress.map(s => s.score * 100), type: 'scatter', mode: 'lines', fill: 'tozeroy', fillcolor: 'rgba(245,182,66,0.15)', line: { color: '#f5b642' } }]}
          layout={{ paper_bgcolor: '#101f2b', plot_bgcolor: '#101f2b', font: { color: '#e8edf2' }, xaxis: { gridcolor: '#243746' }, yaxis: { gridcolor: '#243746', title: 'Stress (%)' }, margin: { l: 50, r: 20, t: 10, b: 40 }, height: 350 }}
          config={{ displayModeBar: false }}
          useResizeHandler
          style={{ width: '100%' }}
        />
      </div>
    </div>
  );
}
