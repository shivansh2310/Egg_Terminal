"""Compare imputations on reproducible, masked NECC market-day observations.

Each trial scores one withheld interval inside a fully observed window. The
linear, peer and smoothed models are retrospective, never forecasting inputs.
"""
from pathlib import Path

import numpy as np
import pandas as pd


def evaluate(path, trials=500):
    df = pd.read_csv(path)
    prices = df[df.category == "NECC"].pivot(index="date", columns="market", values="price")
    rng = np.random.default_rng(42)
    errors = []
    for width in (1, 2, 3, 5, 7, 15):
        candidates = prices.notna().rolling(width + 8).sum().eq(width + 8)
        indices = np.argwhere(candidates.to_numpy())
        for end, col in indices[rng.choice(len(indices), trials, replace=False)]:
            start = end - width
            window = prices.iloc[start-7:end+1].to_numpy()
            target = window[:, col]
            peers = np.nanmedian(np.delete(window, col, axis=1), axis=1)
            # Random walk Kalman smoother with fixed observation/process variance.
            x, variance, states = target[0], 1.0, []
            for i, quote in enumerate(target):
                variance += 1
                if i < 7 or i == len(target)-1:
                    gain = variance / (variance + 0.25)
                    x += gain * (quote - x)
                    variance *= 1 - gain
                states.append((x, variance))
            smooth = np.empty(width)
            for i in range(width-1, -1, -1):
                prior, var = states[7+i]
                x = prior + var / (var+1) * (x - prior)
                smooth[i] = x
            estimates = {
                "carry": np.repeat(target[6], width),
                "linear": np.linspace(target[6], target[-1], width+2)[1:-1],
                "seasonal": np.resize(target[:7], width),
                "peer median": peers[7:-1] + np.median(target[:7] - peers[:7]),
                "Kalman": smooth,
            }
            for method, predicted in estimates.items():
                delta = predicted - target[7:-1]
                path = np.r_[target[6], predicted, target[-1]]
                vol_delta = np.std(np.diff(np.log(path))) - np.std(np.diff(np.log(target[6:])))
                errors.append((width, method, np.abs(delta).mean(), np.mean(delta**2), delta.mean(), vol_delta))
    scores = pd.DataFrame(errors, columns=["gap", "method", "MAE", "MSE", "bias", "vol_bias"])
    means = scores.groupby(["gap", "method"]).mean()
    means["RMSE"] = means.pop("MSE") ** .5
    return means.round(4)


if __name__ == "__main__":
    print(evaluate(Path(__file__).parents[1] / "egg_api" / "necc_egg_prices_daily.csv"))
