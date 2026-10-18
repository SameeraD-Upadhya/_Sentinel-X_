import { useState, useEffect } from "react";

export default function StatusPage() {
  const defaultTarget = `${window.location.protocol}//${window.location.hostname}:8000`;
  const [target, setTarget] = useState(defaultTarget);
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchHealth = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${target}/api/health`, {
        mode: "cors",
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      setHealth(data);
    } catch (err) {
      setError(err.message || "Failed to reach target API");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
  }, [target]);

  return (
    <div className="min-h-screen bg-bg text-text p-6 font-sans">
      <div className="max-w-2xl mx-auto space-y-6">
        <header className="border-b border-border pb-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-neon animate-pulse"></span>
                <h1 className="text-xl font-bold tracking-wider text-text uppercase">
                  REDLAB
                </h1>
              </div>
              <p className="text-xs text-muted mt-1 font-mono">
                Controlled Cyber Attack Simulator · Preflight Status
              </p>
            </div>
            <button
              onClick={fetchHealth}
              disabled={loading}
              className="px-3 py-1.5 text-xs font-mono font-medium rounded-sm border border-neon/40 bg-raised hover:bg-surface text-neon transition-colors disabled:opacity-50"
            >
              {loading ? "[PINGING...]" : "[REFRESH]"}
            </button>
          </div>
        </header>

        <section className="bg-surface border border-border rounded-sm p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-xs font-mono font-semibold text-muted uppercase tracking-wider">
              Target Backend Configuration
            </h2>
            <div className="flex items-center gap-2">
              <label htmlFor="target-url" className="text-xs text-muted font-mono">
                Target:
              </label>
              <input
                id="target-url"
                type="text"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className="bg-bg border border-border rounded-sm px-2 py-1 text-xs font-mono text-text focus:outline-none focus:border-neon"
              />
            </div>
          </div>

          {loading && !health ? (
            <div className="text-xs text-muted font-mono py-4">
              [+] Connecting to {target}/api/health...
            </div>
          ) : error ? (
            <div className="border border-neon/40 bg-raised p-3 rounded-sm text-xs font-mono text-neon">
              [!] Target Unreachable: {error}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <div className="border border-border bg-raised p-3 rounded-sm">
                <span className="text-xs text-muted block mb-1 font-mono">API Connection</span>
                <span
                  className={`text-sm font-mono font-bold ${
                    health.api === "ok" ? "text-coral" : "text-neon"
                  }`}
                >
                  {health.api.toUpperCase()}
                </span>
              </div>

              <div className="border border-border bg-raised p-3 rounded-sm">
                <span className="text-xs text-muted block mb-1 font-mono">Target Datastore</span>
                <span
                  className={`text-sm font-mono font-bold ${
                    health.mongo === "ok" ? "text-coral" : "text-neon"
                  }`}
                >
                  {health.mongo === "ok" ? "CONNECTED" : "DOWN"}
                </span>
              </div>

              <div className="col-span-2 border border-border bg-raised p-3 rounded-sm">
                <span className="text-xs text-muted block mb-1 font-mono">Target Timestamp</span>
                <span className="text-xs font-mono text-text">
                  {health.time || "N/A"}
                </span>
              </div>
            </div>
          )}
        </section>

        <footer className="text-xs text-muted font-mono border-t border-border pt-4">
          REDLAB Simulator Console · Phase 0 Scaffold
        </footer>
      </div>
    </div>
  );
}
