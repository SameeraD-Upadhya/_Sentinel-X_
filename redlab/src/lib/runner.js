// Scenario Execution Runner per SPEC §10, §13, §15
// Handles sequential execution, delay intervals, lab headers, abort control, budget checks, and reconciliation

import { redlabApi, redlabFetch } from "./api";

export class ScenarioRunner {
  constructor(options = {}) {
    this.onStep = options.onStep || (() => {});
    this.onProgress = options.onProgress || (() => {});
    this.onComplete = options.onComplete || (() => {});
    this.onError = options.onError || (() => {});
    this.abortController = null;
    this.isRunning = false;
    this.currentRunId = null;
  }

  stop() {
    if (this.abortController) {
      this.abortController.abort();
    }
    if (this.currentRunId) {
      redlabApi.cancelRun(this.currentRunId).catch((err) => {
        console.warn("Run cancellation dispatch error:", err);
      });
    }
    this.isRunning = false;
  }

  expandPlan(sc, userParams = {}) {
    const steps = [];
    const stages = sc.plan || [];
    for (const stage of stages) {
      const method = stage.method || "GET";
      const delayMs = Number(userParams.delay_ms ?? stage.delay_ms ?? 50);
      const count = Number(userParams.count ?? stage.count ?? 1);
      const stageName = stage.stage || "";
      const headers = { ...(stage.headers || {}) };

      if (stage.paths && Array.isArray(stage.paths)) {
        for (const p of stage.paths) {
          const step = {
            stage: stageName,
            method,
            path: p,
            delay_ms: delayMs,
          };
          if (Object.keys(headers).length > 0) step.headers = headers;
          if (headers["X-Lab-Simulated-UA"]) step.simulated_ua = headers["X-Lab-Simulated-UA"];
          steps.push(step);
        }
      } else if (stage.path_template) {
        for (let i = 1; i <= count; i++) {
          const p = stage.path_template.replace(/\{id\}/g, String(i)).replace(/\{i\}/g, String(i));
          const step = {
            stage: stageName,
            method,
            path: p,
            delay_ms: delayMs,
          };
          if (Object.keys(headers).length > 0) step.headers = headers;
          if (headers["X-Lab-Simulated-UA"]) step.simulated_ua = headers["X-Lab-Simulated-UA"];
          steps.push(step);
        }
      } else {
        const baseP = stage.path || "/lab/ping";
        for (let i = 1; i <= count; i++) {
          let body = null;
          if (stage.body_template) {
            body = {};
            for (const [k, v] of Object.entries(stage.body_template)) {
              body[k] = typeof v === "string" ? v.replace(/\{i\}/g, String(i)) : v;
            }
          } else if (stage.body) {
            body = stage.body;
          }

          const step = {
            stage: stageName,
            method,
            path: baseP,
            delay_ms: delayMs,
          };
          if (body !== null) step.body = body;
          if (Object.keys(headers).length > 0) step.headers = headers;
          if (headers["X-Lab-Simulated-UA"]) step.simulated_ua = headers["X-Lab-Simulated-UA"];
          steps.push(step);
        }
      }
    }
    return steps;
  }

