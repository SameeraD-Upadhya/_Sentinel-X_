// Terminal Emulation Page per SPEC §15
import React, { useState, useEffect, useRef } from "react";
import { Terminal as TerminalIcon, Send, Trash2, HelpCircle, List, Activity, Ban } from "lucide-react";
import { TerminalSession } from "../lib/terminal";
import { redlabApi } from "../lib/api";
import { ScenarioRunner } from "../lib/runner";

export function TerminalPage() {
  const [lines, setLines] = useState([]);
  const [input, setInput] = useState("");
  const [history, setHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  const sessionRef = useRef(null);
  const runnerRef = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    runnerRef.current = new ScenarioRunner({
      onStep: (step) => {
        let stepType = "output";
        if (step.status >= 200 && step.status < 300) stepType = "success";
        else if (step.status >= 300 && step.status < 400) stepType = "warm";
        else if (step.status === 401 || step.status === 403 || step.status === 429) stepType = "warning";
        else if (step.status === 404) stepType = "muted";
        else if (step.status >= 500) stepType = "critical";
        else if (step.status >= 400) stepType = "coral";
        sessionRef.current?.addLine(`  -> Step ${step.stepIndex}: ${step.method} ${step.path} [HTTP ${step.status}]`, stepType);
        setLines([...sessionRef.current.lines]);
      },
      onProgress: (prog) => {
        if (prog.currentStep === 1) {
          sessionRef.current?.addLine(`[RUNNING] Run ID: ${prog.runId} (${prog.totalSteps} steps)`, "accent");
          setLines([...sessionRef.current.lines]);
        }
      },
      onComplete: (summary) => {
        sessionRef.current?.addLine(`[COMPLETE] Run ${summary.runId} finished.`, "accent");
        sessionRef.current?.addLine(`  Execution: Sent ${summary.line1_execution.clientSent}, Observed ${summary.line1_execution.serverObserved}`, "output");
        sessionRef.current?.addLine(`  Detection: Rules fired: ${summary.line2_detection.rulesFired.join(", ") || "None"}`, "output");
        sessionRef.current?.addLine(`  Response: Containment proposed: ${summary.line3_response.containmentProposed ? "YES" : "NO"}`, "output");
        setLines([...sessionRef.current.lines]);
      },
      onError: (err) => {
        sessionRef.current?.addLine(`[ERROR] ${err.message}`, "error");
        setLines([...sessionRef.current.lines]);
      },
    });

    sessionRef.current = new TerminalSession({
      getScenarios: async () => {
        const data = await redlabApi.getScenarios();
        return data.scenarios || [];
      },
      getStatus: async () => {
        let connected = false;
        let sourceIp = "Unknown / Not resolved";
        let isBlocked = false;
        try {
          const h = await redlabApi.getHealth();
          connected = h.status === "ok";
          const w = await redlabApi.getWhoAmI();
          sourceIp = w.source_ip || "Unknown / Not resolved";
          isBlocked = Boolean(w.blocked);
        } catch {}
        return { connected, sourceIp, isBlocked, activeRunId: runnerRef.current?.currentRunId };
      },
      onRun: async (scenarioId, params) => {
        await runnerRef.current.runScenario(scenarioId, params, true);
      },
      onStop: async () => {
        runnerRef.current.stop();
      },
    });

    setLines([...sessionRef.current.lines]);

    return () => {
      runnerRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [lines]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cmd = input.trim();
    if (!cmd) return;

    setHistory((prev) => [...prev, cmd]);
    setHistoryIndex(-1);
    setInput("");

    await sessionRef.current.execute(cmd);
    setLines([...sessionRef.current.lines]);
  };

  const handleKeyDown = (e) => {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (history.length === 0) return;
      const nextIdx = historyIndex === -1 ? history.length - 1 : Math.max(0, historyIndex - 1);
      setHistoryIndex(nextIdx);
      setInput(history[nextIdx]);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIndex === -1) return;
      const nextIdx = historyIndex + 1;
      if (nextIdx >= history.length) {
        setHistoryIndex(-1);
        setInput("");
      } else {
        setHistoryIndex(nextIdx);
        setInput(history[nextIdx]);
      }
    }
  };

  const handleQuickCmd = (cmd) => {
    setInput(cmd);
  };

  return (
    <div className="space-y-4 flex flex-col h-[calc(100vh-12rem)]">
      {/* Header and Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3 shrink-0">
        <div>
          <h1 className="text-base font-bold text-text flex items-center gap-2">
            <TerminalIcon className="w-4 h-4 text-neon" />
            Interactive Simulation Terminal
          </h1>
          <p className="text-[11px] text-muted">
            CLI control engine for scripted attack executions and environment interrogation
          </p>
        </div>

        {/* Quick Command Shortcuts */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono">
          <button
            type="button"
            onClick={() => handleQuickCmd("help")}
            className="px-2 py-1 rounded bg-raised hover:bg-border border border-border text-muted hover:text-text transition-colors flex items-center gap-1"
          >
            <HelpCircle className="w-3 h-3" /> help
          </button>
          <button
            type="button"
            onClick={() => handleQuickCmd("list")}
            className="px-2 py-1 rounded bg-raised hover:bg-border border border-border text-muted hover:text-text transition-colors flex items-center gap-1"
          >
            <List className="w-3 h-3" /> list
          </button>
          <button
            type="button"
            onClick={() => handleQuickCmd("status")}
            className="px-2 py-1 rounded bg-raised hover:bg-border border border-border text-muted hover:text-text transition-colors flex items-center gap-1"
          >
            <Activity className="w-3 h-3" /> status
          </button>
          <button
            type="button"
            onClick={() => handleQuickCmd("stop")}
            className="px-2 py-1 rounded bg-raised hover:bg-border border border-border text-coral hover:text-coral/90 transition-colors flex items-center gap-1"
          >
            <Ban className="w-3 h-3" /> stop
          </button>
          <button
            type="button"
            onClick={() => {
              sessionRef.current?.clear();
              setLines([]);
            }}
            className="px-2 py-1 rounded bg-raised hover:bg-border border border-border text-muted hover:text-text transition-colors flex items-center gap-1"
          >
            <Trash2 className="w-3 h-3" /> clear
          </button>
        </div>
      </div>

      {/* Terminal Viewport */}
      <div className="flex-1 bg-surface border border-border rounded-lg p-4 font-mono text-xs overflow-y-auto flex flex-col justify-between shadow-inner">
        <div className="space-y-1">
          {lines.map((l, idx) => (
            <div
              key={idx}
              className={`leading-relaxed break-all ${
                l.type === "input"
                  ? "text-text font-bold"
                  : l.type === "accent"
                  ? "text-neon-text font-semibold"
                  : l.type === "success"
                  ? "text-success font-semibold"
                  : l.type === "warning"
                  ? "text-warning font-semibold"
                  : l.type === "critical"
                  ? "text-critical font-bold"
                  : l.type === "coral"
                  ? "text-coral font-medium"
                  : l.type === "error"
                  ? "text-coral font-bold"
                  : l.type === "muted"
                  ? "text-muted"
                  : l.type === "warm"
                  ? "text-warm font-semibold"
                  : l.type === "system"
                  ? "text-warm"
                  : "text-text/90"
              }`}
            >
              {l.text}
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input Prompt */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2 shrink-0">
        <div className="relative flex-1">
          <span className="absolute left-3 top-2.5 font-mono text-xs text-neon-text select-none">
            redlab&gt;
          </span>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type 'help', 'list', 'status', or 'run <scenario>'..."
            className="w-full bg-surface border border-border rounded-lg pl-20 pr-4 py-2 font-mono text-xs text-text placeholder-muted/60 focus:outline-none focus:border-neon shadow-sm"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 bg-neon hover:bg-neon/90 text-text font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5"
        >
          <Send className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
}
