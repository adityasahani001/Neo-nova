import { SettingsView, type SettingsTabId } from "@/components/settings/settings-view";

interface SettingsPageProps {
  searchParams: Promise<{ tab?: string }>;
}

export default async function SettingsPage({ searchParams }: SettingsPageProps) {
  const { tab } = await searchParams;
  const initialTab: SettingsTabId = tab === "diagnostics" ? "diagnostics" : "general";

  return <SettingsView key={initialTab} initialTab={initialTab} />;
}
