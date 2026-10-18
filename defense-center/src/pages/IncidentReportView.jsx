// Printable Incident Report Page per SPEC §17
import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { Printer, ArrowLeft, Shield, FileText, CheckCircle2, AlertTriangle } from "lucide-react";
import { api } from "../lib/api";
import { Skeleton } from "../components/common/Skeleton";
import { ErrorState } from "../components/common/ErrorState";

export default function IncidentReportView() {
  const { id } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchReport = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await api.getIncidentReport(id, "json");
        setReport(data);
      } catch (err) {
        setError(err.message || "Failed to load incident report");
      } finally {
        setLoading(false);
      }
    };
    fetchReport();
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-8 space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="max-w-4xl mx-auto p-8">
        <ErrorState message={error || "Report not found."} />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6 sm:p-8 space-y-8 print:p-0 print:max-w-none text-text">
      {/* Non-print controls */}
      <div className="flex items-center justify-between border-b border-border pb-4 print:hidden">
        <Link
          to={`/incidents/${id}`}
          className="flex items-center gap-1.5 text-xs text-muted hover:text-text transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Incident Detail
        </Link>
        <button
          onClick={() => window.print()}
          className="flex items-center gap-1.5 px-4 py-2 bg-accent hover:bg-accent/90 text-bg text-xs font-bold rounded shadow transition-colors"
        >
          <Printer className="w-4 h-4" />
          <span>Print / Save as PDF</span>
        </button>
      </div>

      {/* Printable Report Header */}
      <div className="border-b border-border pb-6 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-accent/20 border border-accent/40 flex items-center justify-center text-accent font-mono font-bold text-xs">
              SX
            </div>
            <span className="font-mono text-xs font-bold text-accent tracking-wider uppercase">
              SENTINEL-X DEFENSE OPERATIONS
            </span>
          </div>
          <span className="text-xs font-mono text-muted">
            Report Ref: {report.incident_id}
          </span>
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-text">
          Security Incident Forensic Report: {report.incident_id}
        </h1>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-surface p-3.5 rounded border border-border">
          <div>
            <span className="text-muted block text-[10px] uppercase font-semibold">Status</span>
            <span className="font-mono font-bold text-text uppercase">{report.status}</span>
          </div>
          <div>
            <span className="text-muted block text-[10px] uppercase font-semibold">Severity</span>
            <span className="font-mono font-bold text-critical uppercase">{report.severity}</span>
          </div>
          <div>
            <span className="text-muted block text-[10px] uppercase font-semibold">Raw Risk</span>
            <span className="font-mono font-bold text-accent">{report.risk_score} / 100</span>
          </div>
          <div>
            <span className="text-muted block text-[10px] uppercase font-semibold">Effective Risk</span>
            <span className="font-mono font-bold text-text">{report.risk_effective} / 100</span>
          </div>
        </div>
      </div>

      {/* 1. Executive Summary */}
      <div className="space-y-2">
        <h2 className="text-sm font-bold text-text uppercase tracking-wider border-b border-border/60 pb-1">
          1. Incident Executive Summary
        </h2>
        <p className="text-xs text-text/90 leading-relaxed bg-surface p-4 rounded border border-border">
          {report.summary}
        </p>
      </div>

      {/* 2. Risk Evaluation & Factors */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-text uppercase tracking-wider border-b border-border/60 pb-1">
          2. Risk Factor Breakdown
        </h2>
        <div className="bg-surface border border-border rounded overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-raised border-b border-border text-muted font-semibold">
              <tr>
                <th className="px-3.5 py-2">Factor</th>
                <th className="px-3.5 py-2">Points</th>
                <th className="px-3.5 py-2">Evaluation Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {(report.risk_factors || []).map((rf, idx) => (
                <tr key={idx}>
                  <td className="px-3.5 py-2 font-semibold text-text">{rf.label}</td>
                  <td className="px-3.5 py-2 font-mono text-accent">+{rf.points}</td>
                  <td className="px-3.5 py-2 text-muted">{rf.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. Telemetry & Activity Totals */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-text uppercase tracking-wider border-b border-border/60 pb-1">
          3. Empirical Telemetry Totals
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
          <div className="bg-surface p-3 rounded border border-border text-center">
            <div className="text-[10px] text-muted uppercase">Observed Requests</div>
            <div className="text-lg font-bold font-mono text-text mt-1">{report.totals?.observed ?? 0}</div>
          </div>
          <div className="bg-surface p-3 rounded border border-border text-center">
            <div className="text-[10px] text-muted uppercase">Event Groups</div>
            <div className="text-lg font-bold font-mono text-text mt-1">{report.totals?.groups ?? 0}</div>
          </div>
          <div className="bg-surface p-3 rounded border border-border text-center">
            <div className="text-[10px] text-muted uppercase">Correlated Alerts</div>
            <div className="text-lg font-bold font-mono text-text mt-1">{report.totals?.alerts ?? 0}</div>
          </div>
          <div className="bg-surface p-3 rounded border border-border text-center">
            <div className="text-[10px] text-muted uppercase">Rules Fired</div>
            <div className="text-lg font-bold font-mono text-text mt-1">{report.rules_fired?.length ?? 0}</div>
          </div>
          <div className="bg-surface p-3 rounded border border-border text-center">
            <div className="text-[10px] text-muted uppercase">Response Actions</div>
            <div className="text-lg font-bold font-mono text-text mt-1">{report.totals?.actions ?? 0}</div>
          </div>
        </div>
      </div>

      {/* 4. MITRE ATT&CK Mappings */}
      {report.technique_ids && report.technique_ids.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-bold text-text uppercase tracking-wider border-b border-border/60 pb-1">
            4. Attributed MITRE ATT&CK Techniques
          </h2>
          <div className="flex flex-wrap gap-2 pt-1">
            {report.technique_ids.map((tid) => (
              <span
                key={tid}
                className="font-mono text-xs bg-surface border border-accent/40 text-accent px-2.5 py-1 rounded"
              >
                {tid}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 5. Containment Actions & Verification */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-text uppercase tracking-wider border-b border-border/60 pb-1">
          5. Response Actions & Containment Verification
        </h2>
        {(report.response_actions || []).length === 0 ? (
          <p className="text-xs text-muted italic">No response actions recorded for this incident.</p>
        ) : (
          <div className="bg-surface border border-border rounded overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-raised border-b border-border text-muted font-semibold">
                <tr>
                  <th className="px-3.5 py-2">Action ID</th>
                  <th className="px-3.5 py-2">Target</th>
                  <th className="px-3.5 py-2">State</th>
                  <th className="px-3.5 py-2">Created By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {report.response_actions.map((act) => (
                  <tr key={act.action_id}>
                    <td className="px-3.5 py-2 font-mono text-accent">{act.action_id}</td>
                    <td className="px-3.5 py-2 font-mono text-text">{act.source_ip}</td>
                    <td className="px-3.5 py-2 font-mono font-bold uppercase text-critical">{act.state}</td>
                    <td className="px-3.5 py-2 text-muted">{act.actor || "system"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 6. Forensic Limitations & Data Gaps */}
      <div className="space-y-2">
        <h2 className="text-sm font-bold text-text uppercase tracking-wider border-b border-border/60 pb-1">
          6. Scope Limitations & Data Gaps
        </h2>
        <ul className="list-disc pl-5 text-xs text-muted space-y-1">
          {(report.data_gaps || []).map((gap, idx) => (
            <li key={idx}>{gap}</li>
          ))}
        </ul>
      </div>

      {/* Footer */}
      <div className="pt-8 border-t border-border text-center text-[10px] text-muted font-mono">
        SENTINEL-X AUTOMATED FORENSIC REPORT &bull; GENERATED ON {report.generated_at}
      </div>
    </div>
  );
}
