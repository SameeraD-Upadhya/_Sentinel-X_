// Operator Login Page per SPEC §11
import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Shield, Lock, User, AlertCircle, Clock } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

export function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isLockedOut, setIsLockedOut] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setIsLockedOut(false);

    try {
      setLoading(true);
      await login(username.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      if (err.status === 429) {
        setIsLockedOut(true);
        setError("Account or IP temporarily locked due to 5 failed attempts. Please wait 5 minutes before trying again.");
      } else {
        setError(err.message || "Invalid credentials.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-screen bg-bg flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-surface border border-border rounded shadow-2xl p-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col items-center text-center">
          <div className="w-10 h-10 rounded bg-accent/15 border border-accent/30 flex items-center justify-center text-accent mb-3">
            <Shield className="w-5 h-5" />
          </div>
          <h1 className="text-base font-bold text-text">SENTINEL-X Login</h1>
          <p className="text-xs text-muted mt-0.5">
            Authenticate to access defensive operations telemetry.
          </p>
        </div>

        {error && (
          <div
            className={`p-3 rounded border flex items-start gap-2.5 text-xs ${
              isLockedOut
                ? "bg-[#D9A441]/10 border-[#D9A441]/30 text-[#D9A441]"
                : "bg-critical/10 border-critical/30 text-critical"
            }`}
          >
            {isLockedOut ? (
              <Clock className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-text mb-1">
              Username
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
                placeholder="Username"
                autoFocus
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-text mb-1">
              Password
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

          <button
            type="submit"
            disabled={loading || isLockedOut}
            className="w-full mt-2 py-2 px-4 bg-accent text-bg font-semibold text-xs rounded hover:bg-accent/90 transition-colors focus:outline-none focus:ring-2 focus:ring-accent disabled:opacity-50"
          >
            {loading ? "Authenticating..." : "Sign In"}
          </button>
        </form>

        <div className="text-center text-[10px] text-muted border-t border-border/50 pt-4">
          Sessions expire after 30 min of inactivity or 8 hours total.
        </div>
      </div>
    </div>
  );
}
