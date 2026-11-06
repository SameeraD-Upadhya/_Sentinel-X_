// Dashboard Page per SPEC §14: Triage-first layout with KPI strip, incident queue, charts, containment, top rules, and live feed
import React from "react";
import { Link } from "react-router-dom";
import {
  Layers,
  ShieldAlert,
  FileText,
  ShieldCheck,
  Clock,
  ArrowRight,
  TrendingUp,
  Activity,
  BarChart3,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import { useTimeRange } from "../context/TimeRangeContext";
import { useLive } from "../hooks/useLive";
import { api } from "../lib/api";
import { SeverityChip } from "../components/common/SeverityChip";
import { IpCell } from "../components/common/IpCell";
import { TimeCell } from "../components/common/TimeCell";
import { TableSkeleton, CardSkeleton } from "../components/common/Skeleton";
import { ErrorState } from "../components/common/ErrorState";

const DASHBOARD_EVENTS = ["event", "alert", "incident", "risk", "block", "response"];

export function Dashboard() {
  const { timeRange } = useTimeRange();

  const { data, loading, error, reload } = useLive(
    () => api.getDashboard(timeRange),
    DASHBOARD_EVENTS,
    [timeRange]
  );

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
        <TableSkeleton rows={6} cols={5} />
      </div>
    );
  }

  if (error && !data) {
    return <ErrorState title="Failed to load SOC dashboard" error={error} onRetry={reload} />;
  }

  const kpi = data?.kpi || {};
  const incidents = data?.incident_queue || [];
  const volume = data?.volume || [];
  const riskTrend = data?.risk_trend || [];
  const topRules = data?.top_rules || [];
  const containment = data?.active_containment || [];
  const liveFeed = data?.live_feed || [];

  const hasVolume = volume.some((v) => (v.total || v.low + v.medium + v.high + v.critical) > 0);
  const hasRiskTrend = riskTrend.some((r) => r.max_risk > 0 || r.avg_risk > 0 || (r.incidents || 0) > 0 || (r.count || 0) > 0);

  return (
    <div className="space-y-6">
      {/* Page Title & Scope */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-base font-bold text-text">Defensive Operations Triage</h1>
          <p className="text-xs text-muted">
            Aggregated security telemetry and active threat correlation window ({timeRange}).
          </p>
        </div>
        <div className="text-[11px] font-mono text-muted self-start sm:self-auto">
          Updated {new Date().toLocaleTimeString()}
        </div>
      </div>

      {/* 1. KPI Strip: 6 compact tiles per SPEC §14 */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Occurrences */}
        <div className="p-3 bg-surface border border-border rounded flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted text-[11px] font-medium">
            <span>Occurrences</span>
            <Activity className="w-3.5 h-3.5 text-accent" />
          </div>
          <div className="mt-2 text-xl font-mono font-bold text-text tabular-nums">
            {kpi.occurrences?.toLocaleString() ?? 0}
          </div>
          <div className="text-[10px] text-muted mt-1">Raw hits ({timeRange})</div>
        </div>

        {/* Event Groups */}
        <div className="p-3 bg-surface border border-border rounded flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted text-[11px] font-medium">
            <span>Event Groups</span>
            <Layers className="w-3.5 h-3.5 text-low" />
          </div>
          <div className="mt-2 text-xl font-mono font-bold text-text tabular-nums">
            {kpi.event_groups?.toLocaleString() ?? 0}
          </div>
          <div className="text-[10px] text-muted mt-1">Fingerprinted clusters</div>
        </div>

        {/* Open Alerts */}
        <div className="p-3 bg-surface border border-border rounded flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted text-[11px] font-medium">
            <span>Open Alerts</span>
            <ShieldAlert className="w-3.5 h-3.5 text-high" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-xl font-mono font-bold text-text tabular-nums">
              {kpi.open_alerts?.total ?? 0}
            </span>
            <span className="text-[10px] font-mono text-critical font-medium">
              {kpi.open_alerts?.critical ?? 0} crit
            </span>
          </div>
          <div className="text-[10px] text-muted mt-1">
            {kpi.open_alerts?.high ?? 0} high severity
          </div>
        </div>

        {/* Open Incidents */}
        <div className="p-3 bg-surface border border-border rounded flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted text-[11px] font-medium">
            <span>Open Incidents</span>
            <FileText className="w-3.5 h-3.5 text-critical" />
          </div>
          <div className="mt-2 text-xl font-mono font-bold text-text tabular-nums">
            {kpi.open_incidents ?? 0}
          </div>
          <div className="text-[10px] text-muted mt-1">Active campaigns ({incidents.length} queued)</div>
        </div>

        {/* Active Blocks */}
        <div className="p-3 bg-surface border border-border rounded flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted text-[11px] font-medium">
            <span>Active Blocks</span>
            <ShieldCheck className="w-3.5 h-3.5 text-accent" />
          </div>
          <div className="mt-2 text-xl font-mono font-bold text-text tabular-nums">
            {kpi.active_blocks ?? 0}
          </div>
          <div className="text-[10px] text-muted mt-1">Enforced at app proxy</div>
        </div>

        {/* Detection Latency */}
        <div className="p-3 bg-surface border border-border rounded flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted text-[11px] font-medium">
            <span>Detection Latency</span>
            <Clock className="w-3.5 h-3.5 text-warning" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-xl font-mono font-bold text-text tabular-nums">
              {kpi.detection_latency?.sample_count > 0
                ? `${kpi.detection_latency.median_ms} ms`
                : "n = 0"}
            </span>
          </div>
          <div className="text-[10px] text-muted mt-1 font-mono">
            {kpi.detection_latency?.sample_count > 0
              ? `p95: ${kpi.detection_latency.p95_ms} ms (n=${kpi.detection_latency.sample_count})`
              : "unmeasured in window"}
          </div>
        </div>
      </div>

      {/* 2. Incident Queue (Triage-First: sits directly above charts per SPEC §14 item 2) */}
      <div className="bg-surface border border-border rounded p-4">
        <div className="flex items-center justify-between mb-3 border-b border-border pb-2.5">
          <div>
            <h2 className="text-xs font-semibold text-text uppercase tracking-wider">
              Priority Incident Queue (Ordered by Effective Risk)
            </h2>
            <p className="text-[11px] text-muted">
              Active campaigns ({timeRange}) decaying exponentially (half-life: 30 min) during attacker inactivity.
            </p>
          </div>
          <Link
            to="/incidents"
            className="text-xs text-accent hover:underline inline-flex items-center gap-1 font-medium"
          >
            <span>View All</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {incidents.length === 0 ? (
          <div className="text-center py-8 text-xs text-muted">
            No active incidents. Simulated attack scenarios run from REDLAB will populate here automatically.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-raised/70 border-b border-border text-muted font-medium">
                <tr>
                  <th className="px-3 py-2">Incident ID</th>
                  <th className="px-3 py-2">Attacker Source</th>
                  <th className="px-3 py-2">Severity</th>
                  <th className="px-3 py-2">Effective Risk</th>
                  <th className="px-3 py-2">Categories</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Last Seen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {incidents.slice(0, 5).map((inc) => (
                  <tr
                    key={inc.incident_id}
                    className={`hover:bg-raised/40 transition-colors border-l-4 ${
                      inc.severity === "critical"
                        ? "border-l-critical"
                        : inc.severity === "high"
                        ? "border-l-high"
                        : inc.severity === "medium"
                        ? "border-l-medium"
                        : "border-l-low"
                    }`}
                  >
                    <td className="px-3 py-2.5 font-mono">
                      <Link
                        to={`/incidents/${inc.incident_id}`}
                        className="text-accent hover:underline font-semibold"
                      >
                        {inc.incident_id}
                      </Link>
                    </td>
                    <td className="px-3 py-2.5">
                      <IpCell ip={inc.source_ip} />
                    </td>
                    <td className="px-3 py-2.5">
                      <SeverityChip severity={inc.severity} />
                    </td>
                    <td className="px-3 py-2.5 font-mono tabular-nums">
                      <div className="space-y-1">
                        <div className="inline-flex items-center gap-1.5">
                          <span
                            className={`font-bold ${
                              inc.risk_effective >= 75
                                ? "text-critical"
                                : inc.risk_effective >= 50
                                ? "text-high"
                                : inc.risk_effective >= 25
                                ? "text-medium"
                                : "text-low"
                            }`}
                          >
                            {inc.risk_effective}
                          </span>
                          <span className="text-[10px] text-muted">({inc.risk_score} raw)</span>
                        </div>
                        <div className="w-20 h-1 bg-raised rounded overflow-hidden">
                          <div
                            className={`h-full rounded ${
                              inc.risk_effective >= 75
                                ? "bg-critical"
                                : inc.risk_effective >= 50
                                ? "bg-high"
                                : inc.risk_effective >= 25
                                ? "bg-medium"
                                : "bg-low"
                            }`}
                            style={{ width: `${Math.min(100, Math.max(0, inc.risk_effective))}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-[11px] text-muted">
                      {inc.categories?.join(", ") || "—"}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono uppercase bg-raised border border-border text-text">
                        {inc.status}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <TimeCell timestamp={inc.last_seen} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 3. Charts Grid: Event Volume & Risk Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Event Volume Stacked Bar Chart */}
        <div className="bg-surface border border-border rounded p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3 border-b border-border pb-2.5">
              <div>
                <h2 className="text-xs font-semibold text-text uppercase tracking-wider">
                  Telemetry Event Volume ({timeRange})
                </h2>
                <p className="text-[11px] text-muted">
                  Bucketized raw event volume segmented by rule severity across the selected time window.
                </p>
              </div>
              <BarChart3 className="w-4 h-4 text-muted" />
            </div>

            {!hasVolume ? (
              <div className="h-[220px] flex flex-col items-center justify-center text-xs text-muted border border-dashed border-border/60 rounded">
                <Activity className="w-6 h-6 mb-2 text-muted/40" />
                <span>No telemetry event volume recorded in this window ({timeRange}).</span>
              </div>
            ) : (
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={volume} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                    <XAxis dataKey="bucket" stroke="var(--chart-axis)" fontSize={10} tickLine={false} />
                    <YAxis stroke="var(--chart-axis)" fontSize={10} allowDecimals={false} tickLine={false} />
                    <Tooltip
                       contentStyle={{
                        backgroundColor: "var(--surface)",
                        borderColor: "var(--border)",
                        borderRadius: "6px",
                        fontSize: "11px",
                        color: "var(--text)",
                      }}
                      itemStyle={{ padding: "2px 0" }}
                    />
                    <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
                    <Bar dataKey="low" name="Low" stackId="sev" fill="var(--low)" />
                    <Bar dataKey="medium" name="Medium" stackId="sev" fill="var(--medium)" />
                    <Bar dataKey="high" name="High" stackId="sev" fill="var(--high)" />
                    <Bar dataKey="critical" name="Critical" stackId="sev" fill="var(--critical)" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* Risk Trend Area/Line Chart */}
        <div className="bg-surface border border-border rounded p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3 border-b border-border pb-2.5">
              <div>
                <h2 className="text-xs font-semibold text-text uppercase tracking-wider">
                  Campaign Risk Progression ({timeRange})
                </h2>
                <p className="text-[11px] text-muted">
                  Max and average risk trends computed from active threat campaigns in the correlation window.
                </p>
              </div>
              <TrendingUp className="w-4 h-4 text-muted" />
            </div>

            {!hasRiskTrend ? (
              <div className="h-[220px] flex flex-col items-center justify-center text-xs text-muted border border-dashed border-border/60 rounded">
                <TrendingUp className="w-6 h-6 mb-2 text-muted/40" />
                <span>No incident risk trend data recorded in this window ({timeRange}).</span>
              </div>
            ) : (
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={riskTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                    <XAxis dataKey="bucket" stroke="var(--chart-axis)" fontSize={10} tickLine={false} />
                    <YAxis stroke="var(--chart-axis)" fontSize={10} domain={[0, 100]} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--surface)",
                        borderColor: "var(--border)",
                        borderRadius: "6px",
                        fontSize: "11px",
                        color: "var(--text)",
                      }}
                      itemStyle={{ padding: "2px 0" }}
                    />
                    <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
                    <Area
                      type="monotone"
                      dataKey="max_risk"
                      name="Max Risk"
                      stroke="var(--critical)"
                      fill="var(--critical)"
                      fillOpacity={0.25}
                    />
                    <Line
                      type="monotone"
                      dataKey="avg_risk"
                      name="Avg Risk"
                      stroke="var(--warning)"
                      strokeWidth={2}
                      dot={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4. Middle Grid: Active Containment & Top Rules */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Containment with Countdown */}
        <div className="bg-surface border border-border rounded p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3 border-b border-border pb-2.5">
              <div>
                <h2 className="text-xs font-semibold text-text uppercase tracking-wider">
                  Active Containment Enforcements
                </h2>
                <p className="text-[11px] text-muted">
                  Live HTTP 403 blocks with real-time TTL expiration countdown.
                </p>
              </div>
              <Link to="/response" className="text-xs text-accent hover:underline inline-flex items-center gap-1">
                <span>Manage</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {containment.length === 0 ? (
              <div className="text-center py-6 text-xs text-muted">
                No active source IP blocks. Threat containment proposals can be reviewed in the Response console.
              </div>
            ) : (
              <ul className="divide-y divide-border/60">
                {containment.map((blk) => (
                  <li key={blk.source_ip} className="py-2.5 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <IpCell ip={blk.source_ip} />
                      <span className="text-[10px] text-muted">({blk.kind || "block"})</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono tabular-nums text-accent font-semibold">
                        {blk.remaining_seconds}s remaining
                      </span>
                      <TimeCell timestamp={blk.expires_at} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Top Triggered Detection Rules */}
        <div className="bg-surface border border-border rounded p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3 border-b border-border pb-2.5">
              <div>
                <h2 className="text-xs font-semibold text-text uppercase tracking-wider">
                  Top Triggered Rules ({timeRange})
                </h2>
                <p className="text-[11px] text-muted">
                  Detection rule firings counted from the alerts collection.
                </p>
              </div>
              <Link to="/rules" className="text-xs text-accent hover:underline inline-flex items-center gap-1">
                <span>All Rules</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {topRules.length === 0 ? (
              <div className="text-center py-6 text-xs text-muted">
                No detection rules have fired in this time window.
              </div>
            ) : (
              <div className="h-[180px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={topRules.slice(0, 5)}
                    layout="vertical"
                    margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" horizontal={false} />
                    <XAxis type="number" stroke="var(--chart-axis)" fontSize={10} allowDecimals={false} tickLine={false} />
                    <YAxis
                      type="category"
                      dataKey="rule_id"
                      stroke="var(--chart-axis)"
                      fontSize={10}
                      width={90}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--surface)",
                        borderColor: "var(--border)",
                        borderRadius: "6px",
                        fontSize: "11px",
                        color: "var(--text)",
                      }}
                      itemStyle={{ padding: "2px 0" }}
                    />
                    <Bar dataKey="count" name="Alerts" fill="var(--accent)" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 5. Live Event Feed per SPEC §14 */}
      <div className="bg-surface border border-border rounded p-4">
        <div className="flex items-center justify-between mb-3 border-b border-border pb-2.5">
          <div>
            <h2 className="text-xs font-semibold text-text uppercase tracking-wider">
              Live Telemetry Feed (Most Recent 25 Events)
            </h2>
            <p className="text-[11px] text-muted">
              Real-time sanitized event stream from decoy sensors and reverse proxy ingestion pipeline.
            </p>
          </div>
          <Link to="/events" className="text-xs text-accent hover:underline inline-flex items-center gap-1">
            <span>Explore Telemetry</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {liveFeed.length === 0 ? (
          <div className="text-center py-8 text-xs text-muted">
            Waiting for live telemetry requests. Send traffic to /lab/* to view raw event ingestion.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-raised/70 border-b border-border text-muted font-medium">
                <tr>
                  <th className="px-3 py-2">Timestamp</th>
                  <th className="px-3 py-2">Source IP</th>
                  <th className="px-3 py-2">Method</th>
                  <th className="px-3 py-2">Endpoint</th>
                  <th className="px-3 py-2">Action</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Rules</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {liveFeed.map((ev, i) => (
                  <tr key={ev.fingerprint || i} className="hover:bg-raised/40 transition-colors">
                    <td className="px-3 py-2 whitespace-nowrap">
                      <TimeCell timestamp={ev.time} />
                    </td>
                    <td className="px-3 py-2">
                      <IpCell ip={ev.source_ip} />
                    </td>
                    <td className="px-3 py-2">
                      <span className="font-mono text-[11px] font-semibold text-text px-1 py-0.5 rounded bg-raised border border-border">
                        {ev.method}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-mono text-[11px] text-muted">
                      {ev.endpoint}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-mono uppercase font-semibold ${
                          ev.action === "blocked"
                            ? "bg-critical/15 text-critical border border-critical/30"
                            : ev.action === "rate_limited"
                            ? "bg-high/15 text-high border border-high/30"
                            : "bg-success/10 text-success border border-success/20"
                        }`}
                      >
                        {ev.action}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-mono text-xs tabular-nums text-muted">
                      {ev.status_code}
                    </td>
                    <td className="px-3 py-2">
                      {ev.rule_ids && ev.rule_ids.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {ev.rule_ids.map((r) => (
                            <span
                              key={r}
                              className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-raised border border-border text-accent"
                            >
                              {r}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted text-[11px]">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
