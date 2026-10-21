import React from "react";
import { Info } from "lucide-react";

export function Panel({
  title,
  definition,
  windowInfo,
  lastUpdated,
  children,
  className = "",
  headerAction,
}) {
  const formatTime = (ts) => {
    if (!ts) return null;
    const d = typeof ts === "number" || typeof ts === "string" ? new Date(ts) : ts;
    return isNaN(d.getTime()) ? null : d.toLocaleTimeString([], { hour12: false });
  };

  const updatedStr = formatTime(lastUpdated);

  return (
    <div className={`bg-surface border border-border rounded p-4 flex flex-col justify-between ${className}`}>
      <div className="flex items-center justify-between mb-3 border-b border-border pb-2.5">
        <div className="flex items-center gap-2">
          <h2 className="text-xs font-semibold text-text uppercase tracking-wider">{title}</h2>
          {definition && (
            <span
              title={definition}
              className="text-muted hover:text-text cursor-help"
              aria-label={`Info: ${definition}`}
            >
              <Info className="w-3.5 h-3.5" />
            </span>
          )}
          {windowInfo && (
            <span className="text-[10px] font-mono text-muted bg-raised px-1.5 py-0.5 rounded border border-border">
              {windowInfo}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {updatedStr && (
            <span className="text-[10px] font-mono text-muted tabular-nums">
              Updated {updatedStr}
            </span>
          )}
          {headerAction}
        </div>
      </div>
      <div>{children}</div>
    </div>
  );
}
