import { NextResponse } from "next/server";

import { isBackendHealthPayload } from "@/lib/api/health";
import type { HealthProxyResponse } from "@/types/health";

export const dynamic = "force-dynamic";

const DEFAULT_BACKEND_URL = "http://127.0.0.1:8000";
const UPSTREAM_TIMEOUT_MS = 4000;
const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
} as const;

function resolveBackendHealthUrl(): URL | null {
  const rawBaseUrl = process.env.BACKEND_API_BASE_URL?.trim() || DEFAULT_BACKEND_URL;
  try {
    const parsed = new URL(rawBaseUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return new URL("/api/v1/health", parsed);
  } catch {
    return null;
  }
}

function unavailableResponse(message: string): NextResponse<HealthProxyResponse> {
  return NextResponse.json(
    {
      status: "unavailable",
      checkedAt: new Date().toISOString(),
      message,
    },
    {
      status: 503,
      headers: NO_STORE_HEADERS,
    },
  );
}

export async function GET(): Promise<NextResponse<HealthProxyResponse>> {
  const healthUrl = resolveBackendHealthUrl();
  if (!healthUrl) {
    return unavailableResponse("Backend API configuration is invalid.");
  }

  try {
    const upstream = await fetch(healthUrl, {
      method: "GET",
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });

    if (!upstream.ok) {
      return unavailableResponse("Backend service returned an unexpected status.");
    }

    let payload: unknown;
    try {
      payload = await upstream.json();
    } catch {
      return unavailableResponse("Backend service returned an invalid response format.");
    }

    if (!isBackendHealthPayload(payload) || payload.status !== "ok") {
      return unavailableResponse("Backend health payload failed validation.");
    }

    return NextResponse.json(
      {
        status: "connected",
        checkedAt: new Date().toISOString(),
        backend: {
          status: payload.status,
          service: payload.service,
          version: payload.version,
        },
      },
      {
        status: 200,
        headers: NO_STORE_HEADERS,
      },
    );
  } catch {
    return unavailableResponse("Backend service is currently unreachable.");
  }
}
