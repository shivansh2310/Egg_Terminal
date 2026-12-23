'use client';
import { useState, useCallback, useContext, createContext, useRef, useEffect, Suspense } from 'react';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  LayoutDashboard,
  MapPinned,
  ChartNoAxesCombined,
  Grid2X2,
  ArrowLeftRight,
  Activity,
  ChartSpline,
  Network,
  Gauge,
  FlaskConical,
  Database,
  Search,
  RefreshCw,
  Menu,
  X,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  Globe2,
  Star,
  ChevronDown,
  CalendarDays,
} from 'lucide-react';
import { Dashboard, get, marketName, cityLink, money, dateLabel, type Params } from '@/lib/api';
import { Delta, Loading, Failure } from './ui';

const navigation = [
  {
    group: 'Workspace',
    links: [
      ['Dashboard', 'dashboard', LayoutDashboard],
      ['City explorer', 'city-explorer', MapPinned],
      ['Watchlist', 'watchlist', Star],
      ['Market map', 'map', Globe2],
    ],
  },
  {
    group: 'Analytics',
    links: [
      ['National index', 'national-index', ChartNoAxesCombined],
      ['Correlations', 'correlations', Grid2X2],
      ['Spreads', 'spreads', ArrowLeftRight],
      ['Volatility', 'volatility', Activity],
    ],
  },
  {
    group: 'Research',
    links: [
      ['Forecasts', 'forecasts', ChartSpline],
      ['Network', 'network', Network],
      ['Market stress', 'market-stress', Gauge],
      ['Research lab', 'research-lab', FlaskConical],
      ['Data quality', 'quality', Database],
    ],
  },
] as const;
type State = { data: Dashboard; filled: boolean; favorites: string[]; toggle: (market: string) => void };
const Context = createContext<State | null>(null);
export const useTerminal = () => useContext(Context)!;
export function useFeed<T>(path: string, params: Params = {}, enabled = true) {
  const { filled, data } = useTerminal();
  const args = { ...params, use_filled: filled };
  return useQuery({
    queryKey: [path, args, data.last_refreshed],
    queryFn: ({ signal }) => get<T>(path, args, signal),
    enabled,
  });
}
export default function Terminal({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 300000, gcTime: 900000, retry: 1 } } }),
  );
  return (
    <QueryClientProvider client={client}>
      <Frame>{children}</Frame>
    </QueryClientProvider>
  );
}
function Frame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);
  const [filled, setFilled] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const popup = useRef<HTMLDialogElement>(null);
  const { data, dataUpdatedAt, isFetching, error, refetch } = useQuery({
    queryKey: ['dashboard', filled],
    queryFn: ({ signal }) => get<Dashboard>('/analytics/dashboard', { use_filled: filled }, signal),
    refetchInterval: 900000,
    placeholderData: (previous) => previous,
  });
  const showSearch = useCallback(() => {
    setSearch('');
    popup.current?.showModal();
  }, []);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('iemt-watchlist') || '[]');
      if (Array.isArray(saved)) queueMicrotask(() => setFavorites(saved));
    } catch {
      /* Storage is optional. */
    }
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        showSearch();
      }
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [showSearch]);
  function toggle(name: string) {
    const updated = favorites.includes(name) ? favorites.filter((m) => m !== name) : [...favorites, name];
    setFavorites(updated);
    try {
      localStorage.setItem('iemt-watchlist', JSON.stringify(updated));
    } catch {
      /* Session only. */
    }
  }
  const options =
    data?.quality.filter((q) => q.market.toLowerCase().includes(search.trim().toLowerCase())) || [];
  const current = data?.latest.date;
  const count = data?.quality.filter((q) => q.category === 'NECC').length;
  // NECC publishes on Indian calendar days. Yesterday's quotes may still be current.
  const ageDays = current ? Math.floor((dataUpdatedAt + 330 * 60000 - Date.parse(current)) / 86400000) : 0;
  const stale = dataUpdatedAt > 0 && (ageDays > 1 || ageDays < 0);
  return (
    <div className={`terminal ${collapsed ? 'collapsed' : ''} ${open ? 'menu-open' : ''}`}>
      {open && <button className="backdrop" aria-label="Close navigation" onClick={() => setOpen(false)} />}
      <aside>
        <Link href="/dashboard" className="brand" onClick={() => setOpen(false)}>
          <svg width="34" height="38" viewBox="0 0 36 40" aria-hidden="true">
            <path d="M18 2C11 2 3 17 3 25a15 13 0 0 0 30 0C33 17 25 2 18 2Z" fill="var(--gold)" />
            <path
              d="m8 27 7-7 5 4 8-10m-6 0h6v6"
              stroke="#101419"
              strokeWidth="2.8"
              strokeLinejoin="round"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
          <span>
            Egg<span className="gold">Terminal</span>
          </span>
        </Link>
        <nav>
          {navigation.map((section) => (
            <div className="nav-group" key={section.group}>
              <small>{section.group}</small>
              {section.links.map(([name, path, Icon]) => (
                <Link
                  key={path}
                  href={'/' + path}
                  title={name}
                  aria-current={pathname === '/' + path ? 'page' : undefined}
                  onClick={() => setOpen(false)}
                >
                  <Icon size={18} />
                  <span>{name}</span>
                  {path === 'watchlist' && !!favorites.length && <b>{favorites.length}</b>}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        {data && (
          <Link className="coverage" href="/quality" onClick={() => setOpen(false)}>
            <span>
              NECC coverage <ChevronRight size={15} />
            </span>
            <strong>
              {data.snapshot.length} / {count}
            </strong>{' '}
            markets
            <div>
              <i style={{ width: (100 * data.snapshot.length) / (count || 1) + '%' }} />
            </div>
          </Link>
        )}
        <button className="collapse" onClick={() => setCollapsed(!collapsed)} aria-label="Toggle sidebar">
          {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          <span>Collapse sidebar</span>
        </button>
      </aside>
      <div className="workspace">
        <header>
          <button className="mobile icon-btn" aria-label="Open navigation" onClick={() => setOpen(true)}>
            <Menu />
          </button>
          <button className="search" onClick={showSearch} aria-label="Search markets">
            <Search size={17} />
            <span>Search markets…</span>
            <kbd>Ctrl K</kbd>
          </button>
          <div className="spacer" />
          {current && (
            <Link className="asof" href="/quality" title="Latest observed market date">
              <i className={stale ? 'stale' : ''} />
              {stale ? 'Stale · ' : ''}
              {dateLabel(current)}
            </Link>
          )}
          <label className="mode">
            <span className="sr-only">Price series</span>
            <select
              value={filled ? 'estimated' : 'raw'}
              onChange={(e) => setFilled(e.target.value === 'estimated')}
            >
              <option value="raw">Observed only</option>
              <option value="estimated">Include estimates</option>
            </select>
            <ChevronDown size={14} />
          </label>
          <button
            className="icon-btn"
            onClick={() => refetch()}
            disabled={isFetching}
            title="Reload latest snapshot"
            aria-label="Reload latest snapshot"
          >
            <RefreshCw className={isFetching ? 'spin' : ''} size={17} />
          </button>
        </header>
        {data && (
          <div className="ticker">
            {[...data.snapshot]
              .sort((a, b) => Number(favorites.includes(b.market)) - Number(favorites.includes(a.market)))
              .map((m) => (
                <Link href={cityLink(m.market)} key={m.market}>
                  {marketName(m.market)} <b>{money(m.price, 0)}</b> <Delta value={m['1D']} compact />
                </Link>
              ))}
          </div>
        )}
        <main>
          {error && <Failure error={error} retry={refetch} />}
          {current && stale && (
            <div className="notice" role="status">
              The latest available report is dated {dateLabel(current)}. Check data quality before using
              these prices.
              <Link className="btn" href="/quality">
                Data quality
              </Link>
            </div>
          )}
          {data ? (
            <Context.Provider value={{ data, filled, favorites, toggle }}>
              <Suspense fallback={<Loading />}>{children}</Suspense>
            </Context.Provider>
          ) : (
            !error && <Loading />
          )}
        </main>
        {data && (
          <footer>
            <CalendarDays size={14} /> Daily reports from{' '}
            <a href="https://www.e2necc.com/home/eggprice" target="_blank" rel="noreferrer">
              NECC
            </a>{' '}
            · ₹ per 100 eggs
            <details>
              <summary>Price clarification</summary>
              <p>
                The daily egg prices suggested by NECC, on its official website or through any other medium
                (including verbal, print and digital media) are merely suggestive and not mandatory. The
                suggested prices are published solely for the reference and information of the trade and
                industry. NECC does not by itself or through any person enforce compliance or adherence with
                such suggested egg prices in any manner whatsoever.
              </p>
            </details>
          </footer>
        )}
      </div>
      <dialog
        ref={popup}
        onClick={(e) => {
          if (e.target === popup.current) popup.current?.close();
        }}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (options[0]) {
              router.push(cityLink(options[0].market, options[0].category));
              popup.current?.close();
            }
          }}
        >
          <div className="row">
            <Search size={19} />
            <input
              placeholder="Search all markets"
              aria-label="Market name"
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button
              type="button"
              className="icon-btn"
              aria-label="Close search"
              onClick={() => popup.current?.close()}
            >
              <X size={18} />
            </button>
          </div>
          <div className="results">
            {options.map((q) => (
              <Link
                key={q.market + q.category}
                href={cityLink(q.market, q.category)}
                onClick={() => popup.current?.close()}
              >
                {q.market}
                <small>{q.category}</small>
                <span className="spacer" />
                {q.status === 'Current' ? null : q.status} {money(q.last_price, 0)}
              </Link>
            ))}
            {!options.length && <p>No matching markets.</p>}
          </div>
        </form>
      </dialog>
    </div>
  );
}
