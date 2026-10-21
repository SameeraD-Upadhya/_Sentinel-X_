// Scenario Configuration, Execution, and 3-Line Reconciliation per SPEC §10, §15, §17
import React, { useState, useEffect, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import {
  Flame,
  ArrowLeft,
  Play,
  Square,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  RefreshCw,
  Terminal,
  FileCheck,
} from "lucide-react";
import { redlabApi } from "../lib/api";
import { ScenarioRunner } from "../lib/runner";
import { isPrivateOrLocalhost } from "../lib/terminal";

export function ScenarioDetail() {
  const { id } = useParams();
  const [scenario, setScenario] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Configuration state
  const [target, setTarget] = useState(window.location.hostname || "127.0.0.1");
  const [paramValues, setParamValues] = useState({});
  const [targetError, setTargetError] = useState(null);

  // Execution state
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(null);
  const [stepLogs, setStepLogs] = useState([]);
  const [reconciliation, setReconciliation] = useState(null);
  const [runError, setRunError] = useState(null);

  // Acceptable-use acknowledgement modal state
  const [ackModalOpen, setAckModalOpen] = useState(false);
  const [ackChecked, setAckChecked] = useState(false);
  const [termsVersion, setTermsVersion] = useState("1.0");

  const runnerRef = useRef(null);

  useEffect(() => {
    runnerRef.current = new ScenarioRunner({
      onStep: (step) => {
        setStepLogs((prev) => [...prev, step]);
      },
      onProgress: (prog) => {
        setProgress(prog);
      },
      onComplete: (summary) => {
        setReconciliation(summary);
        setRunning(false);
      },
      onError: (err) => {
        setRunError(err.message || "Execution encountered an error");
        setRunning(false);
      },
    });

    return () => {
      if (runnerRef.current) {
        runnerRef.current.stop();
      }
    };
  }, []);

  const fetchScenario = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await redlabApi.getScenarios();
      const matched = (data.scenarios || []).find((s) => s.id.toLowerCase() === id.toLowerCase());
      if (!matched) {
        throw new Error(`Scenario '${id}' not found in library.`);
      }
      setScenario(matched);
      // Initialize parameter defaults
      if (matched.parameters) {
        setParamValues({ ...matched.parameters });
      }
    } catch (err) {
      setError(err.message || "Failed to load scenario details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScenario();
    redlabApi.getStatus().then((st) => {
      if (st && st.terms_version) {
        setTermsVersion(st.terms_version);
      }
    }).catch(() => {});
  }, [id]);

  const handleTargetChange = (val) => {
    setTarget(val);
    if (!isPrivateOrLocalhost(val)) {
      setTargetError("Target must be localhost (127.0.0.1) or an RFC 1918 private IP address.");
    } else {
      setTargetError(null);
    }
  };

  const handleStartRun = () => {
    if (!isPrivateOrLocalhost(target)) {
      setTargetError("Safety violation: Target must be localhost or private RFC1918 subnet.");
      return;
    }
    // Check if acknowledgement has been recorded in localStorage for current terms version
    const hasAcknowledged = localStorage.getItem(`sx_redlab_ack_${termsVersion}`) === "true";
    if (!hasAcknowledged) {
      setAckChecked(false);
      setAckModalOpen(true);
      return;
    }
    executeRun();
  };

  const handleConfirmAcknowledgement = async () => {
    if (!ackChecked) return;
    try {
      await redlabApi.acknowledge({ version: termsVersion, accepted: true });
      localStorage.setItem(`sx_redlab_ack_${termsVersion}`, "true");
      setAckModalOpen(false);
      executeRun();
    } catch (err) {
      setRunError(err.message || "Failed to record terms acknowledgement.");
    }
  };

  const executeRun = async () => {
    setRunning(true);
    setRunError(null);
    setReconciliation(null);
    setStepLogs([]);

    try {
      const runParams = {
        ...paramValues,
        target,
      };
      await runnerRef.current.runScenario(scenario.id, runParams);
    } catch (err) {
      console.warn("Run error:", err);
      if (err.status === 428) {
        localStorage.removeItem(`sx_redlab_ack_${termsVersion}`);
        setAckChecked(false);
        setAckModalOpen(true);
      } else {
        setRunError(err.message || "Execution failed");
      }
      setRunning(false);
    }
  };

  const handleStopRun = () => {
    if (runnerRef.current) {
      runnerRef.current.stop();
    }
    setRunning(false);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-6 w-32 bg-surface animate-pulse rounded" />
        <div className="h-48 bg-surface animate-pulse rounded" />
      </div>
    );
  }

  if (error || !scenario) {
    return (
      <div className="p-8 bg-surface border border-coral/30 rounded-lg text-center space-y-4">
        <p className="text-xs text-coral">{error || "Scenario not found."}</p>
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-neon hover:underline">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Library
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back Link */}
      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-text transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Scenario Library
        </Link>
      </div>

      {/* Scenario Header Card */}
      <div className="bg-surface border border-border rounded-lg p-6 space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono text-xs font-bold text-neon bg-neon/10 border border-neon/30 px-2 py-0.5 rounded">
                {scenario.id}
              </span>
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase font-bold ${
                  scenario.is_control
                    ? "bg-success/15 border-success/30 text-success"
                    : "bg-coral/10 border-coral/30 text-coral"
                }`}
              >
                {scenario.is_control ? "Control Baseline" : "Attack Simulation"}
              </span>
            </div>
            <h1 className="text-lg font-bold text-text">{scenario.name}</h1>
          </div>

          <div className="text-xs font-mono text-muted bg-raised px-3 py-1.5 rounded border border-border self-start sm:self-auto">
            Category: <span className="text-text font-sans capitalize">{scenario.category}</span>
          </div>
        </div>

        {/* Purpose & Signal Spec */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="bg-raised p-3.5 rounded border border-border/60">
            <div className="text-[10px] uppercase font-semibold text-muted tracking-wider mb-1">
              Simulation Purpose
            </div>
            <p className="text-text/90 leading-relaxed">{scenario.purpose}</p>
          </div>

          <div className="bg-raised p-3.5 rounded border border-border/60">
            <div className="text-[10px] uppercase font-semibold text-muted tracking-wider mb-1">
              Expected Defensive Signal
            </div>
            <div className="flex items-center gap-2">
              {scenario.is_control ? (
                <>
                  <ShieldCheck className="w-4 h-4 text-success" />
                  <span className="text-success font-medium">
                    No alert expected (Benign Control Baseline)
                  </span>
                </>
              ) : (
                <>
                  <ShieldAlert className="w-4 h-4 text-coral" />
                  <span className="text-coral font-medium">
                    {scenario.expected_signal || "Alert Expected"}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Configuration Parameters Form */}
        <div className="pt-2 border-t border-border/60 space-y-4">
          <h2 className="text-xs font-bold text-text uppercase tracking-wider">
            Configuration & Target Review
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            {/* Target Address */}
            <div>
              <label className="block text-muted font-medium mb-1">
                Target Host / IP (Private subnets only)
              </label>
              <input
                type="text"
                value={target}
                disabled={running}
                onChange={(e) => handleTargetChange(e.target.value)}
                className={`w-full bg-raised border rounded px-3 py-2 text-xs font-mono text-text focus:outline-none ${
                  targetError ? "border-coral" : "border-border focus:border-neon"
                }`}
              />
              {targetError && <p className="text-[11px] text-coral mt-1">{targetError}</p>}
            </div>

            {/* Configurable Parameters */}
            {scenario.parameters &&
              Object.entries(scenario.parameters).map(([key, defVal]) => (
                <div key={key}>
                  <label className="block text-muted font-medium mb-1 capitalize">
                    {key.replace("_", " ")}
                  </label>
                  <input
                    type="text"
                    disabled={running}
                    value={paramValues[key] !== undefined ? paramValues[key] : defVal}
                    onChange={(e) =>
                      setParamValues({ ...paramValues, [key]: e.target.value })
                    }
                    className="w-full bg-raised border border-border rounded px-3 py-2 text-xs font-mono text-text focus:outline-none focus:border-neon"
                  />
                </div>
              ))}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-2">
            {!running ? (
              <button
                type="button"
                onClick={handleStartRun}
                disabled={Boolean(targetError)}
                style={{ boxShadow: "0 0 0 1px var(--neon), 0 0 12px rgba(255,45,85,.35)" }}
                className="flex items-center gap-2 px-5 py-2.5 bg-neon hover:bg-neon/90 text-text font-bold text-xs rounded transition-colors disabled:opacity-50"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Run Scenario</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStopRun}
                className="flex items-center gap-2 px-5 py-2.5 bg-coral hover:bg-coral/90 text-text font-bold text-xs rounded transition-colors"
              >
                <Square className="w-4 h-4 fill-current" />
                <span>Stop Execution</span>
              </button>
            )}

            {running && (
              <div className="flex items-center gap-2 text-xs font-mono text-muted animate-pulse">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-neon" />
                <span>
                  Executing step {progress?.currentStep || 0} of {progress?.totalSteps || 0}...
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Error Message */}
      {runError && (
        <div className="p-4 bg-coral/10 border border-coral/30 rounded-lg text-xs text-coral flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{runError}</span>
        </div>
      )}

      {/* Post-Run 3-Line Reconciliation per SPEC §15 */}
      {reconciliation && (
        <div className="bg-surface border border-border rounded-lg p-6 space-y-4 shadow-sm animate-fadeIn">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <h2 className="text-xs font-bold text-text uppercase tracking-wider flex items-center gap-2">
              <FileCheck className="w-4 h-4 text-neon" />
              Execution & Signal Reconciliation Summary
            </h2>
            <span className="font-mono text-xs text-muted">Run ID: {reconciliation.runId}</span>
          </div>

          <div className="space-y-3 font-mono text-xs">
            {/* Line 1: Execution */}
            {/* Card 1: Execution */}
            <div className="p-3.5 bg-raised rounded border border-border border-l-4 border-l-warm flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="text-warm font-mono font-bold text-xs uppercase tracking-wide">1. Execution:</span>
                <span className="text-text font-semibold text-xs">
                  Sent: {reconciliation.line1_execution.clientSent} reqs &bull; Success (200):{" "}
                  {reconciliation.line1_execution.successCount} &bull; Blocked (403):{" "}
                  {reconciliation.line1_execution.blockedCount}
                </span>
              </div>
              <div>
                {reconciliation.line1_execution.mismatch ? (
                  <span className="text-coral bg-coral/10 px-2 py-0.5 rounded text-[11px] font-bold">
                    MISMATCH: Server observed {reconciliation.line1_execution.serverObserved}
                  </span>
                ) : (
                  <span className="text-success text-[11px] font-semibold">
                    &check; Client/Server Reconciled (Observed: {reconciliation.line1_execution.serverObserved})
                  </span>
                )}
              </div>
            </div>

            {/* Card 2: Detection */}
            <div className={`p-3.5 bg-raised rounded border border-border border-l-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-sm ${
              scenario.is_control
                ? reconciliation.line2_detection.rulesFired.length === 0
                  ? "border-l-success"
                  : "border-l-coral"
                : reconciliation.line2_detection.rulesFired.length > 0
                ? "border-l-neon"
                : "border-l-coral"
            }`}>
              <div className="flex items-center gap-2">
                <span className="text-neon-text font-mono font-bold text-xs uppercase tracking-wide">2. Detection:</span>
                <span className="text-text text-xs">
                  Rules Fired:{" "}
                  {reconciliation.line2_detection.rulesFired.length > 0 ? (
                    <strong className="text-neon-text font-mono">
                      {reconciliation.line2_detection.rulesFired.join(", ")}
                    </strong>
                  ) : (
                    <strong className="text-success font-mono">None (Detector Held)</strong>
                  )}
                  {" "}&bull; Alerts Raised: {reconciliation.line2_detection.alertsCount}
                </span>
              </div>
              <div>
                {scenario.is_control ? (
                  reconciliation.line2_detection.rulesFired.length === 0 ? (
                    <span className="text-success bg-success/10 border border-success/30 px-2 py-0.5 rounded text-[11px] font-bold">
                      &check; Detector Held (Success: Zero Alerts)
                    </span>
                  ) : (
                    <span className="text-coral bg-coral/10 border border-coral/30 px-2 py-0.5 rounded text-[11px] font-bold">
                      &times; Control Failed: Unexpected Alert Triggered
                    </span>
                  )
                ) : reconciliation.line2_detection.rulesFired.length > 0 ? (
                  <span className="text-neon-text bg-neon/10 border border-neon/30 px-2 py-0.5 rounded text-[11px] font-bold">
                    &check; Detection Verified
                  </span>
                ) : (
                  <span className="text-coral bg-coral/10 border border-coral/30 px-2 py-0.5 rounded text-[11px] font-bold">
                    &times; Undetected: Below Rule Threshold
                  </span>
                )}
              </div>
            </div>

            {/* Card 3: Response */}
            <div className="p-3.5 bg-raised rounded border border-border border-l-4 border-l-coral flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="text-coral font-mono font-bold text-xs uppercase tracking-wide">3. Response:</span>
                <span className="text-text text-xs">
                  Containment Proposed:{" "}
                  {reconciliation.line3_response.containmentProposed ? "YES" : "NO"} &bull; Applied:{" "}
                  {reconciliation.line3_response.containmentApplied ? "YES (HTTP 403 active)" : "NO"}
                </span>
              </div>
              <div className="text-[11px] text-muted font-mono">
                Source IP: {reconciliation.line3_response.sourceIp || target}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Live Request Stream Log */}
      {stepLogs.length > 0 && (
        <div className="bg-surface border border-border rounded-lg p-5 space-y-3 shadow-sm">
          <div className="flex items-center justify-between border-b border-border/60 pb-2">
            <h3 className="text-xs font-bold text-text uppercase tracking-wider flex items-center gap-2">
              <Terminal className="w-3.5 h-3.5 text-neon" />
              Live Request Transmission Stream ({stepLogs.length})
            </h3>
          </div>
          <div className="max-h-64 overflow-y-auto space-y-1.5 font-mono text-xs pr-1">
            {stepLogs.map((log, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between bg-raised px-2.5 py-1 rounded border border-border/40 text-[11px]"
              >
                <div className="flex items-center gap-2">
                  <span className="text-muted">#{log.stepIndex}</span>
                  <span className="font-bold text-neon">{log.method}</span>
                  <span className="text-text truncate max-w-sm">{log.path}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`font-bold ${
                      log.status === 200
                        ? "text-success"
                        : log.status === 403
                        ? "text-neon"
                        : log.status === 409
                        ? "text-warm"
                        : "text-muted"
                    }`}
                  >
                    HTTP {log.status}
                  </span>
                  {log.blocked && (
                    <span className="text-[10px] bg-neon/15 text-neon px-1 rounded border border-neon/30">
                      BLOCKED
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Acceptable-Use Acknowledgement Modal per SPEC §17 */}
      {ackModalOpen && (
        <div className="fixed inset-0 bg-bg/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded-lg max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-2 text-neon text-sm font-bold">
              <ShieldAlert className="w-5 h-5 shrink-0" />
              Authorized Lab Testing Agreement & Acceptable Use
            </div>

            <p className="text-xs text-muted leading-relaxed">
              Before initiating simulated attacks, you must review and confirm adherence to the
              Sentinel-X safe lab rules per SPEC §17:
            </p>

            <div className="bg-raised p-3.5 rounded border border-border space-y-2 text-xs text-text">
              <div className="flex items-start gap-2">
                <span className="font-mono text-neon font-bold">1.</span>
                <span>You may simulate traffic <strong>only against localhost or your own private lab network</strong>.</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="font-mono text-neon font-bold">2.</span>
                <span>All traffic is <strong>strictly synthetic canary simulation patterns</strong>; no live exploit payloads are transmitted.</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="font-mono text-neon font-bold">3.</span>
                <span>Prohibited: Scanning, fuzzing, or transmitting traffic to third-party or public internet endpoints.</span>
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-text cursor-pointer select-none pt-2">
              <input
                type="checkbox"
                checked={ackChecked}
                onChange={(e) => setAckChecked(e.target.checked)}
                className="mt-0.5 rounded bg-raised border-border text-neon focus:ring-neon"
              />
              <span>I acknowledge that I am testing my own authorized lab system and agree to the Acceptable Use Terms.</span>
            </label>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
              <button
                type="button"
                onClick={() => setAckModalOpen(false)}
                className="px-3 py-1.5 rounded text-xs text-muted hover:text-text hover:bg-raised transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAcknowledgement}
                disabled={!ackChecked}
                className="px-4 py-1.5 rounded text-xs bg-neon hover:bg-neon/90 text-text font-bold transition-colors disabled:opacity-40"
              >
                Confirm & Run
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
