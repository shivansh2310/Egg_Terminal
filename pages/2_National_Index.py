from __future__ import annotations

import os
from datetime import date

import pandas as pd
import plotly.express as px
import streamlit as st

from analytics.index_engine import national_index
from analytics.market_metadata import market_metadata
from services.api_client import APIError
from services.cache import load_metadata, load_prices

st.set_page_config(page_title="National Index · IEMT", page_icon="📈", layout="wide")
st.title("National Egg Index")
st.caption("Compare equal weighting with an indicative population-weighted benchmark, rebased to 100.")
api_url = os.getenv("EGG_API_URL", "http://localhost:8000")
try:
    dates, _ = load_metadata(api_url)
    start, end = date.fromisoformat(dates["min_date"]), date.fromisoformat(dates["max_date"])
    selected = st.sidebar.date_input("Period", (start, end), start, end)
    start, end = selected if len(selected) == 2 else (start, end)
    prices = load_prices(api_url, start, end)
except (APIError, KeyError, ValueError) as exc:
    st.error(f"Could not load API data: {exc}")
    st.stop()

method = st.sidebar.radio("Methodology", ["Equal weighted", "Population proxy", "Compare"])
metadata = market_metadata()
weights = metadata.set_index("market")["population_weight"].to_dict()
equal = national_index(prices).assign(method="Equal weighted")
population = national_index(prices, weights).assign(method="Population proxy")
if method == "Equal weighted":
    frame = equal
elif method == "Population proxy":
    frame = population
else:
    frame = pd.concat([equal, population], ignore_index=True)
fig = px.line(frame, x="date", y="index", color="method", template="plotly_dark", color_discrete_map={"Equal weighted": "#f5b642", "Population proxy": "#4c78a8"})
st.plotly_chart(fig, use_container_width=True)
drawdown_frames = []
for name, group in frame.groupby("method"):
    drawdown_frames.append(group.assign(drawdown=group["index"] / group["index"].cummax() - 1))
dd = pd.concat(drawdown_frames, ignore_index=True)
st.plotly_chart(px.line(dd, x="date", y="drawdown", color="method", title="Drawdown", template="plotly_dark"), use_container_width=True)
coverage = len(set(prices["market"]) & set(weights)) / max(prices["market"].nunique(), 1)
st.caption(f"Population metadata coverage: {coverage:.0%}. Weights are indicative proxies and are not official production weights.")
