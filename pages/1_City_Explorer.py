from __future__ import annotations

import os
from datetime import date, timedelta

import plotly.express as px
import streamlit as st

from services.api_client import APIError
from services.cache import load_metadata, load_prices

st.set_page_config(page_title="City Explorer · IEMT", page_icon="🏙️", layout="wide")
st.title("City Explorer")
api_url = os.getenv("EGG_API_URL", "http://localhost:8000")
try:
    dates, markets = load_metadata(api_url)
    end = date.fromisoformat(dates["max_date"])
    market = st.sidebar.selectbox("Market", markets)
    period = st.sidebar.slider("History (years)", 1, 10, 3)
    prices = load_prices(api_url, end - timedelta(days=365 * period), end, market)
except (APIError, KeyError, ValueError) as exc:
    st.error(f"Could not load API data: {exc}")
    st.stop()

series = prices.sort_values("date").drop_duplicates("date", keep="last")
if series.empty:
    st.warning("No observations found.")
    st.stop()
returns = series["price"].pct_change(fill_method=None)
c1, c2, c3, c4 = st.columns(4)
c1.metric("Latest", f"₹{series['price'].iloc[-1]:.2f}")
c2.metric("Mean", f"₹{series['price'].mean():.2f}")
c3.metric("Median", f"₹{series['price'].median():.2f}")
c4.metric("Annualized volatility", f"{returns.std() * (365 ** .5):.1%}")
fig = px.line(series, x="date", y="price", title=f"{market} price history", template="plotly_dark")
fig.update_traces(line_color="#f5b642")
st.plotly_chart(fig, use_container_width=True)
monthly = series.assign(month=series["date"].dt.month).groupby("month", as_index=False)["price"].mean()
monthly["month"] = monthly["month"].map({1:"Jan",2:"Feb",3:"Mar",4:"Apr",5:"May",6:"Jun",7:"Jul",8:"Aug",9:"Sep",10:"Oct",11:"Nov",12:"Dec"})
st.plotly_chart(px.bar(monthly, x="month", y="price", title="Average seasonal profile", template="plotly_dark", color_discrete_sequence=["#f5b642"]), use_container_width=True)

