const BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";

async function get(path) {
  const r = await fetch(`${BASE}${path}`);
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}

export const api = {
  analytics: () => get("/get-analytics"),
  recommendations: () => get("/get-recommendations"),
  search: (q) => get(`/search?q=${encodeURIComponent(q)}`),
  /**
   * Upload CSV or JSONL; backend stores to simulated HDFS and returns fresh analytics.
   */
  async uploadData(file) {
    const fd = new FormData();
    fd.append("file", file);
    const r = await fetch(`${BASE}/upload-data`, { method: "POST", body: fd });
    if (!r.ok) {
      let msg = await r.text();
      try {
        const j = JSON.parse(msg);
        msg = j.error || msg;
      } catch {
        /* plain text */
      }
      throw new Error(msg);
    }
    return r.json();
  },
};
