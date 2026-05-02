#!/usr/bin/env python3
"""
Spark-equivalent analytics output without a JVM (lab / CI friendly).

Use this when Java is not installed. The JSON schema matches realtime_insights.py
so the backend and Hive/Pig downstream contracts stay stable.
"""
from __future__ import annotations

import argparse
import json
from collections import defaultdict
from pathlib import Path


def load_records(path: str) -> list[dict]:
    p = Path(path)
    lines = p.read_text(encoding="utf-8").splitlines() if p.is_file() else []
    out = []
    for line in lines:
        line = line.strip()
        if not line:
            continue
        out.append(json.loads(line))
    return out


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--input", required=True)
    ap.add_argument("--out", required=True)
    args = ap.parse_args()

    rows = load_records(args.input)
    by_device = defaultdict(lambda: {"clicks": 0, "impressions": 0, "time_spent": 0.0, "n": 0})
    by_location = defaultdict(lambda: {"clicks": 0, "impressions": 0, "time_spent": 0.0, "n": 0})
    by_campaign = defaultdict(lambda: {"clicks": 0, "impressions": 0})

    for r in rows:
        d = r.get("device", "unknown")
        loc = r.get("location", "unknown")
        camp = r.get("campaign_id", "unknown")
        c = int(r.get("clicks", 0))
        i = int(r.get("impressions", 0))
        t = int(r.get("time_spent", 0))
        by_device[d]["clicks"] += c
        by_device[d]["impressions"] += i
        by_device[d]["time_spent"] += t
        by_device[d]["n"] += 1
        by_location[loc]["clicks"] += c
        by_location[loc]["impressions"] += i
        by_location[loc]["time_spent"] += t
        by_location[loc]["n"] += 1
        by_campaign[camp]["clicks"] += c
        by_campaign[camp]["impressions"] += i

    payload = {
        "by_device": [
            {
                "device": k,
                "total_clicks": v["clicks"],
                "total_impressions": v["impressions"],
                "avg_time_spent": v["time_spent"] / v["n"] if v["n"] else 0.0,
                "events": v["n"],
            }
            for k, v in sorted(by_device.items())
        ],
        "by_location": [
            {
                "location": k,
                "total_clicks": v["clicks"],
                "total_impressions": v["impressions"],
                "avg_time_spent": v["time_spent"] / v["n"] if v["n"] else 0.0,
            }
            for k, v in sorted(by_location.items())
        ],
        "top_campaigns": sorted(
            [{"campaign_id": k, "clicks": v["clicks"], "impressions": v["impressions"]} for k, v in by_campaign.items()],
            key=lambda x: x["clicks"],
            reverse=True,
        )[:10],
        "engine": "standalone-python-simulating-spark",
    }

    outp = Path(args.out)
    outp.parent.mkdir(parents=True, exist_ok=True)
    outp.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(f"Wrote insights to {args.out}")


if __name__ == "__main__":
    main()
