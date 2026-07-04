import numpy as np
import pandas as pd
import pytest

from analytics.forecasting_engine import error_metrics, forecast_prices, prepare_series


def test_prepare_series_builds_national_daily_mean():
    frame = pd.DataFrame({
        "date": pd.to_datetime(["2026-01-01", "2026-01-01", "2026-01-02", "2026-01-02"]),
        "market": ["A", "B", "A", "B"],
        "price": [100, 200, 110, 220],
    })
    assert prepare_series(frame).tolist() == [150, 165]
    assert prepare_series(frame, "A").tolist() == [100, 110]


def test_error_metrics_are_correct():
    metrics = error_metrics(np.array([100, 110]), np.array([90, 100]))
    assert metrics["MAE"] == 10
    assert metrics["RMSE"] == 10
    assert metrics["MAPE"] == pytest.approx(9.54545, rel=1e-4)


def test_seasonal_naive_forecast_shape_and_intervals():
    index = pd.date_range("2025-01-01", periods=120)
    series = pd.Series(100 + np.sin(np.arange(120) * 2 * np.pi / 7), index=index)
    result = forecast_prices(series, horizon=7, model="7-day seasonal naive", test_days=21)
    assert len(result.forecast) == 7
    assert result.forecast["date"].min() == index[-1] + pd.offsets.Day(1)
    assert (result.forecast["lower"] <= result.forecast["forecast"]).all()
    assert result.metrics["MAE"] < 1e-10


def test_short_series_is_rejected():
    series = pd.Series(range(20), index=pd.date_range("2026-01-01", periods=20))
    with pytest.raises(ValueError, match="observations"):
        forecast_prices(series)
