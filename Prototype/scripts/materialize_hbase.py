#!/usr/bin/env python3
"""Materialize simulated HBase user_profiles.json from segments + raw JSONL (top campaign per user)."""
from __future__ import annotations

import argparse
import json
from collections import defaultdict
from pathlib import Path


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--raw", required=True)
    p.add_argument("--segments", required=True)
    p.add_argument("--out", required=True)
    args = p.parse_args()

    camp_clicks = defaultdict(lambda: defaultdict(int))
    with open(args.raw, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            r = json.loads(line)
            uid = r["user_id"]
            camp_clicks[uid][r.get("campaign_id", "unknown")] += int(r.get("clicks", 0))

    segments = json.loads(Path(args.segments).read_text(encoding="utf-8"))["segments"]
    profiles = []
    for s in segments:
        uid = s["user_id"]
        top_c = None
        best = -1
        for c, v in camp_clicks.get(uid, {}).items():
            if v > best:
                best = v
                top_c = c
        profiles.append(
            {
                "user_id": uid,
                "m": {
                    "segment": str(int(s["segment"])),
                    "total_clicks": str(int(s["clicks"])),
                    "total_impressions": str(int(s["impressions"])),
                    "total_time_spent": str(int(s["time_spent"])),
                    "top_campaign": top_c or "",
                },
            }
        )

    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps({"profiles": profiles}, indent=2), encoding="utf-8")
    print(f"Wrote {len(profiles)} profiles to {args.out}")


if __name__ == "__main__":
    main()
