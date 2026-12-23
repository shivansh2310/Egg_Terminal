# Indian Egg Market Terminal (IEMT)

**[Open Egg Terminal V2](https://egg-terminal.vercel.app/dashboard)** · [Local setup, data policy, benchmarks and testing](V2.md) · [Deployment](DEPLOYMENT.md)

A Bloomberg-style analytics terminal for the Indian egg market powered by the NECC Egg Price API.

The platform transforms 17+ years of daily egg price data across 37 Indian markets across suggested and prevailing categories into a professional commodity analytics system featuring market indices, volatility analytics, forecasting, network analysis, and market intelligence tools.

---

## Architecture

```mermaid
flowchart TB
    subgraph Data_Pipeline["Data Pipeline"]
        NECC["NECC Website<br/>e2necc.com"]
        SCRAPER["scraper.py<br/>requests + BeautifulSoup"]
        CSV[("necc_egg_prices_daily.csv<br/>37 markets × 17+ years")]
        GHA["GitHub Actions<br/>Daily scrape at 08:30 IST"]
    end

    subgraph API_Server["Backend API — Render (Free)"]
        FASTAPI["FastAPI<br/>api.py"]
        SCHEDULER["Daily Scheduler<br/>asyncio loop"]
        ANALYTICS["Analytics Engines<br/>index · correlation · volatility<br/>spread · forecast · network<br/>stress · research"]
    end

    subgraph Frontends
        STREAMLIT["Streamlit Terminal<br/>Streamlit Community Cloud"]
        REACT["React Terminal (Next.js)<br/>Vercel"]
    end

    subgraph Clients
        DASHBOARD["Dashboards"]
        ANALYST["Analysis<br/>Python / R / Excel"]
        APP["Web / Mobile Apps"]
    end

    GHA -->|"Daily cron: scrape + commit CSV"| NECC
    NECC -->|"Monthly HTML pages"| SCRAPER
    SCRAPER -->|"Parse, clean, fill"| CSV
    FASTAPI -->|"Load at startup & reload"| CSV
    SCHEDULER -->|"09:00 daily"| SCRAPER
    ANALYTICS -->|"Pure Python engines"| FASTAPI
    FASTAPI -->|"/prices, /analytics/*"| STREAMLIT
    FASTAPI -->|"/prices, /analytics/*"| REACT
    FASTAPI -->|"/prices, /analytics/*"| DASHBOARD
    FASTAPI -->|"/prices, /analytics/*"| ANALYST
    FASTAPI -->|"/prices, /analytics/*"| APP
```

---

## Features

- **Dashboard** — National Egg Index, KPIs, market movers, interactive India map
- **City Explorer** — Price history, seasonal profiles, volatility metrics per market
- **National Index** — Equal-weighted and population-weighted benchmarks with drawdowns
- **Correlations** — Full correlation matrix heatmap, rolling pair correlations
- **Spreads** — City-to-city price spreads with z-score analysis
- **Volatility** — 90-day volatility rankings, rolling volatility comparisons
- **Forecasts** — Seasonal naive, exponential smoothing, ARIMA with confidence bands
- **Network** — Correlation and lead-lag networks with centrality rankings
- **Market Stress** — 4-component composite stress index (Normal / Watch / Stress)
- **Research Lab** — PCA, cointegration, structural breaks, volatility regimes

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Data Pipeline** | Python, requests, BeautifulSoup4 |
| **Backend API** | FastAPI, Pandas, NumPy |
| **Analytics Engines** | Statsmodels, NetworkX, SciPy |
| **Streamlit Frontend** | Streamlit, Plotly |
| **React Frontend** | Next.js, TypeScript, TanStack Query, Tailwind CSS, Apache ECharts |
| **Deployment** | Render (API), Vercel (React), Streamlit Cloud (Streamlit) |
| **CI/CD** | GitHub Actions for release checks, refreshes and freshness monitoring |
| **Testing** | pytest and Playwright |

---

## Project Structure

```
egg_terminal/
├── app.py                          # Streamlit dashboard entry point
├── pages/                          # Streamlit multi-page routes
│   ├── 1_City_Explorer.py
│   ├── 2_National_Index.py
│   ├── 3_Correlations.py
│   ├── 4_Spreads.py
│   ├── 5_Volatility.py
│   ├── 6_Forecasts.py
│   ├── 7_Network.py
│   ├── 8_Market_Stress.py
│   └── 9_Research_Lab.py
├── analytics/                      # Pure Python analytics engines
│   ├── index_engine.py             # National index construction
│   ├── correlation_engine.py       # Correlation matrices
│   ├── volatility_engine.py        # Volatility computation
│   ├── spread_engine.py            # Market spread analysis
│   ├── forecasting_engine.py       # Time-series forecasting
│   ├── network_engine.py           # Correlation & lead-lag networks
│   ├── stress_engine.py            # Market stress index
│   ├── research_engine.py          # PCA, cointegration, breaks, regimes
│   └── market_metadata.py          # 37-city lat/lon/weight metadata
├── services/                       # API client + caching layer
│   ├── api_client.py               # EggPriceClient dataclass
│   └── cache.py                    # Streamlit @st.cache_data wrappers
├── tests/                          # pytest analytics tests
├── frontend/                       # Next.js React frontend
│   ├── app/                        # App Router pages
│   │   ├── dashboard/
│   │   ├── city-explorer/
│   │   ├── national-index/
│   │   ├── correlations/
│   │   ├── spreads/
│   │   ├── volatility/
│   │   ├── forecasts/
│   │   ├── network/
│   │   ├── market-stress/
│   │   └── research-lab/
│   ├── lib/api.ts                  # Typed API client
│   ├── package.json
│   ├── tsconfig.json
│   └── next.config.js
├── egg_api/                        # Separate repo: NECC data API
│   ├── api.py                      # FastAPI server (data + analytics endpoints)
│   ├── dataset.py                  # Indexed data, summaries and response cache
│   ├── scraper.py                  # NECC HTML scraper
│   ├── analytics/                  # Analytics engines (copied for API use)
│   ├── render.yaml                 # Render deployment config
│   ├── .github/workflows/          # GitHub Actions daily scrape cron
│   └── requirements.txt
├── requirements.txt                # Terminal Python dependencies
├── pytest.ini                      # Test configuration
├── DEPLOYMENT.md                   # Deployment guide
└── README.md
```

---

## API Endpoints

### Data Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Service info |
| GET | `/health` | Health, dataset summary, refresh schedule |
| GET | `/prices` | Paginated price records with filters |
| GET | `/prices/date-range` | Earliest and latest dates |
| GET | `/prices/markets` | Available market names |
| GET | `/prices/categories` | Available categories (NECC, PREVAILING) |
| GET | `/prices/stats` | Mean, min, max, count by market/category |
| POST | `/admin/refresh` | Refresh with configured bearer token |

### Analytics Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/analytics/dashboard` | Index history, price snapshot, sparklines and coverage |
| GET | `/analytics/quality` | Observations, estimates, gaps and last reporting dates |
| GET | `/analytics/metadata` | Market lat/lon/population weights |
| GET | `/analytics/index` | National Egg Index (equal or population-weighted) |
| GET | `/analytics/snapshot` | Latest market snapshot with 1D/7D/30D changes |
| GET | `/analytics/correlation` | Full return correlation matrix |
| GET | `/analytics/rolling-correlation` | Rolling pair correlation |
| GET | `/analytics/volatility` | Volatility ranking |
| GET | `/analytics/rolling-volatility` | Rolling volatility series |
| GET | `/analytics/spread` | Market spread with z-scores |
| GET | `/analytics/forecast` | Price forecast (seasonal_naive, exponential_smoothing, arima) |
| GET | `/analytics/network` | Correlation or lead-lag network graph |
| GET | `/analytics/stress` | Market stress index time series |
| GET | `/analytics/pca` | PCA variance and factor loadings |
| GET | `/analytics/cointegration` | Engle-Granger cointegration test |
| GET | `/analytics/structural-breaks` | Structural break detection |
| GET | `/analytics/volatility-regimes` | Volatility regime classification |

---

## Run Locally

The [API repository](https://github.com/shivansh2310/NECC-EGG_Price-RESTAPI) lives in a separate checkout. From the terminal root, prepare the paired version on a fresh clone.

```bash
git clone https://github.com/shivansh2310/NECC-EGG_Price-RESTAPI.git egg_api
git -C egg_api checkout "$(cat api-revision.txt)"
```

### 1. Start the API

```bash
cd egg_api
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn api:app --host 127.0.0.1 --port 8000
```

The API auto-runs the scraper on first launch if no CSV exists.

### 2. Start the Streamlit Terminal

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/streamlit run app.py
```

Available at `http://localhost:8501`.

### 3. Start the React Terminal (requires Node.js)

```bash
cd frontend
npm ci
npm run dev
```

Available at `http://localhost:3000`.

Set `NEXT_PUBLIC_API_URL` in `.env.local` to point to your API.

### Run Tests

```bash
.venv/bin/pytest -q
```

---

## Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for full instructions.

| Service | Host | Purpose |
|---|---|---|
| NECC Egg Price API | Render (free) | Data scraping + analytics API |
| Streamlit Terminal | Streamlit Community Cloud (free) | Python-based UI |
| React Terminal | Vercel (free) | Next.js-based UI |
| Daily Data Refresh | GitHub Actions (free) | Cron job at 08:30 IST |

---

## Development Roadmap

| Phase | Status | Deliverable |
|---|---|---|
| Phase 1: Foundation | Done | API client, dashboard, city explorer, national index |
| Phase 2: Quant Analytics | Done | Correlations, spreads, volatility, PCA |
| Phase 3: Forecasting | Done | Statistical models, forecast dashboard |
| Phase 4: Network Science | Done | Market network, lead-lag, centrality |
| Phase 5: Market Stress | Done | Stress index, regime detection |
| Phase 6: React Frontend | Done | Next.js UI on Vercel |
| Phase 7: Terminal V2 | v2.0.0 | Quality controls, incremental refresh, cached analytics and responsive UI |
| Phase 8: Multi-Commodity | Planned | Broiler chicken, feed prices, maize, soybean meal |

---

## Long-Term Vision

```
Indian Egg Market Terminal
    ↓
Indian Agricultural Commodity Analytics Platform
    ↓
Multi-Commodity Research Infrastructure
```

Potential future assets: eggs, broiler chicken, feed prices, maize, soybean meal, poultry stocks.

The long-term goal is to create a Bloomberg-style analytics platform for Indian agricultural commodities.
