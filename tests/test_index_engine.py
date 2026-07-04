import pandas as pd
import pytest

from analytics.index_engine import latest_market_snapshot, national_index


def sample_prices():
    return pd.DataFrame({
        "date": pd.to_datetime(["2026-01-01", "2026-01-01", "2026-01-02", "2026-01-02"]),
        "market": ["A", "B", "A", "B"],
        "price": [100, 200, 110, 220],
    })


def test_national_index_is_equal_weighted_and_rebased():
    result = national_index(sample_prices())
    assert result["price"].tolist() == [150, 165]
    assert result["index"].tolist() == pytest.approx([100, 110])


def test_snapshot_uses_latest_market_prices():
    result = latest_market_snapshot(sample_prices()).set_index("market")
    assert result.loc["A", "price"] == 110
    assert round(result.loc["A", "1D"], 2) == 10


def test_custom_weighted_index_renormalizes_available_markets():
    result = national_index(sample_prices(), {"A": 1, "B": 3})
    assert result["price"].tolist() == [175, 192.5]
    assert result["index"].tolist() == pytest.approx([100, 110])
