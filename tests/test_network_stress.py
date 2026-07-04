import numpy as np
import pandas as pd

from analytics.network_engine import centrality_table, correlation_network, lead_lag_network
from analytics.stress_engine import market_stress_index


def market_data(days=500):
    rng = np.random.default_rng(7)
    dates = pd.date_range("2024-01-01", periods=days)
    common = rng.normal(0, 0.01, days)
    frames = []
    for name, noise in (("A", 0.001), ("B", 0.002), ("C", 0.02)):
        returns = common + rng.normal(0, noise, days)
        frames.append(pd.DataFrame({"date": dates, "market": name, "price": 100 * np.exp(np.cumsum(returns))}))
    return pd.concat(frames, ignore_index=True)


def test_correlation_network_and_centrality():
    graph = correlation_network(market_data(), threshold=0.8)
    assert graph.has_edge("A", "B")
    ranking = centrality_table(graph)
    assert set(ranking["market"]) == {"A", "B", "C"}
    assert ranking["degree"].between(0, 1).all()


def test_lead_lag_network_is_directed():
    graph = lead_lag_network(market_data(), lag=1, threshold=0.1)
    assert graph.is_directed()


def test_stress_index_has_bounded_score_and_regimes():
    result = market_stress_index(market_data()).dropna(subset=["score"])
    assert not result.empty
    assert result["score"].between(0, 100).all()
    assert set(result["regime"]).issubset({"Normal", "Watch", "Stress"})
