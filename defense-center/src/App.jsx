// Defense Center Root App Router with Auth, TimeRange, and RouteGuard
import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { TimeRangeProvider } from "./context/TimeRangeContext";
import { RouteGuard } from "./components/layout/RouteGuard";
import { AppLayout } from "./components/layout/AppLayout";

import { ErrorBoundary } from "./components/common/ErrorBoundary";

// Auth Pages
import { Setup } from "./pages/auth/Setup";
import { Login } from "./pages/auth/Login";

// Monitor & Investigate & Respond Pages
import { Dashboard } from "./pages/Dashboard";
import { Events } from "./pages/Events";
import { Network } from "./pages/Network";
import { Alerts } from "./pages/Alerts";
import { Incidents } from "./pages/Incidents";
import { IncidentDetail } from "./pages/IncidentDetail";
import { Response } from "./pages/Response";

// Intelligence & Investigation Pages (Phase 5)
import MitreAttack from "./pages/MitreAttack";
import ThreatIntel from "./pages/ThreatIntel";
import AttackGraph from "./pages/AttackGraph";
import AiAnalyst from "./pages/AiAnalyst";
import IncidentReportView from "./pages/IncidentReportView";

// Administration Pages
import Rules from "./pages/Rules";
import Assets from "./pages/Assets";
import Users from "./pages/Users";
import AuditLogs from "./pages/AuditLogs";
import Settings from "./pages/Settings";

// Legal Pages
import LegalPage from "./pages/LegalPage";

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <TimeRangeProvider>
            <Routes>
              {/* Public Auth Routes */}
              <Route path="/setup" element={<Setup />} />
              <Route path="/login" element={<Login />} />

              {/* Public Legal Routes */}
              <Route path="/terms" element={<LegalPage docName="terms" />} />
              <Route path="/privacy" element={<LegalPage docName="privacy" />} />

              {/* Printable Incident Report (Protected) */}
              <Route
                path="/incidents/:id/report"
                element={
                  <RouteGuard>
                    <IncidentReportView />
                  </RouteGuard>
                }
              />

              {/* Protected SOC Console Routes */}
              <Route
                element={
                  <RouteGuard>
                    <AppLayout />
                  </RouteGuard>
                }
              >
                <Route path="/" element={<Dashboard />} />
                <Route path="/events" element={<Events />} />
                <Route path="/network" element={<Network />} />
                <Route path="/alerts" element={<Alerts />} />
                <Route path="/incidents" element={<Incidents />} />
                <Route path="/incidents/:id" element={<IncidentDetail />} />
                <Route path="/attack" element={<MitreAttack />} />
                <Route path="/threat-intel" element={<ThreatIntel />} />
                <Route path="/graph" element={<AttackGraph />} />
                <Route path="/analyst" element={<AiAnalyst />} />
                <Route path="/response" element={<Response />} />
                <Route path="/rules" element={<Rules />} />
                <Route path="/assets" element={<Assets />} />
                <Route path="/audit" element={<AuditLogs />} />
                <Route path="/settings" element={<Settings />} />


                {/* Admin-only route */}
                <Route
                  path="/users"
                  element={
                    <RouteGuard adminOnly>
                      <Users />
                    </RouteGuard>
                  }
                />
              </Route>

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </TimeRangeProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
