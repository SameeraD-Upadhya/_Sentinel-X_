// EmptyState per SPEC §14: what is empty and the next action
import React from "react";
import { Inbox } from "lucide-react";

export function EmptyState({
  title = "No data available",
  message = "There are no records to display at this time.",
  actionLabel,
  onAction,
  icon: Icon = Inbox,
  className = "",
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center p-8 text-center bg-surface/50 border border-border rounded ${className}`}
    >
      <div className="w-10 h-10 mb-3 rounded-full bg-raised flex items-center justify-center text-muted border border-border">
        <Icon className="w-5 h-5" />
      </div>
      <h3 className="text-sm font-semibold text-text mb-1">{title}</h3>
      <p className="text-xs text-muted max-w-sm mb-4">{message}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="px-3 py-1.5 text-xs font-medium text-text bg-raised hover:bg-border border border-border rounded transition-colors focus:outline-none focus:ring-1 focus:ring-accent"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
