import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ChartCard from "../components/ChartCard.jsx";
import { api } from "../api.js";
import { useAnalytics } from "../context/AnalyticsContext.jsx";

const TT = { background: "#0A0C14", border: "1px solid rgba(255,255,255,0.10)", borderRadius: 12 };
const AXIS = "#94a3b8";
const GRID = "rgba(255,255,255,0.10)";

export default function RecommendationPanel() {
  const { refresh } = useAnalytics();
  const [recs, setRecs] = useState(null);
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState(null);
  const [err, setErr] = useState("");

  const loadRecs = async () => {
    setErr("");
    try {
      const d = await api.recommendations();
      setRecs(d);
    } catch (e) {
      setErr(String(e?.message || e));
    }
  };

  useEffect(() => {
    loadRecs();
  }, []);

  useEffect(() => {
    let alive = true;
    const t = setTimeout(() => {
      if (!search.trim()) {
        setSearchResults(null);
        return;
      }
      api
        .search(search)
        .then((d) => alive && setSearchResults(d))
        .catch(() => alive && setSearchResults(null));
    }, 250);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [search]);

  const table = useMemo(() => (recs?.items || []).slice(0, 45), [recs]);

  const segmentMix = useMemo(() => {
    const m = new Map();
    for (const r of recs?.items || []) {
      const k = String(r.segment);
      m.set(k, (m.get(k) || 0) + 1);
    }
    return Array.from(m.entries())
      .map(([segment, users]) => ({ segment, users }))
      .sort((a, b) => Number(a.segment) - Number(b.segment));
  }, [recs]);

  if (err) return <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-5 text-sm text-red-100">{err}</div>;
  if (!recs) return <div className="text-slate-400">Loading recommendations…</div>;

  return (
    <div className="space-y-8 pb-24 lg:pb-10">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-4xl italic text-white md:text-5xl">Recommendations</h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-400">
            Models served from <code className="rounded bg-black/30 px-1 text-slate-200">GET /get-recommendations</code>{" "}
            (segmentation + ALS / heuristic). Search hits <code className="rounded bg-black/30 px-1 text-slate-200">GET /search</code>{" "}
            (Solr when configured; Lucene-style fallback).
          </p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await refresh();
            await loadRecs();
          }}
          className="rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
        >
          Refresh data + models
        </button>
      </div>

      <ChartCard title="Segment distribution" subtitle="Users in each cluster (from latest scoring payload)">
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={segmentMix}>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
              <XAxis dataKey="segment" stroke={AXIS} />
              <YAxis stroke={AXIS} />
              <Tooltip contentStyle={TT} />
              <Bar dataKey="users" fill="#A78BFA" radius={[10, 10, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <ChartCard title="Search users / campaigns" subtitle="Backend search index (HBase-backed profiles + campaign tokens)">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search user id, campaign token, location…"
          className="w-full rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-sm text-white outline-none ring-0 transition focus:border-cyan-300/40"
        />
        {searchResults ? (
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
              <div className="text-xs font-semibold uppercase tracking-widest text-slate-400">Users</div>
              <div className="mt-2 text-xs text-slate-500">engine: {searchResults.engine}</div>
              <ul className="mt-3 space-y-2 text-sm">
                {(searchResults.users || []).slice(0, 14).map((u) => (
                  <li key={u.user_id} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    <div className="font-semibold text-white">{u.user_id}</div>
                    <div className="mt-1 text-xs text-slate-400">
                      segment {u.m?.segment} · top campaign {u.m?.top_campaign || "—"}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
              <div className="text-xs font-semibold uppercase tracking-widest text-slate-400">Campaigns</div>
              <ul className="mt-6 space-y-2 text-sm">
                {(searchResults.campaigns || []).slice(0, 14).map((c) => (
                  <li key={c.campaign_id} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    <div className="font-semibold text-white">{c.campaign_id}</div>
                    <div className="mt-1 text-xs text-slate-400">users represented: {c.users_represented}</div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}
      </ChartCard>

      <ChartCard
        title="Model routing"
        subtitle={`Segmentation: ${recs.model.segmentation} · Recommendations: ${recs.model.recommendations}`}
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
            <div className="text-xs font-semibold text-slate-400">Users scored</div>
            <div className="mt-2 text-3xl font-bold text-white">{recs.counts.users_scored}</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
            <div className="text-xs font-semibold text-slate-400">ALS / implicit coverage</div>
            <div className="mt-2 text-3xl font-bold text-white">{recs.counts.als_users}</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
            <div className="text-xs font-semibold text-slate-400">Tip</div>
            <div className="mt-2 text-sm text-slate-300">
              Uploading CSV updates analytics immediately; re-run the offline ML pipeline to refresh segments for the newest
              lake snapshot.
            </div>
          </div>
        </div>
      </ChartCard>

      <ChartCard title="Recommendation table" subtitle="Top scored users with strategy + campaigns">
        <div className="overflow-auto rounded-2xl border border-white/10">
          <table className="min-w-[980px] w-full text-left text-sm">
            <thead className="sticky top-0 bg-white/5 text-xs uppercase tracking-widest text-slate-400">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Segment</th>
                <th className="px-4 py-3">Recommended</th>
                <th className="px-4 py-3">Strategy</th>
              </tr>
            </thead>
            <tbody>
              {table.map((row) => (
                <tr key={row.user_id} className="border-t border-white/5 text-slate-300">
                  <td className="px-4 py-3 font-semibold text-white">{row.user_id}</td>
                  <td className="px-4 py-3">{row.segment}</td>
                  <td className="px-4 py-3">{row.recommended_campaigns.join(", ")}</td>
                  <td className="px-4 py-3 text-xs text-slate-400">{row.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 text-xs text-slate-500">Showing {table.length} rows</div>
      </ChartCard>
    </div>
  );
}
