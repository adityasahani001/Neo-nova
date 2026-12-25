import { MessageItem } from "@/components/chat/message-item";
import { EmptyConversationState } from "@/components/chat/workspace-states";
import { Badge } from "@/components/ui/badge";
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
          description="This preview conversation currently contains zero messages. Return to NOVA Chat to inspect suggested prompts or compose a local draft."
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
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface-subtle px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2">
            <Badge variant="accent">Preview Data</Badge>
            <span className="text-muted-foreground">
              Static read-only fixture demonstrating safe Markdown, tables, and code blocks.
            </span>
          </div>
          <span className="font-mono text-[11px] text-muted-foreground">
            No live LLM call executed
          </span>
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
