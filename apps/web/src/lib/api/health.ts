import type { BackendHealthPayload, HealthProxyResponse } from "@/types/health";

export function isBackendHealthPayload(value: unknown): value is BackendHealthPayload {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.status === "string" &&
    candidate.status.length > 0 &&
    typeof candidate.service === "string" &&
    candidate.service.length > 0 &&
    typeof candidate.version === "string" &&
    candidate.version.length > 0
  );
}

export function isHealthProxyResponse(value: unknown): value is HealthProxyResponse {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  const validStatus =
    candidate.status === "connected" || candidate.status === "unavailable";
  if (!validStatus || typeof candidate.checkedAt !== "string") {
    return false;
  }

  if (candidate.status === "connected") {
    return isBackendHealthPayload(candidate.backend);
  }

  return candidate.message === undefined || typeof candidate.message === "string";
}

const CLIENT_HEALTH_TIMEOUT_MS = 8000;

export async function fetchFrontendHealth(signal?: AbortSignal): Promise<HealthProxyResponse> {
  if (signal?.aborted) {
    throw new DOMException("Request cancelled", "AbortError");
  }

  const timeoutController = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => {
    timeoutController.abort();
  };

  signal?.addEventListener("abort", onExternalAbort, { once: true });
  const timeoutId = setTimeout(() => {
    timedOut = true;
    timeoutController.abort();
  }, CLIENT_HEALTH_TIMEOUT_MS);

  try {
    const response = await fetch("/api/health", {
      method: "GET",
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
      signal: timeoutController.signal,
    });

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      if (signal?.aborted) {
        throw new DOMException("Request cancelled", "AbortError");
      }
      if (timedOut) {
        return {
          status: "unavailable",
          checkedAt: new Date().toISOString(),
          message: "Backend health check timed out.",
        };
      }
      return {
        status: "unavailable",
        checkedAt: new Date().toISOString(),
        message: "Received an invalid response from the health proxy.",
      };
    }

    if (!isHealthProxyResponse(payload)) {
      return {
        status: "unavailable",
        checkedAt: new Date().toISOString(),
        message: "Health response did not match the expected contract.",
      };
    }

    if (!response.ok && payload.status === "connected") {
      return {
        status: "unavailable",
        checkedAt: payload.checkedAt,
        message: "Backend health check reported an error status.",
      };
    }

    return payload;
  } catch (error) {
    if (signal?.aborted) {
      throw error instanceof DOMException && error.name === "AbortError"
        ? error
        : new DOMException("Request cancelled", "AbortError");
    }
    if (timedOut) {
      return {
        status: "unavailable",
        checkedAt: new Date().toISOString(),
        message: "Backend health check timed out.",
      };
    }
    return {
      status: "unavailable",
      checkedAt: new Date().toISOString(),
      message: "Unable to reach the frontend health proxy.",
    };
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener("abort", onExternalAbort);
  }
}
