from __future__ import annotations

import os
from datetime import date, timedelta

import plotly.express as px
import streamlit as st

from analytics.stress_engine import market_stress_index
from services.api_client import APIError
from services.cache import load_metadata, load_prices

st.set_page_config(page_title="Market Stress · IEMT", page_icon="🚦", layout="wide")
st.title("Market Stress Index")
st.caption("Composite of national volatility, cross-market price dispersion, correlation breakdown, and return divergence.")
api_url = os.getenv("EGG_API_URL", "http://localhost:8000")
try:
    dates, _ = load_metadata(api_url)
    end = date.fromisoformat(dates["max_date"])
    prices = load_prices(api_url, end - timedelta(days=5 * 365), end)
except (APIError, KeyError, ValueError) as exc:
    st.error(f"Could not load API data: {exc}")
    st.stop()

window = st.sidebar.slider("Risk window", 14, 90, 30)
with st.spinner("Calculating system-wide stress…"):
    stress = market_stress_index(prices, window).dropna(subset=["score"])
if stress.empty:
    st.warning("Not enough history to calculate the stress index.")
    st.stop()
latest = stress.iloc[-1]
color = {"Normal": "🟢", "Watch": "🟡", "Stress": "🔴"}[latest["regime"]]
a, b = st.columns(2)
a.metric("Stress score", f"{latest['score']:.1f} / 100")
b.metric("Regime", f"{color} {latest['regime']}")

fig = px.line(stress, x="date", y="score", template="plotly_dark", title="Historical market stress")
fig.update_traces(line_color="#f5b642")
fig.add_hrect(y0=60, y1=80, fillcolor="#f2cf5b", opacity=.12, line_width=0)
fig.add_hrect(y0=80, y1=100, fillcolor="#e45756", opacity=.16, line_width=0)
fig.update_yaxes(range=[0, 100])
st.plotly_chart(fig, use_container_width=True)

components = stress.tail(365).melt(id_vars="date", value_vars=["volatility", "dispersion", "decoupling", "divergence"], var_name="component", value_name="value")
st.plotly_chart(px.line(components, x="date", y="value", facet_row="component", title="Raw stress components (last year)", template="plotly_dark"), use_container_width=True)

