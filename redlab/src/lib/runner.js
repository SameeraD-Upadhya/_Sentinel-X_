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
      // Step 1: Create Run on Backend per SPEC §10
      const payload = {
        scenario_id: scenarioId,
        parameters,
        acknowledge: Boolean(acknowledge),
      };

      runRecord = await redlabApi.createRun(payload);
      this.currentRunId = runRecord.run_id;
      const plan = runRecord.plan || [];

      this.onProgress({
        state: "running",
        runId: this.currentRunId,
        totalSteps: plan.length,
        currentStep: 0,
        sent: 0,
      });

      // Step 2: Execute Plan Sequentially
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

      // Step 3: Wait brief window for backend detection engine to complete correlation
      await new Promise((r) => setTimeout(r, 600));

      // Step 4: Fetch Final Run State & Perform 3-Line Reconciliation per SPEC §15
      const finalRun = await redlabApi.getRun(this.currentRunId);
      const serverObserved = finalRun.observed_requests ?? finalRun.sent_requests ?? clientSentCount;
      const mismatch = clientSentCount !== serverObserved;

      const summary = {
        runId: this.currentRunId,
        scenarioId,
        status: finalRun.status || "completed",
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
          rulesFired: finalRun.rules_fired || [],
          alertsCount: finalRun.alerts_count || 0,
          expectedRules: finalRun.expected_rules || [],
          expectedAlert: !finalRun.is_control,
          detected: (finalRun.rules_fired || []).length > 0,
        },
        // Line 3: Response
        line3_response: {
          containmentProposed: Boolean(finalRun.containment_proposed),
          containmentApplied: Boolean(finalRun.containment_applied),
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
