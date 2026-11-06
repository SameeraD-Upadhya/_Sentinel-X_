// AI Analyst Investigation Workbench per SPEC §16
import React, { useState, useEffect } from "react";
import { Bot, Sparkles, Check, AlertCircle, FileText, CheckCircle2, ShieldAlert, ArrowRight } from "lucide-react";
import { api } from "../lib/api";
import { Skeleton } from "../components/common/Skeleton";
import { ErrorState } from "../components/common/ErrorState";

export default function AiAnalyst() {
  const [incidents, setIncidents] = useState([]);
  const [selectedIncidentId, setSelectedIncidentId] = useState("");
  const [investigation, setInvestigation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingIncidents, setLoadingIncidents] = useState(true);
  const [error, setError] = useState(null);
  const [actionStatus, setActionStatus] = useState({});

  useEffect(() => {
    const fetchIncidents = async () => {
      try {
        const data = await api.getIncidents("limit=20");
        const list = data.incidents || [];
        setIncidents(list);
        if (list.length > 0) {
          setSelectedIncidentId(list[0].incident_id);
        }
      } catch (err) {
        setError("Failed to load incidents for investigation.");
      } finally {
        setLoadingIncidents(false);
      }
    };
    fetchIncidents();
  }, []);

  const handleInvestigate = async () => {
    if (!selectedIncidentId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/analyst/investigate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ incident_id: selectedIncidentId }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.detail || "Investigation failed");
      }
      const data = await res.json();
      setInvestigation(data);
    } catch (err) {
      setError(err.message || "Failed to run analyst investigation");
    } finally {
      setLoading(false);
    }
  };

  const handleApproveAction = async (targetIp, idx) => {
    try {
      // Create response action and approve it
      const created = await api.createResponseAction({
        incident_id: selectedIncidentId,
        source_ip: targetIp,
        type: "block_source",
        ttl_seconds: 300,
        reason: "Approved from AI Analyst investigation recommendations",
      });
      await api.approveResponseAction(created.action_id);
      setActionStatus((prev) => ({ ...prev, [idx]: "approved" }));
      alert(`Containment block approved for source IP ${targetIp}`);
    } catch (err) {
      alert("Failed to approve action: " + err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-text flex items-center gap-2">
            <Bot className="w-5 h-5 text-accent" />
            Evidence Analyst Workbench
          </h1>
          <p className="text-xs text-muted mt-1">
            Deterministic, citation-backed investigative correlation and evidence synthesis. (External LLM reasoning is unconfigured; running in fully deterministic local evidence mode.)
          </p>
        </div>

        {/* Incident Selector */}
        <div className="flex items-center gap-2">
          <select
            value={selectedIncidentId}
            onChange={(e) => setSelectedIncidentId(e.target.value)}
            disabled={loadingIncidents || loading}
            className="bg-surface border border-border rounded px-3 py-1.5 text-xs text-text font-mono focus:outline-none focus:border-accent"
          >
            {incidents.map((inc) => (
              <option key={inc.incident_id} value={inc.incident_id}>
                {inc.incident_id} ({inc.severity.toUpperCase()} - Score: {inc.risk_score})
              </option>
            ))}
          </select>

          <button
            onClick={handleInvestigate}
            disabled={!selectedIncidentId || loading}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-accent hover:bg-accent/90 text-bg text-xs font-semibold rounded transition-colors disabled:opacity-50"
          >
            <Sparkles className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Investigate</span>
          </button>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={handleInvestigate} />}

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : !investigation ? (
        <div className="bg-surface border border-border rounded-lg p-12 text-center text-xs text-muted space-y-3">
          <Bot className="w-8 h-8 mx-auto text-accent/60" />
          <p>Select an incident and click <strong>Investigate</strong> to generate evidence-backed analysis.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Section 1: Observed Evidence per SPEC §16 */}
          <div className="bg-surface border border-border rounded-lg p-6 space-y-4 shadow-sm">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h2 className="text-xs font-bold text-text uppercase tracking-wider flex items-center gap-2">
                <FileText className="w-4 h-4 text-accent" />
                1. Observed Telemetric Evidence (Factual Ground Truth)
              </h2>
              <span className="font-mono text-xs text-muted">
                {investigation.valid_references_count} Verified Records
              </span>
            </div>

            <div className="space-y-3">
              {investigation.observed.map((obs, idx) => (
                <div key={idx} className="bg-raised p-3.5 rounded border border-border/60 space-y-2">
                  <p className="text-xs text-text/90 leading-relaxed font-sans">{obs.text}</p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[10px] text-muted uppercase font-semibold mr-1">Citations:</span>
                    {obs.refs.map((ref) => (
                      <span
                        key={ref}
                        className="font-mono text-[10px] bg-surface border border-border px-1.5 py-0.2 rounded text-accent"
                      >
                        {ref}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: Analytical Interpretation per SPEC §16 */}
          <div className="bg-surface border border-border rounded-lg p-6 space-y-4 shadow-sm">
            <div className="border-b border-border/60 pb-3">
              <h2 className="text-xs font-bold text-text uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-accent" />
                2. Analytical Interpretation & Hypotheses
              </h2>
            </div>

            <div className="space-y-4">
              {investigation.interpretation.map((interp, idx) => (
                <div key={idx} className="bg-raised p-4 rounded border border-border/60 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-text">Confidence Assessment:</span>
                      <span
                        className={`text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded border ${
                          interp.confidence === "high"
                            ? "bg-critical/10 border-critical/30 text-critical"
                            : "bg-warning/10 border-warning/30 text-warning"
                        }`}
                      >
                        {interp.confidence}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-text/90 leading-relaxed">{interp.text}</p>

                  {/* Basis Citations */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] text-muted uppercase font-semibold mr-1">Basis:</span>
                    {interp.basis_refs.map((ref) => (
                      <span
                        key={ref}
                        className="font-mono text-[10px] bg-surface border border-border px-1.5 py-0.2 rounded text-text"
                      >
                        {ref}
                      </span>
                    ))}
                  </div>

                  {/* Explicit Data Gaps per SPEC §16 */}
                  {interp.gaps && interp.gaps.length > 0 && (
                    <div className="pt-2 border-t border-border/40 text-[11px] text-muted flex items-start gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-warning shrink-0 mt-0.5" />
                      <span>Data Gaps: {interp.gaps.join("; ")}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Section 3: Proposed Response Actions per SPEC §16 */}
          <div className="bg-surface border border-border rounded-lg p-6 space-y-4 shadow-sm">
            <div className="border-b border-border/60 pb-3">
              <h2 className="text-xs font-bold text-text uppercase tracking-wider flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-critical" />
                3. Proposed Response Actions (Audited Approval Required)
              </h2>
            </div>

            {investigation.proposed_actions.length === 0 ? (
              <div className="text-xs text-muted italic p-4 bg-raised rounded border border-border text-center">
                No active containment blocks currently proposed for this incident level.
              </div>
            ) : (
              <div className="space-y-3">
                {investigation.proposed_actions.map((act, idx) => (
                  <div
                    key={idx}
                    className="p-4 bg-raised rounded border border-critical/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono font-bold text-xs text-critical uppercase">
                          {act.action_type}
                        </span>
                        <span className="font-mono text-xs text-text bg-surface px-2 py-0.5 rounded border border-border">
                          Target: {act.target}
                        </span>
                        <span className="font-mono text-[11px] text-muted">
                          TTL: {act.ttl_seconds}s
                        </span>
                      </div>
                      <p className="text-xs text-muted">{act.rationale}</p>
                    </div>

                    <div>
                      {actionStatus[idx] === "approved" ? (
                        <span className="flex items-center gap-1.5 text-xs text-accent font-semibold">
                          <CheckCircle2 className="w-4 h-4" /> Block Approved
                        </span>
                      ) : (
                        <button
                          onClick={() => handleApproveAction(act.target, idx)}
                          className="flex items-center gap-1.5 px-3.5 py-1.5 bg-critical hover:bg-critical/90 text-text font-bold text-xs rounded transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Approve & Enforce Block</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
