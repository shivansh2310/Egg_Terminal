import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Indian Egg Market Terminal',
  description: 'NECC market intelligence for the Indian egg market',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[#071018] text-[#e8edf2] min-h-screen">
        <div className="flex">
          <nav className="w-56 min-h-screen bg-[#0d1822] p-4 border-r border-[#243746]">
            <h1 className="text-lg font-bold mb-6 text-[#f5b642]">IEMT</h1>
            <ul className="space-y-1 text-sm">
              <li><a href="/dashboard" className="block px-3 py-2 rounded hover:bg-[#243746]">Dashboard</a></li>
              <li><a href="/city-explorer" className="block px-3 py-2 rounded hover:bg-[#243746]">City Explorer</a></li>
              <li><a href="/national-index" className="block px-3 py-2 rounded hover:bg-[#243746]">National Index</a></li>
              <li><a href="/correlations" className="block px-3 py-2 rounded hover:bg-[#243746]">Correlations</a></li>
              <li><a href="/spreads" className="block px-3 py-2 rounded hover:bg-[#243746]">Spreads</a></li>
              <li><a href="/volatility" className="block px-3 py-2 rounded hover:bg-[#243746]">Volatility</a></li>
              <li><a href="/forecasts" className="block px-3 py-2 rounded hover:bg-[#243746]">Forecasts</a></li>
              <li><a href="/network" className="block px-3 py-2 rounded hover:bg-[#243746]">Network</a></li>
              <li><a href="/market-stress" className="block px-3 py-2 rounded hover:bg-[#243746]">Market Stress</a></li>
              <li><a href="/research-lab" className="block px-3 py-2 rounded hover:bg-[#243746]">Research Lab</a></li>
            </ul>
          </nav>
          <main className="flex-1 p-6">{children}</main>
        </div>
      </body>
    </html>
  );
}
