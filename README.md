# 🥚 Indian Egg Market Terminal (IEMT)

A Bloomberg-style analytics terminal for the Indian egg market powered by the NECC Egg Price API.

The platform transforms 17+ years of daily egg price data across 37 Indian cities into a professional commodity analytics system featuring market indices, volatility analytics, forecasting, network analysis, and market intelligence tools.

---

# Vision

Financial markets have Bloomberg, Refinitiv and TradingView.

Agricultural markets deserve similar analytical infrastructure.

The Indian Egg Market Terminal aims to become the definitive analytics platform for understanding Indian egg price dynamics.

The project consumes data from the NECC Egg Price API and provides:

- Market Monitoring
- Index Construction
- Volatility Analysis
- Forecasting
- Network Analytics
- Market Stress Detection
- Research Tools

---

# Data Source

This project uses the NECC Egg Price API.

The API provides:

- Daily prices
- 37 Indian cities
- Historical coverage from 2009 onwards
- Latest daily updates

The terminal NEVER reads CSV files directly.

All data access must occur through API requests.

Architecture:

NECC Website
↓
Scraper
↓
Database / CSV Storage
↓
NECC Egg Price API
↓
Indian Egg Market Terminal

---

# Project Goals

The system should answer questions such as:

- What is the current national egg price?
- Which cities are driving the market?
- Which markets are most volatile?
- Which regions are highly correlated?
- Are there identifiable market leaders?
- Can future prices be forecasted?
- Is the market currently stressed?
- How has market structure evolved over time?

---

# Core Modules

## 1. Market Dashboard

Purpose:

Provide a real-time overview of the Indian egg market.

Features:

- National Egg Index
- Latest city prices
- Daily changes
- Weekly changes
- Monthly changes
- Top gainers
- Top losers
- Interactive India heatmap

KPIs:

- National Index Value
- Average Price
- Highest Price City
- Lowest Price City
- Daily Volatility

---

## 2. National Egg Index

Purpose:

Create an aggregate benchmark for Indian egg prices.

Possible methodologies:

### Equal Weighted

Index_t = Mean(City Prices)

### Population Weighted

Index_t = Σ(w_i × P_i)

### Production Weighted

Index_t = Σ(w_i × P_i)

Features:

- Historical index
- Daily returns
- Monthly returns
- Rolling volatility
- Drawdown analysis

Deliverables:

- Index chart
- Index statistics
- Index methodology page

---

## 3. City Analytics

Purpose:

Deep analysis of individual markets.

Features:

- Historical price chart
- Seasonality analysis
- Trend decomposition
- Distribution analysis
- Volatility metrics
- Price percentile ranking

Outputs:

- Mean price
- Median price
- Volatility
- Skewness
- Kurtosis

---

## 4. Correlation Analytics

Purpose:

Understand relationships between markets.

Features:

- Correlation matrix
- Rolling correlations
- Regional correlations
- Correlation clustering

Visualizations:

- Heatmaps
- Cluster maps
- Network graphs

Questions answered:

- Which cities move together?
- Which cities are independent?

---

## 5. Spread Analytics

Purpose:

Analyze regional pricing inefficiencies.

Examples:

Delhi - Lucknow

Delhi - Hyderabad

Namakkal - Chennai

Features:

- Historical spread
- Spread z-score
- Mean reversion analysis
- Divergence detection

Potential future use:

- Arbitrage research
- Market integration studies

---

## 6. Volatility Analytics

Purpose:

Measure market risk.

Metrics:

- Rolling Volatility
- Annualized Volatility
- Volatility Clustering
- Volatility Regimes

Visualizations:

- Volatility term structure
- Rolling volatility charts

Questions answered:

- Which city is most stable?
- Which city is most volatile?

---

## 7. Forecasting Engine

Purpose:

Forecast future egg prices.

Models:

### Baseline

- Moving Average
- Exponential Smoothing

### Statistical

- ARIMA
- SARIMA

### Machine Learning

- XGBoost

### Deep Learning

- LSTM
- Temporal Fusion Transformer

Evaluation Metrics:

- RMSE
- MAE
- MAPE

Outputs:

- 7-day forecast
- 30-day forecast
- Confidence intervals

---

## 8. Network Analytics

Purpose:

Discover hidden market structure.

Features:

- Correlation Networks
- Granger Causality Networks
- Lead-Lag Networks
- Centrality Analysis

Metrics:

- Degree Centrality
- Betweenness Centrality
- Eigenvector Centrality

Questions answered:

- Which city is the market leader?
- Which city influences others?

---

## 9. Market Stress Index

Purpose:

Measure systemic stress in the egg market.

Inspired by:

- VIX
- Financial Stress Indices

Components:

- Cross-sectional dispersion
- Volatility
- Correlation breakdown
- Spread divergence

