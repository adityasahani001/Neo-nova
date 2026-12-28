"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

interface ChatDraftContextValue {
  draft: string;
  setDraft: (value: string) => void;
  sessionVersion: number;
  resetSession: () => void;
}

const ChatDraftContext = createContext<ChatDraftContextValue | null>(null);

export function ChatDraftProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState("");
  const [sessionVersion, setSessionVersion] = useState(0);

  const resetSession = useCallback(() => {
    setDraft("");
    setSessionVersion((prev) => prev + 1);
  }, []);

  const value = useMemo(
    () => ({ draft, setDraft, sessionVersion, resetSession }),
    [draft, sessionVersion, resetSession],
  );

  return <ChatDraftContext.Provider value={value}>{children}</ChatDraftContext.Provider>;
}

export function useChatDraft(): ChatDraftContextValue {
  const ctx = useContext(ChatDraftContext);
  if (!ctx) {
    throw new Error("useChatDraft must be used within a ChatDraftProvider");
  }
  return ctx;
}
