#!/usr/bin/env python3
"""
Post HBase-sim profiles into Solr for full-text / faceted search.

Prereq: docker compose up -d solr (see bigdata/solr/README.md)
"""
from __future__ import annotations

import argparse
import json
import urllib.request


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--solr", default="http://localhost:8983/solr/marketing_users")
    ap.add_argument("--profiles", required=True)
    args = ap.parse_args()

    doc = json.loads(open(args.profiles, "r", encoding="utf-8").read())
    docs = []
    for p in doc.get("profiles", []):
        docs.append(
            {
                "id": p["user_id"],
                "user_id": p["user_id"],
                "segment": int(p["m"].get("segment", "0") or 0),
                "total_clicks": int(p["m"].get("total_clicks", "0") or 0),
                "total_impressions": int(p["m"].get("total_impressions", "0") or 0),
                "total_time_spent": int(p["m"].get("total_time_spent", "0") or 0),
                "top_campaign": p["m"].get("top_campaign", ""),
            }
        )

    payload = json.dumps(docs).encode("utf-8")
    req = urllib.request.Request(
        f"{args.solr}/update?commit=true",
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        print(resp.read().decode("utf-8"))


if __name__ == "__main__":
    main()
