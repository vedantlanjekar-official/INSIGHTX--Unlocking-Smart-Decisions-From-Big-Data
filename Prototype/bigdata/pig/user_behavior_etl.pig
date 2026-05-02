/*
Pig Latin ETL — cleans and reshapes raw logs before Hive/HBase load.

Hadoop component: Pig (high-level dataflow for ETL)

Run (cluster):
  pig -f user_behavior_etl.pig
  # params: -param INPUT=/marketing/raw/behavior/*.jsonl -param OUTPUT=/marketing/processed/pig/clean/

Local simulation: use Grunt with same script after registering JSON loader, or run backend ETL.
*/

-- REGISTER piggybank.jar; -- for JsonLoader in real clusters

%default INPUT 'hdfs:///marketing/raw/behavior/*.jsonl';
%default OUTPUT 'hdfs:///marketing/processed/pig/clean/';

-- In production use org.apache.pig.piggybank.storage.JsonLoader or custom UDF
raw = LOAD '$INPUT' USING TextLoader() AS (line:chararray);

parsed = FOREACH raw GENERATE
  REGEX_EXTRACT(line, '"user_id":"([^"]+)"', 1) AS user_id,
  (int)REGEX_EXTRACT(line, '"clicks":(\\d+)', 1) AS clicks,
  (int)REGEX_EXTRACT(line, '"impressions":(\\d+)', 1) AS impressions,
  (int)REGEX_EXTRACT(line, '"time_spent":(\\d+)', 1) AS time_spent,
  REGEX_EXTRACT(line, '"device":"([^"]+)"', 1) AS device,
  REGEX_EXTRACT(line, '"location":"([^"]+)"', 1) AS location,
  REGEX_EXTRACT(line, '"campaign_id":"([^"]+)"', 1) AS campaign_id;

clean = FILTER parsed BY user_id IS NOT NULL AND campaign_id IS NOT NULL;

by_user = GROUP clean BY user_id;
user_roll = FOREACH by_user GENERATE
  group AS user_id,
  SUM(clean.clicks) AS total_clicks,
  SUM(clean.impressions) AS total_impressions,
  SUM(clean.time_spent) AS total_time_spent,
  COUNT(clean) AS sessions;

STORE user_roll INTO '$OUTPUT' USING PigStorage(',');
