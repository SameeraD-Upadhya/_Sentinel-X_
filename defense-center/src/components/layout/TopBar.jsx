// Persistent TopBar per SPEC §14 item 1: Global time range, health pills, stream indicator, user & role
import React, { useState, useEffect } from "react";
import { LogOut, Activity, Database, Radio, Clock } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useTimeRange } from "../../context/TimeRangeContext";
import { streamClient } from "../../lib/stream";
import { api } from "../../lib/api";

export function TopBar() {
  const { user, logout } = useAuth();
  const { timeRange, setTimeRange } = useTimeRange();
  const [streamState, setStreamState] = useState({ status: "Offline", lastMessageTime: null });
  const [mongoStatus, setMongoStatus] = useState("checking");

  useEffect(() => {
    // Subscribe to SSE stream state
    const unsub = streamClient.onStateChange((state) => {
      setStreamState(state);
    });

    // Check health once on mount
    api.getHealth()
      .then((res) => setMongoStatus(res.mongo === "ok" ? "ok" : "down"))
      .catch(() => setMongoStatus("down"));

    const interval = setInterval(() => {
      api.getHealth()
        .then((res) => setMongoStatus(res.mongo === "ok" ? "ok" : "down"))
        .catch(() => setMongoStatus("down"));
    }, 30000);

    return () => {
      unsub();
      clearInterval(interval);
    };
  }, []);

  const timeRanges = [
    { label: "15m", value: "15m" },
    { label: "1h", value: "1h" },
    { label: "24h", value: "24h" },
    { label: "7d", value: "7d" },
  ];

  const getStreamColor = (status) => {
    switch (status) {
      case "Live":
        return "bg-emerald-500";
      case "Polling":
        return "bg-accent";
      case "Reconnecting":
        return "bg-[#D9A441]";
      default:
        return "bg-critical";
    }
  };

  return (
    <header className="h-14 bg-surface border-b border-border px-6 flex items-center justify-between z-20">
      {/* Left: Global Time Range Selector */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 text-xs text-muted font-medium">
          <Clock className="w-3.5 h-3.5 text-muted" />
          <span>Range:</span>
        </div>
        <div className="inline-flex p-0.5 rounded bg-raised border border-border">
          {timeRanges.map((tr) => (
            <button
              key={tr.value}
              type="button"
              onClick={() => setTimeRange(tr.value)}
              className={`px-2.5 py-1 text-xs rounded font-medium transition-colors ${
                timeRange === tr.value
                  ? "bg-accent text-bg font-semibold shadow-sm"
                  : "text-muted hover:text-text hover:bg-surface/50"
              }`}
            >
              {tr.label}
            </button>
          ))}
        </div>
      </div>

      {/* Right: Health Pills, Stream Status, User Info, Logout */}
      <div className="flex items-center gap-4 text-xs">
        {/* Health Pills */}
        <div className="flex items-center gap-2">
          {/* API Health */}
          <div
            className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-raised border border-border text-muted"
            title="FastAPI Defense Center Service"
          >
            <Activity className="w-3 h-3 text-emerald-400" />
            <span className="font-mono text-[11px]">API: OK</span>
          </div>

          {/* Mongo Health */}
          <div
            className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-raised border border-border text-muted"
            title="Local MongoDB Telemetry Datastore"
          >
            <Database className="w-3 h-3 text-emerald-400" />
            <span className="font-mono text-[11px]">
              DB: {mongoStatus === "ok" ? "OK" : "DOWN"}
            </span>
          </div>

          {/* Stream Status */}
          <div
            className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-raised border border-border text-muted"
            title={`Telemetry Stream: ${streamState.status}${
              streamState.lastMessageTime ? ` (last: ${new Date(streamState.lastMessageTime).toLocaleTimeString()})` : ""
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${getStreamColor(streamState.status)} shrink-0`} />
            <span className="font-mono text-[11px]">Stream: {streamState.status}</span>
          </div>
        </div>

        {/* User Badge & Logout */}
        {user && (
          <div className="flex items-center gap-2 pl-3 border-l border-border">
            <div className="flex items-center gap-1.5">
              <span className="font-medium text-text">{user.username}</span>
              <span className="px-1.5 py-0.2 rounded text-[10px] uppercase font-mono bg-accent/15 text-accent border border-accent/30">
                {user.role}
              </span>
            </div>
            <button
              type="button"
              onClick={logout}
              className="p-1 text-muted hover:text-critical rounded hover:bg-raised transition-colors ml-1"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
