#!/usr/bin/env python3
"""
Lightweight campaign recommendations without Spark ALS (implicit-feedback style).

Scores (user, campaign) by sum(clicks) and returns top-N campaigns per user.
Output shape matches recommendations_als.py closely enough for the API layer.
"""
from __future__ import annotations

import argparse
import json
from collections import defaultdict
from pathlib import Path


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--input", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--topn", type=int, default=5)
    args = ap.parse_args()

    scores = defaultdict(lambda: defaultdict(float))
    lines = Path(args.input).read_text(encoding="utf-8").splitlines()
    for line in lines:
        line = line.strip()
        if not line:
            continue
        r = json.loads(line)
        uid = r["user_id"]
        camp = r.get("campaign_id", "unknown")
        scores[uid][camp] += float(r.get("clicks", 0)) + 0.1  # smoothing

    out = []
    for uid, camp_map in scores.items():
        ranked = sorted(camp_map.items(), key=lambda kv: kv[1], reverse=True)[: args.topn]
        out.append(
            {
                "user_id": uid,
                "recommended_campaigns": [{"campaign_id": c, "score": float(s)} for c, s in ranked],
            }
        )

    Path(args.out).parent.mkdir(parents=True, exist_ok=True)
    Path(args.out).write_text(
        json.dumps({"als_recommendations": out, "engine": "standalone-implicit-scores"}, indent=2),
        encoding="utf-8",
    )
    print(f"Wrote recommendations for {len(out)} users to {args.out}")


if __name__ == "__main__":
    main()
