'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import dynamic from 'next/dynamic';

const Plot = dynamic(() => import('react-plotly.js'), { ssr: false });

export default function Correlations() {
  const [markets, setMarkets] = useState<string[]>([]);
  const [matrix, setMatrix] = useState<number[][]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.correlation().then(res => {
      setMarkets(res.markets);
      setMatrix(res.matrix);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="py-12 text-center">Loading...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Correlation Matrix</h1>
      <div className="chart-container">
        <Plot
          data={[{ z: matrix, x: markets, y: markets, type: 'heatmap', colorscale: 'RdBu', zmin: -1, zmax: 1 }]}
          layout={{ paper_bgcolor: '#101f2b', plot_bgcolor: '#101f2b', font: { color: '#e8edf2', size: 9 }, xaxis: { tickangle: -45 }, yaxis: {}, margin: { l: 80, r: 20, t: 10, b: 80 }, height: 600 }}
          config={{ displayModeBar: false }}
          useResizeHandler
          style={{ width: '100%' }}
        />
      </div>
    </div>
  );
}
