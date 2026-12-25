import { ArrowUpRight, Sparkles } from "lucide-react";

import { BrandMark } from "@/components/branding/brand-mark";
import { Badge } from "@/components/ui/badge";
import { SUGGESTED_PROMPTS } from "@/lib/data/preview-conversations";

interface WelcomeScreenProps {
  onSelectPrompt: (prompt: string) => void;
}

export function WelcomeScreen({ onSelectPrompt }: WelcomeScreenProps) {
  return (
    <div className="nova-scroll flex min-h-0 flex-1 overflow-y-auto px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto my-auto flex w-full max-w-3xl flex-col gap-8">
        <section aria-labelledby="welcome-heading" className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <BrandMark showTagline />
            <Badge variant="accent">Phase 2.4 Workspace</Badge>
          </div>

          <div className="space-y-2">
            <h2
              id="welcome-heading"
              className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
            >
              Reason. Retrieve. Remember. Act.
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Welcome to the NEO NOVA 2.0 workspace foundation. Browse static{" "}
              <strong className="font-medium text-foreground">Preview Data</strong> threads in
              the sidebar to verify safe Markdown rendering, inspect backend connectivity, or
              populate a draft prompt below.
            </p>
          </div>

          <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2 text-xs text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-warm-accent" aria-hidden="true" />
            <span>
              Database integration (Phase 2.5), authentication (Phase 2.6), and
              Conversational AI / Multi-LLM routing (Phase 3) arrive in upcoming milestones.
            </span>
          </div>
        </section>

        <section aria-labelledby="suggested-prompts-heading" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3
              id="suggested-prompts-heading"
              className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
            >
              Suggested Draft Prompts
            </h3>
            <span className="text-[11px] text-muted-foreground">
              Populates composer without sending
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {SUGGESTED_PROMPTS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectPrompt(item.prompt)}
                className="group flex min-w-0 flex-col justify-between rounded-2xl border border-border bg-card p-4 text-left shadow-xs transition-colors hover:border-primary-border hover:bg-surface-hover"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="default" className="text-[10px]">
                      {item.category}
                    </Badge>
                    <ArrowUpRight
                      className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="text-sm font-semibold text-card-foreground">{item.title}</p>
                  <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    {item.prompt}
                  </p>
                </div>

                <p className="mt-3 border-t border-border/70 pt-2 text-[11px] text-muted-foreground">
                  {item.futurePhaseNote}
                </p>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
