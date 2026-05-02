#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

echo "== 1) Generate sample data =="
python3 ./data/scripts/generate_sample_data.py --rows 8000 --out ./data/hdfs/marketing/raw/behavior/events_lab.jsonl

echo "== 2) MapReduce batch stats =="
mkdir -p ./data/processed/mr
python3 ./bigdata/mapreduce/batch_stats_mr.py --in ./data/hdfs/marketing/raw/behavior/events_lab.jsonl --out ./data/processed/mr/latest.json

echo "== 3) Spark insights (stdlib local engine) =="
python3 ./bigdata/spark/realtime_insights_standalone.py --input ./data/hdfs/marketing/raw/behavior/events_lab.jsonl --out ./data/processed/spark/insights.json

echo "== 4) Spark MLlib segmentation (stdlib KMeans) =="
mkdir -p ./data/ml
python3 ./ml/segmentation_standalone.py --input ./data/hdfs/marketing/raw/behavior/events_lab.jsonl --out ./data/ml/segments.json

echo "== 5) Recommendations (stdlib) =="
python3 ./ml/recommendations_standalone.py --input ./data/hdfs/marketing/raw/behavior/events_lab.jsonl --out ./data/ml/als_recommendations.json

echo "== 6) Materialize HBase simulation (JSON) =="
python3 ./scripts/materialize_hbase.py --raw ./data/hdfs/marketing/raw/behavior/events_lab.jsonl --segments ./data/ml/segments.json --out ./data/hbase/user_profiles.json

echo "Done."
