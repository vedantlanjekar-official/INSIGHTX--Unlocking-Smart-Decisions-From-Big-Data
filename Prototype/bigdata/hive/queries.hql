-- Ad-hoc Hive queries for lab reporting / BI tools

USE marketing_analytics;

-- Top locations by engagement proxy (clicks per impression)
SELECT
  location,
  SUM(clicks) AS c,
  SUM(impressions) AS i,
  CAST(SUM(clicks) AS DOUBLE) / NULLIF(SUM(impressions), 0) AS ctr
FROM user_behavior_events
GROUP BY location
ORDER BY ctr DESC
LIMIT 20;

-- Device mix
SELECT device, COUNT(*) AS events
FROM user_behavior_events
GROUP BY device;
