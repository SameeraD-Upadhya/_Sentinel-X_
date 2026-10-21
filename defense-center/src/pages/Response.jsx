// Response & Threat Containment Page per SPEC §10, §13, §14
import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  ShieldAlert,
  Power,
  Clock,
  Check,
  X,
  Plus,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";
import { useLive } from "../hooks/useLive";
import { api } from "../lib/api";
import { IpCell } from "../components/common/IpCell";
import { TimeCell } from "../components/common/TimeCell";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { TableSkeleton } from "../components/common/Skeleton";
import { ErrorState } from "../components/common/ErrorState";

const RESPONSE_EVENTS = ["response", "block"];
const BLOCKS_EVENTS = ["block", "response"];
const LAB_STATE_EVENTS = ["health", "reset"];

export function Response() {
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: "",
    description: "",
    onConfirm: null,
    isDestructive: false,
  });

  const { data: actionsData, loading: loadingActions, reload: reloadActions } = useLive(
    () => api.getResponseActions(),
    RESPONSE_EVENTS
  );

  const { data: blocksData, loading: loadingBlocks, reload: reloadBlocks } = useLive(
    () => api.getActiveBlocks(),
    BLOCKS_EVENTS
  );

  const { data: labState, reload: reloadLabState } = useLive(
    () => api.getLabState(),
    LAB_STATE_EVENTS
  );

  const actions = actionsData?.actions || [];
  const blocks = blocksData?.blocks || [];
  const proposedActions = actions.filter((a) => a.state === "proposed");
  const actionHistory = actions.filter((a) => a.state !== "proposed");

  const handleApprove = async (actionId) => {
    try {
      await api.approveResponseAction(actionId);
      reloadActions();
      reloadBlocks();
    } catch (err) {
      alert(`Approval failed: ${err.message}`);
    }
  };

  const handleReject = async (actionId) => {
    const reason = prompt("Enter rejection reason for audit log:", "Deemed benign or test traffic");
    if (reason === null) return;
    try {
      await api.rejectResponseAction(actionId, reason);
      reloadActions();
    } catch (err) {
      alert(`Rejection failed: ${err.message}`);
    }
  };

  const handleReleaseBlock = async (ip) => {
    try {
      await api.releaseBlock(ip);
      reloadBlocks();
      reloadActions();
    } catch (err) {
      alert(`Release failed: ${err.message}`);
    }
  };

  const handleExtendBlock = async (ip, seconds) => {
    try {
      await api.extendBlock(ip, seconds);
      reloadBlocks();
    } catch (err) {
      alert(`Extension failed: ${err.message}`);
    }
  };

  const handleToggleKillSwitch = () => {
    const isCurrentlyEnabled = labState?.lab_enabled ?? true;
    setConfirmModal({
      isOpen: true,
      title: isCurrentlyEnabled ? "Engage Defensive Kill Switch" : "Disengage Kill Switch",
      description: isCurrentlyEnabled
        ? "Engaging the kill switch immediately disables the public decoy surface (/lab/*). In-flight requests will be rejected with HTTP 503."
        : "Disengaging the kill switch restores the public decoy surface to accept synthetic lab traffic.",
      isDestructive: isCurrentlyEnabled,
      onConfirm: async () => {
        try {
          if (isCurrentlyEnabled) {
            await api.stopLab();
          } else {
            await api.startLab();
          }
          reloadLabState();
        } catch (e) {
          alert(`Failed to toggle kill switch: ${e.message}`);
        } finally {
          setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        }
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Title & Kill Switch Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-base font-bold text-text">Threat Containment & Response</h1>
          <p className="text-xs text-muted">
            Human-in-the-loop approval of application-level containment enforcements (HTTP 403 blocks).
          </p>
        </div>

        {/* Kill Switch Tile */}
        <div className="flex items-center gap-3 p-2 px-3 bg-surface border border-border rounded">
          <div className="flex items-center gap-2">
            <Power
              className={`w-4 h-4 ${
                labState?.lab_enabled ? "text-emerald-400" : "text-critical animate-pulse"
              }`}
            />
            <div className="text-xs">
              <span className="font-semibold text-text">Kill Switch: </span>
              <span
                className={`font-mono uppercase font-bold text-[11px] ${
                  labState?.lab_enabled ? "text-emerald-400" : "text-critical"
                }`}
              >
                {labState?.lab_enabled ? "DISENGAGED (ACTIVE)" : "ENGAGED (STOPPED)"}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleKillSwitch}
            className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors ${
              labState?.lab_enabled
                ? "bg-critical/15 text-critical border border-critical/30 hover:bg-critical/25"
                : "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25"
            }`}
          >
            {labState?.lab_enabled ? "Stop Decoys" : "Start Decoys"}
          </button>
        </div>
      </div>

      {/* 1. Proposed Containment Actions */}
      <div className="bg-surface border border-border rounded p-6">
        <div className="flex items-center justify-between mb-3 border-b border-border pb-3">
          <div>
            <h2 className="text-xs font-semibold text-text uppercase tracking-wider">
              Pending Containment Proposals ({proposedActions.length})
            </h2>
            <p className="text-[11px] text-muted">
              Actions automatically recommended when correlated incidents reach High or Critical risk.
            </p>
          </div>
        </div>

        {loadingActions && !actionsData ? (
          <TableSkeleton rows={3} cols={5} />
        ) : proposedActions.length === 0 ? (
          <div className="text-xs text-muted text-center py-6">
            No pending containment proposals. High or Critical incidents will surface recommendations here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-raised border-b border-border text-muted font-medium">
                <tr>
                  <th className="px-3 py-2">Action ID</th>
                  <th className="px-3 py-2">Target Source IP</th>
                  <th className="px-3 py-2">Incident Ref</th>
                  <th className="px-3 py-2">Recommendation Rationale</th>
                  <th className="px-3 py-2">Default TTL</th>
                  <th className="px-3 py-2 text-right">Decision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {proposedActions.map((act) => (
                  <tr key={act.action_id} className="hover:bg-raised/30">
                    <td className="px-3 py-3 font-mono text-accent font-bold">{act.action_id}</td>
                    <td className="px-3 py-3">
                      <IpCell ip={act.source_ip} />
                    </td>
                    <td className="px-3 py-3 font-mono">
                      <Link to={`/incidents/${act.incident_id}`} className="text-accent hover:underline">
                        {act.incident_id}
                      </Link>
                    </td>
                    <td className="px-3 py-3 text-muted max-w-sm">{act.reason}</td>
                    <td className="px-3 py-3 font-mono tabular-nums text-muted">{act.ttl_seconds}s</td>
                    <td className="px-3 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleApprove(act.action_id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-accent text-bg font-semibold hover:bg-accent/90 transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Approve Block</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReject(act.action_id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-raised border border-border text-muted hover:text-critical hover:border-critical/40 transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 2. Active Enforced Blocks */}
      <div className="bg-surface border border-border rounded p-6">
        <div className="flex items-center justify-between mb-3 border-b border-border pb-3">
          <div>
            <h2 className="text-xs font-semibold text-text uppercase tracking-wider">
              Active Enforced Blocks ({blocks.length})
            </h2>
            <p className="text-[11px] text-muted">
              Live HTTP 403 blocks enforced at the reverse proxy ingestion layer.
            </p>
          </div>
        </div>

        {loadingBlocks && !blocksData ? (
          <TableSkeleton rows={3} cols={5} />
        ) : blocks.length === 0 ? (
          <div className="text-xs text-muted text-center py-6">
            No active blocks enforced. Approved actions will appear with live countdowns.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-raised border-b border-border text-muted font-medium">
                <tr>
                  <th className="px-3 py-2">Blocked IP</th>
                  <th className="px-3 py-2">Enforcement</th>
                  <th className="px-3 py-2">Remaining TTL</th>
                  <th className="px-3 py-2">Expires At</th>
                  <th className="px-3 py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {blocks.map((blk) => (
                  <tr key={blk.source_ip} className="hover:bg-raised/30">
                    <td className="px-3 py-3">
                      <IpCell ip={blk.source_ip} />
                    </td>
                    <td className="px-3 py-3 font-mono text-[11px] uppercase text-critical font-semibold">
                      {blk.kind || "block"}
                    </td>
                    <td className="px-3 py-3 font-mono tabular-nums text-accent font-bold">
                      {blk.remaining_seconds}s
                    </td>
                    <td className="px-3 py-3">
                      <TimeCell timestamp={blk.expires_at} />
                    </td>
                    <td className="px-3 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleExtendBlock(blk.source_ip, 300)}
                          className="px-2 py-1 rounded bg-raised border border-border text-xs text-muted hover:text-text transition-colors"
                          title="Extend block by 5 minutes"
                        >
                          +5m
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExtendBlock(blk.source_ip, 600)}
                          className="px-2 py-1 rounded bg-raised border border-border text-xs text-muted hover:text-text transition-colors"
                          title="Extend block by 10 minutes"
                        >
                          +10m
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReleaseBlock(blk.source_ip)}
                          className="px-2.5 py-1 rounded bg-critical/15 text-critical border border-critical/30 hover:bg-critical/25 transition-colors font-medium"
                        >
                          Release Block
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 3. Action History & Verification Log */}
      <div className="bg-surface border border-border rounded p-6">
        <h2 className="text-xs font-semibold text-text uppercase tracking-wider mb-3">
          Containment Action History ({actionHistory.length})
        </h2>
        {actionHistory.length === 0 ? (
          <div className="text-xs text-muted text-center py-4">No historical actions recorded.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-raised border-b border-border text-muted font-medium">
                <tr>
                  <th className="px-3 py-2">Action ID</th>
                  <th className="px-3 py-2">Source IP</th>
                  <th className="px-3 py-2">State</th>
                  <th className="px-3 py-2">Approved By</th>
                  <th className="px-3 py-2">Verified At</th>
                  <th className="px-3 py-2">Verified Event Fingerprint</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 font-mono text-[11px]">
                {actionHistory.map((act) => (
                  <tr key={act.action_id} className="hover:bg-raised/30">
                    <td className="px-3 py-2 font-bold text-accent">{act.action_id}</td>
                    <td className="px-3 py-2">
                      <IpCell ip={act.source_ip} />
                    </td>
                    <td className="px-3 py-2 uppercase font-semibold">
                      <span
                        className={
                          act.state === "verified"
                            ? "text-emerald-400"
                            : act.state === "applied"
                            ? "text-accent"
                            : act.state === "rejected"
                            ? "text-critical"
                            : "text-muted"
                        }
                      >
                        {act.state}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-text font-sans">{act.approved_by || "—"}</td>
                    <td className="px-3 py-2">
                      {act.verified_at ? <TimeCell timestamp={act.verified_at} /> : "—"}
                    </td>
                    <td className="px-3 py-2 text-muted truncate max-w-[140px]" title={act.verified_event_id}>
                      {act.verified_event_id ? act.verified_event_id.slice(0, 10) + "..." : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      <ConfirmDialog
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
        description={confirmModal.description}
        isDestructive={confirmModal.isDestructive}
        confirmButtonText="Execute Toggle"
      />
    </div>
  );
}
