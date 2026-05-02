#!/usr/bin/env python3
"""
MapReduce-style batch aggregation for marketing logs (JSON Lines).

Hadoop component: MapReduce (batch)
- Mapper: emits (campaign_id, partial stats) and (user_id bucket, partial stats)
- Reducer: sums metrics

Without a cluster, this script runs the same logic in-process (simulates distributed behavior).
Production: use Hadoop Streaming:

  hadoop jar $HADOOP_MAPRED_HOME/hadoop-streaming.jar \\
    -files mapper.py,reducer.py \\
    -mapper mapper.py \\
    -reducer reducer.py \\
    -input /marketing/raw/behavior/*.jsonl \\
    -output /marketing/processed/mr_stats/run_001
"""
from __future__ import annotations

import argparse
import json
import sys
from collections import defaultdict
from typing import Any, Dict, Iterable, List, Tuple


def parse_line(line: str) -> Dict[str, Any] | None:
    line = line.strip()
    if not line:
        return None
    try:
        return json.loads(line)
    except json.JSONDecodeError:
        return None


def map_records(records: Iterable[Dict[str, Any]]) -> List[Tuple[str, Dict[str, Any]]]:
    """Emit key-value pairs: key = campaign_id or user_id."""
    out: List[Tuple[str, Dict[str, Any]]] = []
    for r in records:
        cid = r.get("campaign_id", "unknown")
        uid = r.get("user_id", "unknown")
        partial = {
            "clicks": int(r.get("clicks", 0)),
            "impressions": int(r.get("impressions", 0)),
            "time_spent": int(r.get("time_spent", 0)),
            "rows": 1,
        }
        out.append((f"campaign:{cid}", partial))
        out.append((f"user:{uid}", partial))
    return out


def reduce_pairs(pairs: List[Tuple[str, Dict[str, Any]]]) -> Dict[str, Dict[str, Any]]:
    acc: Dict[str, Dict[str, int]] = defaultdict(lambda: {"clicks": 0, "impressions": 0, "time_spent": 0, "rows": 0})
    for k, p in pairs:
        a = acc[k]
        a["clicks"] += p["clicks"]
        a["impressions"] += p["impressions"]
        a["time_spent"] += p["time_spent"]
        a["rows"] += p["rows"]
    return dict(acc)


def run_local(input_path: str) -> Dict[str, Dict[str, Any]]:
    records: List[Dict[str, Any]] = []
    with open(input_path, "r", encoding="utf-8") as f:
        for line in f:
            r = parse_line(line)
            if r:
                records.append(r)
    return reduce_pairs(map_records(records))


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--in", dest="inp", required=True)
    p.add_argument("--out", required=True)
    args = p.parse_args()
    result = run_local(args.inp)
    with open(args.out, "w", encoding="utf-8") as f:
        json.dump({"aggregates": result, "engine": "mapreduce-local-sim"}, f, indent=2)
    print(f"Wrote aggregates for {len(result)} keys to {args.out}", file=sys.stderr)


if __name__ == "__main__":
    main()
