'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import dynamic from 'next/dynamic';

const Plot = dynamic(() => import('react-plotly.js'), { ssr: false });

export default function Network() {
  const [nodes, setNodes] = useState<Record<string, unknown>[]>([]);
  const [edges, setEdges] = useState<Record<string, unknown>[]>([]);
  const [centrality, setCentrality] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.network({ kind: 'correlation', threshold: 0.5 }).then(res => {
      setNodes(res.nodes);
      setEdges(res.edges);
      setCentrality(res.centrality);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="py-12 text-center">Loading...</div>;

  const nodePositions = new Map<string, { x: number; y: number }>();
  nodes.forEach((node, i) => {
    const angle = (2 * Math.PI * i) / nodes.length;
    const radius = 1;
    nodePositions.set(node.id as string, {
      x: radius * Math.cos(angle),
      y: radius * Math.sin(angle),
    });
  });

  const edgeX: (number | null)[] = [];
  const edgeY: (number | null)[] = [];
  edges.forEach(edge => {
    const source = nodePositions.get(edge.source as string);
    const target = nodePositions.get(edge.target as string);
    if (source && target) {
      edgeX.push(source.x, target.x, null);
      edgeY.push(source.y, target.y, null);
    }
  });

  const nodeX: number[] = [];
  const nodeY: number[] = [];
  const nodeText: string[] = [];
  nodes.forEach(node => {
    const pos = nodePositions.get(node.id as string);
    if (pos) {
      nodeX.push(pos.x);
      nodeY.push(pos.y);
      nodeText.push(node.id as string);
    }
  });

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Market Network</h1>
      <div className="chart-container mb-6">
        <h2 className="text-lg font-semibold mb-3">Network Graph</h2>
        <Plot
          data={[
            {
              x: edgeX,
              y: edgeY,
              type: 'scatter',
              mode: 'lines',
              line: { color: '#243746', width: 1 },
              hoverinfo: 'none',
              showlegend: false,
            },
            {
              x: nodeX,
              y: nodeY,
              type: 'scatter',
              mode: 'markers+text',
              marker: { size: 10, color: '#f5b642' },
              text: nodeText,
              textposition: 'top center',
              textfont: { size: 10, color: '#e8edf2' },
              hoverinfo: 'text',
              showlegend: false,
            },
          ]}
          layout={{
            paper_bgcolor: '#101f2b',
            plot_bgcolor: '#101f2b',
            font: { color: '#e8edf2' },
            xaxis: { visible: false, showgrid: false, zeroline: false },
            yaxis: { visible: false, showgrid: false, zeroline: false, scaleanchor: 'x' },
            margin: { l: 10, r: 10, t: 10, b: 10 },
            height: 500,
            showlegend: false,
          }}
          config={{ displayModeBar: false }}
          useResizeHandler
          style={{ width: '100%' }}
        />
      </div>
      <div className="chart-container">
        <h2 className="text-lg font-semibold mb-3">Centrality Ranking</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-gray-400 border-b border-[#243746]">
              <th className="text-left py-1">Market</th>
              <th className="text-right py-1">Degree</th>
              <th className="text-right py-1">Betweenness</th>
              <th className="text-right py-1">Eigenvector</th>
            </tr>
          </thead>
          <tbody>
            {centrality.map((c, i) => (
              <tr key={i} className="border-b border-[#243746]/50">
                <td className="py-1">{c.market as string}</td>
                <td className="text-right">{(c.degree as number)?.toFixed(2)}</td>
                <td className="text-right">{(c.betweenness as number)?.toFixed(4)}</td>
                <td className="text-right">{(c.eigenvector as number)?.toFixed(4)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
