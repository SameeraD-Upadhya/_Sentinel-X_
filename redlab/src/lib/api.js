// REDLAB API Client per SPEC §13, §15
// Note: credentials:"omit", mode:"cors", cache:"no-store" per SPEC §15

function getBaseUrl() {
  const host = typeof window !== "undefined" ? window.location.hostname : "127.0.0.1";
  return `http://${host}:8000`;
}

export async function redlabFetch(endpoint, options = {}) {
  const baseUrl = options.baseUrl || getBaseUrl();
  const url = endpoint.startsWith("http") ? endpoint : `${baseUrl}${endpoint}`;

  const fetchOptions = {
    method: options.method || "GET",
    mode: "cors",
    credentials: "omit",
    cache: "no-store",
    headers: {
      Accept: "application/json",
      ...options.headers,
    },
  };

  if (options.body && typeof options.body === "object" && !(options.body instanceof FormData)) {
    fetchOptions.headers["Content-Type"] = "application/json";
    fetchOptions.body = JSON.stringify(options.body);
  } else if (options.body) {
    fetchOptions.body = options.body;
  }

  if (options.signal) {
    fetchOptions.signal = options.signal;
  }

  const res = await fetch(url, fetchOptions);
  const contentType = res.headers.get("content-type") || "";
  let data;
  if (contentType.includes("application/json")) {
    data = await res.json();
  } else {
    data = await res.text();
  }

  if (!res.ok) {
    const errorMsg = (typeof data === "object" && (data.detail || data.error)) || res.statusText || "Request failed";
    const err = new Error(typeof errorMsg === "string" ? errorMsg : JSON.stringify(errorMsg));
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const redlabApi = {
  // Lab Health & Source IP resolution
  getHealth: () => redlabFetch("/lab/health"),
  getWhoAmI: () => redlabFetch("/lab/whoami"),
  getStatus: () => redlabFetch("/redlab/api/status"),

  // Scenario Library
  getScenarios: () => redlabFetch("/redlab/api/scenarios"),

  // Runs Management
  getRuns: (params = "") => redlabFetch(`/redlab/api/runs${params ? "?" + params : ""}`),
  getRun: (runId) => redlabFetch(`/redlab/api/runs/${runId}`),
  createRun: (payload) => redlabFetch("/redlab/api/runs", { method: "POST", body: payload }),
  updateRun: (runId, payload) => redlabFetch(`/redlab/api/runs/${runId}`, { method: "PATCH", body: payload }),
  cancelRun: (runId) => redlabFetch(`/redlab/api/runs/${runId}/cancel`, { method: "POST" }),
  // Acknowledgement Gate
  acknowledge: (payload = { version: "1.0", accepted: true }) =>
    redlabFetch("/redlab/api/acknowledge", { method: "POST", body: payload }),

  // Legal Documents (Terms & Privacy)
  getLegal: (name) => redlabFetch(`/api/legal/${name}`),
};
