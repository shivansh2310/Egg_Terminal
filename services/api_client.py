from __future__ import annotations

import os
from dataclasses import dataclass
from datetime import date
from typing import Any

import pandas as pd
import requests


class APIError(RuntimeError):
    """Raised when the price API cannot satisfy a request."""


@dataclass
class EggPriceClient:
    base_url: str = os.getenv("EGG_API_URL", "http://localhost:8000")
    timeout: int = 30

    def __post_init__(self) -> None:
        self.base_url = self.base_url.rstrip("/")

    def _get(self, path: str, params: dict[str, Any] | None = None) -> dict:
        try:
            response = requests.get(
                f"{self.base_url}{path}", params=params, timeout=self.timeout
            )
            response.raise_for_status()
            return response.json()
        except (requests.RequestException, ValueError) as exc:
            raise APIError(f"Could not read {path} from {self.base_url}: {exc}") from exc

    def health(self) -> dict:
        return self._get("/health")

    def markets(self) -> list[str]:
        return self._get("/prices/markets", {"category": "NECC", "active_only": True}).get("markets", [])

    def date_range(self) -> dict[str, str]:
        return self._get("/prices/date-range")

    def index(self, start, end, weighted=False):
        payload = self._get("/analytics/index", {"start_date": start, "end_date": end, "weighted": weighted})
        frame = pd.DataFrame(payload["index"])
        frame["date"] = pd.to_datetime(frame.date)
        return frame

    def snapshot(self, end):
        from datetime import timedelta
        payload = self._get("/analytics/snapshot", {"start_date": end - timedelta(days=30), "end_date": end})
        return pd.DataFrame(payload["snapshot"]).fillna(float("nan"))

    def prices(
        self,
        *,
        start_date: date | str | None = None,
        end_date: date | str | None = None,
        market: str | None = None,
        category: str = "NECC",
        use_filled: bool = False,
        page_size: int = 10_000,
    ) -> pd.DataFrame:
        params: dict[str, Any] = {
            "category": category,
            "use_filled": str(use_filled).lower(),
            "limit": page_size,
            "exact": True,
        }
        for key, value in {
            "start_date": start_date,
            "end_date": end_date,
            "market": market,
        }.items():
            if value is not None:
                params[key] = str(value)

        rows: list[dict] = []
        offset = 0
        while True:
            params["offset"] = offset
            payload = self._get("/prices", params)
            batch = payload.get("data", [])
            rows.extend(batch)
            offset += len(batch)
            if not batch or offset >= payload.get("total", len(rows)):
                break

        frame = pd.DataFrame(rows, columns=["date", "market", "category", "price"])
        if not frame.empty:
            frame["date"] = pd.to_datetime(frame["date"])
            frame["price"] = pd.to_numeric(frame["price"], errors="coerce")
            frame = frame.dropna(subset=["date"])
        return frame

