#!/usr/bin/env python3
"""
KMeans user segmentation without Spark (same output shape as mllib_segmentation.py).

Features per user: [clicks, impressions, time_spent] scaled with z-score using population stats.
"""
from __future__ import annotations

import argparse
import json
import math
import random
from collections import defaultdict
from pathlib import Path


def load_rows(path: str) -> list[dict]:
    lines = Path(path).read_text(encoding="utf-8").splitlines()
    out = []
    for line in lines:
        line = line.strip()
        if not line:
            continue
        out.append(json.loads(line))
    return out


def aggregate_users(rows: list[dict]) -> dict[str, dict]:
    acc = defaultdict(lambda: {"clicks": 0, "impressions": 0, "time_spent": 0})
    for r in rows:
        uid = r["user_id"]
        acc[uid]["clicks"] += int(r.get("clicks", 0))
        acc[uid]["impressions"] += int(r.get("impressions", 0))
        acc[uid]["time_spent"] += int(r.get("time_spent", 0))
    return dict(acc)


def zscore(vals: list[float]) -> tuple[list[float], float, float]:
    m = sum(vals) / len(vals)
    var = sum((v - m) ** 2 for v in vals) / max(1, (len(vals) - 1))
    s = math.sqrt(var) or 1.0
    return [(v - m) / s for v in vals], m, s


def dist2(a: tuple[float, float, float], b: tuple[float, float, float]) -> float:
    return sum((x - y) ** 2 for x, y in zip(a, b))


def kmeans(points: list[tuple[str, tuple[float, float, float]]], k: int, seed: int = 7) -> dict[str, int]:
    rng = random.Random(seed)
    pts = [p for p in points]
    rng.shuffle(pts)
    centers = [p[1] for p in pts[:k]]
    assign = {uid: 0 for uid, _ in points}
    for _ in range(25):
        # assign
        for uid, vec in points:
            assign[uid] = min(range(k), key=lambda j: dist2(vec, centers[j]))
        # update
        buckets = [[] for _ in range(k)]
        for uid, vec in points:
            buckets[assign[uid]].append(vec)
        for j in range(k):
            if buckets[j]:
                centers[j] = tuple(sum(v[i] for v in buckets[j]) / len(buckets[j]) for i in range(3))
    return assign


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--input", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--k", type=int, default=4)
    args = ap.parse_args()

    rows = load_rows(args.input)
    users = aggregate_users(rows)
    uids = sorted(users.keys())
    clicks = [float(users[u]["clicks"]) for u in uids]
    imps = [float(users[u]["impressions"]) for u in uids]
    ts = [float(users[u]["time_spent"]) for u in uids]
    zc, _, _ = zscore(clicks)
    zi, _, _ = zscore(imps)
    zt, _, _ = zscore(ts)
    points = [(uids[i], (zc[i], zi[i], zt[i])) for i in range(len(uids))]
    assign = kmeans(points, min(args.k, len(points)), seed=7)

    segments = []
    for u in uids:
        vec = users[u]
        segments.append(
            {
                "user_id": u,
                "clicks": int(vec["clicks"]),
                "impressions": int(vec["impressions"]),
                "time_spent": int(vec["time_spent"]),
                "segment": int(assign[u]),
            }
        )

    Path(args.out).parent.mkdir(parents=True, exist_ok=True)
    Path(args.out).write_text(
        json.dumps({"segments": segments, "engine": "standalone-kmeans"}, indent=2),
        encoding="utf-8",
    )
    print(f"Wrote {len(segments)} segments to {args.out}")


if __name__ == "__main__":
    main()
