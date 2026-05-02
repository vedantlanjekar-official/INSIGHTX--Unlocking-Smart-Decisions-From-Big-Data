-- Hive: SQL analytics over large datasets stored in HDFS (ORC/Parquet preferred in prod)
-- Run: hive -f ddl.hql   (after creating HDFS dirs and staging data)

CREATE DATABASE IF NOT EXISTS marketing_analytics
  COMMENT 'Digital marketing warehouse'
  LOCATION 'hdfs:///marketing/hive/warehouse';

USE marketing_analytics;

-- External table over raw JSONL (In production use ORC + partitioning by dt)
DROP TABLE IF EXISTS user_behavior_events;
CREATE EXTERNAL TABLE user_behavior_events (
  user_id STRING,
  clicks INT,
  impressions INT,
  time_spent INT,
  device STRING,
  location STRING,
  campaign_id STRING,
  ts STRING
)
ROW FORMAT SERDE 'org.apache.hive.hcatalog.data.JsonSerDe'
STORED AS TEXTFILE
LOCATION 'hdfs:///marketing/raw/behavior/';

-- Example CTAS for campaign rollups (batch layer)
DROP TABLE IF EXISTS campaign_daily_metrics;
CREATE TABLE campaign_daily_metrics
STORED AS PARQUET
LOCATION 'hdfs:///marketing/processed/hive/campaign_daily_metrics/'
AS
SELECT
  campaign_id,
  COUNT(*) AS events,
  SUM(clicks) AS total_clicks,
  SUM(impressions) AS total_impressions,
  AVG(time_spent) AS avg_time_spent
FROM user_behavior_events
GROUP BY campaign_id;
