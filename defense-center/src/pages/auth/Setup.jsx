// Administrator Initial Setup Page per SPEC §11
import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Shield, Lock, User, CheckCircle2, AlertCircle } from "lucide-react";
import { api, setCsrfToken } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";

export function Setup() {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const { refreshUser } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (password.length < 12) {
      setError("Password must be at least 12 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (!acceptTerms) {
      setError("You must accept the terms of use before completing setup.");
      return;
    }

    try {
      setLoading(true);
      const res = await api.setupAdmin({
        username: username.trim(),
        password,
        accept_terms: true,
        terms_version: "1.0",
      });

      if (res.csrf_token) {
        setCsrfToken(res.csrf_token);
      }

      await refreshUser();
      navigate("/");
    } catch (err) {
      setError(err.message || "Failed to complete setup.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-screen bg-bg flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-surface border border-border rounded shadow-2xl p-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded bg-accent/15 border border-accent/30 flex items-center justify-center text-accent mb-3">
            <Shield className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-bold text-text">Initialize SENTINEL-X</h1>
          <p className="text-xs text-muted mt-1 max-w-xs">
            Create the primary administrator account for this defensive operations console.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded bg-critical/10 border border-critical/30 flex items-start gap-2.5 text-xs text-critical">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-text mb-1">
              Administrator Username
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-muted">
                <User className="w-4 h-4" />
              </span>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs font-mono bg-bg border border-border rounded text-text placeholder-muted focus:outline-none focus:ring-1 focus:ring-accent"
                placeholder="admin"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-text mb-1">
              Master Password (minimum 12 characters)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-muted">
                <Lock className="w-4 h-4" />
              </span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs font-mono bg-bg border border-border rounded text-text placeholder-muted focus:outline-none focus:ring-1 focus:ring-accent"
                placeholder="••••••••••••"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-text mb-1">
              Confirm Password
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-muted">
                <Lock className="w-4 h-4" />
              </span>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs font-mono bg-bg border border-border rounded text-text placeholder-muted focus:outline-none focus:ring-1 focus:ring-accent"
                placeholder="••••••••••••"
              />
            </div>
          </div>

          {/* Terms Checkbox */}
          <div className="pt-2">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
                className="mt-0.5 rounded bg-bg border-border text-accent focus:ring-accent"
              />
              <span className="text-xs text-muted leading-relaxed">
                I accept the{" "}
                <Link to="/terms" target="_blank" className="text-accent underline hover:text-accent/80">
                  Acceptable Use Terms
                </Link>{" "}
                and acknowledge this console is restricted to authorized private test targets only.
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-4 py-2 px-4 bg-accent text-bg font-semibold text-xs rounded hover:bg-accent/90 transition-colors focus:outline-none focus:ring-2 focus:ring-accent disabled:opacity-50"
          >
            {loading ? "Initializing..." : "Complete Setup & Launch SOC"}
          </button>
        </form>

        <div className="text-center text-[11px] text-muted border-t border-border/50 pt-4">
          No default credentials are ever stored. Passwords hashed using Argon2id.
        </div>
      </div>
    </div>
  );
}
