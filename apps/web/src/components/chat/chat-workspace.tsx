"use client";

import { useRef } from "react";

import { ChatComposer } from "@/components/chat/chat-composer";
import { MessageList } from "@/components/chat/message-list";
import { WelcomeScreen } from "@/components/chat/welcome-screen";
import { useChatDraft } from "@/context/chat-draft-context";
import { useWorkspacePreferences } from "@/context/workspace-preferences-context";
import type { PreviewConversation } from "@/types/chat";

interface ChatWorkspaceProps {
  conversation?: PreviewConversation;
}

export function ChatWorkspace({ conversation }: ChatWorkspaceProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const { draft, setDraft, sessionVersion } = useChatDraft();
  const { selectedModelId } = useWorkspacePreferences();

  if (conversation) {
    return (
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <MessageList conversation={conversation} />
        <ChatComposer
          variant="docked"
          draft={draft}
          onDraftChange={setDraft}
          selectedModelId={selectedModelId}
          textareaRef={textareaRef}
          sessionVersion={sessionVersion}
        />
      </div>
    );
  }

  return (
    <WelcomeScreen
      draft={draft}
      onDraftChange={setDraft}
      selectedModelId={selectedModelId}
      textareaRef={textareaRef}
      sessionVersion={sessionVersion}
    />
  );
}
