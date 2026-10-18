// REDLAB Status Strip per SPEC §15: Real-time health, source IP, containment block status
import React, { useState, useEffect } from "react";
import { Activity, ShieldAlert, Wifi, WifiOff } from "lucide-react";
import { redlabApi } from "../lib/api";

export function StatusStrip() {
  const [health, setHealth] = useState({ status: "checking", connected: false });
  const [whoami, setWhoami] = useState({ source_ip: "", blocked: false });

  const checkStatus = async () => {
    try {
      const h = await redlabApi.getHealth();
      setHealth({ status: h.status || "ok", connected: true });
    } catch {
      setHealth({ status: "offline", connected: false });
    }

    try {
      const w = await redlabApi.getWhoAmI();
      setWhoami({
        source_ip: w.source_ip || w.ip || "127.0.0.1",
        blocked: Boolean(w.blocked),
      });
    } catch {
      // Ignored if offline
    }
  };

  useEffect(() => {
    checkStatus();
    const timer = setInterval(checkStatus, 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="bg-surface border-b border-border px-4 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
      <div className="flex items-center gap-4">
        {/* Connection Indicator */}
        <div className="flex items-center gap-1.5 font-medium">
          {health.connected ? (
            <>
              <Wifi className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-400 font-mono">LAB ONLINE</span>
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5 text-coral" />
              <span className="text-coral font-mono">LAB OFFLINE</span>
            </>
          )}
        </div>

        {/* Source IP Badge */}
        {whoami.source_ip && (
          <div className="flex items-center gap-1 text-muted">
            <span>Your IP:</span>
            <span className="font-mono text-text bg-raised px-1.5 py-0.5 rounded border border-border">
              {whoami.source_ip}
            </span>
          </div>
        )}
      </div>

      {/* Containment Block State per SPEC §15 */}
      <div className="flex items-center gap-2">
        {whoami.blocked ? (
          <div className="flex items-center gap-1.5 bg-neon/15 border border-neon/40 px-2 py-0.5 rounded text-neon font-mono font-bold animate-pulse">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>CONTAINMENT ACTIVE (HTTP 403 BLOCKED)</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-muted font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-500/80 inline-block" />
            <span>TRAFFIC PERMITTED</span>
          </div>
        )}
      </div>
    </div>
  );
}
