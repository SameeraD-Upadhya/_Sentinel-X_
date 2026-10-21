// Events Explorer Page per SPEC §13 and §14
import React, { useState } from "react";
import { Filter, Layers } from "lucide-react";
import { useLive } from "../hooks/useLive";
import { useTimeRange } from "../context/TimeRangeContext";
import { api } from "../lib/api";
import { DataTable } from "../components/common/DataTable";
import { IpCell } from "../components/common/IpCell";
import { TimeCell } from "../components/common/TimeCell";
import { SeverityChip } from "../components/common/SeverityChip";
import { TableSkeleton } from "../components/common/Skeleton";
import { ErrorState } from "../components/common/ErrorState";

const EVENTS_EVENT_TYPES = ["event"];

export function Events() {
  const { timeRange } = useTimeRange();
  const [severityFilter, setSeverityFilter] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [endpointFilter, setEndpointFilter] = useState("");

  const queryParams = new URLSearchParams();
  queryParams.set("range", timeRange);
  if (severityFilter) queryParams.set("severity", severityFilter);
  if (actionFilter) queryParams.set("action", actionFilter);
  if (endpointFilter) queryParams.set("endpoint", endpointFilter);

  const { data, loading, error, reload } = useLive(
    () => api.getEvents(queryParams.toString()),
    EVENTS_EVENT_TYPES,
    [timeRange, severityFilter, actionFilter, endpointFilter]
  );

  const events = data?.events || [];

  const columns = [
    {
      header: "Timestamp",
      field: "last_seen",
      className: "w-32",
      render: (val) => <TimeCell timestamp={val} />,
    },
    {
      header: "Source IP",
      field: "source_ip",
      className: "w-36",
      render: (val) => <IpCell ip={val} />,
    },
    {
      header: "Method",
      field: "method",
      className: "w-24",
      render: (val) => (
        <span className="font-mono text-xs font-semibold px-1.5 py-0.5 rounded bg-raised border border-border">
          {val}
        </span>
      ),
    },
    {
      header: "Normalised Endpoint",
      field: "endpoint",
      render: (val) => <span className="font-mono text-xs text-text">{val}</span>,
    },
    {
      header: "Action",
      field: "action",
      className: "w-28",
      render: (val) => (
        <span
          className={`px-1.5 py-0.5 rounded text-[10px] font-mono uppercase font-semibold ${
            val === "blocked"
              ? "bg-critical/15 text-critical border border-critical/30"
              : val === "rate_limited"
              ? "bg-high/15 text-high border border-high/30"
              : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
          }`}
        >
          {val}
        </span>
      ),
    },
    {
      header: "Severity",
      field: "severity",
      className: "w-28",
      render: (val) => <SeverityChip severity={val} />,
    },
    {
      header: "Status",
      field: "status_code",
      className: "w-20",
      render: (val) => <span className="font-mono tabular-nums text-xs">{val}</span>,
    },
    {
      header: "Occurrences",
      field: "occurrence_count",
      className: "w-28",
      render: (val) => <span className="font-mono tabular-nums font-bold text-accent">{val}</span>,
    },
    {
      header: "Matched Rules",
      field: "rule_ids",
      className: "w-40",
      render: (val) => (
        <div className="flex flex-wrap gap-1">
          {val && val.length > 0 ? (
            val.map((r) => (
              <span key={r} className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-raised border border-border text-accent">
                {r}
              </span>
            ))
          ) : (
            <span className="text-muted text-[11px]">—</span>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Title & Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-base font-bold text-text">Security Telemetry Events</h1>
          <p className="text-xs text-muted">
            Aggregated HTTP request fingerprint clusters within the active window ({timeRange}).
          </p>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-muted">
            <Filter className="w-3.5 h-3.5" />
            <span>Filter:</span>
          </div>

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="px-2.5 py-1 text-xs bg-surface border border-border rounded text-text focus:outline-none focus:ring-1 focus:ring-accent"
          >
            <option value="">All Severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="px-2.5 py-1 text-xs bg-surface border border-border rounded text-text focus:outline-none focus:ring-1 focus:ring-accent"
          >
            <option value="">All Actions</option>
            <option value="allowed">Allowed</option>
            <option value="blocked">Blocked</option>
            <option value="rate_limited">Rate Limited</option>
          </select>

          <input
            type="text"
            value={endpointFilter}
            onChange={(e) => setEndpointFilter(e.target.value)}
            placeholder="Endpoint pattern..."
            className="px-2.5 py-1 text-xs font-mono bg-surface border border-border rounded text-text placeholder-muted focus:outline-none focus:ring-1 focus:ring-accent"
          />
        </div>
      </div>

      {loading && !data ? (
        <TableSkeleton rows={8} cols={8} />
      ) : error && !data ? (
        <ErrorState title="Failed to load events" error={error} onRetry={reload} />
      ) : (
        <DataTable
          columns={columns}
          data={events}
          keyField="fingerprint"
          emptyMessage="No telemetry events recorded matching the query filters."
          pageSize={20}
        />
      )}
    </div>
  );
}
