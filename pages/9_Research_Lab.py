from __future__ import annotations

import os
from datetime import date, timedelta

import plotly.express as px
import plotly.graph_objects as go
import streamlit as st

from analytics.forecasting_engine import prepare_series
from analytics.research_engine import cointegration_test, principal_components, structural_breaks, volatility_regimes
from services.api_client import APIError
from services.cache import load_metadata, load_prices

st.set_page_config(page_title="Research Lab · IEMT", page_icon="🔬", layout="wide")
st.title("Research Lab")
api_url = os.getenv("EGG_API_URL", "http://localhost:8000")
try:
    dates, markets = load_metadata(api_url)
    end = date.fromisoformat(dates["max_date"])
    years = st.sidebar.slider("History (years)", 2, 10, 5)
    prices = load_prices(api_url, end - timedelta(days=365 * years), end)
except (APIError, KeyError, ValueError) as exc:
    st.error(f"Could not load API data: {exc}")
    st.stop()

tab_pca, tab_coint, tab_breaks, tab_regimes = st.tabs(["PCA", "Cointegration", "Structural breaks", "Regimes"])

with tab_pca:
    st.caption("PCA summarizes shared daily-return movements; loading signs are arbitrary, while magnitudes show exposure.")
    summary, loadings = principal_components(prices)
    if summary.empty:
        st.warning("At least two varying markets with 30 shared returns are required.")
    else:
        st.caption(f"{len(loadings)} markets · {summary.attrs['observations']} common dates · 80% minimum return coverage")
        st.plotly_chart(px.bar(summary, x="component", y="explained_variance", title="Explained variance", template="plotly_dark", text_auto=".1%"), use_container_width=True)
    if not loadings.empty:
        heat = loadings.set_index("market")
        st.plotly_chart(px.imshow(heat, color_continuous_scale="RdBu_r", color_continuous_midpoint=0, aspect="auto", title="Market factor loadings", template="plotly_dark"), use_container_width=True)

with tab_coint:
    a, b = st.columns(2)
    market_a = a.selectbox("First market", markets, key="coint_a")
    market_b = b.selectbox("Second market", markets, index=min(1, len(markets) - 1), key="coint_b")
    try:
        result = cointegration_test(prices, market_a, market_b)
        c1, c2, c3 = st.columns(3)
        c1.metric("Test statistic", f"{result['statistic']:.3f}")
        c2.metric("p-value", f"{result['p_value']:.4f}")
        c3.metric("5% result", "Cointegrated" if result["cointegrated"] else "Not cointegrated")
        st.caption("A p-value below 0.05 rejects the null of no cointegration; it is evidence, not proof, of a stable long-run relationship.")
    except (ValueError, KeyError) as exc:
        st.warning(str(exc))

with tab_breaks:
    target = st.selectbox("Series", ["National Index"] + markets, key="break_target")
    series = prepare_series(prices, None if target == "National Index" else target)
    window = st.slider("Comparison window", 30, 180, 60)
    breaks = structural_breaks(series, window=window)
    fig = go.Figure(go.Scatter(x=series.index, y=series, name="Price", line=dict(color="#f5b642")))
    for break_date in breaks["date"]:
        fig.add_vline(x=break_date.timestamp() * 1000, line_dash="dash", line_color="#e45756")
    fig.update_layout(template="plotly_dark", title=f"Detected level shifts: {len(breaks)}")
    st.plotly_chart(fig, use_container_width=True)
    st.dataframe(breaks.style.format({"score": "{:.2f}", "before": "₹{:.2f}", "after": "₹{:.2f}"}), hide_index=True, use_container_width=True)

with tab_regimes:
    target = st.selectbox("Series", ["National Index"] + markets, key="regime_target")
    series = prepare_series(prices, None if target == "National Index" else target)
    regimes = volatility_regimes(series).dropna()
    colors = {"Low": "#4c78a8", "Normal": "#f2cf5b", "High": "#e45756"}
    fig = px.scatter(regimes, x="date", y="volatility", color="regime", color_discrete_map=colors, title="Volatility regimes", template="plotly_dark")
    fig.update_traces(marker_size=4)
    st.plotly_chart(fig, use_container_width=True)

