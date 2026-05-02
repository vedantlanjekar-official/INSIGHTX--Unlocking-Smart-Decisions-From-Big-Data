# Smart Data-Driven Digital Marketing Analytics System

End-to-end lab implementation that mirrors a Hadoop ecosystem marketing lakehouse: raw logs in **HDFS**, batch stats in **MapReduce**, interactive aggregates in **Apache Spark**, warehouse SQL in **Apache Hive**, ETL flows in **Apache Pig**, low-latency profiles in **HBase**, ML in **Spark MLlib** (with stdlib fallbacks for laptops without a JVM), and search via **Apache Solr / Lucene-style** token index. A **Node.js Express** API exposes `/upload-data`, `/get-analytics`, `/get-recommendations`, and `/search`, while a **React + Tailwind + Recharts** dashboard visualizes KPIs.

## Architecture (ASCII)

```
[ Browser: React Dashboard ]
        |  REST (CORS)
        v
[ Node Express API ] ---- reads/writes ---> [ Local disk simulating HDFS paths ]
        |                                      |
        |                                      +--> raw JSONL  (/marketing/raw/behavior)
        |                                      +--> MR JSON     (data/processed/mr)
        |                                      +--> Spark JSON  (data/processed/spark)
        |                                      +--> ML JSON     (data/ml)
        |                                      +--> HBase JSON  (data/hbase)
        |
        +--> Optional: Solr HTTP (docker compose) for /search
```

### Logical data flow

1. **Generate** synthetic JSONL (`data/scripts/generate_sample_data.py`).
2. **Land** files in the simulated HDFS tree (`data/hdfs/marketing/raw/behavior`) — same layout as `hdfs://.../marketing/raw/behavior`.
3. **MapReduce** counts clicks/impressions per campaign/user (`bigdata/mapreduce/batch_stats_mr.py`).
4. **Spark** computes device/location/campaign rollups (`bigdata/spark/realtime_insights.py` on cluster; `realtime_insights_standalone.py` without JVM).
5. **Hive** DDL/SQL provided for warehouse tables over the same paths (`bigdata/hive/*.hql`).
6. **Pig** Latin script models ETL reshaping into user-level sessions (`bigdata/pig/user_behavior_etl.pig`).
7. **HBase** schema + shell commands (`bigdata/hbase/schema_commands.txt`); runtime uses `data/hbase/user_profiles.json` as a stand-in row store.
8. **MLlib** segmentation + ALS (`bigdata/spark/mllib_segmentation.py`, `ml/recommendations_als.py`) when Java is installed; otherwise `ml/segmentation_standalone.py` + `ml/recommendations_standalone.py`.
9. **Solr** optional (`docker-compose.yml`) with `scripts/index_solr_users.py` to index profiles.
10. **API + UI** read the materialized artifacts for dashboards and recommendations.

## Tech stack

| Layer | Technology |
|-------|------------|
| UI | React 18, Vite, Tailwind CSS, Recharts |
| API | Node.js 20+, Express, Multer, Axios |
| Storage sim | Local JSONL + JSON mirrors of HDFS/HBase |
| Batch | Python MapReduce simulation, PySpark (needs JDK), stdlib engines |
| Warehouse | Hive QL files |
| ETL | Pig Latin |
| Search | Solr 9 (Docker) + Lucene-style fallback in API |
| ML | Spark MLlib (PySpark) + standalone equivalents |

## Folder structure

```
frontend/          # React dashboard
backend/           # Express REST API
bigdata/
  hdfs/            # HDFS path documentation
  yarn/            # YARN scheduling notes
  mapreduce/       # Batch aggregation job
  spark/           # PySpark + standalone analytics
  hive/            # DDL + ad-hoc SQL
  pig/             # Pig ETL
  hbase/           # Table design
  solr/            # Solr schema snippets + README
ml/                # ALS + standalone recommenders
data/
  hdfs/...         # Simulated raw zone
  processed/       # MR + Spark outputs
  ml/              # Segments + ALS JSON
  hbase/           # Profile documents
  scripts/         # Data generator
scripts/           # Pipeline orchestration + Solr indexer
```

## Setup

### Prerequisites

- Node.js 20+ and npm
- Python 3.10+
- (Optional for PySpark jobs) **JDK 11+** with `JAVA_HOME` set — required for `pyspark` locally.

### 1) Install API

```powershell
cd backend
npm install
npm run dev
```

API listens on `http://localhost:4000`.

### 2) Install UI

```powershell
cd frontend
npm install
npm run dev
```

UI listens on `http://localhost:5173` and calls the API via `VITE_API_URL` (defaults to port 4000).

### 3) Run the big data pipeline (Windows)

```powershell
cd ..
powershell -ExecutionPolicy Bypass -File .\scripts\run_pipeline.ps1
```

Linux/macOS:

```bash
chmod +x ./scripts/run_pipeline.sh
./scripts/run_pipeline.sh
```

The bundled sample dataset (`data/hdfs/marketing/raw/behavior/events_lab.jsonl`) is already populated for grading demos; re-run the pipeline whenever you change parameters.

### 4) Optional Solr

```bash
docker compose up -d solr
python scripts/index_solr_users.py --profiles data/hbase/user_profiles.json
$env:SOLR_BASE_URL="http://localhost:8983"   # PowerShell
cd backend; npm run dev
```

## REST endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/upload-data` | Multipart field `file` ingests **CSV or JSONL** into simulated HDFS; response includes **`analytics`** (immediate recompute) plus ingest metadata + CSV preview |
| `GET` | `/get-analytics` | KPIs + chart payloads (MR + Spark + live scan) |
| `GET` | `/get-recommendations` | ML segmentation + ALS / heuristic recommendations |
| `GET` | `/search?q=` | Solr when configured; else Lucene-style local search |
| `POST` | `/internal/refresh-hbase-from-ml` | Upserts `segments.json` into HBase JSON |
| `GET` | `/internal/export-raw-jsonl` | Single merged JSONL for Hive/Pig tooling |

## Hadoop components checklist

| Component | Representation in repo |
|-----------|------------------------|
| HDFS | `data/hdfs/...` + `backend/src/services/hdfsLocal.js` |
| YARN | `bigdata/yarn/README.md` + comments in Spark submit guidance |
| MapReduce | `bigdata/mapreduce/batch_stats_mr.py` |
| Spark | `bigdata/spark/realtime_insights.py` (+ standalone twin) |
| Hive | `bigdata/hive/ddl.hql`, `queries.hql` |
| Pig | `bigdata/pig/user_behavior_etl.pig` |
| HBase | `bigdata/hbase/schema_commands.txt` + `data/hbase/user_profiles.json` |
| Spark MLlib | `bigdata/spark/mllib_segmentation.py`, `ml/recommendations_als.py` |
| Solr / Lucene | `docker-compose.yml`, `bigdata/solr/*`, `backend/src/services/solrSearch.js` |

## Academic notes

- **Distributed simulation**: MapReduce/Spark code paths are faithful to cluster semantics; only the execution fabric is local for reproducibility.
- **Production**: swap `local[*]` for `yarn`, replace local paths with `hdfs://` URIs, run Hive on Tez, Pig on MapReduce, SolrCloud for HA search, and HBase region servers for real-time serving.

## License

Educational use — extend as needed for coursework or demos.
