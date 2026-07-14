'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import dynamic from 'next/dynamic';

const Plot = dynamic(() => import('react-plotly.js'), { ssr: false });

type Tab = 'pca' | 'cointegration' | 'structural' | 'regimes';

export default function ResearchLab() {
  const [tab, setTab] = useState<Tab>('pca');
  const [markets, setMarkets] = useState<string[]>([]);

  const [variance, setVariance] = useState<Record<string, unknown>[]>([]);
  const [loadings, setLoadings] = useState<Record<string, unknown>[]>([]);

  const [coinA, setCoinA] = useState('');
  const [coinB, setCoinB] = useState('');
  const [coinResult, setCoinResult] = useState<{ statistic: number; p_value: number; cointegrated: boolean } | null>(null);

  const [sbMarket, setSbMarket] = useState('');
  const [sbBreaks, setSbBreaks] = useState<Record<string, unknown>[]>([]);

  const [vrMarket, setVrMarket] = useState('');
  const [vrRegimes, setVrRegimes] = useState<Record<string, unknown>[]>([]);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.pca(),
      api.markets(),
    ]).then(([pcaRes, marketsRes]) => {
      setVariance(pcaRes.variance_explained);
      setLoadings(pcaRes.loadings);
      setMarkets(marketsRes.markets);
      if (marketsRes.markets.length >= 2) {
        setCoinA(marketsRes.markets[0]);
        setCoinB(marketsRes.markets[1]);
        setSbMarket(marketsRes.markets[0]);
        setVrMarket(marketsRes.markets[0]);
      }
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!coinA || !coinB) return;
    api.cointegration({ market_a: coinA, market_b: coinB }).then(res => {
      setCoinResult({ statistic: res.statistic, p_value: res.p_value, cointegrated: res.cointegrated });
    });
  }, [coinA, coinB]);

  useEffect(() => {
    if (!sbMarket) return;
    api.structuralBreaks({ market: sbMarket }).then(res => {
      setSbBreaks(res.breaks);
    });
  }, [sbMarket]);

  useEffect(() => {
    if (!vrMarket) return;
    api.volatilityRegimes({ market: vrMarket }).then(res => {
      setVrRegimes(res.regimes);
    });
  }, [vrMarket]);

  if (loading) return <div className="py-12 text-center">Loading...</div>;

  const tabs: { key: Tab; label: string }[] = [
    { key: 'pca', label: 'PCA' },
    { key: 'cointegration', label: 'Cointegration' },
    { key: 'structural', label: 'Structural Breaks' },
    { key: 'regimes', label: 'Volatility Regimes' },
  ];

  const selectClass = 'bg-[#101f2b] border border-[#243746] rounded px-3 py-2 text-sm';

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Research Lab</h1>
      <div className="flex gap-1 mb-6 border-b border-[#243746]">
        {tabs.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              tab === t.key
                ? 'text-[#f5b642] border-b-2 border-[#f5b642]'
                : 'text-gray-400 hover:text-[#e8edf2]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'pca' && (
        <>
          <div className="chart-container mb-6">
            <h2 className="text-lg font-semibold mb-3">Variance Explained</h2>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-400 border-b border-[#243746]">
                  <th className="text-left py-1">Component</th>
                  <th className="text-right py-1">Explained Variance</th>
                  <th className="text-right py-1">Cumulative</th>
                </tr>
              </thead>
              <tbody>
                {variance.map((v, i) => (
                  <tr key={i} className="border-b border-[#243746]/50">
                    <td className="py-1">{v.component as string}</td>
                    <td className="text-right">{((v.explained_variance as number) * 100).toFixed(1)}%</td>
                    <td className="text-right">{((v.cumulative_variance as number) * 100).toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="chart-container">
            <h2 className="text-lg font-semibold mb-3">PCA Loadings</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-gray-400 border-b border-[#243746]">
                    <th className="text-left py-1 sticky left-0 bg-[#101f2b]">Market</th>
                    {loadings.length > 0 && Object.keys(loadings[0]).filter(k => k !== 'market').map(k => (
                      <th key={k} className="text-right py-1">{k}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loadings.map((l, i) => (
                    <tr key={i} className="border-b border-[#243746]/50">
                      <td className="py-1 sticky left-0 bg-[#101f2b]">{l.market as string}</td>
                      {Object.entries(l).filter(([k]) => k !== 'market').map(([k, v]) => (
                        <td key={k} className={`text-right ${(v as number) > 0 ? 'text-green-400' : (v as number) < 0 ? 'text-red-400' : ''}`}>
                          {(v as number).toFixed(4)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {tab === 'cointegration' && (
        <div className="chart-container">
          <h2 className="text-lg font-semibold mb-3">Engle-Granger Cointegration Test</h2>
          <div className="mb-4 flex gap-4">
            <div>
              <label className="text-sm text-gray-400 mr-2">Market A:</label>
              <select value={coinA} onChange={e => setCoinA(e.target.value)} className={selectClass}>
                {markets.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm text-gray-400 mr-2">Market B:</label>
              <select value={coinB} onChange={e => setCoinB(e.target.value)} className={selectClass}>
                {markets.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
          </div>
          {coinResult && (
            <div className="grid grid-cols-3 gap-4">
              <div className="metric-card">
                <div className="text-xs text-gray-400">Test Statistic</div>
                <div className="text-lg font-bold">{coinResult.statistic.toFixed(4)}</div>
              </div>
              <div className="metric-card">
                <div className="text-xs text-gray-400">P-Value</div>
                <div className="text-lg font-bold">{coinResult.p_value < 0.001 ? '< 0.001' : coinResult.p_value.toFixed(4)}</div>
              </div>
              <div className="metric-card">
                <div className="text-xs text-gray-400">Cointegrated</div>
                <div className={`text-lg font-bold ${coinResult.cointegrated ? 'text-green-400' : 'text-red-400'}`}>
                  {coinResult.cointegrated ? 'Yes' : 'No'}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'structural' && (
        <div className="chart-container">
          <h2 className="text-lg font-semibold mb-3">Structural Breaks</h2>
          <div className="mb-4">
            <label className="text-sm text-gray-400 mr-2">Market:</label>
            <select value={sbMarket} onChange={e => setSbMarket(e.target.value)} className={selectClass}>
              {markets.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          {sbBreaks.length > 0 && (
            <Plot
              data={[
                {
                  x: sbBreaks.map(b => b.date as string),
                  y: sbBreaks.map(b => b.before as number),
                  type: 'scatter',
                  mode: 'lines',
                  name: 'Before',
                  line: { color: '#4fc3f7', dash: 'dash' },
                },
                {
                  x: sbBreaks.map(b => b.date as string),
                  y: sbBreaks.map(b => b.after as number),
                  type: 'scatter',
                  mode: 'lines',
                  name: 'After',
                  line: { color: '#f5b642' },
                },
                {
                  x: sbBreaks.map(b => b.date as string),
                  y: sbBreaks.map(b => b.score as number),
                  type: 'bar',
                  name: 'Score',
                  marker: { color: 'rgba(244,67,54,0.4)' },
                  yaxis: 'y2',
                },
              ]}
              layout={{
                paper_bgcolor: '#101f2b',
                plot_bgcolor: '#101f2b',
                font: { color: '#e8edf2' },
                xaxis: { gridcolor: '#243746', title: null },
                yaxis: { gridcolor: '#243746', title: 'Price (₹)', side: 'left' },
                yaxis2: { gridcolor: 'transparent', title: 'Break Score', overlaying: 'y', side: 'right' },
                legend: { orientation: 'h', y: -0.2 },
                barmode: 'overlay',
                margin: { l: 60, r: 60, t: 10, b: 40 },
                height: 400,
              }}
              config={{ displayModeBar: false }}
              useResizeHandler
              style={{ width: '100%' }}
            />
          )}
        </div>
      )}

      {tab === 'regimes' && (
        <div className="chart-container">
          <h2 className="text-lg font-semibold mb-3">Volatility Regimes</h2>
          <div className="mb-4">
            <label className="text-sm text-gray-400 mr-2">Market:</label>
            <select value={vrMarket} onChange={e => setVrMarket(e.target.value)} className={selectClass}>
              {markets.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          {vrRegimes.length > 0 && (
            <Plot
              data={[{
                x: vrRegimes.map(r => r.date as string),
                y: vrRegimes.map(r => r.volatility as number),
                type: 'scatter',
                mode: 'lines',
                line: {
                  color: '#f5b642',
                  width: 1,
                },
                fill: 'tozeroy',
                fillcolor: 'rgba(245,182,66,0.1)',
              }]}
              layout={{
                paper_bgcolor: '#101f2b',
                plot_bgcolor: '#101f2b',
                font: { color: '#e8edf2' },
                xaxis: { gridcolor: '#243746', title: null },
                yaxis: { gridcolor: '#243746', title: 'Volatility' },
                margin: { l: 60, r: 20, t: 10, b: 40 },
                height: 400,
              }}
              config={{ displayModeBar: false }}
              useResizeHandler
              style={{ width: '100%' }}
            />
          )}
        </div>
      )}
    </div>
  );
}
