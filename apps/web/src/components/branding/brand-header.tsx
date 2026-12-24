import Image from "next/image";
import { Sparkles } from "lucide-react";

export function BrandHeader() {
  return (
    <header className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-4">
        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          <Image
            src="/images/neo-nova-logo.jpg"
            alt="NEO NOVA logo"
            width={64}
            height={64}
            priority
            className="h-full w-full object-cover"
          />
        </div>

        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              NEO NOVA 2.0
            </h1>
            <span className="inline-flex items-center rounded-md border border-border bg-secondary px-2.5 py-0.5 text-xs font-medium text-accent">
              Foundation
            </span>
          </div>
          <p className="text-sm text-muted-foreground sm:text-base">
            Agentic AI &amp; Knowledge Intelligence Platform
          </p>
        </div>
      </div>

      <div className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 text-xs font-medium tracking-wide text-primary shadow-sm">
        <Sparkles className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
        <span>Reason. Retrieve. Remember. Act.</span>
      </div>
    </header>
  );
}
