# Apache Solr — Search over users and campaigns

## Cores

- `marketing_users` — documents: user_id, segment, totals, campaigns_seen
- `marketing_campaigns` — documents: campaign_id, clicks, impressions, ctr

## Quickstart (Docker)

From repo root:

```bash
docker compose up -d solr
```

Create cores and post schema (manual UI at http://localhost:8983/solr/ or use Solr APIs in `scripts/index_solr.py`).

## Fields (users)

- `user_id` (string, unique key)
- `segment` (Tint)
- `total_clicks`, `total_impressions`, `total_time_spent` (Tint)
- `top_campaign` (string)

The Node backend calls Solr JSON request handler when `SOLR_BASE_URL` is set; otherwise it uses a Lucene-style inverted index simulation in-process.
