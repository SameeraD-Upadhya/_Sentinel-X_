// Run History Page per SPEC §15: Real stage states, honest outcomes, and timestamps
import React, { useState, useEffect } from "react";
import { History, RefreshCw, CheckCircle2, XCircle, AlertCircle, Ban } from "lucide-react";
import { redlabApi } from "../lib/api";

export function RunHistory() {
  const [runs, setRuns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchRuns = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await redlabApi.getRuns();
      setRuns(data.runs || []);
    } catch (err) {
      setError(err.message || "Failed to load run history");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRuns();
  }, []);

  const formatOutcome = (run) => {
    const status = run.state || run.status || "unknown";
    if (status === "cancelled") {
      return (
        <span className="flex items-center gap-1 text-warm font-mono text-xs font-bold">
          <Ban className="w-3.5 h-3.5" /> CANCELLED
        </span>
      );
    }
    if (status === "failed") {
      return (
        <span className="flex items-center gap-1 text-coral font-mono text-xs font-bold">
          <XCircle className="w-3.5 h-3.5" /> FAILED
        </span>
      );
    }
    if (run.containment_applied || run.is_blocked) {
      return (
        <span className="flex items-center gap-1 text-neon font-mono text-xs font-bold">
          <AlertCircle className="w-3.5 h-3.5" /> BLOCKED (403)
        </span>
      );
    }
    if (run.is_control) {
      return (
        <span className="flex items-center gap-1 text-success font-mono text-xs font-bold">
          <CheckCircle2 className="w-3.5 h-3.5" /> CONTROL PASS
        </span>
      );
    }
    if ((run.rules_fired || []).length > 0) {
      return (
        <span className="flex items-center gap-1 text-neon font-mono text-xs font-bold">
          <CheckCircle2 className="w-3.5 h-3.5" /> DETECTED
        </span>
      );
    }
    return (
      <span className="flex items-center gap-1 text-muted font-mono text-xs font-semibold">
        UNDETECTED
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-text flex items-center gap-2">
            <History className="w-5 h-5 text-neon" />
            Simulation Run History
          </h1>
          <p className="text-xs text-muted mt-1">
            Historical audit log of scenario executions, observed requests, and control plane detections
          </p>
        </div>
        <button
          onClick={fetchRuns}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-raised hover:bg-border border border-border text-xs text-text font-medium rounded transition-colors self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-neon" : "text-muted"}`} />
          Refresh
        </button>
      </div>

      {/* Runs Table */}
      {loading ? (
        <div className="space-y-2">
          <div className="h-10 bg-surface animate-pulse rounded border border-border" />
          <div className="h-14 bg-surface animate-pulse rounded border border-border" />
          <div className="h-14 bg-surface animate-pulse rounded border border-border" />
        </div>
      ) : error ? (
        <div className="p-6 bg-surface border border-coral/30 rounded text-center text-xs text-coral">
          {error}
        </div>
      ) : runs.length === 0 ? (
        <div className="p-8 bg-surface border border-border rounded text-center text-xs text-muted">
          No simulation runs recorded yet. Execute a scenario from the library or terminal to view records.
        </div>
      ) : (
        <div className="bg-surface border border-border rounded-lg overflow-x-auto shadow-sm">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-raised border-b border-border text-muted font-semibold">
              <tr>
                <th className="px-3.5 py-2.5">Run ID / Scenario</th>
                <th className="px-3.5 py-2.5">Outcome</th>
                <th className="px-3.5 py-2.5">Sent / Observed</th>
                <th className="px-3.5 py-2.5">Rules Fired</th>
                <th className="px-3.5 py-2.5">Target / Source IP</th>
                <th className="px-3.5 py-2.5">Started</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {runs.map((r) => (
                <tr key={r.run_id} className="hover:bg-raised/30 transition-colors">
                  <td className="px-3.5 py-3">
                    <div className="font-mono text-neon font-bold">{r.run_id}</div>
                    <div className="text-text font-medium">{r.scenario_id}</div>
                  </td>
                  <td className="px-3.5 py-3">{formatOutcome(r)}</td>
                  <td className="px-3.5 py-3 font-mono">
                    <span className="text-text">{r.client_reported?.sent ?? r.sent_requests ?? r.plan?.length ?? 0}</span>
                    <span className="text-muted"> / </span>
                    <span className="text-neon">{r.observed?.requests ?? r.observed_requests ?? 0}</span>
                  </td>
                  <td className="px-3.5 py-3 font-mono">
                    {r.rules_fired && r.rules_fired.length > 0 ? (
                      <span className="text-coral font-bold">{r.rules_fired.join(", ")}</span>
                    ) : (
                      <span className="text-muted italic">None</span>
                    )}
                  </td>
                  <td className="px-3.5 py-3 font-mono text-muted">
                    {r.source_ip || r.parameters?.target || "Unknown / Not resolved"}
                  </td>
                  <td className="px-3.5 py-3 text-muted text-[11px] font-mono">
                    {r.started_at ? new Date(r.started_at).toLocaleTimeString() : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
