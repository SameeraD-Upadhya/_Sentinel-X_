// Audit Logs Page per SPEC §11, §13, §14
import React, { useState, useEffect } from "react";
import { FileClock, Search, Filter, RefreshCw, ChevronLeft, ChevronRight, CheckCircle2, XCircle, ShieldCheck } from "lucide-react";
import { api } from "../lib/api";
import { TimeCell } from "../components/common/TimeCell";
import { IpCell } from "../components/common/IpCell";
import { DataTable } from "../components/common/DataTable";
import { Skeleton } from "../components/common/Skeleton";
import { ErrorState } from "../components/common/ErrorState";
import { EmptyState } from "../components/common/EmptyState";

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [chainStatus, setChainStatus] = useState(null);
  const [verifyingChain, setVerifyingChain] = useState(false);

  // Filters & Pagination
  const [actionFilter, setActionFilter] = useState("");
  const [actorFilter, setActorFilter] = useState("");
  const [targetFilter, setTargetFilter] = useState("");
  const [page, setPage] = useState(0);
  const pageSize = 25;

  const handleVerifyChain = async () => {
    setVerifyingChain(true);
    try {
      const res = await api.verifyAuditChain();
      setChainStatus(res);
    } catch (err) {
      setChainStatus({ valid: false, error: err.message });
    } finally {
      setVerifyingChain(false);
    }
  };

  const fetchLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        limit: pageSize,
        skip: page * pageSize,
      });
      if (actionFilter) params.append("action", actionFilter);
      if (actorFilter) params.append("actor", actorFilter);
      if (targetFilter) params.append("target", targetFilter);

      const data = await api.getAuditLogs(params.toString());
      setLogs(data.logs || []);
      setTotal(data.total || 0);
    } catch (err) {
      setError(err.message || "Failed to load audit logs");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [page, actionFilter, actorFilter, targetFilter]);

  const totalPages = Math.ceil(total / pageSize);

  const columns = [
    {
      header: "Timestamp",
      field: "ts",
      render: (val) => <TimeCell isoTime={val} />,
    },
    {
      header: "Actor",
      field: "actor",
      render: (val) => (
        <span className="font-mono text-xs font-semibold text-text bg-raised px-2 py-0.5 rounded border border-border">
          {val || "system"}
        </span>
      ),
    },
    {
      header: "Action",
      field: "action",
      render: (val) => (
        <span className="font-mono text-xs text-accent uppercase font-bold tracking-wider">
          {val || "—"}
        </span>
      ),
    },
    {
      header: "Target",
      field: "target",
      render: (val) => <span className="font-mono text-xs text-muted">{val || "—"}</span>,
    },
    {
      header: "Outcome",
      field: "outcome",
      render: (val) => (
        <div className="flex items-center gap-1.5 text-xs font-medium">
          {val === "success" ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-accent" />
              <span className="text-accent capitalize">Success</span>
            </>
          ) : (
            <>
              <XCircle className="w-3.5 h-3.5 text-critical" />
              <span className="text-critical capitalize">{val || "failed"}</span>
            </>
          )}
        </div>
      ),
    },
    {
      header: "Source IP",
      field: "source_ip",
      render: (val) => <IpCell ip={val} />,
    },
    {
      header: "Record Hash",
      field: "record_hash",
      render: (val) => {
        if (!val) return <span className="text-muted text-xs">—</span>;
        return (
          <span className="font-mono text-[10px] text-muted bg-raised px-1.5 py-0.5 rounded border border-border" title={val}>
            {val.slice(0, 8)}...{val.slice(-6)}
          </span>
        );
      },
    },
    {
      header: "Details",
      field: "detail",
      render: (val) => {
        if (!val || typeof val !== "object" || Object.keys(val).length === 0) return <span className="text-muted text-xs">—</span>;
        return (
          <pre className="font-mono text-[10px] text-muted max-w-xs truncate bg-raised p-1 rounded border border-border/40">
            {JSON.stringify(val)}
          </pre>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-text flex items-center gap-2">
            <FileClock className="w-5 h-5 text-accent" />
            Audit Logs
          </h1>
          <p className="text-xs text-muted mt-1">
            Immutable record of operator authentication, administration, containment decisions, and maintenance
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={handleVerifyChain}
            disabled={verifyingChain}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-raised hover:bg-border border border-border text-xs text-text font-medium rounded transition-colors"
            title="Cryptographically verify SHA-256 previous-record chain"
          >
            <ShieldCheck className={`w-3.5 h-3.5 ${chainStatus?.valid ? "text-success" : chainStatus?.valid === false ? "text-critical" : "text-accent"}`} />
            <span>{verifyingChain ? "Verifying..." : chainStatus ? (chainStatus.valid ? `Chain Valid (${chainStatus.count})` : "Chain Broken") : "Verify Hash Chain"}</span>
          </button>
          <button
            onClick={fetchLogs}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-raised hover:bg-border border border-border text-xs text-text font-medium rounded transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-accent" : "text-muted"}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-surface p-3 rounded border border-border">
        <div>
          <label className="block text-[10px] font-semibold text-muted uppercase tracking-wider mb-1">
            Filter by Action
          </label>
          <input
            type="text"
            placeholder="e.g. login, block_create, clear..."
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value);
              setPage(0);
            }}
            className="w-full bg-raised border border-border rounded px-3 py-1.5 text-xs text-text font-mono placeholder-muted focus:outline-none focus:border-accent"
          />
        </div>
        <div>
          <label className="block text-[10px] font-semibold text-muted uppercase tracking-wider mb-1">
            Filter by Actor
          </label>
          <input
            type="text"
            placeholder="e.g. admin"
            value={actorFilter}
            onChange={(e) => {
              setActorFilter(e.target.value);
              setPage(0);
            }}
            className="w-full bg-raised border border-border rounded px-3 py-1.5 text-xs text-text placeholder-muted focus:outline-none focus:border-accent"
          />
        </div>
        <div>
          <label className="block text-[10px] font-semibold text-muted uppercase tracking-wider mb-1">
            Filter by Target
          </label>
          <input
            type="text"
            placeholder="e.g. 192.168.1.100"
            value={targetFilter}
            onChange={(e) => {
              setTargetFilter(e.target.value);
              setPage(0);
            }}
            className="w-full bg-raised border border-border rounded px-3 py-1.5 text-xs text-text font-mono placeholder-muted focus:outline-none focus:border-accent"
          />
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={fetchLogs} />
      ) : logs.length === 0 ? (
        <EmptyState
          title="No audit logs found"
          message={
            actionFilter || actorFilter || targetFilter
              ? "No records match the active filters."
              : "No audit events have been logged yet."
          }
        />
      ) : (
        <div className="space-y-3">
          <DataTable columns={columns} data={logs} rowKey={(r, i) => r._id || `${r.ts}_${r.action}_${i}`} />

          {/* Pagination */}
          <div className="flex items-center justify-between text-xs text-muted pt-2 border-t border-border px-1">
            <div>
              Showing {logs.length > 0 ? page * pageSize + 1 : 0} to{" "}
              {Math.min((page + 1) * pageSize, total)} of {total} events
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                className="flex items-center gap-1 px-2.5 py-1 bg-raised hover:bg-border border border-border rounded text-text disabled:opacity-40 transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Previous
              </button>
              <span className="font-mono text-text">
                {page + 1} / {totalPages || 1}
              </span>
              <button
                onClick={() => setPage((p) => p + 1)}
                disabled={page + 1 >= totalPages}
                className="flex items-center gap-1 px-2.5 py-1 bg-raised hover:bg-border border border-border rounded text-text disabled:opacity-40 transition-colors"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
