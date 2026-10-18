// AppLayout wrapping Sidebar, TopBar, StaleBanner, and Outlet with legal footer links
import React, { useState, useEffect } from "react";
import { Outlet, Link } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { StaleBanner } from "../common/StaleBanner";
import { streamClient } from "../../lib/stream";

export function AppLayout() {
  const [streamState, setStreamState] = useState({ status: "Offline", lastMessageTime: null });

  useEffect(() => {
    return streamClient.onStateChange((state) => {
      setStreamState(state);
    });
  }, []);

  return (
    <div className="flex h-screen bg-bg text-text overflow-hidden font-sans">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* TopBar */}
        <TopBar />

        {/* Stale/Disconnected Warning Banner */}
        <StaleBanner status={streamState.status} />

        {/* Page Content Viewport */}
        <main className="flex-1 overflow-y-auto p-6 bg-bg flex flex-col justify-between">
          <div className="max-w-7xl w-full mx-auto space-y-6">
            <Outlet />
          </div>

          {/* Persistent Footer with Legal Links per SPEC §17 */}
          <footer className="mt-12 pt-4 border-t border-border/60 text-xs text-muted flex items-center justify-between max-w-7xl w-full mx-auto">
            <div>
              <span>SENTINEL-X SOC Defensive Operations Console &bull; Academic & Research Platform</span>
            </div>
            <div className="flex items-center gap-4">
              <Link to="/terms" className="hover:text-accent transition-colors">
                Acceptable Use Terms
              </Link>
              <Link to="/privacy" className="hover:text-accent transition-colors">
                Privacy Policy
              </Link>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}
