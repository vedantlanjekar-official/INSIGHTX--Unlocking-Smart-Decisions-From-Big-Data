import fs from "fs/promises";
import path from "path";
import { parseMarketingCsv, recordsToJsonl } from "./csvIngest.js";
import { HDFS_SIM_ROOT } from "../config.js";

const RAW_BEHAVIOR_DIR = path.join(HDFS_SIM_ROOT, "raw", "behavior");

/**
 * HDFS (simulated): append-only store for raw JSONL logs and ingested CSV (converted to JSONL).
 * In cluster: hdfs dfs -put ... /marketing/raw/behavior/
 */
export async function ensureRawDir() {
  await fs.mkdir(RAW_BEHAVIOR_DIR, { recursive: true });
}

export async function saveUploadedBehavior(originalName, buffer) {
  await ensureRawDir();
  const safe = originalName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const dest = path.join(RAW_BEHAVIOR_DIR, `${Date.now()}_${safe}`);
  await fs.writeFile(dest, buffer);
  return dest;
}

/** Persist canonical JSONL derived from a CSV ingest (single file for downstream MR/Spark/Hive). */
export async function saveJsonlFromRecords(prefix, records) {
  await ensureRawDir();
  const dest = path.join(RAW_BEHAVIOR_DIR, `${Date.now()}_${prefix}.jsonl`);
  await fs.writeFile(dest, recordsToJsonl(records), "utf8");
  return dest;
}

function isCsvName(name) {
  return name.toLowerCase().endsWith(".csv");
}

/**
 * Load all raw marketing events from the simulated HDFS directory.
 * Supports: *.jsonl, *.json lines, *.txt JSON lines, *.csv (header row).
 */
export async function loadRawRecords() {
  await ensureRawDir();
  const files = await fs.readdir(RAW_BEHAVIOR_DIR);
  const records = [];
  for (const f of files) {
    const full = path.join(RAW_BEHAVIOR_DIR, f);
    const stat = await fs.stat(full).catch(() => null);
    if (!stat || !stat.isFile()) continue;
    const buf = await fs.readFile(full);
    if (isCsvName(f)) {
      const parsed = parseMarketingCsv(buf);
      records.push(...parsed);
      continue;
    }
    const text = buf.toString("utf8");
    for (const line of text.split("\n")) {
      const t = line.trim();
      if (!t) continue;
      try {
        records.push(JSON.parse(t));
      } catch {
        /* skip malformed json line */
      }
    }
  }
  return records;
}

/** Backward-compatible: JSON string lines for export endpoints. */
export async function readAllBehaviorJsonl() {
  const recs = await loadRawRecords();
  return recs.map((r) => JSON.stringify(r));
}

export function getRawBehaviorDir() {
  return RAW_BEHAVIOR_DIR;
}
