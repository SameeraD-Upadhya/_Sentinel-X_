import React from "react";
import { NavLink } from "react-router-dom";
import {
  Activity,
  ShieldAlert,
  Radio,
  FileText,
  Sliders,
  Server,
  Users,
  Eye,
  FileClock,
  Layers,
  Shield,
  GitGraph,
  Bot,
  Database,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

export function Sidebar({ isOpen = false, onClose }) {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const navSections = [
    {
      title: "Monitor",
      items: [
        { label: "Dashboard", to: "/", icon: Activity },
        { label: "Events", to: "/events", icon: Layers },
        { label: "Network", to: "/network", icon: Radio },
        { label: "Alerts", to: "/alerts", icon: ShieldAlert },
      ],
    },
    {
      title: "Investigate",
      items: [
        { label: "Incidents", to: "/incidents", icon: FileText },
        { label: "Attack Matrix", to: "/attack", icon: Shield },
        { label: "Threat Intel", to: "/threat-intel", icon: Database },
        { label: "Attack Graph", to: "/graph", icon: GitGraph },
        { label: "Evidence Analyst", to: "/analyst", icon: Bot },
      ],
    },
    {
      title: "Respond",
      items: [
        { label: "Response", to: "/response", icon: Eye },
      ],
    },
    {
      title: "Administer",
      items: [
        { label: "Assets", to: "/assets", icon: Server },
        ...(isAdmin ? [{ label: "Users", to: "/users", icon: Users }] : []),
        { label: "Detection Rules", to: "/rules", icon: Sliders },
        { label: "Audit Logs", to: "/audit", icon: FileClock },
        { label: "Settings", to: "/settings", icon: Sliders },
      ],
    },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-sm transition-opacity"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Drawer */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-surface border-r border-border flex flex-col h-full select-none transform transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 lg:w-56 lg:z-auto ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Header */}
        <div className="h-14 px-4 flex items-center justify-between border-b border-border bg-raised">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-accent/20 border border-accent/40 flex items-center justify-center text-accent font-mono font-bold text-xs">
              SX
            </div>
            <div>
              <div className="font-semibold text-xs tracking-wider text-text uppercase">SENTINEL-X</div>
              <div className="text-[10px] text-muted">Defensive SOC Console</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1 text-muted hover:text-text rounded hover:bg-surface transition-colors"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Nav List */}
        <nav className="flex-1 overflow-y-auto px-2 py-4 space-y-5" aria-label="Main Navigation">
          {navSections.map((sec) => (
            <div key={sec.title}>
              <div className="px-3 mb-1.5 text-[10px] font-semibold text-muted uppercase tracking-wider">
                {sec.title}
              </div>
              <ul className="space-y-0.5">
                {sec.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.to === "/"}
                        onClick={() => onClose && onClose()}
                        className={({ isActive }) =>
                          `flex items-center gap-2.5 px-3 py-1.5 rounded text-xs transition-colors font-medium ${
                            isActive
                              ? "bg-accent/15 text-accent border border-accent/30 font-semibold"
                              : "text-muted hover:text-text hover:bg-raised"
                          }`
                        }
                      >
                        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Environment Footer */}
        <div className="p-3 border-t border-border text-[10px] text-muted flex items-center justify-between bg-raised/40">
          <span>Local Lab</span>
          <span className="font-mono text-accent">Active</span>
        </div>
      </aside>
    </>
  );
}
