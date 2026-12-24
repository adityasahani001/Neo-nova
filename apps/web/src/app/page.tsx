import { BrandHeader } from "@/components/branding/brand-header";
import { FoundationOverview } from "@/components/branding/foundation-overview";
import { BackendStatusCard } from "@/components/status/backend-status-card";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col justify-between gap-10 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="space-y-8">
        <BrandHeader />
        <BackendStatusCard />
        <FoundationOverview />
      </div>

      <footer className="flex flex-col gap-2 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <span>NEO NOVA 2.0 — Development Foundation</span>
        <span>Theme: Espresso Dark (Warm Light Token Foundation Ready)</span>
      </footer>
    </main>
  );
}
