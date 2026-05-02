import fs from "fs/promises";
import { PROCESSED } from "../config.js";
import { loadRawRecords } from "./hdfsLocal.js";

async function readJsonIfExists(p) {
  try {
    const t = await fs.readFile(p, "utf8");
    return JSON.parse(t);
  } catch {
    return null;
  }
}

function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n));
}

function aggregateFromRecords(records) {
  let totalClicks = 0;
  let totalImpressions = 0;
  let totalTime = 0;
  const byCampaign = new Map();
  const byDevice = new Map();
  const byLocation = new Map();
  const byUser = new Map();
  const byDay = new Map();

  for (const r of records) {
    const c = Number(r.clicks) || 0;
    const i = Number(r.impressions) || 0;
    const t = Number(r.time_spent) || 0;
    totalClicks += c;
    totalImpressions += i;
    totalTime += t;

    const camp = r.campaign_id || "unknown";
    byCampaign.set(camp, (byCampaign.get(camp) || 0) + c);

    const dev = r.device || "unknown";
    byDevice.set(dev, (byDevice.get(dev) || 0) + 1);

    const loc = r.location || "unknown";
    const locAgg = byLocation.get(loc) || { events: 0, clicks: 0, impressions: 0, time_spent: 0 };
    locAgg.events += 1;
    locAgg.clicks += c;
    locAgg.impressions += i;
    locAgg.time_spent += t;
    byLocation.set(loc, locAgg);

    const uid = r.user_id || "unknown";
    const uAgg = byUser.get(uid) || { clicks: 0, impressions: 0, time_spent: 0, events: 0 };
    uAgg.clicks += c;
    uAgg.impressions += i;
    uAgg.time_spent += t;
    uAgg.events += 1;
    byUser.set(uid, uAgg);

    const day = (() => {
      try {
        const d = new Date(r.ts || Date.now());
        if (Number.isNaN(d.getTime())) return "unknown";
        return d.toISOString().slice(0, 10);
      } catch {
        return "unknown";
      }
    })();
    const dAgg = byDay.get(day) || { events: 0, clicks: 0, impressions: 0 };
    dAgg.events += 1;
    dAgg.clicks += c;
    dAgg.impressions += i;
    byDay.set(day, dAgg);
  }

  const n = records.length;
  const ctr = totalImpressions ? totalClicks / totalImpressions : 0;

  const top_campaigns = Array.from(byCampaign.entries())
    .map(([campaign_id, clicks]) => ({ campaign_id, clicks }))
    .sort((a, b) => b.clicks - a.clicks)
    .slice(0, 12);

  const by_device = Array.from(byDevice.entries()).map(([device, events]) => ({ device, events }));

  const location_detail = Array.from(byLocation.entries())
    .map(([location, v]) => ({
      location,
      events: v.events,
      total_clicks: v.clicks,
      total_impressions: v.impressions,
      ctr: v.impressions ? v.clicks / v.impressions : 0,
      avg_time_spent: v.events ? v.time_spent / v.events : 0,
    }))
    .sort((a, b) => b.total_clicks - a.total_clicks);

  const top_users = Array.from(byUser.entries())
    .map(([user_id, v]) => ({
      user_id,
      clicks: v.clicks,
      impressions: v.impressions,
      events: v.events,
      avg_time_spent: v.events ? v.time_spent / v.events : 0,
    }))
    .sort((a, b) => b.clicks - a.clicks)
    .slice(0, 25);

  const time_series = Array.from(byDay.entries())
    .map(([day, v]) => ({ day, events: v.events, clicks: v.clicks, impressions: v.impressions }))
    .sort((a, b) => a.day.localeCompare(b.day))
    .slice(-60);

  /** Engagement scatter: per-user aggregates (capped for payload size). */
  const scatter_engagement = Array.from(byUser.entries())
    .map(([user_id, v]) => ({
      user_id,
      clicks: v.clicks,
      impressions: v.impressions,
      intensity: v.clicks + v.impressions * 0.05,
    }))
    .sort((a, b) => b.intensity - a.intensity)
    .slice(0, 400);

  /** Histogram of per-event time spent (seconds). */
  const buckets = [
    { label: "0–30s", min: 0, max: 30, count: 0 },
    { label: "31–120s", min: 31, max: 120, count: 0 },
    { label: "121–300s", min: 121, max: 300, count: 0 },
    { label: "301–900s", min: 301, max: 900, count: 0 },
    { label: "900s+", min: 901, max: 1e9, count: 0 },
  ];
  for (const r of records) {
    const ts = Number(r.time_spent) || 0;
    for (const b of buckets) {
      if (ts >= b.min && ts <= b.max) {
        b.count += 1;
        break;
      }
    }
  }
  const histogram_time_spent = buckets.map(({ label, count }) => ({ label, count }));

  const campaign_matrix = top_campaigns.map((row) => {
    const camp = row.campaign_id;
    let imps = 0;
    let timeSum = 0;
    let ev = 0;
    for (const r of records) {
      if ((r.campaign_id || "unknown") !== camp) continue;
      imps += Number(r.impressions) || 0;
      timeSum += Number(r.time_spent) || 0;
      ev += 1;
    }
    return {
      campaign_id: camp,
      clicks: row.clicks,
      impressions: imps,
      ctr: imps ? row.clicks / imps : 0,
      avg_time_spent: ev ? timeSum / ev : 0,
    };
  });

  /** Radar chart axes scaled 0–100 for UI comparison across dimensions. */
  const maxC = Math.max(1, ...top_campaigns.map((x) => x.clicks));
  const maxL = Math.max(1, ...location_detail.slice(0, 5).map((x) => x.events));
  const maxD = Math.max(1, ...by_device.map((x) => x.events));
  const radar_profile = [
    { axis: "Top campaign", value: clamp((top_campaigns[0]?.clicks || 0) / maxC, 0, 1) * 100 },
    { axis: "Location reach", value: clamp((location_detail[0]?.events || 0) / maxL, 0, 1) * 100 },
    { axis: "Device spread", value: clamp(by_device.length / 5, 0, 1) * 100 },
    { axis: "CTR health", value: clamp(ctr * 400, 0, 100) },
    { axis: "Volume", value: clamp(n / 5000, 0, 1) * 100 },
    { axis: "Device peak", value: clamp((by_device[0]?.events || 0) / maxD, 0, 1) * 100 },
  ];

  return {
    events: n,
    total_clicks: totalClicks,
    total_impressions: totalImpressions,
    avg_time_spent: n ? totalTime / n : 0,
    ctr,
    top_campaigns,
    by_device,
    location_detail,
    top_users,
    time_series,
    scatter_engagement,
    histogram_time_spent,
    campaign_matrix,
    radar_profile,
  };
}

