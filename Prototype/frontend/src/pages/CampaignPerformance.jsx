import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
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
const PALETTE = ["#22D3EE", "#A78BFA", "#34D399", "#FB7185", "#FBBF24", "#60A5FA", "#F472B6", "#C084FC"];

export default function CampaignPerformance() {
  const { data, loading, error } = useAnalytics();

  const series = useMemo(() => {
    const rows = data?.charts?.spark_top_campaigns?.length ? data.charts.spark_top_campaigns : data?.charts?.top_campaigns_from_live;
    return (rows || []).map((r, idx) => ({
      rank: idx + 1,
      campaign: r.campaign_id,
      clicks: r.clicks ?? r.total_clicks ?? 0,
      impressions: r.impressions ?? r.total_impressions ?? 0,
    }));
  }, [data]);

  const matrix = useMemo(() => data?.detail?.campaign_matrix || [], [data]);

  const pie = useMemo(() => {
    return (series || []).slice(0, 8).map((s) => ({ name: s.campaign, value: s.clicks }));
  }, [series]);

  if (error) return <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-5 text-sm text-red-100">{error}</div>;
  if (loading && !data) return <div className="text-slate-400">Loading campaign insights…</div>;
  if (!data) return null;

  return (
    <div className="space-y-8 pb-24 lg:pb-10">
      <div>
        <h1 className="font-display text-4xl italic text-white md:text-5xl">Campaign insights</h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-400">
          Campaign intelligence blends <span className="text-slate-200">MapReduce</span> batch rollups with live lake scans.
          Pig ETL reference: <code className="rounded bg-black/30 px-1 text-slate-200">bigdata/pig/user_behavior_etl.pig</code>.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <ChartCard title="Clicks vs impressions" subtitle="Leaderboard order" className="xl:col-span-2">
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
                <XAxis dataKey="campaign" stroke={AXIS} />
                <YAxis stroke={AXIS} />
                <Tooltip contentStyle={TT} />
                <Legend />
                <Line type="monotone" dataKey="clicks" stroke="#22D3EE" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="impressions" stroke="#A78BFA" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Top campaigns (share)" subtitle="Click share among leaders">
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pie} dataKey="value" nameKey="name" innerRadius={50} outerRadius={95} paddingAngle={2}>
                  {pie.map((_, i) => (
                    <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TT} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <ChartCard title="Campaign efficiency matrix" subtitle="CTR and avg dwell computed server-side per campaign">
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={matrix}>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
              <XAxis dataKey="campaign_id" stroke={AXIS} />
              <YAxis yAxisId="left" stroke={AXIS} />
              <YAxis yAxisId="right" orientation="right" stroke={AXIS} />
              <Tooltip contentStyle={TT} />
              <Legend />
              <Bar yAxisId="left" dataKey="impressions" name="Impressions" fill="#64748B" radius={[10, 10, 0, 0]} />
              <Line yAxisId="right" type="monotone" dataKey="ctr" name="CTR" stroke="#22D3EE" strokeWidth={2} dot={false} />
              <Line yAxisId="right" type="monotone" dataKey="avg_time_spent" name="Avg dwell" stroke="#A78BFA" strokeWidth={2} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <ChartCard title="Click intensity" subtitle="Stacked-style comparison (clicks as primary KPI)">
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={series.slice(0, 12)}>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
              <XAxis dataKey="campaign" stroke={AXIS} />
              <YAxis stroke={AXIS} />
              <Tooltip contentStyle={TT} />
              <Bar dataKey="clicks" fill="#22D3EE" radius={[10, 10, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>
    </div>
  );
}
