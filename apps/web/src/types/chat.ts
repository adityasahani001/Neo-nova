export type MessageRole = "user" | "assistant" | "system";

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: string;
  modelLabel?: string;
  isPreview?: boolean;
}

export type PreviewConversationGroup = "Recent Previews" | "Architecture & Security";

export interface PreviewConversation {
  id: string;
  title: string;
  summary: string;
  group: PreviewConversationGroup;
  updatedAt: string;
  isPreview: true;
  messages: readonly ChatMessage[];
}

export interface SuggestedPrompt {
  id: string;
  title: string;
  category: string;
  prompt: string;
  futurePhaseNote: string;
}

export interface PreviewModelOption {
  id: string;
  name: string;
  providerLabel: string;
  description: string;
  badge: string;
  availabilityNote: string;
}
