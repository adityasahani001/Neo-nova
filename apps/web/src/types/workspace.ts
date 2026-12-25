export type ThemeMode = "dark" | "light";

export type NovaModuleId =
  | "chat"
  | "knowledge"
  | "research"
  | "agents"
  | "memory"
  | "connect"
  | "playground"
  | "analytics";

export interface NovaModuleItem {
  id: NovaModuleId;
  name: string;
  shortLabel: string;
  summary: string;
  status: "active" | "planned";
  phase: string;
  href?: string;
}
