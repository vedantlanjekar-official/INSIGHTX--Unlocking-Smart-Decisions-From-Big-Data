# HDFS — Raw User Behavior Storage

## Role in architecture

Raw JSON Lines logs land in HDFS for durable, replicated storage and downstream batch jobs (MapReduce, Spark, Hive external tables).

## Logical paths (mirrored locally under `data/hdfs/` for lab / no-cluster mode)

| HDFS path | Purpose |
|-----------|---------|
| `/marketing/raw/behavior/` | Append-only user behavior JSONL |
| `/marketing/processed/mr_stats/` | MapReduce aggregate outputs |
| `/marketing/processed/spark_insights/` | Spark structured parquet/JSON |
| `/marketing/hive/warehouse/` | Hive table location (when using external tables) |

## Production commands (reference)

```bash
hdfs dfs -mkdir -p /marketing/raw/behavior
hdfs dfs -put local_behavior.jsonl /marketing/raw/behavior/events_$(date +%s).jsonl
hdfs dfs -ls /marketing/raw/behavior
```

Local simulation: the Node backend writes to `../../data/hdfs/marketing/raw/behavior/` using the same path semantics.
