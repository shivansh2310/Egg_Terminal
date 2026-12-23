import numpy as np
import pandas as pd

from analytics.research_engine import cointegration_test, principal_components, structural_breaks, volatility_regimes


def related_prices(days=400):
    rng = np.random.default_rng(12)
    dates = pd.date_range("2025-01-01", periods=days)
    trend = 100 + np.cumsum(rng.normal(0, 1, days))
    frames = []
    for market, values in (
        ("A", trend),
        ("B", trend * 1.2 + rng.normal(0, .3, days)),
        ("C", 80 + np.cumsum(rng.normal(0, 1, days))),
    ):
        frames.append(pd.DataFrame({"date": dates, "market": market, "price": values}))
    return pd.concat(frames, ignore_index=True)


def test_pca_outputs_variance_and_market_loadings():
    summary, loadings = principal_components(related_prices(), components=2)
    assert len(summary) == 2
    assert summary["explained_variance"].between(0, 1).all()
    assert summary["cumulative_variance"].is_monotonic_increasing
    assert set(loadings["market"]) == {"A", "B", "C"}


def test_related_series_are_cointegrated():
    result = cointegration_test(related_prices(), "A", "B")
    assert result["cointegrated"]
    assert result["p_value"] < 0.05


def test_structural_break_finds_large_level_shift():
    dates = pd.date_range("2024-01-01", periods=300)
    series = pd.Series(np.r_[np.full(150, 100.0), np.full(150, 160.0)], index=dates)
    result = structural_breaks(series, window=30, threshold=2, minimum_gap=30)
    assert not result.empty
    assert abs((result.iloc[0]["date"] - dates[150]).days) <= 60


def test_volatility_regimes_are_valid():
    rng = np.random.default_rng(3)
    dates = pd.date_range("2024-01-01", periods=500)
    series = pd.Series(100 * np.exp(np.cumsum(rng.normal(0, .01, 500))), index=dates)
    result = volatility_regimes(series).dropna()
    assert set(result["regime"]) == {"Low", "Normal", "High"}


def test_pca_uses_common_dates_and_excludes_sparse_and_constant_series():
    prices = related_prices(100)
    prices.loc[prices.index[50], "price"] = np.nan
    sparse = prices[prices.market == "A"].iloc[:42].assign(market="Sparse")
    constant = prices[prices.market == "B"].assign(market="Constant", price=50)
    summary, loadings = principal_components(pd.concat([prices, sparse, constant]))
    assert set(loadings.market) == {"A", "B", "C"}
    # Missing day 50 removes both adjacent returns, not just the missing price.
    assert summary.attrs["observations"] == 97
    matrix = prices.pivot(index="date", columns="market", values="price")
    complete = matrix.pct_change(fill_method=None).dropna()
    eigenvalues = np.linalg.eigvalsh(complete.corr())[::-1]
    np.testing.assert_allclose(summary.explained_variance, eigenvalues / eigenvalues.sum())


def test_pca_refuses_short_or_constant_samples():
    assert principal_components(related_prices(30))[0].empty
    assert principal_components(related_prices().assign(price=400))[0].empty
