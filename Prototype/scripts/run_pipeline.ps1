$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

Write-Host "== 1) Generate sample data ==" -ForegroundColor Cyan
python ".\data\scripts\generate_sample_data.py" --rows 8000 --out ".\data\hdfs\marketing\raw\behavior\events_lab.jsonl"

Write-Host "== 2) MapReduce batch stats ==" -ForegroundColor Cyan
New-Item -ItemType Directory -Force -Path ".\data\processed\mr" | Out-Null
python ".\bigdata\mapreduce\batch_stats_mr.py" --in ".\data\hdfs\marketing\raw\behavior\events_lab.jsonl" --out ".\data\processed\mr\latest.json"

Write-Host "== 3) Spark insights (stdlib local engine; use realtime_insights.py when Java/YARN available) ==" -ForegroundColor Cyan
python ".\bigdata\spark\realtime_insights_standalone.py" --input ".\data\hdfs\marketing\raw\behavior\events_lab.jsonl" --out ".\data\processed\spark\insights.json"

Write-Host "== 4) Spark MLlib segmentation (stdlib KMeans; use mllib_segmentation.py with JDK) ==" -ForegroundColor Cyan
New-Item -ItemType Directory -Force -Path ".\data\ml" | Out-Null
python ".\ml\segmentation_standalone.py" --input ".\data\hdfs\marketing\raw\behavior\events_lab.jsonl" --out ".\data\ml\segments.json"

Write-Host "== 5) Recommendations (stdlib implicit scores; use recommendations_als.py with JDK) ==" -ForegroundColor Cyan
python ".\ml\recommendations_standalone.py" --input ".\data\hdfs\marketing\raw\behavior\events_lab.jsonl" --out ".\data\ml\als_recommendations.json"

Write-Host "== 6) Materialize HBase simulation (JSON) ==" -ForegroundColor Cyan
python ".\scripts\materialize_hbase.py" --raw ".\data\hdfs\marketing\raw\behavior\events_lab.jsonl" --segments ".\data\ml\segments.json" --out ".\data\hbase\user_profiles.json"

Write-Host "Optional: POST http://localhost:4000/internal/refresh-hbase-from-ml to upsert from segments only" -ForegroundColor Yellow

Write-Host "Done. Start backend: cd backend; npm install; npm start" -ForegroundColor Green
