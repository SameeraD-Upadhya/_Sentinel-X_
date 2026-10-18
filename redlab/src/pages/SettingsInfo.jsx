// Lab Settings & Administration Info per SPEC §10, §15
import React from "react";
import { Sliders, Shield, ExternalLink, AlertTriangle, Lock } from "lucide-react";

export function SettingsInfo() {
  const dcHost = typeof window !== "undefined" ? window.location.hostname : "127.0.0.1";
  const defenseCenterSettingsUrl = `http://${dcHost}:8000/settings`;

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="border-b border-border pb-4">
        <h1 className="text-xl font-bold tracking-tight text-text flex items-center gap-2">
          <Sliders className="w-5 h-5 text-neon" />
          Lab Environment & Settings Reference
        </h1>
        <p className="text-xs text-muted mt-1">
          Operational boundaries, safety architecture, and administrative control references
        </p>
      </div>

      <div className="bg-surface border border-border rounded-lg p-6 space-y-4 shadow-sm">
        <div className="flex items-center gap-2 text-sm font-bold text-text border-b border-border/60 pb-3">
          <Lock className="w-4 h-4 text-neon" />
          Security Architecture & Separation of Concerns
        </div>

        <p className="text-xs text-text/90 leading-relaxed">
          In accordance with <strong>Sentinel-X Specification §10 & §15</strong>, the REDLAB
          attack simulation console operates with <strong>strict credential isolation</strong>:
        </p>

        <div className="bg-raised p-4 rounded-lg border border-border/60 space-y-2.5 text-xs text-muted">
          <div className="flex items-start gap-2">
            <span className="font-mono text-neon font-bold">&bull;</span>
            <span>
              <strong>Zero Administrative Credentials:</strong> REDLAB never stores or processes
              operator passwords, tokens, or sessions. All requests to <code>/lab/*</code> are
              unauthenticated simulated client requests.
            </span>
          </div>
          <div className="flex items-start gap-2">
            <span className="font-mono text-neon font-bold">&bull;</span>
            <span>
              <strong>Same-Origin Admin Protection:</strong> Sensitive operations like Clear Lab
              Activity, Reset Lab Environment, Allowlist Management, and User Management are
              restricted to the Defense Center at port <code>8000</code>.
            </span>
          </div>
          <div className="flex items-start gap-2">
            <span className="font-mono text-neon font-bold">&bull;</span>
            <span>
              <strong>Simulated Header Attribution:</strong> Browser-originated requests cannot modify
              the raw <code>User-Agent</code> header. REDLAB transmits <code>X-Lab-Simulated-UA</code>,
              which is inspected and attributed by the backend Gate Middleware.
            </span>
          </div>
        </div>

        <div className="pt-4 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-muted">
            To clear activity, modify allowlists, or configure detection thresholds:
          </div>
          <a
            href={defenseCenterSettingsUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-neon hover:bg-neon/90 text-text font-bold text-xs rounded transition-colors shadow-sm shadow-neon/20 self-start sm:self-auto"
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Open Defense Center Settings</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </div>
  );
}
