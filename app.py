from __future__ import annotations

import os
from datetime import date, timedelta

import plotly.express as px
import streamlit as st

from analytics.market_metadata import market_metadata
from services.api_client import APIError
from services.cache import load_index, load_metadata, load_snapshot

st.set_page_config(page_title="Indian Egg Market Terminal", page_icon="🥚", layout="wide")

st.markdown("""
<style>
[data-testid="stAppViewContainer"] {background: #071018; color: #e8edf2;}
[data-testid="stSidebar"] {background: #0d1822;}
[data-testid="stMetric"] {background:#101f2b; border:1px solid #243746; padding:14px; border-radius:8px;}
.block-container {padding-top: 1.8rem;}
h1, h2, h3 {letter-spacing: -.03em;}
</style>
""", unsafe_allow_html=True)

st.title("🥚 Indian Egg Market Terminal")
st.caption("NECC market intelligence · Equal-weighted national benchmark · ₹ per 100 eggs")

default_url = os.getenv("EGG_API_URL", "http://localhost:8000")
api_url = st.sidebar.text_input("API URL", default_url)

try:
    date_info, markets = load_metadata(api_url)
    maximum = date.fromisoformat(date_info["max_date"])
    minimum = date.fromisoformat(date_info["min_date"])
    default_start = max(minimum, maximum - timedelta(days=365))
    selected = st.sidebar.date_input("Analysis period", (default_start, maximum), minimum, maximum)
    start, end = selected if isinstance(selected, tuple) and len(selected) == 2 else (default_start, maximum)
    with st.spinner("Loading market prices from the API…"):
        index = load_index(api_url, start, end)
        snapshot = load_snapshot(api_url, end)
except (APIError, KeyError, ValueError) as exc:
    st.error("The NECC API is unavailable. Start it from `egg_api/`, then refresh this page.")
    st.code(str(exc))
    st.stop()

if index.empty or snapshot.empty:
    st.warning("No prices were returned for this period.")
    st.stop()

st.caption(f"Observed quotes · {end:%d %b %Y} · {len(snapshot)} reporting markets")
latest = index.iloc[-1]
daily_change = latest["return"] * 100
high = snapshot.loc[snapshot["price"].idxmax()]
low = snapshot.loc[snapshot["price"].idxmin()]

c1, c2, c3, c4, c5 = st.columns(5)
c1.metric("National index", f"{latest['index']:.2f}", f"{daily_change:+.2f}%")
c2.metric("Average price", f"₹{latest['price']:.2f}")
c3.metric("Highest market", high["market"], f"₹{high['price']:.2f}")
c4.metric("Lowest market", low["market"], f"₹{low['price']:.2f}")
c5.metric("30D volatility", f"{latest['volatility']:.1%}" if latest["volatility"] == latest["volatility"] else "—")

left, right = st.columns((2, 1))
with left:
    st.subheader("National Egg Index")
    fig = px.area(index, x="date", y="index", template="plotly_dark")
    fig.update_traces(line_color="#f5b642", fillcolor="rgba(245,182,66,.15)")
    fig.update_layout(yaxis_title="Index (base 100)", xaxis_title=None, margin=dict(l=10, r=10, t=10, b=10))
    st.plotly_chart(fig, use_container_width=True)
with right:
    st.subheader("Market movers")
    movers = snapshot[["market", "price", "1D"]].head(8).copy()
    st.dataframe(movers.style.format({"price": "₹{:.2f}", "1D": "{:+.2f}%"}, na_rep="—"), hide_index=True, use_container_width=True)

st.subheader("Latest city prices")
st.dataframe(
    snapshot.style.format({"price": "₹{:.2f}", "1D": "{:+.2f}%", "7D": "{:+.2f}%", "30D": "{:+.2f}%"}, na_rep="—"),
    hide_index=True,
    use_container_width=True,
)

st.subheader("India market map")
mapped = snapshot.merge(market_metadata(), on="market", how="left")
unmapped = mapped.loc[mapped["latitude"].isna(), "market"].tolist()
mapped = mapped.dropna(subset=["latitude", "longitude"])
map_figure = px.scatter_map(
    mapped,
    lat="latitude",
    lon="longitude",
    color="price",
    size="population_weight",
    hover_name="market",
    hover_data={"price": ":.2f", "1D": ":+.2f", "population_weight": False},
    color_continuous_scale="YlOrRd",
    zoom=3.2,
    center={"lat": 22.5, "lon": 79.0},
    height=620,
    map_style="carto-darkmatter",
)
map_figure.update_layout(margin=dict(l=0, r=0, t=0, b=0), coloraxis_colorbar_title="Price")
st.plotly_chart(map_figure, use_container_width=True)
if unmapped:
    st.caption("Map metadata unavailable for: " + ", ".join(unmapped))
