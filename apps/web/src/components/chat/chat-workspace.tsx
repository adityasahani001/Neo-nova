"use client";

import { useRef, useState } from "react";

import { ChatComposer } from "@/components/chat/chat-composer";
import { MessageList } from "@/components/chat/message-list";
import { WelcomeScreen } from "@/components/chat/welcome-screen";
import { WorkspaceErrorBanner } from "@/components/chat/workspace-states";
import { useBackendHealth } from "@/context/health-context";
import { useWorkspacePreferences } from "@/context/workspace-preferences-context";
import type { PreviewConversation } from "@/types/chat";

interface ChatWorkspaceProps {
  conversation?: PreviewConversation;
}

export function ChatWorkspace({ conversation }: ChatWorkspaceProps) {
  const [draft, setDraft] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const { selectedModelId } = useWorkspacePreferences();
  const { state: healthState, errorMessage, refresh } = useBackendHealth();

  const handleSelectPrompt = (promptText: string) => {
    setDraft(promptText);
    textareaRef.current?.focus();
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      {healthState === "unavailable" && (
        <div className="shrink-0 border-b border-border/70 bg-background px-3 py-2.5 sm:px-6">
          <div className="mx-auto w-full max-w-3xl">
            <WorkspaceErrorBanner
              title="Backend API Unavailable"
              message={
                errorMessage ??
                "FastAPI health endpoint is unreachable. UI preview remains interactive."
              }
              onRetry={refresh}
            />
          </div>
        </div>
      )}

      {conversation ? (
        <MessageList conversation={conversation} />
      ) : (
        <WelcomeScreen onSelectPrompt={handleSelectPrompt} />
      )}

      <ChatComposer
        draft={draft}
        onDraftChange={setDraft}
        selectedModelId={selectedModelId}
        textareaRef={textareaRef}
      />
    </div>
  );
}
