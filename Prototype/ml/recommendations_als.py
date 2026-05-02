#!/usr/bin/env python3
"""
Spark MLlib ALS — implicit feedback recommendations (users -> campaigns).

Training + prediction:
- Prepare ratings from clicks (treated as confidence)
- Train ALS
- Recommend top campaigns per user
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from pyspark.ml.recommendation import ALS
from pyspark.sql import SparkSession
from pyspark.sql import functions as F


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--input", required=True)
    p.add_argument("--out", required=True)
    p.add_argument("--rank", type=int, default=12)
    p.add_argument("--max-iter", type=int, default=10)
    args = p.parse_args()

    spark = SparkSession.builder.appName("marketing-als").master("local[*]").getOrCreate()
    df = spark.read.json(args.input)

    users = df.select(F.hash("user_id").alias("user")).distinct()
    campaigns = df.select(F.hash("campaign_id").alias("item")).distinct()

    ratings = df.select(
        F.hash("user_id").alias("user"),
        F.hash("campaign_id").alias("item"),
        F.col("clicks").cast("float").alias("rating"),
    ).filter(F.col("rating") > 0)

    als = ALS(
        userCol="user",
        itemCol="item",
        ratingCol="rating",
        implicitPrefs=True,
        coldStartStrategy="drop",
        rank=args.rank,
        maxIter=args.max_iter,
        seed=7,
    )
    model = als.fit(ratings)

    user_ids = df.select("user_id").distinct().withColumn("user", F.hash("user_id"))
    recs = model.recommendForUserSubset(user_ids, 5)

    # Join back readable ids (approximate reverse via mapping table)
    mapping = df.select("user_id", F.hash("user_id").alias("user")).distinct()
    exploded = (
        recs.join(mapping, on="user", how="inner")
        .select("user_id", "recommendations")
        .collect()
    )

    # item hash -> campaign_id best-effort map
    camp_map_rows = df.select("campaign_id", F.hash("campaign_id").alias("item")).distinct().collect()
    item_to_campaign = {r["item"]: r["campaign_id"] for r in camp_map_rows}

    out = []
    for row in exploded:
        items = []
        for r in row["recommendations"]:
            cid = item_to_campaign.get(r["item"])
            if cid:
                items.append({"campaign_id": cid, "score": float(r["rating"])})
        out.append({"user_id": row["user_id"], "recommended_campaigns": items})

    Path(args.out).parent.mkdir(parents=True, exist_ok=True)
    Path(args.out).write_text(
        json.dumps({"als_recommendations": out, "engine": "spark-mllib-als"}, indent=2),
        encoding="utf-8",
    )
    spark.stop()
    print(f"Wrote ALS recommendations for {len(out)} users to {args.out}")


if __name__ == "__main__":
    main()
