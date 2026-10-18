// ErrorState per SPEC §14: message + retry
import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

export function ErrorState({
  title = "Failed to load data",
  error,
  onRetry,
  className = "",
}) {
  const message =
    typeof error === "string"
      ? error
      : error?.message || "An unexpected error occurred while communicating with the API.";

  return (
    <div
      className={`flex flex-col items-center justify-center p-8 text-center bg-surface/50 border border-critical/30 rounded ${className}`}
    >
      <div className="w-10 h-10 mb-3 rounded-full bg-critical/10 flex items-center justify-center text-critical border border-critical/20">
        <AlertTriangle className="w-5 h-5" />
      </div>
      <h3 className="text-sm font-semibold text-text mb-1">{title}</h3>
      <p className="text-xs text-muted max-w-sm mb-4 font-mono">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-text bg-raised hover:bg-border border border-border rounded transition-colors focus:outline-none focus:ring-1 focus:ring-accent"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
}
