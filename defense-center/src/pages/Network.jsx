// Network Summary Page per SPEC §13 and §14: Aggregations over events collection
import React from "react";
import { Radio, Server, Globe, ShieldCheck } from "lucide-react";
import { useTimeRange } from "../context/TimeRangeContext";
import { useLive } from "../hooks/useLive";
import { api } from "../lib/api";
import { IpCell } from "../components/common/IpCell";
import { CardSkeleton, TableSkeleton } from "../components/common/Skeleton";
import { ErrorState } from "../components/common/ErrorState";

const NETWORK_EVENTS = ["event", "block"];

export function Network() {
  const { timeRange } = useTimeRange();

  const { data, loading, error, reload } = useLive(
    () => api.getNetworkSummary(timeRange),
    NETWORK_EVENTS,
    [timeRange]
  );

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
        <TableSkeleton rows={6} cols={4} />
      </div>
    );
  }

  if (error && !data) {
    return <ErrorState title="Failed to load network telemetry summary" error={error} onRetry={reload} />;
  }

  const summary = data?.summary || {};
  const topSources = data?.top_sources || [];
  const topEndpoints = data?.top_endpoints || [];
  const methods = data?.methods || [];
  const statusCodes = data?.status_codes || [];

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-base font-bold text-text">Network Telemetry Overview</h1>
        <p className="text-xs text-muted">
          Aggregated traffic patterns derived dynamically from the events collection ({timeRange}).
        </p>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 bg-surface border border-border rounded flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted text-xs">
            <span>Total Occurrences</span>
            <Radio className="w-4 h-4 text-accent" />
          </div>
          <div className="mt-2 text-2xl font-mono font-bold text-text tabular-nums">
            {summary.total_occurrences?.toLocaleString() ?? 0}
          </div>
          <div className="text-[11px] text-muted mt-1">Observed requests ({timeRange})</div>
        </div>

        <div className="p-4 bg-surface border border-border rounded flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted text-xs">
            <span>Distinct Source IPs</span>
            <Globe className="w-4 h-4 text-[#4C9BD1]" />
          </div>
          <div className="mt-2 text-2xl font-mono font-bold text-text tabular-nums">
            {summary.distinct_sources ?? 0}
          </div>
          <div className="text-[11px] text-muted mt-1">Unique connecting client hosts</div>
        </div>

        <div className="p-4 bg-surface border border-border rounded flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted text-xs">
            <span>Target Endpoints</span>
            <Server className="w-4 h-4 text-[#D9A441]" />
          </div>
          <div className="mt-2 text-2xl font-mono font-bold text-text tabular-nums">
            {summary.distinct_endpoints ?? 0}
          </div>
          <div className="text-[11px] text-muted mt-1">Unique normalized paths probed</div>
        </div>

        <div className="p-4 bg-surface border border-border rounded flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted text-xs">
            <span>Fingerprint Groups</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-mono font-bold text-text tabular-nums">
            {summary.total_groups ?? 0}
          </div>
          <div className="text-[11px] text-muted mt-1">Unique sha1 event clusters</div>
        </div>
      </div>

      {/* Top Sources & Top Endpoints */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Sources */}
        <div className="bg-surface border border-border rounded p-5">
          <h2 className="text-xs font-semibold text-text uppercase tracking-wider mb-3">
            Top Connecting Source IPs
          </h2>
          {topSources.length === 0 ? (
            <div className="text-center py-6 text-xs text-muted">No source IPs recorded in window.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-raised border-b border-border text-muted font-medium">
                  <tr>
                    <th className="px-3 py-2">Source IP</th>
                    <th className="px-3 py-2">Occurrences</th>
                    <th className="px-3 py-2">Clusters</th>
                    <th className="px-3 py-2">Blocked</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {topSources.map((s) => (
                    <tr key={s.source_ip} className="hover:bg-raised/30">
                      <td className="px-3 py-2.5">
                        <IpCell ip={s.source_ip} />
                      </td>
                      <td className="px-3 py-2.5 font-mono tabular-nums text-text font-bold">
                        {s.occurrences}
                      </td>
                      <td className="px-3 py-2.5 font-mono tabular-nums text-muted">{s.groups}</td>
                      <td className="px-3 py-2.5 font-mono tabular-nums text-critical">
                        {s.blocked > 0 ? s.blocked : "0"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Top Endpoints */}
        <div className="bg-surface border border-border rounded p-5">
          <h2 className="text-xs font-semibold text-text uppercase tracking-wider mb-3">
            Top Targeted Normalized Endpoints
          </h2>
          {topEndpoints.length === 0 ? (
            <div className="text-center py-6 text-xs text-muted">No endpoints recorded in window.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-raised border-b border-border text-muted font-medium">
                  <tr>
                    <th className="px-3 py-2">Normalized Path</th>
                    <th className="px-3 py-2">Occurrences</th>
                    <th className="px-3 py-2">Groups</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60 font-mono text-xs">
                  {topEndpoints.map((ep) => (
                    <tr key={ep.endpoint} className="hover:bg-raised/30">
                      <td className="px-3 py-2.5 text-text font-semibold">{ep.endpoint}</td>
                      <td className="px-3 py-2.5 text-accent font-bold tabular-nums">
                        {ep.occurrences}
                      </td>
                      <td className="px-3 py-2.5 text-muted tabular-nums">{ep.groups}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Grid: HTTP Methods & Status Codes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Methods */}
        <div className="bg-surface border border-border rounded p-5">
          <h2 className="text-xs font-semibold text-text uppercase tracking-wider mb-3">
            HTTP Methods Distribution
          </h2>
          <div className="space-y-2">
            {methods.map((m) => (
              <div key={m.method} className="flex items-center justify-between text-xs font-mono">
                <span className="font-semibold text-text px-1.5 py-0.5 rounded bg-raised border border-border">
                  {m.method}
                </span>
                <span className="text-muted tabular-nums">{m.count} hits</span>
              </div>
            ))}
          </div>
        </div>

        {/* Status Codes */}
        <div className="bg-surface border border-border rounded p-5">
          <h2 className="text-xs font-semibold text-text uppercase tracking-wider mb-3">
            HTTP Response Status Breakdown
          </h2>
          <div className="space-y-2">
            {statusCodes.map((sc) => (
              <div key={sc.status_code} className="flex items-center justify-between text-xs font-mono">
                <span
                  className={`font-bold px-1.5 py-0.5 rounded ${
                    sc.status_code < 300
                      ? "text-emerald-400 bg-emerald-500/10 border border-emerald-500/20"
                      : sc.status_code === 403 || sc.status_code === 429
                      ? "text-critical bg-critical/10 border border-critical/20"
                      : "text-muted bg-raised border border-border"
                  }`}
                >
                  HTTP {sc.status_code}
                </span>
                <span className="text-muted tabular-nums">{sc.count} responses</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
