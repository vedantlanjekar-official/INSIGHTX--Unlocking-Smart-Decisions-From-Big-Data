#!/usr/bin/env python3
"""
Spark MLlib — user segmentation via KMeans on engineered features.

Pipeline:
1. Load JSONL behavior logs
2. Aggregate per user_id (VectorAssembler features: clicks, impressions, time_spent)
3. Train KMeans
4. Save model + write predictions (user_id -> cluster) for HBase/Solr/API

Hadoop: Spark on YARN in production; model path on HDFS (e.g. hdfs:///marketing/models/kmeans_v1).
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from pyspark.ml import Pipeline
from pyspark.ml.clustering import KMeans
from pyspark.ml.feature import StandardScaler, VectorAssembler
from pyspark.sql import SparkSession
from pyspark.sql import functions as F


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--input", required=True)
    p.add_argument("--out-predictions", required=True)
    p.add_argument("--out-model", default="")
    p.add_argument("--k", type=int, default=4)
    args = p.parse_args()

    spark = SparkSession.builder.appName("marketing-mllib-segmentation").master("local[*]").getOrCreate()
    df = spark.read.json(args.input)

    user_features = (
        df.groupBy("user_id")
        .agg(
            F.sum("clicks").alias("clicks"),
            F.sum("impressions").alias("impressions"),
            F.sum("time_spent").alias("time_spent"),
        )
        .filter(F.col("impressions") > 0)
    )

    assembler = VectorAssembler(inputCols=["clicks", "impressions", "time_spent"], outputCol="raw_features")
    scaler = StandardScaler(inputCol="raw_features", outputCol="features", withStd=True, withMean=True)
    kmeans = KMeans(featuresCol="features", predictionCol="segment", k=args.k, seed=7)
    pipeline = Pipeline(stages=[assembler, scaler, kmeans])
    model = pipeline.fit(user_features)
    pred = model.transform(user_features).select("user_id", "clicks", "impressions", "time_spent", "segment")

    rows = [r.asDict() for r in pred.collect()]
    Path(args.out_predictions).parent.mkdir(parents=True, exist_ok=True)
    Path(args.out_predictions).write_text(
        json.dumps({"segments": rows, "engine": "spark-mllib-kmeans"}, indent=2),
        encoding="utf-8",
    )

    if args.out_model:
        model.write().overwrite().save(args.out_model)

    spark.stop()
    print(f"Wrote {len(rows)} user segment predictions to {args.out_predictions}")


if __name__ == "__main__":
    main()
