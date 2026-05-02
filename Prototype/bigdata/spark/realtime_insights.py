#!/usr/bin/env python3
"""
Spark Structured Streaming (or micro-batch) style insights.

Hadoop component: Spark (near real-time analytics)
- Reads JSON Lines from a directory (simulating a landing zone fed by NiFi/Kafka).
- Computes rolling-style aggregates by device and location.

Lab mode: uses SparkSession master local[*]. On YARN: spark-submit --master yarn ...
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from pyspark.sql import SparkSession
from pyspark.sql import functions as F


def main() -> None:
    """
    Requires a local JDK (JAVA_HOME). PySpark cannot start without a JVM.
    """
    p = argparse.ArgumentParser()
    p.add_argument("--input", required=True, help="Directory or file with JSONL behavior logs")
    p.add_argument("--out", required=True, help="Output JSON file for API consumption")
    args = p.parse_args()

    spark = (
        SparkSession.builder.appName("marketing-realtime-insights")
        .master("local[*]")
        .config("spark.sql.shuffle.partitions", "8")
        .getOrCreate()
    )

    path = args.input
    df = spark.read.option("multiLine", "false").json(path)

    by_device = df.groupBy("device").agg(
        F.sum("clicks").alias("total_clicks"),
        F.sum("impressions").alias("total_impressions"),
        F.avg("time_spent").alias("avg_time_spent"),
        F.count("*").alias("events"),
    )

    by_location = df.groupBy("location").agg(
        F.sum("clicks").alias("total_clicks"),
        F.sum("impressions").alias("total_impressions"),
        F.avg("time_spent").alias("avg_time_spent"),
    )

    top_campaigns = (
        df.groupBy("campaign_id")
        .agg(F.sum("clicks").alias("clicks"), F.sum("impressions").alias("impressions"))
        .orderBy(F.desc("clicks"))
        .limit(10)
    )

    payload = {
        "by_device": [r.asDict() for r in by_device.collect()],
        "by_location": [r.asDict() for r in by_location.collect()],
        "top_campaigns": [r.asDict() for r in top_campaigns.collect()],
        "engine": "spark-batch-simulating-stream",
    }

    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    spark.stop()
    print(f"Wrote insights to {args.out}")


if __name__ == "__main__":
    main()
