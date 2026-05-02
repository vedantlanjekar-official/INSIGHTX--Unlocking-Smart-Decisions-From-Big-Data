import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** Repo root (parent of backend/) */
export const REPO_ROOT = path.resolve(__dirname, "..", "..");

/**
 * Simulated HDFS namespace on local disk (mirrors paths in bigdata/hdfs/README.md).
 * Production clients use hdfs://namenode/marketing/... ; here we bind the same logical keys.
 */
export const HDFS_SIM_ROOT = path.join(REPO_ROOT, "data", "hdfs", "marketing");

/** MapReduce / Spark / ML outputs consumed by the API */
export const PROCESSED = {
  mr: path.join(REPO_ROOT, "data", "processed", "mr", "latest.json"),
  sparkInsights: path.join(REPO_ROOT, "data", "processed", "spark", "insights.json"),
  segments: path.join(REPO_ROOT, "data", "ml", "segments.json"),
  als: path.join(REPO_ROOT, "data", "ml", "als_recommendations.json"),
};

/** HBase simulation — JSON document store with HBase-like row keys */
export const HBASE_PROFILES_PATH = path.join(REPO_ROOT, "data", "hbase", "user_profiles.json");

/** Solr base URL; when unset, backend uses local inverted-index simulation */
export const SOLR_BASE_URL = process.env.SOLR_BASE_URL || "";
