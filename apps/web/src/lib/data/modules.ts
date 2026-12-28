import type { NovaModuleItem } from "@/types/workspace";

/*
 * Internal module registry for progressive workspace activation.
 * Only active modules appear in primary workspace navigation.
 * NOVA Memory is slated for future Settings; NOVA Analytics consolidates into /usage (Usage & Costs).
 */
export const NOVA_MODULES: readonly NovaModuleItem[] = [
  {
    id: "chat",
    name: "Chat",
    shortLabel: "Chat",
    summary: "Conversational AI workspace.",
    status: "active",
    phase: "Phase 2.4",
    href: "/chat",
  },
  {
    id: "knowledge",
    name: "NOVA Knowledge",
    shortLabel: "Knowledge",
    summary: "Document ingestion, hybrid pgvector RAG, and citation-grounded answers.",
    status: "planned",
    phase: "Phase 4",
  },
  {
    id: "research",
    name: "NOVA Research",
    shortLabel: "Research",
    summary: "Real-time web research and multi-source synthesis.",
    status: "planned",
    phase: "Phase 5",
  },
  {
    id: "agents",
    name: "NOVA Agents",
    shortLabel: "Agents",
    summary: "Stateful LangGraph workflows with bounded tool execution.",
    status: "planned",
    phase: "Phase 5",
  },
  {
    id: "connect",
    name: "NOVA Connect",
    shortLabel: "Connect",
    summary: "Allowlisted Model Context Protocol (MCP) tool integrations.",
    status: "planned",
    phase: "Phase 5",
  },
  {
    id: "playground",
    name: "NOVA Playground",
    shortLabel: "Playground",
    summary: "Model routing controls and prompt experimentation.",
    status: "planned",
    phase: "Phase 3",
  },
] as const;
