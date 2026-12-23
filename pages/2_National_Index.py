from __future__ import annotations

import os
from datetime import date

import pandas as pd
import plotly.express as px
import streamlit as st

from services.api_client import APIError
from services.cache import load_metadata, load_index

st.set_page_config(page_title="National Index · IEMT", page_icon="📈", layout="wide")
st.title("National Egg Index")
st.caption("Compare equal weighting with an indicative population-weighted benchmark, rebased to 100.")
api_url = os.getenv("EGG_API_URL", "http://localhost:8000")
try:
    dates, _ = load_metadata(api_url)
    start, end = date.fromisoformat(dates["min_date"]), date.fromisoformat(dates["max_date"])
    selected = st.sidebar.date_input("Period", (start, end), start, end)
    start, end = selected if len(selected) == 2 else (start, end)
    equal = load_index(api_url, start, end).assign(method="Equal weighted")
    population = load_index(api_url, start, end, weighted=True).assign(method="Population proxy")
except (APIError, KeyError, ValueError) as exc:
    st.error(f"Could not load API data: {exc}")
    st.stop()

method = st.sidebar.radio("Methodology", ["Equal weighted", "Population proxy", "Compare"])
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
st.caption("Population weights are indicative. Both series use the same fixed historical base.")
