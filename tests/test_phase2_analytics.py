import pandas as pd
import pytest

from analytics.correlation_engine import return_correlations, rolling_correlation
from analytics.spread_engine import market_spread
from analytics.volatility_engine import volatility_ranking


def prices(days=60):
    dates = pd.date_range("2026-01-01", periods=days)
    return pd.DataFrame({
        "date": list(dates) * 2,
        "market": ["A"] * days + ["B"] * days,
        "price": list(range(100, 100 + days)) + list(range(90, 90 + days)),
    })


def test_return_correlations_and_rolling_series():
    corr = return_correlations(prices(), minimum_observations=10)
    assert corr.loc["A", "B"] > 0.99
    rolling = rolling_correlation(prices(), "A", "B", 14)
    assert rolling["correlation"].dropna().iloc[-1] > 0.99


def test_spread_and_zero_standard_deviation_z_score():
    result = market_spread(prices(), "A", "B", 15)
    assert result["spread"].iloc[-1] == 10
    assert pd.isna(result["z_score"].iloc[-1])


def test_volatility_ranking_has_both_markets():
    ranking = volatility_ranking(prices())
    assert set(ranking["market"]) == {"A", "B"}
    assert ranking["volatility"].ge(0).all()
