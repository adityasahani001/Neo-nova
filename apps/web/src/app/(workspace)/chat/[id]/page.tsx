import { ChatWorkspace } from "@/components/chat/chat-workspace";
import { EmptyConversationState } from "@/components/chat/workspace-states";
import { findPreviewConversation } from "@/lib/data/preview-conversations";

interface ChatThreadPageProps {
  params: Promise<{ id: string }>;
}

export default async function ChatThreadPage({ params }: ChatThreadPageProps) {
  const { id } = await params;
  const conversation = findPreviewConversation(id);

  if (!conversation) {
    return (
      <div className="flex min-h-0 flex-1 overflow-y-auto p-6">
        <EmptyConversationState
          title="Conversation not found in preview workspace"
          description="No static preview thread matches that identifier. Database-backed conversation history arrives in Phase 2.5."
          actionHref="/chat"
          actionLabel="Start New Chat"
        />
      </div>
    );
  }

  return <ChatWorkspace conversation={conversation} />;
}
