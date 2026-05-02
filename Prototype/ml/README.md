# Machine Learning Module

## Spark MLlib — User segmentation

Primary pipeline: `../bigdata/spark/mllib_segmentation.py`

- **Training**: KMeans on per-user `(clicks, impressions, time_spent)` vectors with standardization.
- **Prediction**: cluster id per `user_id` written to `data/ml/segments.json` for HBase + Solr indexing.

## Optional — ALS recommendations (campaign affinity)

`recommendations_als.py` builds implicit feedback `(user_id, campaign_id, clicks)` and outputs top-N campaign recommendations per user.

Run order is documented in the root `README.md` pipeline section.
