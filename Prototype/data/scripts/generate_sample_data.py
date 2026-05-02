#!/usr/bin/env python3
"""
Generate realistic user behavior logs for the digital marketing analytics pipeline.

Output: JSON Lines to stdout or --out path (used before HDFS put / local ingest).
Fields: user_id, clicks, impressions, time_spent, device, location, campaign_id, ts
"""
from __future__ import annotations

import argparse
import json
import random
from datetime import datetime, timedelta

DEVICES = ["mobile", "desktop", "tablet"]
LOCATIONS = ["US-NY", "US-CA", "US-TX", "UK-LON", "DE-BER", "IN-MUM", "BR-SP", "JP-TKY"]
CAMPAIGNS = ["cmp_spring_sale", "cmp_brand_awareness", "cmp_retention", "cmp_cross_sell"]


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--rows", type=int, default=5000)
    p.add_argument("--out", type=str, default="")
    p.add_argument("--seed", type=int, default=42)
    args = p.parse_args()
    rng = random.Random(args.seed)
    base = datetime(2026, 1, 1)

    lines = []
    for i in range(args.rows):
        uid = f"u_{rng.randint(1, 800):05d}"
        clicks = rng.choices([0, 1, 2, 3, 5, 8], weights=[10, 25, 20, 15, 15, 15])[0]
        impressions = max(clicks, rng.randint(1, 40))
        time_spent = int(rng.lognormvariate(3.2, 0.6))  # seconds-ish
        time_spent = max(5, min(time_spent, 3600))
        row = {
            "user_id": uid,
            "clicks": clicks,
            "impressions": impressions,
            "time_spent": time_spent,
            "device": rng.choice(DEVICES),
            "location": rng.choice(LOCATIONS),
            "campaign_id": rng.choice(CAMPAIGNS),
            "ts": (base + timedelta(seconds=rng.randint(0, 86400 * 90))).isoformat() + "Z",
        }
        lines.append(json.dumps(row))

    text = "\n".join(lines) + "\n"
    if args.out:
        with open(args.out, "w", encoding="utf-8") as f:
            f.write(text)
        print(f"Wrote {args.rows} rows to {args.out}")
    else:
        print(text, end="")


if __name__ == "__main__":
    main()
