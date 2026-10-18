import { useState, useEffect } from "react";

export default function StatusPage() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchHealth = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/health");
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      setHealth(data);
    } catch (err) {
      setError(err.message || "Failed to connect to backend");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  return (
    <div className="min-h-screen bg-bg text-text p-6 font-sans">
      <div className="max-w-2xl mx-auto space-y-6">
        <header className="border-b border-border pb-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold tracking-wide text-text uppercase">
                SENTINEL-X Defense Center
              </h1>
              <p className="text-xs text-muted mt-1 font-mono">
                System Preflight & Telemetry Status
              </p>
            </div>
            <button
              onClick={fetchHealth}
              disabled={loading}
              className="px-3 py-1.5 text-xs font-medium rounded-sm border border-border bg-surface hover:bg-raised text-text transition-colors disabled:opacity-50"
            >
              {loading ? "Checking..." : "Refresh"}
            </button>
          </div>
        </header>

        <section className="bg-surface border border-border rounded-sm p-4 space-y-4">
          <h2 className="text-sm font-medium text-muted uppercase tracking-wider">
            Backend Connectivity
          </h2>

          {loading && !health ? (
            <div className="text-xs text-muted font-mono py-4">
              Querying /api/health...
            </div>
          ) : error ? (
            <div className="border border-critical/40 bg-critical/10 p-3 rounded-sm text-xs font-mono text-critical">
              Status: Offline - {error}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <div className="border border-border bg-raised p-3 rounded-sm">
                <span className="text-xs text-muted block mb-1">FastAPI Backend</span>
                <span
                  className={`text-sm font-mono font-medium ${
                    health.api === "ok" ? "text-accent" : "text-critical"
                  }`}
                >
                  {health.api.toUpperCase()}
                </span>
              </div>

              <div className="border border-border bg-raised p-3 rounded-sm">
                <span className="text-xs text-muted block mb-1">Local MongoDB</span>
                <span
                  className={`text-sm font-mono font-medium ${
                    health.mongo === "ok" ? "text-accent" : "text-critical"
                  }`}
                >
                  {health.mongo === "ok" ? "CONNECTED" : "DOWN"}
                </span>
              </div>

              <div className="col-span-2 border border-border bg-raised p-3 rounded-sm">
                <span className="text-xs text-muted block mb-1">Server Clock (UTC)</span>
                <span className="text-xs font-mono text-text">
                  {health.time || "Unknown"}
                </span>
              </div>
            </div>
          )}
        </section>

        <footer className="text-xs text-muted font-mono border-t border-border pt-4">
          SENTINEL-X SOC Console · Phase 0 Scaffold
        </footer>
      </div>
    </div>
  );
}
