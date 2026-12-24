export interface BackendHealthPayload {
  status: string;
  service: string;
  version: string;
}

export type ConnectionState = "connecting" | "connected" | "unavailable";

export interface HealthProxyResponse {
  status: "connected" | "unavailable";
  checkedAt: string;
  backend?: BackendHealthPayload;
  message?: string;
}
