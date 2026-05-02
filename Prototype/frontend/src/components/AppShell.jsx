import { NavLink, Outlet } from "react-router-dom";
import DataUpload from "./DataUpload.jsx";

const nav = [
  { to: "/", label: "Overview", end: true },
  { to: "/users", label: "User analytics" },
  { to: "/campaigns", label: "Campaign insights" },
  { to: "/recommendations", label: "Recommendations" },
];

function NavItem({ to, label, end }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${
          isActive
            ? "bg-white/10 text-white shadow-[0_0_0_1px_rgba(255,255,255,0.08)_inset]"
            : "text-slate-300 hover:bg-white/5 hover:text-white"
        }`
      }
    >
      <span className="h-2 w-2 rounded-full bg-gradient-to-r from-cyan-300 to-violet-300 opacity-70" />
      {label}
    </NavLink>
  );
}

export default function AppShell() {
  return (
    <div className="min-h-full">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(1200px_700px_at_10%_10%,rgba(34,211,238,0.10),transparent_55%),radial-gradient(900px_600px_at_90%_20%,rgba(167,139,250,0.12),transparent_55%),radial-gradient(900px_700px_at_50%_100%,rgba(59,130,246,0.10),transparent_55%)]" />
      <div className="relative mx-auto flex max-w-[1400px] gap-6 px-4 py-6 lg:px-8">
        <aside className="sticky top-6 hidden h-[calc(100vh-3rem)] w-64 shrink-0 flex-col rounded-3xl border border-white/[0.08] bg-white/[0.03] p-4 backdrop-blur-xl lg:flex">
          <div className="px-2 pb-4">
            <div className="text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-400">Marketing OS</div>
            <div className="mt-2 text-lg font-semibold tracking-tight text-white">Analytics Studio</div>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">Hadoop ecosystem wired to a production-style API layer.</p>
          </div>
          <nav className="mt-2 flex flex-1 flex-col gap-1">
            {nav.map((x) => (
              <NavItem key={x.to} {...x} />
            ))}
          </nav>
          <div className="mt-4 rounded-2xl border border-white/10 bg-black/20 p-3 text-[11px] text-slate-500">
            Live path: <span className="text-slate-300">/marketing/raw/behavior</span>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="mb-6 rounded-3xl border border-white/[0.08] bg-white/[0.03] p-4 backdrop-blur-xl">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Premium console</div>
                <div className="mt-1 text-2xl font-semibold tracking-tight text-white">Smart digital marketing analytics</div>
                <div className="mt-2 text-sm text-slate-400">
                  Backend: <span className="text-slate-200">Express</span> · Charts: <span className="text-slate-200">Recharts</span> ·
                  Storage: <span className="text-slate-200">HDFS sim + batch artifacts</span>
                </div>
              </div>
              <DataUpload compact />
            </div>
          </header>

          <div className="mt-6">
            <Outlet />
          </div>

          <footer className="mt-10 border-t border-white/10 py-8 text-center text-xs text-slate-500">
            Data → HDFS → MapReduce/Spark → Hive/Pig → HBase → MLlib → Solr → API → UI
          </footer>
        </div>
      </div>

      <div className="fixed bottom-4 left-4 right-4 z-40 flex justify-center lg:hidden">
        <div className="flex max-w-md gap-2 overflow-x-auto rounded-2xl border border-white/10 bg-black/50 p-2 backdrop-blur">
          {nav.map((x) => (
            <NavLink
              key={x.to}
              to={x.to}
              end={x.end}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold ${
                  isActive ? "bg-white/15 text-white" : "text-slate-300"
                }`
              }
            >
              {x.label}
            </NavLink>
          ))}
        </div>
      </div>
    </div>
  );
}
