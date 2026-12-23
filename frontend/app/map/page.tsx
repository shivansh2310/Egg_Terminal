'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useTerminal } from '@/components/Terminal';
import { Heading, Panel, Loading, Failure } from '@/components/ui';
import { Chart } from '@/components/Chart';
import { Markets } from '@/components/Markets';
import { cityLink, money } from '@/lib/api';
import type { Topology } from 'topojson-specification';

export default function MarketMap() {
  const { data } = useTerminal();
  const router = useRouter();
  const [ready, setReady] = useState(false),
    [error, setError] = useState<Error | null>(null);
  useEffect(() => {
    Promise.all([
      import('@/components/charts'),
      import('world-atlas/countries-50m.json'),
      import('topojson-client'),
    ])
      .then(([{ echarts }, atlas, topo]) => {
        const world = atlas.default as unknown as Topology;
        const geometry = world.objects.countries;
        if (geometry.type !== 'GeometryCollection') throw new Error('Missing map geometry');
        const india = geometry.geometries.find((g) => String(g.id) === '356');
        if (!india) throw new Error('India not found in the map');
        echarts.registerMap('india', {
          type: 'FeatureCollection',
          features: [topo.feature(world, india)],
        } as unknown as Parameters<typeof echarts.registerMap>[1]);
        setReady(true);
      })
      .catch(setError);
  }, []);
  const points = data.snapshot.flatMap((m) => {
    const meta = data.markets.find((q) => q.market === m.market);
    return meta ? [{ name: m.market, value: [meta.longitude, meta.latitude, m.price] }] : [];
  });
  const prices = points.map((p) => p.value[2]);
  return (
    <>
      <Heading title="Market map" subtitle="Select a market to open its price history · ₹ per 100 eggs" />
      <Panel title={'NECC · ' + points.length + ' reporting markets'}>
        {error ? (
          <Failure error={error} retry={() => location.reload()} />
        ) : !ready ? (
          <Loading />
        ) : (
          <Chart
            height={550}
            label="India market price map"
            click={(name) => {
              if (points.some((p) => p.name === name)) router.push(cityLink(name));
            }}
            option={{
              geo: {
                map: 'india',
                roam: true,
                scaleLimit: { min: 1, max: 10 },
                top: 15,
                bottom: 55,
                itemStyle: { areaColor: '#1e3146', borderColor: '#506787' },
                emphasis: { disabled: true },
              },
              tooltip: {
                trigger: 'item',
                formatter: (p) => {
                  const m = points.find((v) => v.name === ('name' in p ? p.name : ''));
                  return m ? m.name + ' · ' + money(m.value[2]) : '';
                },
              },
              visualMap: {
                min: Math.min(...prices),
                max: Math.max(...prices),
                dimension: 2,
                orient: 'horizontal',
                left: 'center',
                bottom: 8,
                text: ['High', 'Low'],
                textStyle: { color: '#cbd5e1' },
                inRange: { color: ['#33cfac', '#ffca58', '#fc765f'] },
              },
              series: [
                {
                  type: 'scatter',
                  coordinateSystem: 'geo',
                  data: points,
                  symbolSize: 15,
                  itemStyle: { opacity: 0.95, borderColor: '#111923', borderWidth: 2 },
                },
              ],
            }}
          />
        )}
        <p className="note">Indicative market locations · Natural Earth boundaries, via World Atlas.</p>
      </Panel>
      <Markets />
    </>
  );
}