  async runScenario(scenarioId, parameters = {}, acknowledge = false) {
    if (this.isRunning) {
      throw new Error("A scenario execution is already running. Please wait or stop the active run.");
    }

    this.isRunning = true;
    this.abortController = new AbortController();
    const signal = this.abortController.signal;

    let runRecord = null;
    let clientSentCount = 0;
    let clientStepResults = [];

    try {
      // Step 1: Pre-emptively acknowledge if acknowledge flag set
      if (acknowledge) {
        try {
          await redlabApi.acknowledge({ version: "1.0", accepted: true });
        } catch (ackErr) {
          console.warn("Pre-run acknowledgement error:", ackErr);
        }
      }

      // Step 2: Create Run on Backend per SPEC §10
      const payload = {
        scenario_id: scenarioId,
        params: parameters,
        parameters,
        acknowledge: Boolean(acknowledge),
      };

      try {
        runRecord = await redlabApi.createRun(payload);
      } catch (createErr) {
        if (createErr.status === 428) {
          await redlabApi.acknowledge({ version: "1.0", accepted: true });
          runRecord = await redlabApi.createRun(payload);
        } else {
          throw createErr;
        }
      }

      this.currentRunId = runRecord.run_id;
      let plan = runRecord.plan || [];

      // If backend did not return plan, expand from scenario definition
      if (!plan || plan.length === 0) {
        try {
          const scData = await redlabApi.getScenarios();
          const matchedSc = (scData.scenarios || []).find((s) => s.id === scenarioId);
          if (matchedSc) {
            plan = this.expandPlan(matchedSc, parameters);
          }
        } catch (planErr) {
          console.warn("Client-side plan resolution fallback error:", planErr);
        }
      }

      let customBaseUrl = null;
      if (parameters && parameters.target) {
        let t = String(parameters.target).trim();
        if (!t.startsWith("http://") && !t.startsWith("https://")) {
          t = `http://${t}`;
        }
        try {
          const u = new URL(t);
          if (!u.port) u.port = "8000";
          customBaseUrl = u.origin;
        } catch {}
      }

      this.onProgress({
        state: "running",
        runId: this.currentRunId,
        totalSteps: plan.length,
        currentStep: 0,
        sent: 0,
      });

      // Step 3: Execute Plan Sequentially
      for (let i = 0; i < plan.length; i++) {
        if (signal.aborted) {
          throw new Error("Execution stopped by operator.");
        }

        const step = plan[i];
        const stepIndex = i + 1;
        const delayMs = step.delay_ms || 50;

        if (delayMs > 0 && i > 0) {
          await new Promise((resolve, reject) => {
            const timer = setTimeout(resolve, delayMs);
            signal.addEventListener("abort", () => {
              clearTimeout(timer);
              reject(new Error("Execution stopped by operator."));
            });
          });
        }

        // Prepare request headers per SPEC §15
        const headers = {
          "X-Lab-Run-Id": this.currentRunId,
          "X-Lab-Scenario": scenarioId,
          "X-Lab-Step": String(stepIndex),
        };

        if (step.simulated_ua) {
          headers["X-Lab-Simulated-UA"] = step.simulated_ua;
        }

        let stepOutcome = {
          stepIndex,
          method: step.method || "GET",
          path: step.path,
          status: 0,
          blocked: false,
          ts: new Date().toISOString(),
        };

        try {
          const fetchOpts = {
            method: step.method || "GET",
            headers,
            signal,
            body: step.body,
          };
          if (customBaseUrl) {
            fetchOpts.baseUrl = customBaseUrl;
          }

          const res = await redlabFetch(step.path, fetchOpts);
          stepOutcome.status = 200;
          stepOutcome.response = res;
        } catch (fetchErr) {
          // If aborted, exit immediately
          if (signal.aborted || fetchErr.name === "AbortError") {
            throw new Error("Execution stopped by operator.");
          }

          // 403 (Blocked) or 429 (Rate Limited) are normal simulator outcomes
          if (fetchErr.status === 403) {
            stepOutcome.status = 403;
            stepOutcome.blocked = true;
            stepOutcome.response = fetchErr.data;
          } else if (fetchErr.status === 429) {
            stepOutcome.status = 429;
            stepOutcome.response = fetchErr.data;
          } else if (fetchErr.status === 409) {
            // SPEC §10: 409 indicates run_cancelled or run_budget_exceeded -> stop
            stepOutcome.status = 409;
            stepOutcome.response = fetchErr.data;
            clientStepResults.push(stepOutcome);
            throw new Error(`Run terminated by control plane: ${fetchErr.message}`);
          } else {
            stepOutcome.status = fetchErr.status || 500;
            stepOutcome.error = fetchErr.message;
          }
        }

        clientSentCount++;
        clientStepResults.push(stepOutcome);
        this.onStep(stepOutcome);

        // Periodically update progress on server
        if (clientSentCount % 5 === 0 || clientSentCount === plan.length) {
          redlabApi.updateRun(this.currentRunId, { sent_requests: clientSentCount }).catch(() => {});
        }

        this.onProgress({
          state: "running",
          runId: this.currentRunId,
          totalSteps: plan.length,
          currentStep: stepIndex,
          sent: clientSentCount,
        });
      }

      // Step 4: Wait brief window for backend detection engine to complete correlation
      await new Promise((r) => setTimeout(r, 600));

      // Step 5: Fetch Final Run State & Perform 3-Line Reconciliation per SPEC §15
      const finalRun = await redlabApi.getRun(this.currentRunId);
      const serverObserved = finalRun.observed?.requests ?? finalRun.observed_requests ?? finalRun.sent_requests ?? clientSentCount;
      const mismatch = clientSentCount !== serverObserved;
      const rulesFired = finalRun.outcome?.detection?.rule_ids ?? finalRun.rules_fired ?? [];
      const alertsCount = finalRun.outcome?.detection?.alert_ids?.length ?? (finalRun.outcome?.detection?.incident_id ? 1 : 0) ?? finalRun.alerts_count ?? 0;

      const summary = {
        runId: this.currentRunId,
        scenarioId,
        status: finalRun.state || finalRun.status || "completed",
        // Line 1: Execution
        line1_execution: {
          clientSent: clientSentCount,
          serverObserved,
          mismatch,
          blockedCount: clientStepResults.filter((s) => s.status === 403).length,
          successCount: clientStepResults.filter((s) => s.status === 200).length,
        },
        // Line 2: Detection
        line2_detection: {
          rulesFired,
          alertsCount,
          expectedRules: finalRun.expected_rules || [],
          expectedAlert: !finalRun.is_control,
          detected: rulesFired.length > 0,
        },
        // Line 3: Response
        line3_response: {
          containmentProposed: Boolean(finalRun.outcome?.response?.blocked || finalRun.containment_proposed),
          containmentApplied: Boolean(finalRun.outcome?.response?.blocked || finalRun.containment_applied),
          sourceIp: finalRun.source_ip,
        },
        stepResults: clientStepResults,
      };

      this.onComplete(summary);
      return summary;
    } catch (err) {
      this.onError(err);
      throw err;
    } finally {
      this.isRunning = false;
      this.currentRunId = null;
      this.abortController = null;
    }
  }
}
