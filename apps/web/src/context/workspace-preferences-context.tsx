"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import { DEFAULT_PREVIEW_MODEL_ID, findPreviewModel } from "@/lib/data/models";

const SIDEBAR_KEY = "neonova.sidebarCollapsed";
const MODEL_KEY = "neonova.previewModel";
const PREFS_EVENT = "neonova-preferences-change";

let fallbackCollapsed = false;
let fallbackModelId = DEFAULT_PREVIEW_MODEL_ID;

interface WorkspacePreferencesContextValue {
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebarCollapsed: () => void;
  selectedModelId: string;
  setSelectedModelId: (modelId: string) => void;
}

const WorkspacePreferencesContext = createContext<WorkspacePreferencesContextValue | null>(
  null,
);

function readSidebarCollapsed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = window.localStorage.getItem(SIDEBAR_KEY);
    if (raw === "true") return true;
    if (raw === "false") return false;
  } catch {
    return fallbackCollapsed;
  }
  return fallbackCollapsed;
}

function readSelectedModelId(): string {
  if (typeof window === "undefined") return DEFAULT_PREVIEW_MODEL_ID;
  try {
    const raw = window.localStorage.getItem(MODEL_KEY);
    if (raw) {
      return findPreviewModel(raw).id;
    }
  } catch {
    return fallbackModelId;
  }
  return fallbackModelId;
}

function subscribePrefs(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handleStorage = (event: StorageEvent) => {
    if (event.key === SIDEBAR_KEY || event.key === MODEL_KEY) {
      onStoreChange();
    }
  };
  window.addEventListener(PREFS_EVENT, onStoreChange);
  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener(PREFS_EVENT, onStoreChange);
    window.removeEventListener("storage", handleStorage);
  };
}

export function WorkspacePreferencesProvider({ children }: { children: ReactNode }) {
  const sidebarCollapsed = useSyncExternalStore(
    subscribePrefs,
    readSidebarCollapsed,
    () => false,
  );
  const selectedModelId = useSyncExternalStore(
    subscribePrefs,
    readSelectedModelId,
    () => DEFAULT_PREVIEW_MODEL_ID,
  );

  const setSidebarCollapsed = useCallback((collapsed: boolean) => {
    fallbackCollapsed = collapsed;
    try {
      window.localStorage.setItem(SIDEBAR_KEY, String(collapsed));
    } catch {
      // Storage unavailable; keep in-memory fallback.
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(PREFS_EVENT));
    }
  }, []);

  const toggleSidebarCollapsed = useCallback(() => {
    setSidebarCollapsed(!sidebarCollapsed);
  }, [setSidebarCollapsed, sidebarCollapsed]);

  const setSelectedModelId = useCallback((modelId: string) => {
    const validated = findPreviewModel(modelId).id;
    fallbackModelId = validated;
    try {
      window.localStorage.setItem(MODEL_KEY, validated);
    } catch {
      // Storage unavailable; keep in-memory fallback.
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(PREFS_EVENT));
    }
  }, []);

  const value = useMemo(
    () => ({
      sidebarCollapsed,
      setSidebarCollapsed,
      toggleSidebarCollapsed,
      selectedModelId,
      setSelectedModelId,
    }),
    [
      sidebarCollapsed,
      setSidebarCollapsed,
      toggleSidebarCollapsed,
      selectedModelId,
      setSelectedModelId,
    ],
  );

  return (
    <WorkspacePreferencesContext.Provider value={value}>
      {children}
    </WorkspacePreferencesContext.Provider>
  );
}

export function useWorkspacePreferences(): WorkspacePreferencesContextValue {
  const ctx = useContext(WorkspacePreferencesContext);
  if (!ctx) {
    throw new Error(
      "useWorkspacePreferences must be used within a WorkspacePreferencesProvider",
    );
  }
  return ctx;
}
