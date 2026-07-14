'use client';
import { useEffect, useState } from 'react';
import { api, IndexRecord } from '@/lib/api';
import dynamic from 'next/dynamic';

const Plot = dynamic(() => import('react-plotly.js'), { ssr: false });

export default function NationalIndex() {
  const [equalIndex, setEqualIndex] = useState<IndexRecord[]>([]);
  const [weightedIndex, setWeightedIndex] = useState<IndexRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.index({ weighted: false }), api.index({ weighted: true })]).then(([eq, wt]) => {
      setEqualIndex(eq.index);
      setWeightedIndex(wt.index);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="py-12 text-center">Loading...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">National Egg Index</h1>
      <div className="chart-container">
        <Plot
          data={[
            { x: equalIndex.map(d => d.date), y: equalIndex.map(d => d.index), type: 'scatter', mode: 'lines', name: 'Equal Weighted', line: { color: '#f5b642' } },
            { x: weightedIndex.map(d => d.date), y: weightedIndex.map(d => d.index), type: 'scatter', mode: 'lines', name: 'Population Weighted', line: { color: '#4fc3f7' } },
          ]}
          layout={{ paper_bgcolor: '#101f2b', plot_bgcolor: '#101f2b', font: { color: '#e8edf2' }, xaxis: { gridcolor: '#243746' }, yaxis: { gridcolor: '#243746', title: 'Index (base 100)' }, legend: { font: { color: '#e8edf2' } }, margin: { l: 50, r: 20, t: 10, b: 40 }, height: 500 }}
          config={{ displayModeBar: false }}
          useResizeHandler
          style={{ width: '100%' }}
        />
      </div>
    </div>
  );
}
