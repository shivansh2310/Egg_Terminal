"""Bounded localhost smoke test for V2. Run against a freshly started API."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import math
import statistics
import time

import requests


def main():
    args = argparse.ArgumentParser()
    args.add_argument("--port", type=int, default=8000)
    port = args.parse_args().port
    base = f"http://127.0.0.1:{port}"

    def request(path):
        start = time.perf_counter()
        result = requests.get(base + "/analytics/" + path, timeout=60)
        result.raise_for_status()
        payload = result.json()
        if path.startswith("dashboard"):
            if not payload["snapshot"] or len(result.content) > 100_000:
                raise ValueError("Missing or oversized dashboard")
        elif not payload["stress"] or not 0 <= payload["stress"][-1]["score"] <= 100:
            raise ValueError("Invalid stress response")
        return (time.perf_counter() - start) * 1000, len(result.content)

    for path in ["dashboard", "stress?window=90"]:
        elapsed, size = request(path)
        print(f"{path} first response {elapsed:.0f} ms, {size:,} bytes")
    with ThreadPoolExecutor(max_workers=8) as pool:
        for name, paths in [("cached dashboard", ["dashboard"] * 40),
                            ("shared stress calculation", ["stress?window=89"] * 8)]:
            times = sorted(ms for ms, _ in pool.map(request, paths))
            p95 = times[math.ceil(.95 * len(times)) - 1]
            print(f"{name} · {len(times)} successful requests, median {statistics.median(times):.0f} ms, p95 {p95:.0f} ms")


if __name__ == "__main__":
    main()
