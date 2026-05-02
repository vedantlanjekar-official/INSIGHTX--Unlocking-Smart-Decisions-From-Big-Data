import { parse } from "csv-parse/sync";

/**
 * Normalize heterogeneous CSV / object keys into the canonical marketing event shape.
 */
function pick(obj, keys) {
  const lower = Object.fromEntries(Object.entries(obj).map(([k, v]) => [String(k).trim().toLowerCase(), v]));
  for (const k of keys) {
    if (lower[k] !== undefined && lower[k] !== "") return lower[k];
  }
  return undefined;
}

export function normalizeEventRecord(raw) {
  const user_id = String(pick(raw, ["user_id", "userid", "user id", "id"]) ?? "").trim() || "unknown_user";
  const clicks = Number(pick(raw, ["clicks", "click"]) ?? 0) || 0;
  const impressions = Number(pick(raw, ["impressions", "impression", "imps"]) ?? 0) || 0;
  const time_spent = Number(pick(raw, ["time_spent", "timespent", "time", "duration", "dwell"]) ?? 0) || 0;
  const device = String(pick(raw, ["device", "dev"]) ?? "unknown").trim() || "unknown";
  const location = String(pick(raw, ["location", "geo", "region", "country"]) ?? "unknown").trim() || "unknown";
  const campaign_id = String(pick(raw, ["campaign_id", "campaign", "campaignid", "cmp"]) ?? "unknown").trim() || "unknown";
  const tsRaw = pick(raw, ["ts", "timestamp", "time_utc", "datetime", "date"]);
  const ts = tsRaw ? String(tsRaw) : new Date().toISOString();
  return { user_id, clicks, impressions, time_spent, device, location, campaign_id, ts };
}

/**
 * Parse an uploaded CSV buffer into canonical event records (one row = one event).
 */
export function parseMarketingCsv(buffer) {
  const text = buffer.toString("utf8");
  const rows = parse(text, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    relax_column_count: true,
  });
  if (!rows.length) {
    const err = new Error("CSV contained no data rows (check header row).");
    err.code = "EMPTY_CSV";
    throw err;
  }
  return rows.map(normalizeEventRecord);
}

export function recordsToJsonl(records) {
  return records.map((r) => JSON.stringify(r)).join("\n") + (records.length ? "\n" : "");
}
