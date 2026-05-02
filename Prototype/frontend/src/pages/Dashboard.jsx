import { useMemo } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  Treemap,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import ChartCard from "../components/ChartCard.jsx";
import DataUpload from "../components/DataUpload.jsx";
import { useAnalytics } from "../context/AnalyticsContext.jsx";

const TT = { background: "#0A0C14", border: "1px solid rgba(255,255,255,0.10)", borderRadius: 12 };
const AXIS = "#94a3b8";
const GRID = "rgba(255,255,255,0.10)";

const PALETTE = ["#22D3EE", "#A78BFA", "#34D399", "#FB7185", "#FBBF24", "#60A5FA", "#F472B6", "#C084FC"];

function Kpi({ label, value, hint }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(500px_220px_at_20%_0%,rgba(34,211,238,0.10),transparent_55%)]" />
      <div className="relative">
        <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">{label}</div>
        <div className="mt-2 font-display text-3xl italic text-white">{value}</div>
        {hint ? <div className="mt-2 text-xs text-slate-500">{hint}</div> : null}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { data, loading, error } = useAnalytics();

  const deviceBar = useMemo(() => {
    const rows = data?.charts?.spark_by_device?.length ? data.charts.spark_by_device : data?.charts?.by_device_from_live;
    return (rows || []).map((r) => ({
      name: r.device,
      clicks: r.total_clicks ?? r.clicks ?? 0,
      events: r.events ?? 0,
    }));
  }, [data]);

  const devicePie = useMemo(() => {
    return (deviceBar || []).map((d) => ({ name: d.name, value: d.events || d.clicks || 0 }));
  }, [deviceBar]);

  const campaigns = useMemo(() => {
    const rows = data?.charts?.spark_top_campaigns?.length ? data.charts.spark_top_campaigns : data?.charts?.top_campaigns_from_live;
    return (rows || []).map((r) => ({
      name: r.campaign_id,
      clicks: r.clicks ?? r.total_clicks ?? 0,
      impressions: r.impressions ?? r.total_impressions ?? 0,
    }));
  }, [data]);

  const treemapData = useMemo(() => {
    return (campaigns || []).map((c) => ({ name: c.name, size: Math.max(1, c.clicks) }));
  }, [campaigns]);

  const timeSeries = useMemo(() => data?.detail?.time_series || [], [data]);
  const radar = useMemo(() => data?.detail?.radar_profile || [], [data]);
  const scatter = useMemo(() => data?.detail?.scatter_engagement || [], [data]);
  const hist = useMemo(() => data?.detail?.histogram_time_spent || [], [data]);
  const locTop = useMemo(() => (data?.detail?.location_detail || []).slice(0, 10), [data]);
  const sample = useMemo(() => data?.detail?.sample_events || [], [data]);

  if (error) {
    return (
      <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-5 text-sm text-red-100">
        Could not reach the API. Start backend on port 4000. {error}
      </div>
    );
  }
  if (loading && !data) return <div className="text-slate-400">Loading premium dashboard…</div>;
  if (!data) return null;

  return (
    <div className="space-y-8 pb-24 lg:pb-10">
      <DataUpload />

      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-4xl italic text-white md:text-5xl">Executive overview</h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-400">
            KPIs and charts are computed server-side from the simulated <span className="text-slate-200">HDFS</span> lake,
            merged with <span className="text-slate-200">MapReduce</span> and <span className="text-slate-200">Spark</span>{" "}
            artifacts when present. Uploading a CSV triggers an immediate recompute via{" "}
            <code className="rounded bg-black/30 px-1 text-slate-200">POST /upload-data</code>.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Events" value={data.kpis.events.toLocaleString()} hint="Raw rows across ingested files" />
        <Kpi label="Unique users" value={(data.kpis.unique_users ?? 0).toLocaleString()} hint="Distinct user_id" />
        <Kpi label="Global CTR" value={data.kpis.ctr.toFixed(4)} hint="clicks / impressions" />
        <Kpi label="Avg dwell (s)" value={data.kpis.avg_time_spent.toFixed(1)} hint="Mean time_spent per event" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <ChartCard title="Device mix" subtitle="Events by device (Spark when available; otherwise live aggregate)" className="xl:col-span-2">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={deviceBar}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
                <XAxis dataKey="name" stroke={AXIS} />
                <YAxis stroke={AXIS} />
                <Tooltip contentStyle={TT} />
                <Legend />
                <Bar dataKey="clicks" fill="#22D3EE" radius={[10, 10, 0, 0]} />
                <Line type="monotone" dataKey="events" stroke="#A78BFA" strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Device distribution" subtitle="Pie view of engagement mix">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={devicePie} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>
                  {devicePie.map((_, i) => (
                    <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TT} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title="Campaign treemap" subtitle="Click-weighted hierarchy (Recharts Treemap)">
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <Treemap
                data={treemapData}
                dataKey="size"
                stroke="rgba(255,255,255,0.12)"
                fill="#22D3EE"
                aspectRatio={4 / 3}
                isAnimationActive={false}
              >
                <Tooltip contentStyle={TT} />
              </Treemap>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Health radar" subtitle="Scaled 0–100 composite view of funnel signals">
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radar} cx="50%" cy="50%" outerRadius="75%">
                <PolarGrid stroke={GRID} />
                <PolarAngleAxis dataKey="axis" tick={{ fill: "#94A3B8", fontSize: 11 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                <Radar name="score" dataKey="value" stroke="#A78BFA" fill="#A78BFA" fillOpacity={0.35} />
                <Tooltip contentStyle={TT} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title="Activity trend" subtitle="Daily events/clicks/impressions when timestamps parse">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeSeries}>
                <defs>
                  <linearGradient id="gClicks" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22D3EE" stopOpacity={0.55} />
                    <stop offset="100%" stopColor="#22D3EE" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
                <XAxis dataKey="day" stroke={AXIS} />
                <YAxis stroke={AXIS} />
                <Tooltip contentStyle={TT} />
                <Legend />
                <Area type="monotone" dataKey="clicks" stroke="#22D3EE" fill="url(#gClicks)" />
                <Line type="monotone" dataKey="events" stroke="#A78BFA" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Dwell time histogram" subtitle="Distribution of per-event time_spent buckets">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hist}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
                <XAxis dataKey="label" stroke={AXIS} />
                <YAxis stroke={AXIS} />
                <Tooltip contentStyle={TT} />
                <Bar dataKey="count" fill="#A78BFA" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ChartCard title="User engagement scatter" subtitle="Per-user clicks vs impressions (top volume users)">
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={GRID} />
                <XAxis type="number" dataKey="impressions" name="impressions" stroke={AXIS} />
                <YAxis type="number" dataKey="clicks" name="clicks" stroke={AXIS} />
                <ZAxis type="number" dataKey="intensity" range={[40, 220]} />
                <Tooltip cursor={{ strokeDasharray: "3 3" }} contentStyle={TT} />
                <Scatter name="users" data={scatter} fill="#22D3EE" fillOpacity={0.55} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Location leaderboard" subtitle="CTR + volume (top 10 markets)">
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={locTop} layout="vertical" margin={{ left: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
                <XAxis type="number" stroke={AXIS} />
                <YAxis type="category" dataKey="location" width={110} stroke={AXIS} />
                <Tooltip contentStyle={TT} />
                <Legend />
                <Bar dataKey="ctr" name="CTR" fill="#22D3EE" radius={[0, 10, 10, 0]} />
                <Bar dataKey="events" name="Events" fill="#A78BFA" radius={[0, 10, 10, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <ChartCard title="Live sample rows" subtitle="First 25 canonical events after server-side normalization">
        <div className="overflow-auto rounded-xl border border-white/10 bg-black/25">
          <table className="min-w-[980px] w-full text-left text-xs">
            <thead className="sticky top-0 bg-white/5 text-slate-300">
              <tr>
                <th className="px-3 py-2">user_id</th>
                <th className="px-3 py-2">campaign_id</th>
                <th className="px-3 py-2">device</th>
                <th className="px-3 py-2">location</th>
                <th className="px-3 py-2">clicks</th>
                <th className="px-3 py-2">impressions</th>
                <th className="px-3 py-2">time_spent</th>
                <th className="px-3 py-2">ts</th>
              </tr>
            </thead>
            <tbody>
              {sample.map((r, idx) => (
                <tr key={idx} className="border-t border-white/5 text-slate-300">
                  <td className="px-3 py-2 font-semibold text-white">{r.user_id}</td>
                  <td className="px-3 py-2">{r.campaign_id}</td>
                  <td className="px-3 py-2">{r.device}</td>
                  <td className="px-3 py-2">{r.location}</td>
                  <td className="px-3 py-2">{r.clicks}</td>
                  <td className="px-3 py-2">{r.impressions}</td>
                  <td className="px-3 py-2">{r.time_spent}</td>
                  <td className="px-3 py-2 text-slate-500">{String(r.ts).slice(0, 19)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>

      <ChartCard title="Serving layer" subtitle="Batch artifacts + raw lake connectivity">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-black/20 p-4 text-sm text-slate-300">
            <div className="text-xs font-semibold text-slate-400">HDFS raw events</div>
            <div className="mt-2 text-2xl font-bold text-white">{data.sources.hdfs_raw_events}</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/20 p-4 text-sm text-slate-300">
            <div className="text-xs font-semibold text-slate-400">MapReduce artifact</div>
            <div className="mt-2 text-2xl font-bold text-white">{String(data.sources.mapreduce_file)}</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/20 p-4 text-sm text-slate-300">
            <div className="text-xs font-semibold text-slate-400">Spark insights artifact</div>
            <div className="mt-2 text-2xl font-bold text-white">{String(data.sources.spark_file)}</div>
          </div>
        </div>
      </ChartCard>
    </div>
  );
}
