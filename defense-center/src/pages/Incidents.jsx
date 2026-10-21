// Incidents List View per SPEC §9 and §14
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { FileText, Filter, ArrowRight, ShieldAlert } from "lucide-react";
import { useLive } from "../hooks/useLive";
import { api } from "../lib/api";
import { DataTable } from "../components/common/DataTable";
import { SeverityChip } from "../components/common/SeverityChip";
import { IpCell } from "../components/common/IpCell";
import { TimeCell } from "../components/common/TimeCell";
import { TableSkeleton } from "../components/common/Skeleton";
import { ErrorState } from "../components/common/ErrorState";

const INCIDENTS_EVENTS = ["incident", "risk", "alert"];

export function Incidents() {
  const [statusFilter, setStatusFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState("");

  const queryParams = new URLSearchParams();
  if (statusFilter) queryParams.set("status", statusFilter);
  if (severityFilter) queryParams.set("severity", severityFilter);

  const { data, loading, error, reload } = useLive(
    () => api.getIncidents(queryParams.toString()),
    INCIDENTS_EVENTS,
    [statusFilter, severityFilter]
  );

  const incidents = data?.incidents || [];

  const columns = [
    {
      header: "Incident ID",
      field: "incident_id",
      className: "w-36",
      render: (val) => (
        <Link
          to={`/incidents/${val}`}
          className="font-mono font-bold text-accent hover:underline inline-flex items-center gap-1"
        >
          <span>{val}</span>
          <ArrowRight className="w-3 h-3 opacity-60" />
        </Link>
      ),
    },
    {
      header: "Attacker Source",
      field: "source_ip",
      className: "w-40",
      render: (val) => <IpCell ip={val} />,
    },
    {
      header: "Severity",
      field: "severity",
      className: "w-28",
      render: (val) => <SeverityChip severity={val} />,
    },
    {
      header: "Effective Risk",
      field: "risk_effective",
      className: "w-32",
      render: (val, row) => (
        <div className="font-mono tabular-nums inline-flex items-center gap-1.5">
          <span
            className={`font-bold ${
              val >= 75
                ? "text-critical"
                : val >= 50
                ? "text-high"
                : val >= 25
                ? "text-medium"
                : "text-low"
            }`}
          >
            {val}
          </span>
          <span className="text-[10px] text-muted font-normal">({row.risk_score} raw)</span>
        </div>
      ),
    },
    {
      header: "Categories",
      field: "categories",
      render: (val) => (
        <span className="text-muted text-[11px] truncate max-w-xs block">
          {val?.join(", ") || "—"}
        </span>
      ),
    },
    {
      header: "Status",
      field: "status",
      className: "w-28",
      render: (val) => (
        <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-raised border border-border text-text font-semibold">
          {val}
        </span>
      ),
    },
    {
      header: "Last Seen",
      field: "last_seen",
      className: "w-32",
      render: (val) => <TimeCell timestamp={val} />,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Title & Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-base font-bold text-text">Correlated Incidents</h1>
          <p className="text-xs text-muted">
            Campaign-level security incident dossiers correlated by attacker source IP.
          </p>
        </div>

        {/* Filter Controls */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-muted">
            <Filter className="w-3.5 h-3.5" />
            <span>Filter:</span>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1 text-xs bg-surface border border-border rounded text-text focus:outline-none focus:ring-1 focus:ring-accent"
          >
            <option value="">All Statuses</option>
            <option value="open">Open</option>
            <option value="investigating">Investigating</option>
            <option value="contained">Contained</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>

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
        </div>
      </div>

      {/* Main Table */}
      {loading && !data ? (
        <TableSkeleton rows={8} cols={7} />
      ) : error && !data ? (
        <ErrorState title="Failed to load incidents" error={error} onRetry={reload} />
      ) : (
        <DataTable
          columns={columns}
          data={incidents}
          keyField="incident_id"
          emptyMessage="No incidents match the active filters. REDLAB campaigns will generate correlated records."
          pageSize={20}
        />
      )}
    </div>
  );
}
