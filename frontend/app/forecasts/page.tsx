'use client';
import { useEffect, useState } from 'react';
import { api, ForecastRecord } from '@/lib/api';
import dynamic from 'next/dynamic';

const Plot = dynamic(() => import('react-plotly.js'), { ssr: false });

export default function Forecasts() {
  const [markets, setMarkets] = useState<string[]>([]);
  const [selected, setSelected] = useState('');
  const [model, setModel] = useState('seasonal_naive');
  const [forecast, setForecast] = useState<ForecastRecord[]>([]);
  const [metrics, setMetrics] = useState<Record<string, number>>({});
  const [modelName, setModelName] = useState('');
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
    api.forecast({ market: selected, horizon: 7, model }).then(res => {
      setForecast(res.forecast);
      setMetrics(res.metrics);
      setModelName(res.model);
    });
  }, [selected, model]);

  if (loading) return <div className="py-12 text-center">Loading...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Price Forecasts</h1>
      <div className="mb-4 flex gap-4">
        <div>
          <label className="text-sm text-gray-400 mr-2">Market:</label>
          <select value={selected} onChange={e => setSelected(e.target.value)} className="bg-[#101f2b] border border-[#243746] rounded px-3 py-2 text-sm">
            {markets.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div>
          <label className="text-sm text-gray-400 mr-2">Model:</label>
          <select value={model} onChange={e => setModel(e.target.value)} className="bg-[#101f2b] border border-[#243746] rounded px-3 py-2 text-sm">
            <option value="seasonal_naive">Seasonal Naive</option>
            <option value="exponential_smoothing">Exponential Smoothing</option>
            <option value="arima">ARIMA</option>
          </select>
        </div>
      </div>
      {modelName && (
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="metric-card">
            <div className="text-xs text-gray-400">Model</div>
            <div className="text-sm font-bold">{modelName}</div>
          </div>
          <div className="metric-card">
            <div className="text-xs text-gray-400">MAE</div>
            <div className="text-sm font-bold">{metrics.MAE?.toFixed(2) ?? '—'}</div>
          </div>
          <div className="metric-card">
            <div className="text-xs text-gray-400">RMSE</div>
            <div className="text-sm font-bold">{metrics.RMSE?.toFixed(2) ?? '—'}</div>
          </div>
        </div>
      )}
      {forecast.length > 0 && (
        <div className="chart-container">
          <Plot
            data={[
              { x: forecast.map(f => f.date), y: forecast.map(f => f.forecast), type: 'scatter', mode: 'lines', name: 'Forecast', line: { color: '#f5b642' } },
              { x: forecast.map(f => f.date), y: forecast.map(f => f.upper), type: 'scatter', mode: 'lines', name: 'Upper', line: { color: '#f5b642', width: 0 }, showlegend: false },
              { x: forecast.map(f => f.date), y: forecast.map(f => f.lower), type: 'scatter', mode: 'lines', name: 'Lower', fill: 'tonexty', fillcolor: 'rgba(245,182,66,0.15)', line: { color: '#f5b642', width: 0 }, showlegend: false },
            ]}
            layout={{ paper_bgcolor: '#101f2b', plot_bgcolor: '#101f2b', font: { color: '#e8edf2' }, xaxis: { gridcolor: '#243746' }, yaxis: { gridcolor: '#243746', title: 'Price (₹)' }, margin: { l: 50, r: 20, t: 10, b: 40 }, height: 350 }}
            config={{ displayModeBar: false }}
            useResizeHandler
            style={{ width: '100%' }}
          />
        </div>
      )}
    </div>
  );
}
