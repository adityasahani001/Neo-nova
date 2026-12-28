import { MessageLoadingState } from "@/components/chat/workspace-states";

export default function WorkspaceLoading() {
  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-xl">
        <MessageLoadingState label="Loading NEO NOVA workspace..." />
      </div>
    </div>
  );
}
