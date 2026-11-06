// Shell Layout for REDLAB with responsive desktop nav and mobile bottom tab bar per SPEC §15
import React from "react";
import { NavLink, Outlet, Link } from "react-router-dom";
import { Flame, Terminal, History, Sliders, ExternalLink, Shield } from "lucide-react";
import { StatusStrip } from "../StatusStrip";

export function Shell() {
  const protocol = typeof window !== "undefined" ? window.location.protocol : "http:";
  const dcHost = typeof window !== "undefined" ? window.location.hostname : "127.0.0.1";
  const defenseCenterUrl = typeof window !== "undefined" && window.__DEFENSE_CENTER_URL__
    ? window.__DEFENSE_CENTER_URL__
    : `${protocol}//${dcHost}:8000`;

  const navItems = [
    { label: "Scenarios", to: "/", icon: Flame, end: true },
    { label: "Terminal", to: "/terminal", icon: Terminal },
    { label: "Run History", to: "/history", icon: History },
    { label: "Lab Info", to: "/info", icon: Sliders },
  ];

  return (
    <div className="min-h-screen bg-bg text-text flex flex-col font-sans">
      {/* Top Header */}
      <header className="bg-surface border-b border-border sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded bg-neon/20 border border-neon/50 flex items-center justify-center text-neon font-mono font-bold text-xs shadow-sm">
              RL
            </div>
            <div>
              <div className="font-bold text-xs tracking-wider text-text uppercase flex items-center gap-1.5">
                <span>REDLAB</span>
                <span className="text-[10px] text-neon font-mono lowercase">attack-centre</span>
              </div>
              <div className="text-[10px] text-muted">Controlled Simulation Engine</div>
            </div>
          </div>

          {/* Desktop Nav */}
          <nav className="hidden sm:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-2 px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                      isActive
                        ? "bg-neon/15 text-neon border border-neon/30 font-semibold"
                        : "text-muted hover:text-text hover:bg-raised"
                    }`
                  }
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Defense Center Bridge Link */}
          <div className="flex items-center gap-2">
            <a
              href={defenseCenterUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-raised hover:bg-border border border-border text-xs text-muted hover:text-text transition-colors"
              title="Open Sentinel-X Defense Center Console"
            >
              <Shield className="w-3.5 h-3.5 text-accent" />
              <span className="hidden md:inline">Defense Center</span>
              <ExternalLink className="w-3 h-3 text-muted" />
            </a>
          </div>
        </div>

        {/* Status Strip (Connection, IP, Containment state) */}
        <StatusStrip />
      </header>

      {/* Main Viewport */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 pb-20 sm:pb-8 flex flex-col justify-between">
        <Outlet />

        {/* Persistent Legal Footer */}
        <footer className="mt-12 pt-4 border-t border-border/60 text-xs text-muted flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-center sm:text-left">
            <span>REDLAB Educational & Verification Traffic Simulator &bull; Safe Lab Isolation</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/terms" className="hover:text-neon transition-colors">
              Terms of Use
            </Link>
            <Link to="/privacy" className="hover:text-neon transition-colors">
              Privacy Notice
            </Link>
          </div>
        </footer>
      </main>

      {/* Mobile Bottom Tab Bar (< 600px) with 48px Touch Targets per SPEC §15 */}
      <nav className="sm:hidden fixed bottom-0 left-0 right-0 bg-surface border-t border-border z-40 flex items-center justify-around h-14">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center flex-1 h-full min-h-[48px] text-[10px] font-medium transition-colors ${
                  isActive ? "text-neon font-bold" : "text-muted hover:text-text"
                }`
              }
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
