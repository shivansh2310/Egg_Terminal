from __future__ import annotations

import os
from datetime import date, timedelta

import plotly.express as px
import streamlit as st

from analytics.spread_engine import market_spread
from services.api_client import APIError
from services.cache import load_metadata, load_prices

st.set_page_config(page_title="Spreads · IEMT", page_icon="↔️", layout="wide")
st.title("Spread Analytics")
api_url = os.getenv("EGG_API_URL", "http://localhost:8000")
try:
    dates, markets = load_metadata(api_url)
    end = date.fromisoformat(dates["max_date"])
    prices = load_prices(api_url, end - timedelta(days=3 * 365), end)
except (APIError, KeyError, ValueError) as exc:
    st.error(f"Could not load API data: {exc}")
    st.stop()

a, b, c = st.columns(3)
market_a = a.selectbox("Long market", markets, index=0)
market_b = b.selectbox("Short market", markets, index=min(1, len(markets) - 1))
window = c.selectbox("Z-score window", [15, 30, 60, 90], index=1)
spread = market_spread(prices, market_a, market_b, window)
if spread.empty:
    st.warning("No overlapping observations for this pair.")
    st.stop()
latest = spread.iloc[-1]
m1, m2 = st.columns(2)
m1.metric("Current spread", f"₹{latest['spread']:.2f}")
m2.metric("Z-score", f"{latest['z_score']:.2f}" if latest["z_score"] == latest["z_score"] else "—")
st.plotly_chart(px.line(spread, x="date", y="spread", title=f"{market_a} − {market_b}", template="plotly_dark"), use_container_width=True)
fig = px.line(spread, x="date", y="z_score", title="Rolling spread z-score", template="plotly_dark")
fig.add_hline(y=2, line_dash="dash", line_color="#e45756")
fig.add_hline(y=-2, line_dash="dash", line_color="#4c78a8")
st.plotly_chart(fig, use_container_width=True)

