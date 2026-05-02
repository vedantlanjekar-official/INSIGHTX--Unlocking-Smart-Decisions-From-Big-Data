export default function ChartCard({ title, subtitle, children, className = "", actions }) {
  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-br from-white/[0.06] to-white/[0.02] p-5 shadow-[0_0_0_1px_rgba(255,255,255,0.04)_inset] backdrop-blur-xl ${className}`}
    >
      <div className="pointer-events-none absolute inset-0 opacity-40 bg-[radial-gradient(800px_400px_at_20%_0%,rgba(124,243,255,0.12),transparent_55%)]" />
      <div className="relative flex items-start justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold tracking-wide text-white">{title}</h3>
          {subtitle ? <p className="mt-1 text-xs leading-relaxed text-slate-400">{subtitle}</p> : null}
        </div>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </div>
      <div className="relative mt-4">{children}</div>
    </div>
  );
}
