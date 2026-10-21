import { useState, useEffect, useRef } from "react";

export function useFlash(value, durationMs = 300) {
  const [flashing, setFlashing] = useState(false);
  const prevValue = useRef(value);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      prevValue.current = value;
      return;
    }

    if (prevValue.current !== value) {
      // Check prefers-reduced-motion
      if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        prevValue.current = value;
        return;
      }
      setFlashing(true);
      const timer = setTimeout(() => setFlashing(false), durationMs);
      prevValue.current = value;
      return () => clearTimeout(timer);
    }
  }, [value, durationMs]);

  return flashing ? "flash-update" : "";
}
