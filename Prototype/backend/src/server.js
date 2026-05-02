import cors from "cors";
import express from "express";
import multer from "multer";
import fs from "fs/promises";
import path from "path";
import { PROCESSED, REPO_ROOT } from "./config.js";
import { buildAnalyticsPayload } from "./services/analyticsService.js";
import { parseMarketingCsv } from "./services/csvIngest.js";
import { upsertProfilesFromSegments } from "./services/hbaseLocal.js";
import { readAllBehaviorJsonl, saveJsonlFromRecords, saveUploadedBehavior } from "./services/hdfsLocal.js";
import { buildRecommendationsPayload } from "./services/recommendationService.js";
import { searchAll } from "./services/solrSearch.js";

const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

app.use(cors({ origin: ["http://localhost:5173", "http://127.0.0.1:5173"], credentials: false }));
app.use(express.json({ limit: "10mb" }));

app.get("/health", (_req, res) => res.json({ ok: true }));

function isCsvUpload(file) {
  const n = (file?.originalname || "").toLowerCase();
  const m = String(file?.mimetype || "").toLowerCase();
  return n.endsWith(".csv") || m.includes("csv") || m === "text/csv" || m === "application/vnd.ms-excel";
}

/**
 * POST /upload-data
 * Ingests JSONL **or CSV** into simulated HDFS, then returns fresh analytics (real-time pipeline feedback).
 * CSV must include a header row; flexible column names (user_id, clicks, impressions, …).
 */
app.post("/upload-data", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "expected multipart field 'file'" });
    }
    let ingest = { format: "binary", rows: 0, hdfs_logical_path: null, local_mirror: null };

    if (isCsvUpload(req.file)) {
      const records = parseMarketingCsv(req.file.buffer);
      const dest = await saveJsonlFromRecords("csv_ingest", records);
      ingest = {
        format: "csv→jsonl",
        rows: records.length,
        hdfs_logical_path: `/marketing/raw/behavior/${path.basename(dest)}`,
        local_mirror: dest,
        preview: records.slice(0, 5),
      };
    } else {
      const dest = await saveUploadedBehavior(req.file.originalname, req.file.buffer);
      let rows = 0;
      try {
        const text = req.file.buffer.toString("utf8");
        rows = text.split("\n").filter((l) => l.trim()).length;
      } catch {
        rows = 0;
      }
      ingest = {
        format: path.extname(req.file.originalname).toLowerCase() || "upload",
        rows,
        hdfs_logical_path: `/marketing/raw/behavior/${path.basename(dest)}`,
        local_mirror: dest,
        preview: [],
      };
    }

    const analytics = await buildAnalyticsPayload();
    return res.json({
      ok: true,
      ingest,
      analytics,
      note: "HDFS simulation: data stored under data/hdfs/marketing/raw/behavior; analytics recomputed from all files.",
    });
  } catch (e) {
    const msg = String(e?.message || e);
    const status = e?.code === "EMPTY_CSV" ? 400 : 500;
    return res.status(status).json({ error: msg });
  }
});

/** GET /get-analytics — aggregates + stored batch outputs + rich detail blocks */
app.get("/get-analytics", async (_req, res) => {
  try {
    const body = await buildAnalyticsPayload();
    return res.json(body);
  } catch (e) {
    return res.status(500).json({ error: String(e?.message || e) });
  }
});

/** GET /get-recommendations — MLlib segmentation + ALS when trained */
app.get("/get-recommendations", async (_req, res) => {
  try {
    const body = await buildRecommendationsPayload();
    return res.json(body);
  } catch (e) {
    return res.status(500).json({ error: String(e?.message || e) });
  }
});

/** GET /search?q= — Solr when configured; Lucene-style local index otherwise */
app.get("/search", async (req, res) => {
  try {
    const q = String(req.query.q || "");
    const body = await searchAll(q);
    return res.json(body);
  } catch (e) {
    return res.status(500).json({ error: String(e?.message || e) });
  }
});

/**
 * POST /internal/refresh-hbase-from-ml
 * Simulates the serving layer loading ML outputs into HBase after Spark MLlib batch.
 */
app.post("/internal/refresh-hbase-from-ml", async (_req, res) => {
  try {
    const segPath = PROCESSED.segments;
    const raw = await fs.readFile(segPath, "utf8");
    const doc = JSON.parse(raw);
    const n = await upsertProfilesFromSegments(doc.segments || []);
    return res.json({ ok: true, profiles_upserted: n });
  } catch (e) {
    return res.status(500).json({ error: String(e?.message || e), hint: "Run ML pipeline to create data/ml/segments.json" });
  }
});

/** Convenience: dump one merged JSONL for Hive/Pig scripts */
app.get("/internal/export-raw-jsonl", async (_req, res) => {
  const lines = await readAllBehaviorJsonl();
  res.type("text/plain").send(lines.join("\n") + (lines.length ? "\n" : ""));
});

const port = Number(process.env.PORT || 4000);
app.listen(port, () => {
  console.log(`Marketing analytics API listening on http://localhost:${port}`);
  console.log(`Repo root: ${REPO_ROOT}`);
});