Output:

Green:
Normal

Yellow:
Watch

Red:
Stress

---

## 10. Research Lab

Purpose:

Advanced analytics for researchers.

Features:

- PCA Analysis
- Factor Analysis
- Structural Break Detection
- Cointegration Testing
- Regime Detection

Potential Methods:

- Johansen Cointegration
- Hidden Markov Models
- Bai-Perron Break Tests

---

# System Architecture

Frontend:
- Streamlit

Backend:
- Existing NECC Egg Price API

Analytics:
- Python

Libraries:

- Pandas
- NumPy
- SciPy
- Statsmodels
- Scikit-Learn
- NetworkX
- Plotly

Forecasting:

- Statsmodels
- XGBoost
- TensorFlow

Deployment:

- Docker
- Render / Railway / AWS

---

# Folder Structure

project/

├── app/
│
├── pages/
│   ├── dashboard.py
│   ├── index.py
│   ├── cities.py
│   ├── correlations.py
│   ├── spreads.py
│   ├── volatility.py
│   ├── forecasts.py
│   ├── network.py
│   ├── stress.py
│   └── research.py
│
├── services/
│   ├── api_client.py
│   └── cache.py
│
├── analytics/
│   ├── index_engine.py
│   ├── volatility_engine.py
│   ├── correlation_engine.py
│   ├── spread_engine.py
│   ├── forecasting_engine.py
│   ├── network_engine.py
│   └── stress_engine.py
│
├── models/
│
├── tests/
│
├── docs/
│
├── requirements.txt
│
└── README.md

---

# API Integration Rules

IMPORTANT:

The application must never load local CSV files.

All data must come through the API.

Example:

GET /prices

GET /cities

GET /latest

Future endpoints may include:

GET /index

GET /volatility

GET /forecast

GET /network

---

# Development Roadmap

## Phase 1

Foundation

- API client
- Dashboard
- City explorer
- National index

Deliverable:

Working terminal MVP

## Run the Terminal

The repository includes the Streamlit dashboard, City Explorer, National Index,
correlation heatmaps, rolling pair correlations, market spreads and z-scores,
volatility rankings, and 7/30-day price forecasts. Forecasting includes a
seasonal-naive baseline, damped exponential smoothing, ARIMA, holdout MAE/RMSE/
MAPE, and empirical uncertainty bands. Correlation and directional lead-lag
networks provide centrality rankings, while a four-component Market Stress Index
classifies conditions as Normal, Watch, or Stress. The Research Lab adds return
PCA and factor loadings, Engle-Granger cointegration tests, structural-shift
detection, and volatility regimes. The main dashboard includes a geographic
market map, and the index page compares equal weighting with a transparent,
indicative population proxy. The terminal obtains every price through the REST
API; it does not read the generated CSV directly.

Create the terminal environment from the project root:

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
```

Start the existing API in one terminal:

```bash
cd egg_api
.venv/bin/uvicorn api:app --host 127.0.0.1 --port 8000
```

Then start the terminal from the project root in another terminal:

```bash
.venv/bin/streamlit run app.py
```

The UI is available at `http://localhost:8501`. To use a separately deployed
API, set `EGG_API_URL`, for example:

```bash
EGG_API_URL=https://api.example.com .venv/bin/streamlit run app.py
```

Run the analytics tests with:

```bash
.venv/bin/pytest -q
```

For a free public deployment, follow [DEPLOYMENT.md](DEPLOYMENT.md). It uses
Render for the FastAPI service and Streamlit Community Cloud for the terminal.

---

## Phase 2

Quant Analytics

- Correlations
- Spreads
- Volatility
- PCA

Deliverable:

Research-grade analytics

---

## Phase 3

Forecasting

- Statistical models
- ML models
- Forecast dashboard

Deliverable:

Forecasting suite

---

## Phase 4

Network Science

- Market network
- Lead-lag detection
- Centrality analytics

Deliverable:

Market structure engine

---

## Phase 5

Market Stress System

- Stress Index
- Alerts
- Regime detection

Deliverable:

Risk monitoring framework

---

# Success Criteria

The terminal should be capable of:

✓ Monitoring the Indian egg market

✓ Constructing a National Egg Index

✓ Performing quantitative market analysis

✓ Detecting market stress

✓ Forecasting future prices

✓ Discovering market structure

✓ Supporting future academic research

---

# Long-Term Vision

This project should evolve into:

Indian Egg Market Terminal
↓
Indian Agricultural Commodity Analytics Platform
↓
Multi-Commodity Research Infrastructure

Potential future assets:

- Eggs
- Broiler Chicken
- Feed Prices
- Maize
- Soybean Meal
- Poultry Stocks

The long-term goal is to create a Bloomberg-style analytics platform for Indian agricultural commodities.
