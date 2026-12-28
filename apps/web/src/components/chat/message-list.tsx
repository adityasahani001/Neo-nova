import Link from "next/link";

import { MessageItem } from "@/components/chat/message-item";
import { EmptyConversationState } from "@/components/chat/workspace-states";
import type { PreviewConversation } from "@/types/chat";

interface MessageListProps {
  conversation: PreviewConversation;
}

export function MessageList({ conversation }: MessageListProps) {
  if (conversation.messages.length === 0) {
    return (
      <div className="flex flex-1 p-4 sm:p-6">
        <EmptyConversationState
          title="No messages in this preview thread"
          description="This preview fixture currently contains zero messages. Return to Chat to compose a prompt."
        />
      </div>
    );
  }

  return (
    <div
      role="log"
      aria-label={`Preview messages for ${conversation.title}`}
      className="nova-scroll min-h-0 flex-1 overflow-y-auto px-3 py-5 sm:px-6"
    >
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-surface-subtle px-4 py-2 text-xs">
          <span className="text-muted-foreground">
            <strong className="font-medium text-foreground">{conversation.title}</strong>
            {" · "}Read-only preview fixture
          </span>
          <div className="flex items-center gap-3 text-[11px]">
            <Link href="/settings?tab=diagnostics" className="underline">
              Fixtures
            </Link>
            <Link href="/chat" className="underline">
              New Chat
            </Link>
          </div>
        </div>

        <div className="space-y-6">
          {conversation.messages.map((message) => (
            <MessageItem key={message.id} message={message} />
          ))}
        </div>
      </div>
    </div>
  );
}
