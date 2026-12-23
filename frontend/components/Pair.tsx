'use client';
import { useState } from 'react';
import { useTerminal } from './Terminal';
import { Select } from './ui';
export function usePair() {
  const { data } = useTerminal();
  const markets = data.snapshot.map((s) => s.market).sort();
  const [first, setA] = useState('Namakkal'),
    [second, setB] = useState('Delhi (CC)');
  const a = markets.includes(first) ? first : markets[0];
  const b = markets.includes(second) && second !== a ? second : markets.find((m) => m !== a)!;
  return {
    a,
    b,
    params: { market_a: a, market_b: b },
    controls: (
      <>
        <Select label="Market A" options={markets} value={a} onChange={setA} />
        <Select label="Market B" options={markets.filter((m) => m !== a)} value={b} onChange={setB} />
      </>
    ),
  };
}
