export type UsageKpiTone = "gold" | "pink" | "sage" | "terracotta";

export interface UsageKpiMetric {
  id: "total_cost" | "total_requests" | "total_tokens" | "avg_cost_per_request";
  label: string;
  value: string;
  statusText: string;
  tone: UsageKpiTone;
}

export type CostBreakdownDimension =
  | "provider"
  | "model"
  | "module"
  | "api_service"
  | "conversation"
  | "user"
  | "environment"
  | "date_range";

export type ApiServiceCategory =
  | "llm_generation"
  | "embeddings"
  | "web_search"
  | "reranking"
  | "agent_tool_execution";

export interface UsageTaxonomyItem {
  id: string;
  label: string;
}
