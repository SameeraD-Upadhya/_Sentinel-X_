// Custom hook for subscribing to real-time SSE stream with polling fallback per SPEC §12
import { useState, useEffect, useCallback, useRef } from "react";
import { streamClient } from "../lib/stream";

export function useLive(fetchFn, eventTypes = [], deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const fetchRef = useRef(fetchFn);
  fetchRef.current = fetchFn;

  const reload = useCallback(async () => {
    try {
      setError(null);
      const res = await fetchRef.current();
      setData(res);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load when dependencies change
  useEffect(() => {
    setLoading(true);
    reload();
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps

  // Subscribe to SSE events and polling cycles
  useEffect(() => {
    const unsubscribes = [];

    // Subscribe to each named event
    for (const evt of eventTypes) {
      const unsub = streamClient.on(evt, () => {
        reload();
      });
      unsubscribes.push(unsub);
    }

    // Always listen to global reset event to reload fresh state
    const unsubReset = streamClient.on("reset", () => {
      reload();
    });
    unsubscribes.push(unsubReset);

    // Subscribe to polling fallback cycles
    const unsubPoll = streamClient.on("__poll__", () => {
      reload();
    });
    unsubscribes.push(unsubPoll);

    return () => {
      for (const unsub of unsubscribes) {
        unsub();
      }
    };
  }, [eventTypes, reload]);

  return { data, loading, error, reload, setData };
}
