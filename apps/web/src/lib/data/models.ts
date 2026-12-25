import type { PreviewModelOption } from "@/types/chat";

export const PREVIEW_MODELS: readonly PreviewModelOption[] = [
  {
    id: "nova-auto-router",
    name: "NOVA Auto Router",
    providerLabel: "LiteLLM Gateway",
    description: "Adaptive model selection across configured providers.",
    badge: "Preview UI",
    availabilityNote: "Live model routing is scheduled for Phase 3.",
  },
  {
    id: "gemini-2.5-flash",
    name: "Gemini 2.5 Flash",
    providerLabel: "Google Gemini",
    description: "Low-latency reasoning and structured tool calling.",
    badge: "Planned (P3)",
    availabilityNote: "Requires Phase 3 server-side provider credentials.",
  },
  {
    id: "llama-3.3-70b-groq",
    name: "Llama 3.3 70B",
    providerLabel: "Groq Inference",
    description: "Fast open-weights fallback lane for conversational tasks.",
    badge: "Planned (P3)",
    availabilityNote: "Requires Phase 3 LiteLLM fallback configuration.",
  },
] as const;

export const DEFAULT_PREVIEW_MODEL_ID = PREVIEW_MODELS[0]?.id ?? "nova-auto-router";

export function findPreviewModel(modelId: string): PreviewModelOption {
  return (
    PREVIEW_MODELS.find((model) => model.id === modelId) ?? {
      id: "nova-auto-router",
      name: "NOVA Auto Router",
      providerLabel: "LiteLLM Gateway",
      description: "Adaptive model selection across configured providers.",
      badge: "Preview UI",
      availabilityNote: "Live model routing is scheduled for Phase 3.",
    }
  );
}
