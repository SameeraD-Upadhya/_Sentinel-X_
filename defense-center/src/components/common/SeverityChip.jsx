// SeverityChip per SPEC §14 item 5: color + icon + text
import React from "react";
import { AlertOctagon, AlertTriangle, AlertCircle, Info, ShieldAlert } from "lucide-react";

export function SeverityChip({ severity = "low", className = "" }) {
  const sev = (severity || "low").toLowerCase();

  const configs = {
    critical: {
      label: "Critical",
      bg: "bg-[#E5484D]/15 text-[#E5484D] border-[#E5484D]/30",
      icon: AlertOctagon,
    },
    high: {
      label: "High",
      bg: "bg-[#F0883E]/15 text-[#F0883E] border-[#F0883E]/30",
      icon: AlertTriangle,
    },
    medium: {
      label: "Medium",
      bg: "bg-[#D9A441]/15 text-[#D9A441] border-[#D9A441]/30",
      icon: AlertCircle,
    },
    low: {
      label: "Low",
      bg: "bg-[#4C9BD1]/15 text-[#4C9BD1] border-[#4C9BD1]/30",
      icon: Info,
    },
    info: {
      label: "Info",
      bg: "bg-[#7C8896]/15 text-[#7C8896] border-[#7C8896]/30",
      icon: ShieldAlert,
    },
  };

  const config = configs[sev] || configs.low;
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium border ${config.bg} ${className}`}
      title={`Severity: ${config.label}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
}
