import axios from "axios";
import { SOLR_BASE_URL } from "../config.js";
import { listProfiles } from "./hbaseLocal.js";

/**
 * Solr / Lucene search layer.
 * If SOLR_BASE_URL is configured, queries Solr JSON API; otherwise builds a simple inverted index
 * over in-memory profile documents (Lucene-style term posting lists, simplified).
 */

function tokenize(s) {
  return String(s || "")
    .toLowerCase()
    .split(/[^a-z0-9_]+/)
    .filter(Boolean);
}

function buildLocalIndex(profiles) {
  const postings = new Map(); // term -> Set(user_id)
  const campaigns = new Map(); // campaign_id -> { meta }

  for (const p of profiles) {
    const uid = p.user_id;
    for (const t of tokenize(uid)) {
      if (!postings.has(t)) postings.set(t, new Set());
      postings.get(t).add(uid);
    }
    for (const t of tokenize(p.m?.top_campaign)) {
      if (!postings.has(t)) postings.set(t, new Set());
      postings.get(t).add(uid);
    }
  }

  return { postings, profilesById: new Map(profiles.map((p) => [p.user_id, p])), campaigns };
}

async function searchSolrUsers(q) {
  const url = `${SOLR_BASE_URL.replace(/\/$/, "")}/solr/marketing_users/select`;
  const { data } = await axios.get(url, {
    params: { q: `user_id:*${q}* OR top_campaign:*${q}*`, wt: "json", rows: 50 },
    timeout: 4000,
  });
  return data.response?.docs || [];
}

async function searchSolrCampaigns(q) {
  const url = `${SOLR_BASE_URL.replace(/\/$/, "")}/solr/marketing_campaigns/select`;
  const { data } = await axios.get(url, {
    params: { q: `campaign_id:*${q}*`, wt: "json", rows: 50 },
    timeout: 4000,
  });
  return data.response?.docs || [];
}

export async function searchAll(q) {
  const query = (q || "").trim();
  if (!query) return { users: [], campaigns: [], engine: "empty-query" };

  if (SOLR_BASE_URL) {
    const [users, campaigns] = await Promise.all([searchSolrUsers(query), searchSolrCampaigns(query)]);
    return { users, campaigns, engine: "solr" };
  }

  const profiles = await listProfiles();
  const { postings, profilesById } = buildLocalIndex(profiles);
  const terms = tokenize(query);
  const hits = new Set();
  for (const t of terms) {
    const set = postings.get(t);
    if (set) for (const uid of set) hits.add(uid);
  }
  const users = Array.from(hits).map((uid) => profilesById.get(uid)).filter(Boolean);
  const campaignAgg = new Map();
  for (const p of profiles) {
    const c = p.m?.top_campaign;
    if (!c) continue;
    if (!tokenize(c).some((t) => t.includes(query.toLowerCase()) || query.toLowerCase().includes(t))) continue;
    campaignAgg.set(c, (campaignAgg.get(c) || 0) + 1);
  }
  const campaigns = Array.from(campaignAgg.entries()).map(([campaign_id, users_represented]) => ({
    campaign_id,
    users_represented,
  }));
  return { users, campaigns, engine: "local-lucene-simulation" };
}
