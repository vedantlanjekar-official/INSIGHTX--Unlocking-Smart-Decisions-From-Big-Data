import { useMemo } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import ChartCard from "../components/ChartCard.jsx";
import { useAnalytics } from "../context/AnalyticsContext.jsx";

const TT = { background: "#0A0C14", border: "1px solid rgba(255,255,255,0.10)", borderRadius: 12 };
const AXIS = "#94a3b8";
const GRID = "rgba(255,255,255,0.10)";

export default function UserAnalytics() {
  const { data, loading, error } = useAnalytics();

  const sparkLoc = useMemo(() => data?.charts?.spark_by_location || [], [data]);
  const locDetail = useMemo(() => data?.detail?.location_detail || [], [data]);
  const topUsers = useMemo(() => data?.detail?.top_users || [], [data]);

  const ctrSeries = useMemo(() => {
    return sparkLoc
      .map((r) => ({
        location: r.location,
        ctr: r.total_impressions ? r.total_clicks / r.total_impressions : 0,
        avg_time: r.avg_time_spent,
        clicks: r.total_clicks,
      }))
      .sort((a, b) => b.ctr - a.ctr)
      .slice(0, 14);
  }, [sparkLoc]);

  const marketMix = useMemo(() => {
    if (ctrSeries.length) return ctrSeries;
    return locDetail.slice(0, 14).map((l) => ({
      location: l.location,
      ctr: l.ctr,
      avg_time: l.avg_time_spent,
      clicks: l.total_clicks,
    }));
  }, [ctrSeries, locDetail]);

  if (error) return <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-5 text-sm text-red-100">{error}</div>;
  if (loading && !data) return <div className="text-slate-400">Loading user analytics…</div>;
  if (!data) return null;

  return (
    <div className="space-y-8 pb-24 lg:pb-10">
      <div>
        <h1 className="font-display text-4xl italic text-white md:text-5xl">User analytics</h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-400">
          Location intelligence is computed from the full HDFS-backed event union (JSONL + CSV). Equivalent warehouse SQL
          lives in <code className="rounded bg-black/30 px-1 text-slate-200">bigdata/hive/queries.hql</code>.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ChartCard title="CTR vs dwell by market" subtitle="Spark location rollups (fallback: live detail)">
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={marketMix}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
                <XAxis dataKey="location" stroke={AXIS} />
                <YAxis yAxisId="left" stroke={AXIS} />
                <YAxis yAxisId="right" orientation="right" stroke={AXIS} />
                <Tooltip contentStyle={TT} />
                <Legend />
                <Bar yAxisId="left" dataKey="ctr" name="CTR" fill="#22D3EE" radius={[10, 10, 0, 0]} />
                <Line yAxisId="right" type="monotone" dataKey="avg_time" name="Avg time" stroke="#A78BFA" strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Market volume" subtitle="Events per location (detail table source)">
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={locDetail.slice(0, 12)}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
                <XAxis dataKey="location" stroke={AXIS} />
                <YAxis stroke={AXIS} />
                <Tooltip contentStyle={TT} />
                <Bar dataKey="events" fill="#A78BFA" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <ChartCard title="Engagement area curve" subtitle="CTR trajectory across top markets (sorted)">
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={ctrSeries}>
              <defs>
                <linearGradient id="u1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22D3EE" stopOpacity={0.55} />
                  <stop offset="100%" stopColor="#22D3EE" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
              <XAxis dataKey="location" stroke={AXIS} />
              <YAxis stroke={AXIS} />
              <Tooltip contentStyle={TT} />
              <Area type="monotone" dataKey="ctr" stroke="#22D3EE" fill="url(#u1)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <ChartCard title="Top users (server-ranked)" subtitle="Highest click users with impressions + avg dwell">
        <div className="overflow-auto rounded-xl border border-white/10 bg-black/25">
          <table className="min-w-[900px] w-full text-left text-xs">
            <thead className="sticky top-0 bg-white/5 text-slate-300">
              <tr>
                <th className="px-3 py-2">user_id</th>
                <th className="px-3 py-2">events</th>
                <th className="px-3 py-2">clicks</th>
                <th className="px-3 py-2">impressions</th>
                <th className="px-3 py-2">avg_time_spent</th>
              </tr>
            </thead>
            <tbody>
              {topUsers.slice(0, 30).map((u) => (
                <tr key={u.user_id} className="border-t border-white/5 text-slate-300">
                  <td className="px-3 py-2 font-semibold text-white">{u.user_id}</td>
                  <td className="px-3 py-2">{u.events}</td>
                  <td className="px-3 py-2">{u.clicks}</td>
                  <td className="px-3 py-2">{u.impressions}</td>
                  <td className="px-3 py-2">{Number(u.avg_time_spent || 0).toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>
    </div>
  );
}
