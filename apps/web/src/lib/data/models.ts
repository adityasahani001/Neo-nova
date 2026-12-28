import type { PreviewModelOption } from "@/types/chat";

export const PREVIEW_MODELS: readonly PreviewModelOption[] = [
  {
    id: "nova-auto",
    name: "NOVA Auto",
    providerLabel: "Adaptive",
    description: "Automatically selects the best available model for your prompt.",
    badge: "Preview",
    availabilityNote: "Preview selection · Connects once AI providers are enabled.",
  },
  {
    id: "gemini-2.5-flash",
    name: "Gemini 2.5 Flash",
    providerLabel: "Google Gemini",
    description: "Fast everyday reasoning, synthesis, and structured responses.",
    badge: "Preview",
    availabilityNote: "Preview selection · Requires server-side provider keys.",
  },
  {
    id: "llama-3.3-70b-groq",
    name: "Llama 3.3 70B",
    providerLabel: "Groq",
    description: "High-speed open-weights model for general coding and analysis.",
    badge: "Preview",
    availabilityNote: "Preview selection · Connects via LiteLLM gateway.",
  },
] as const;

export const DEFAULT_PREVIEW_MODEL_ID = PREVIEW_MODELS[0]?.id ?? "nova-auto";

export function findPreviewModel(modelId: string): PreviewModelOption {
  const normalizedId = modelId === "nova-auto-router" ? "nova-auto" : modelId;
  return (
    PREVIEW_MODELS.find((model) => model.id === normalizedId) ?? {
      id: "nova-auto",
      name: "NOVA Auto",
      providerLabel: "Adaptive",
      description: "Automatically selects the best available model for your prompt.",
      badge: "Preview",
      availabilityNote: "Preview selection · Connects once AI providers are enabled.",
    }
  );
}