/**
 * Combines MapReduce batch stats, Spark insights, and live HDFS-sim scan (JSONL + CSV).
 */
export async function buildAnalyticsPayload() {
  const records = await loadRawRecords();
  const live = aggregateFromRecords(records);
  const mr = await readJsonIfExists(PROCESSED.mr);
  const spark = await readJsonIfExists(PROCESSED.sparkInsights);

  return {
    kpis: {
      events: live.events,
      total_clicks: live.total_clicks,
      total_impressions: live.total_impressions,
      avg_time_spent: Number(live.avg_time_spent.toFixed(1)),
      ctr: Number(live.ctr.toFixed(4)),
      unique_users: new Set(records.map((r) => r.user_id)).size,
      unique_campaigns: new Set(records.map((r) => r.campaign_id)).size,
    },
    charts: {
      top_campaigns_from_live: live.top_campaigns,
      by_device_from_live: live.by_device,
      spark_by_device: spark?.by_device || [],
      spark_by_location: spark?.by_location || [],
      spark_top_campaigns: spark?.top_campaigns || [],
    },
    detail: {
      location_detail: live.location_detail,
      top_users: live.top_users,
      time_series: live.time_series,
      scatter_engagement: live.scatter_engagement,
      histogram_time_spent: live.histogram_time_spent,
      campaign_matrix: live.campaign_matrix,
      radar_profile: live.radar_profile,
      sample_events: records.slice(0, 25),
    },
    batch: {
      mapreduce: mr,
      spark_engine: spark?.engine || null,
    },
    sources: {
      hdfs_raw_events: live.events,
      mapreduce_file: Boolean(mr),
      spark_file: Boolean(spark),
    },
  };
}
