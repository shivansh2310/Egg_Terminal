from __future__ import annotations

import os
from datetime import date, timedelta

import plotly.express as px
import streamlit as st

from analytics.volatility_engine import rolling_volatility, volatility_ranking
from services.api_client import APIError
from services.cache import load_metadata, load_prices

st.set_page_config(page_title="Volatility · IEMT", page_icon="⚡", layout="wide")
st.title("Volatility Analytics")
st.caption("Annualized standard deviation of daily price returns.")
api_url = os.getenv("EGG_API_URL", "http://localhost:8000")
try:
    dates, markets = load_metadata(api_url)
    end = date.fromisoformat(dates["max_date"])
    prices = load_prices(api_url, end - timedelta(days=2 * 365), end)
except (APIError, KeyError, ValueError) as exc:
    st.error(f"Could not load API data: {exc}")
    st.stop()

window = st.sidebar.slider("Rolling window", 7, 120, 30)
ranking = volatility_ranking(prices)
st.plotly_chart(px.bar(ranking, x="market", y="volatility", title="90-day volatility ranking", template="plotly_dark", color="volatility", color_continuous_scale="YlOrRd"), use_container_width=True)
defaults = ranking.head(5)["market"].tolist()
selected = st.multiselect("Compare markets", markets, default=defaults)
history = rolling_volatility(prices[prices["market"].isin(selected)], window)
st.plotly_chart(px.line(history, x="date", y="volatility", color="market", title=f"{window}-day rolling volatility", template="plotly_dark"), use_container_width=True)

