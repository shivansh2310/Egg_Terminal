from __future__ import annotations

import os
from datetime import date, timedelta

import plotly.express as px
import streamlit as st

from analytics.correlation_engine import return_correlations, rolling_correlation
from services.api_client import APIError
from services.cache import load_metadata, load_prices

st.set_page_config(page_title="Correlations · IEMT", page_icon="🔗", layout="wide")
st.title("Correlation Analytics")
st.caption("Relationships are computed from daily price returns, not price levels.")
api_url = os.getenv("EGG_API_URL", "http://localhost:8000")
try:
    dates, markets = load_metadata(api_url)
    end = date.fromisoformat(dates["max_date"])
    years = st.sidebar.slider("History (years)", 1, 5, 2)
    prices = load_prices(api_url, end - timedelta(days=365 * years), end)
except (APIError, KeyError, ValueError) as exc:
    st.error(f"Could not load API data: {exc}")
    st.stop()

corr = return_correlations(prices)
if corr.empty:
    st.warning("Not enough observations to calculate correlations.")
    st.stop()
fig = px.imshow(corr, zmin=-1, zmax=1, color_continuous_scale="RdBu_r", aspect="auto", template="plotly_dark")
fig.update_layout(height=750, coloraxis_colorbar_title="Correlation")
st.plotly_chart(fig, use_container_width=True)

a, b = st.columns(2)
market_a = a.selectbox("First market", markets, index=0)
market_b = b.selectbox("Second market", markets, index=min(1, len(markets) - 1))
window = st.slider("Rolling window", 14, 180, 30)
rolling = rolling_correlation(prices, market_a, market_b, window)
st.plotly_chart(px.line(rolling, x="date", y="correlation", title=f"{window}-day rolling correlation", range_y=[-1, 1], template="plotly_dark"), use_container_width=True)

