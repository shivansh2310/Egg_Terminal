from __future__ import annotations

import os
from datetime import date, timedelta

import plotly.graph_objects as go
import streamlit as st

from analytics.forecasting_engine import forecast_prices, prepare_series
from services.api_client import APIError
from services.cache import load_metadata, load_prices

st.set_page_config(page_title="Forecasts · IEMT", page_icon="🔮", layout="wide")
st.title("Price Forecasting")
st.caption("Every forecast is paired with a holdout backtest. Confidence bands are empirical estimates, not guarantees.")
api_url = os.getenv("EGG_API_URL", "http://localhost:8000")
try:
    dates, markets = load_metadata(api_url)
    end = date.fromisoformat(dates["max_date"])
    prices = load_prices(api_url, end - timedelta(days=3 * 365), end)
except (APIError, KeyError, ValueError) as exc:
    st.error(f"Could not load API data: {exc}")
    st.stop()

target_options = ["National mean price"] + markets
a, b, c = st.columns(3)
target = a.selectbox("Target", target_options)
model = b.selectbox("Model", ["Exponential smoothing", "ARIMA", "7-day seasonal naive"])
horizon = c.selectbox("Horizon", [7, 30], index=1)
series = prepare_series(prices, None if target == "National mean price" else target)

try:
    with st.spinner(f"Fitting {model}…"):
        result = forecast_prices(series, horizon=horizon, model=model, test_days=horizon, folds=3)
except (ValueError, RuntimeError) as exc:
    st.error(str(exc))
    st.stop()

m1, m2, m3 = st.columns(3)
m1.metric("Backtest MAE", f"₹{result.metrics['MAE']:.2f}")
m2.metric("Backtest RMSE", f"₹{result.metrics['RMSE']:.2f}")
m3.metric("Backtest MAPE", f"{result.metrics['MAPE']:.2f}%")

history = series.tail(180)
forecast = result.forecast
fig = go.Figure()
fig.add_trace(go.Scatter(x=history.index, y=history, name="Actual", line=dict(color="#f5b642")))
fig.add_trace(go.Scatter(x=forecast["date"], y=forecast["upper"], line=dict(width=0), showlegend=False))
fig.add_trace(go.Scatter(x=forecast["date"], y=forecast["lower"], line=dict(width=0), fill="tonexty", fillcolor="rgba(76,120,168,.22)", name="95% empirical interval"))
fig.add_trace(go.Scatter(x=forecast["date"], y=forecast["forecast"], name="Forecast", line=dict(color="#4c78a8", dash="dash")))
fig.update_layout(template="plotly_dark", title=f"{target}: {horizon}-day outlook", xaxis_title=None, yaxis_title="Price")
st.plotly_chart(fig, use_container_width=True)
st.dataframe(forecast.style.format({"forecast": "₹{:.2f}", "lower": "₹{:.2f}", "upper": "₹{:.2f}"}), hide_index=True, use_container_width=True)

