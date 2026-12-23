'use client';
import { useState } from 'react';
import { useFeed, useTerminal } from '@/components/Terminal';
import { Chart } from '@/components/Chart';
import { Heading, Panel, Select, Result, Export } from '@/components/ui';
import { type Network, number, startOf, marketName } from '@/lib/api';
export default function Graph() {
  const { data } = useTerminal();
  const [mode, set] = useState('Correlation'),
    [threshold, choose] = useState('0.50'),
    [lag, lagSet] = useState('1');
  const lead = mode === 'Lead–lag';
  const query = useFeed<Network>('/analytics/network', {
    kind: lead ? 'lead_lag' : 'correlation',
    threshold,
    lag,
    start_date: startOf(data.latest.date, 730),
  });
  return (
    <>
      <Heading
        title="Market network"
        subtitle="Two years of market returns · Drag nodes or zoom to explore relationships."
      />
      <div className="controls">
        <Select
          label="Network"
          value={mode}
          options={['Correlation', 'Lead–lag']}
          onChange={(s) => {
            set(s);
            choose(s === 'Correlation' ? '0.50' : '0.20');
          }}
        />
        <Select
          label="Absolute correlation"
          value={threshold}
          options={['0.10', '0.20', '0.35', '0.50', '0.65', '0.80', '0.90']}
          onChange={choose}
        />
        {lead && (
          <Select label="Lag (days)" value={lag} options={['1', '2', '3', '5', '7']} onChange={lagSet} />
        )}
      </div>
      <Result query={query}>
        {({ centrality, nodes, edges }) => (
          <>
            <Panel title={nodes.length + ' markets · ' + edges.length + ' connections'}>
              {!edges.length && (
                <p className="note">No connections meet this threshold. Select a lower correlation.</p>
              )}
              <Chart
                label="Market relationships"
                height={520}
                option={{
                  tooltip: { trigger: 'item' },
                  series: [
                    {
                      type: 'graph',
                      layout: 'circular',
                      roam: true,
                      draggable: true,
                      left: '20%',
                      right: '20%',
                      top: '12%',
                      bottom: '12%',
                      label: {
                        show: true,
                        color: '#dce5f0',
                        fontSize: 11,
                        formatter: (p) => marketName(p.name),
                      },
                      emphasis: { focus: 'adjacency' },
                      edgeSymbol: ['none', lead ? 'arrow' : 'none'],
                      edgeSymbolSize: 6,
                      data: centrality.map((c) => ({
                        name: c.market,
                        value: +c.eigenvector.toFixed(3),
                        symbolSize: 9 + c.eigenvector * 45,
                      })),
                      links: edges.map((e) => ({
                        ...e,
                        value: +e.correlation.toFixed(3),
                        lineStyle: {
                          color: e.correlation < 0 ? '#ff7685' : '#65b4ff',
                          opacity: 0.4,
                          width: Math.abs(e.correlation) * 2,
                        },
                      })),
                    },
                  ],
                }}
              />
              <p className="note">
                Node size reflects eigenvector centrality. Blue edges represent positive correlation and
                pink edges negative correlation. Timing relationships alone cannot establish causation.
              </p>
            </Panel>
            <Panel title="Centrality ranking" tools={<Export rows={centrality} name="network" />}>
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Market</th>
                      <th>Degree</th>
                      <th>Betweenness</th>
                      <th>Eigenvector</th>
                    </tr>
                  </thead>
                  <tbody>
                    {centrality.map((c) => (
                      <tr key={c.market}>
                        <td>{c.market}</td>
                        <td>{number(c.degree, 3)}</td>
                        <td>{number(c.betweenness, 3)}</td>
                        <td>{number(c.eigenvector, 3)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          </>
        )}
      </Result>
    </>
  );
}
