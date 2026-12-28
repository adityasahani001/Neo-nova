import type { UsageKpiMetric, UsageTaxonomyItem } from "@/types/usage";

export const USAGE_KPI_METRICS: readonly UsageKpiMetric[] = [
  {
    id: "total_cost",
    label: "Total API Cost",
    value: "—",
    statusText: "Unavailable",
    tone: "gold",
  },
  {
    id: "total_requests",
    label: "Total Requests",
    value: "—",
    statusText: "Unavailable",
    tone: "pink",
  },
  {
    id: "total_tokens",
    label: "Total Tokens",
    value: "—",
    statusText: "Unavailable",
    tone: "sage",
  },
  {
    id: "avg_cost_per_request",
    label: "Average Cost per Request",
    value: "—",
    statusText: "Unavailable",
    tone: "terracotta",
  },
] as const;

/*
 * Future Usage & Costs monitoring taxonomy preserved cleanly for telemetry phases:
 * - Breakdown dimensions: Provider, Model, Module, API service, Conversation, User, Environment, Date range
 * - Service categories: LLM generation, Embeddings, Web search, Reranking, Agent tool execution
 * - Operational metrics: input/output/cached/reasoning tokens, request latency, TTFT,
 *   success/failure rates, retry/fallback costs, cost per conversation, estimated vs provider-billed expenditure
 * - Budget controls: daily & monthly caps, provider-specific limits, per-user & agent execution budgets, alerts
 */
export const USAGE_BREAKDOWN_DIMENSIONS: readonly UsageTaxonomyItem[] = [
  { id: "provider", label: "Provider" },
  { id: "model", label: "Model" },
  { id: "module", label: "Module" },
  { id: "api_service", label: "API service" },
  { id: "conversation", label: "Conversation" },
  { id: "user", label: "User" },
  { id: "environment", label: "Environment" },
  { id: "date_range", label: "Date range" },
] as const;

export const USAGE_SERVICE_CATEGORIES: readonly UsageTaxonomyItem[] = [
  { id: "llm_generation", label: "LLM generation" },
  { id: "embeddings", label: "Embeddings" },
  { id: "web_search", label: "Web search" },
  { id: "reranking", label: "Reranking" },
  { id: "agent_tool_execution", label: "Agent tool execution" },
] as const;
