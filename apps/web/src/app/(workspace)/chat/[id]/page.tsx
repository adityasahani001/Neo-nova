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
          title="Conversation not found"
          description="No saved conversation or preview fixture matches that identifier."
          actionHref="/chat"
          actionLabel="Start New Chat"
        />
      </div>
    );
  }

  return <ChatWorkspace conversation={conversation} />;
}
