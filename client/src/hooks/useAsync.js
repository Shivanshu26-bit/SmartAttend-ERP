import { useEffect, useRef, useState, useCallback } from "react";

// useAsync: accepts an async function (fn) and deps, runs it and manages loading, error, data.
// Supports retry with exponential backoff and manual trigger.
export default function useAsync(fn, deps = [], options = {}) {
  const { immediate = true, retries = 2, retryDelay = 500 } = options;
  const mounted = useRef(false);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const cancelRef = useRef(false);

  const execute = useCallback(async (...args) => {
    setLoading(true);
    setError(null);
    setAttempt((a) => a + 1);

    let attemptCount = 0;
    let lastError = null;

    while (attemptCount <= retries) {
      try {
        const result = await fn(...args);
        if (cancelRef.current) return;
        setData(result);
        setLoading(false);
        return result;
      } catch (err) {
        lastError = err;
        attemptCount += 1;
        if (attemptCount > retries) break;
        // exponential backoff
        const delay = retryDelay * Math.pow(2, attemptCount - 1);
        // eslint-disable-next-line no-await-in-loop
        await new Promise((res) => setTimeout(res, delay));
      }
    }

    if (cancelRef.current) return;
    setError(lastError);
    setLoading(false);
    throw lastError;
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    mounted.current = true;
    cancelRef.current = false;
    if (immediate) {
      execute();
    }
    return () => {
      cancelRef.current = true;
      mounted.current = false;
    };
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    execute,
    loading,
    error,
    data,
    attempt,
    refetch: execute,
  };
}
