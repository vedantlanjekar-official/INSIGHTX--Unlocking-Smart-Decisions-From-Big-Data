import fs from "fs/promises";
import { HBASE_PROFILES_PATH } from "../config.js";

/**
 * HBase (simulated): wide-column user profile keyed by user_id.
 * Production: Java org.apache.hadoop.hbase.client.Table.put(...)
 */
async function readStore() {
  try {
    const raw = await fs.readFile(HBASE_PROFILES_PATH, "utf8");
    return JSON.parse(raw);
  } catch {
    return { profiles: [] };
  }
}

async function writeStore(doc) {
  await fs.mkdir(HBASE_PROFILES_PATH.replace(/[^/\\]+$/, ""), { recursive: true });
  await fs.writeFile(HBASE_PROFILES_PATH, JSON.stringify(doc, null, 2), "utf8");
}

export async function upsertProfilesFromSegments(segmentRows) {
  const store = await readStore();
  const byId = new Map(store.profiles.map((p) => [p.user_id, p]));
  for (const row of segmentRows) {
    const uid = row.user_id;
    const prev = byId.get(uid) || { user_id: uid, m: {} };
    prev.m = {
      ...prev.m,
      segment: String(row.segment),
      total_clicks: String(row.clicks ?? prev.m.total_clicks ?? "0"),
      total_impressions: String(row.impressions ?? prev.m.total_impressions ?? "0"),
      total_time_spent: String(row.time_spent ?? prev.m.total_time_spent ?? "0"),
    };
    byId.set(uid, prev);
  }
  store.profiles = Array.from(byId.values());
  await writeStore(store);
  return store.profiles.length;
}

export async function listProfiles() {
  const store = await readStore();
  return store.profiles;
}

export async function getProfile(userId) {
  const store = await readStore();
  return store.profiles.find((p) => p.user_id === userId) || null;
}
