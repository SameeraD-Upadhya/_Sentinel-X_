// Scenario Library Page per SPEC §15
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Search, Flame, Shield, ArrowRight, RefreshCw, Filter } from "lucide-react";
import { redlabApi } from "../lib/api";

export function ScenarioLibrary() {
  const [scenarios, setScenarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  const fetchScenarios = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await redlabApi.getScenarios();
      setScenarios(data.scenarios || []);
    } catch (err) {
      setError(err.message || "Failed to load scenarios from control plane");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScenarios();
  }, []);

  // Compute category counts directly from scenario definitions per SPEC §15
  const categories = ["all", ...new Set(scenarios.map((s) => s.category).filter(Boolean))];
  const categoryCounts = scenarios.reduce((acc, s) => {
    acc[s.category] = (acc[s.category] || 0) + 1;
    return acc;
  }, {});

  const filteredScenarios = scenarios.filter((s) => {
    const matchesCat = selectedCategory === "all" || s.category === selectedCategory;
    const q = search.toLowerCase();
    const matchesQuery =
      !search ||
      s.id.toLowerCase().includes(q) ||
      s.name.toLowerCase().includes(q) ||
      s.purpose.toLowerCase().includes(q) ||
      (s.techniques || []).some((t) => t.toLowerCase().includes(q));
    return matchesCat && matchesQuery;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-text flex items-center gap-2">
            <Flame className="w-5 h-5 text-neon" />
            Controlled Scenario Library
          </h1>
          <p className="text-xs text-muted mt-1">
            Standardised attack simulations and benign control baselines to test Sentinel-X detection rules
          </p>
        </div>
        <button
          onClick={fetchScenarios}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-raised hover:bg-border border border-border text-xs text-text font-medium rounded transition-colors self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-neon" : "text-muted"}`} />
          Refresh
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="space-y-3 bg-surface p-4 rounded-lg border border-border">
        <div className="relative">
          <Search className="w-4 h-4 text-muted absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search scenarios by ID, name, MITRE technique, or purpose..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-raised border border-border rounded pl-9 pr-3 py-1.5 text-xs text-text placeholder-muted focus:outline-none focus:border-neon"
          />
        </div>

        {/* Category Chips with Dynamic Counts */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] text-muted font-medium flex items-center gap-1 mr-1">
            <Filter className="w-3 h-3" /> Category:
          </span>
          {categories.map((cat) => {
            const count = cat === "all" ? scenarios.length : categoryCounts[cat] || 0;
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded text-xs transition-colors flex items-center gap-1.5 capitalize ${
                  isSelected
                    ? "bg-neon/20 border border-neon/50 text-neon font-semibold"
                    : "bg-raised border border-border text-muted hover:text-text hover:bg-border"
                }`}
              >
                <span>{cat}</span>
                <span className="text-[10px] font-mono opacity-80">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scenario Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-32 bg-surface animate-pulse rounded border border-border" />
          <div className="h-32 bg-surface animate-pulse rounded border border-border" />
          <div className="h-32 bg-surface animate-pulse rounded border border-border" />
          <div className="h-32 bg-surface animate-pulse rounded border border-border" />
        </div>
      ) : error ? (
        <div className="p-6 bg-surface border border-coral/30 rounded-lg text-center space-y-3">
          <p className="text-xs text-coral">{error}</p>
          <button
            onClick={fetchScenarios}
            className="px-3 py-1.5 bg-raised border border-border rounded text-xs text-text hover:bg-border"
          >
            Retry Connection
          </button>
        </div>
      ) : filteredScenarios.length === 0 ? (
        <div className="p-8 text-center bg-surface border border-border rounded-lg text-xs text-muted">
          No scenarios match your search filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredScenarios.map((s) => {
            const catBorder = s.is_control
              ? "border-l-4 border-l-success"
              : s.category === "authentication"
              ? "border-l-4 border-l-warning"
              : s.category === "reconnaissance"
              ? "border-l-4 border-l-warm"
              : s.category === "injection"
              ? "border-l-4 border-l-critical"
              : s.category === "volumetric"
              ? "border-l-4 border-l-coral"
              : "border-l-4 border-l-neon";

            return (
              <Link
                key={s.id}
                to={`/scenarios/${s.id}`}
                className={`bg-surface border border-border rounded-lg p-5 hover:border-neon/50 transition-all flex flex-col justify-between group shadow-sm ${catBorder}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-3 mb-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-text group-hover:text-neon transition-colors">
                        {s.id}
                      </span>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase font-bold ${
                          s.is_control
                            ? "bg-success/15 border-success/30 text-success"
                            : "bg-coral/10 border-coral/30 text-coral"
                        }`}
                      >
                        {s.is_control ? "Control" : "Attack"}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-muted capitalize bg-raised px-2 py-0.5 rounded border border-border">
                      {s.category}
                    </span>
                  </div>

                  <h2 className="text-sm font-bold text-text mb-1.5">{s.name}</h2>
                  <p className="text-xs text-muted leading-relaxed mb-3 line-clamp-2">{s.purpose}</p>

                  <div className="flex items-center gap-1.5 mb-2 text-[10px] font-mono text-muted">
                    <span>Expected Rules:</span>
                    <span className="text-text font-semibold">
                      {s.expected_rules && s.expected_rules.length > 0
                        ? s.expected_rules.join(", ")
                        : "None (Negative Control)"}
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-border/40 flex items-center justify-between text-xs text-muted">
                  <div className="flex items-center gap-1.5 font-mono text-[11px]">
                    <span>Signal:</span>
                    <span className={s.is_control ? "text-success font-sans" : "text-neon-text font-sans"}>
                      {s.is_control ? "No alert (Control)" : s.expected_signal || "Alert Expected"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-neon-text group-hover:translate-x-0.5 transition-transform font-medium">
                    <span>Configure</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
