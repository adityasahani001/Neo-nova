"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { fetchFrontendHealth } from "@/lib/api/health";
import type { BackendHealthPayload, ConnectionState } from "@/types/health";

interface HealthContextValue {
  state: ConnectionState;
  backend: BackendHealthPayload | null;
  errorMessage: string | null;
  checkedAt: string | null;
  refresh: () => void;
}

const HealthContext = createContext<HealthContextValue | null>(null);

export function HealthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ConnectionState>("connecting");
  const [backend, setBackend] = useState<BackendHealthPayload | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);
  const inFlightRef = useRef(false);

  const runHealthCheck = useCallback((dedupeConcurrent: boolean) => {
    if (dedupeConcurrent && inFlightRef.current) {
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    inFlightRef.current = true;
    const requestId = ++requestIdRef.current;

    void fetchFrontendHealth(controller.signal)
      .then((result) => {
        if (controller.signal.aborted || requestId !== requestIdRef.current) return;

        inFlightRef.current = false;
        setCheckedAt(result.checkedAt);

        if (result.status === "connected" && result.backend) {
          setBackend(result.backend);
          setState("connected");
          setErrorMessage(null);
        } else {
          setBackend(null);
          setState("unavailable");
          setErrorMessage(
            result.message ?? "Backend service is currently unreachable.",
          );
        }
      })
      .catch((error: unknown) => {
        if (
          controller.signal.aborted ||
          requestId !== requestIdRef.current ||
          (error instanceof DOMException && error.name === "AbortError")
        ) {
          return;
        }

        inFlightRef.current = false;
        setBackend(null);
        setState("unavailable");
        setCheckedAt(new Date().toISOString());
        setErrorMessage("Unable to complete backend health check.");
      });
  }, []);

  const refresh = useCallback(() => {
    if (inFlightRef.current) return;
    setState("connecting");
    setBackend(null);
    setErrorMessage(null);
    runHealthCheck(false);
  }, [runHealthCheck]);

  useEffect(() => {
    runHealthCheck(false);
    return () => {
      inFlightRef.current = false;
      abortRef.current?.abort();
    };
  }, [runHealthCheck]);

  const value = useMemo(
    () => ({ state, backend, errorMessage, checkedAt, refresh }),
    [state, backend, errorMessage, checkedAt, refresh],
  );

  return <HealthContext.Provider value={value}>{children}</HealthContext.Provider>;
}

export function useBackendHealth(): HealthContextValue {
  const ctx = useContext(HealthContext);
  if (!ctx) {
    throw new Error("useBackendHealth must be used within a HealthProvider");
  }
  return ctx;
}
