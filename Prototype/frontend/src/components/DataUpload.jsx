import { useCallback, useRef, useState } from "react";
import { useAnalytics } from "../context/AnalyticsContext.jsx";

export default function DataUpload({ compact = false }) {
  const inputRef = useRef(null);
  const { upload, lastUpload } = useAnalytics();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [drag, setDrag] = useState(false);

  const onFiles = useCallback(
    async (files) => {
      const file = files?.[0];
      if (!file) return;
      setBusy(true);
      setMsg("");
      try {
        const res = await upload(file);
        const rows = res?.ingest?.rows ?? 0;
        const fmt = res?.ingest?.format ?? "file";
        setMsg(`Ingested ${rows} rows (${fmt}). Analytics refreshed from backend.`);
      } catch (e) {
        setMsg(String(e?.message || e));
      } finally {
        setBusy(false);
      }
    },
    [upload]
  );

  const onChange = (e) => onFiles(e.target.files);

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <input ref={inputRef} type="file" accept=".csv,.jsonl,.txt,.json,text/csv" className="hidden" onChange={onChange} />
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/10 disabled:opacity-50"
        >
          {busy ? "Uploading…" : "Upload data"}
        </button>
        {msg ? <span className="max-w-[320px] truncate text-xs text-slate-400">{msg}</span> : null}
      </div>
    );
  }

  return (
    <div
      onDragEnter={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragOver={(e) => e.preventDefault()}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        onFiles(e.dataTransfer.files);
      }}
      className={`relative overflow-hidden rounded-2xl border p-6 transition ${
        drag ? "border-cyan-300/50 bg-cyan-500/10" : "border-white/10 bg-white/[0.03]"
      }`}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(700px_300px_at_80%_0%,rgba(168,85,247,0.12),transparent_55%)]" />
      <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Real-time ingest</div>
          <div className="mt-2 text-lg font-semibold text-white">Upload CSV or JSONL</div>
          <p className="mt-1 max-w-xl text-sm text-slate-400">
            Files are written to the simulated <span className="text-slate-200">HDFS</span> raw zone via{" "}
            <code className="rounded bg-black/30 px-1 py-0.5 text-slate-200">POST /upload-data</code>. The API returns an
            immediate <span className="text-slate-200">analytics</span> snapshot so charts update without a manual refresh.
          </p>
          <div className="mt-3 text-xs text-slate-500">
            CSV headers supported: user_id, clicks, impressions, time_spent, device, location, campaign_id, ts (aliases
            accepted).
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-stretch gap-2">
          <input ref={inputRef} type="file" accept=".csv,.jsonl,.txt,.json,text/csv" className="hidden" onChange={onChange} />
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="rounded-2xl bg-gradient-to-r from-cyan-400/90 to-violet-400/90 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/10 transition hover:brightness-110 disabled:opacity-50"
          >
            {busy ? "Processing…" : "Choose file"}
          </button>
          <div className="text-center text-[11px] text-slate-500">or drag & drop here</div>
        </div>
      </div>
      {msg ? (
        <div className={`relative mt-4 rounded-xl border px-4 py-3 text-sm ${msg.startsWith("Ingested") ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-100" : "border-red-500/20 bg-red-500/10 text-red-100"}`}>
          {msg}
        </div>
      ) : null}
      {lastUpload?.ingest?.preview?.length ? (
        <div className="relative mt-4 rounded-xl border border-white/10 bg-black/20 p-4">
          <div className="text-xs font-semibold text-slate-300">Preview (first rows)</div>
          <pre className="mt-2 max-h-40 overflow-auto text-[11px] leading-relaxed text-slate-400">
            {JSON.stringify(lastUpload.ingest.preview, null, 2)}
          </pre>
        </div>
      ) : null}
    </div>
  );
}
