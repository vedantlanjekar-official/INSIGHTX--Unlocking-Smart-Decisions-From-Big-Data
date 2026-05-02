import fs from "fs/promises";
import { PROCESSED } from "../config.js";

async function readJsonIfExists(p) {
  try {
    const t = await fs.readFile(p, "utf8");
    return JSON.parse(t);
  } catch {
    return null;
  }
}

/**
 * Serves ML-assisted recommendations to the UI.
 * Prefers ALS outputs when present; enriches with segmentation clusters.
 */
export async function buildRecommendationsPayload() {
  const segmentsDoc = await readJsonIfExists(PROCESSED.segments);
  const alsDoc = await readJsonIfExists(PROCESSED.als);

  const segments = segmentsDoc?.segments || [];
  const als = alsDoc?.als_recommendations || [];
  const alsEngine = alsDoc?.engine || "";

  const byUserAls = new Map(als.map((r) => [r.user_id, r.recommended_campaigns]));

  const panel = segments.slice(0, 200).map((s) => {
    const campaigns = byUserAls.get(s.user_id);
    const reason = campaigns?.length
      ? "als_implicit_feedback"
      : "segment_based_fallback";
    const fallback = segmentFallbackCampaigns(Number(s.segment));
    return {
      user_id: s.user_id,
      segment: s.segment,
      recommended_campaigns: (campaigns || []).map((c) => c.campaign_id).slice(0, 3).length
        ? (campaigns || []).map((c) => c.campaign_id).slice(0, 3)
        : fallback,
      reason,
    };
  });

  return {
    model: {
      segmentation: segmentsDoc?.engine || "Spark MLlib KMeans (or standalone twin)",
      recommendations: als.length
        ? alsEngine || "Spark MLlib ALS (implicit) or standalone scorer"
        : "heuristic-by-segment",
    },
    items: panel,
    counts: { users_scored: segments.length, als_users: als.length },
  };
}

function segmentFallbackCampaigns(segment) {
  const pools = [
    ["cmp_brand_awareness", "cmp_cross_sell"],
    ["cmp_spring_sale", "cmp_retention"],
    ["cmp_retention", "cmp_brand_awareness"],
    ["cmp_cross_sell", "cmp_spring_sale"],
  ];
  return pools[Math.abs(segment) % pools.length];
}
