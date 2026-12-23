from __future__ import annotations

from datetime import date

import pandas as pd
import streamlit as st

from services.api_client import EggPriceClient


@st.cache_data(ttl=900, show_spinner=False)
def load_prices(api_url: str, start: date, end: date, market: str | None = None) -> pd.DataFrame:
    return EggPriceClient(api_url).prices(start_date=start, end_date=end, market=market)


@st.cache_data(ttl=900, show_spinner=False)
def load_metadata(api_url: str) -> tuple[dict, list[str]]:
    client = EggPriceClient(api_url)
    return client.date_range(), client.markets()



@st.cache_data(ttl=900, show_spinner=False)
def load_index(api_url: str, start: date, end: date, weighted: bool = False):
    return EggPriceClient(api_url).index(start, end, weighted)


@st.cache_data(ttl=900, show_spinner=False)
def load_snapshot(api_url: str, end: date):
    return EggPriceClient(api_url).snapshot(end)
