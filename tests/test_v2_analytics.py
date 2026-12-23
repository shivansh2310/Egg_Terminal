import numpy as np
import pandas as pd
import pytest

from analytics.correlation_engine import price_matrix
from analytics.forecasting_engine import forecast_prices, prepare_series
from analytics.index_engine import national_index, latest_market_snapshot
from analytics.stress_engine import _mean_correlation


def test_market_entry_and_exit_do_not_cause_index_jumps():
    data = pd.DataFrame({
        "date": pd.to_datetime(["2026-01-01", "2026-01-02", "2026-01-02", "2026-01-03"]),
        "market": ["A", "A", "B", "B"], "price": [100, 110, 220, 220],
    })
    for weights in (None, {"A": 1, "B": 3}):
        index = national_index(data, weights)
        assert index["index"].tolist() == pytest.approx([100, 110, 110])
        assert index.coverage.tolist() == [1, 2, 1]
        assert index.price.iloc[-1] == 220
    assert latest_market_snapshot(data).market.tolist() == ["B"]


def test_calendar_gaps_are_not_filled_or_counted_as_daily_changes():
    data = pd.DataFrame({"date": pd.to_datetime(["2026-01-01", "2026-01-03"]),
                         "market": "A", "price": [100, 125]})
    assert pd.isna(price_matrix(data).iloc[1, 0])
    assert pd.isna(latest_market_snapshot(data).iloc[0]["1D"])


def test_forecast_gaps_are_causal_and_raw_holdouts_are_scored():
    series = pd.Series(np.arange(80, dtype=float) + 100, index=pd.date_range("2026-01-01", periods=80))
    series.iloc[-8] = np.nan
    data = series.rename("price").rename_axis("date").reset_index().assign(market="A")
    prepared = prepare_series(data, "A")
    assert pd.isna(prepared.iloc[-8])
    result = forecast_prices(prepared, 7, "7-day seasonal naive", test_days=7, folds=3)
    assert np.isfinite(result.metrics["MAE"])
    data.loc[79, "price"] = np.nan
    assert prepare_series(data, "A").empty


def test_fast_stress_correlations_match_pairwise_reference():
    x = pd.DataFrame(np.random.default_rng(42).normal(size=(65, 4)))
    x.iloc[::4, 2] = np.nan
    x[4] = 0
    expected = []
    for i in range(len(x)):
        corr = x.iloc[max(0, i-13):i+1].corr(min_periods=7).to_numpy()
        vals = corr[np.triu_indices_from(corr, 1)]
        expected.append(np.nanmean(vals) if np.isfinite(vals).any() else np.nan)
    np.testing.assert_allclose(_mean_correlation(x, 14), expected, equal_nan=True, atol=1e-10)
