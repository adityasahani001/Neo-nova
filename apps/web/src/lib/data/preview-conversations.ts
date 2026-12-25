import type { PreviewConversation, SuggestedPrompt } from "@/types/chat";

export const SUGGESTED_PROMPTS: readonly SuggestedPrompt[] = [
  {
    id: "architecture-review",
    title: "Modular Monolith Design",
    category: "Architecture",
    prompt:
      "Explain how NEO NOVA 2.0 separates Next.js same-origin proxies from the FastAPI modular monolith and future Phase 3 SSE streams.",
    futurePhaseNote: "Populates composer draft · Live AI runs in Phase 3",
  },
  {
    id: "rag-hybrid-retrieval",
    title: "Hybrid RAG & Citations",
    category: "Knowledge",
    prompt:
      "Outline how pgvector semantic search combines with PostgreSQL tsvector full-text ranking using Reciprocal Rank Fusion.",
    futurePhaseNote: "Populates composer draft · NOVA Knowledge in Phase 4",
  },
  {
    id: "security-sanitization",
    title: "Markdown & Cookie Security",
    category: "Security",
    prompt:
      "Summarize the XSS mitigations in react-markdown with rehype-sanitize and how HttpOnly cookies pair with X-CSRF-Token checks.",
    futurePhaseNote: "Populates composer draft · Security Preview",
  },
  {
    id: "agentic-bounds",
    title: "Bounded Agent Workflows",
    category: "Agents",
    prompt:
      "Draft step-limit and tool-allowlist guardrails for a LangGraph research assistant executing web queries.",
    futurePhaseNote: "Populates composer draft · NOVA Agents in Phase 5",
  },
] as const;

export const PREVIEW_CONVERSATIONS: readonly PreviewConversation[] = [
  {
    id: "architecture-blueprint",
    title: "Modular Monolith & Health Proxy",
    summary: "Static preview demonstrating GFM tables, TypeScript, and Python snippets.",
    group: "Recent Previews",
    updatedAt: "2026-12-26T09:15:00Z",
    isPreview: true,
    messages: [
      {
        id: "arch-m1",
        role: "user",
        content:
          "How does the Next.js frontend verify FastAPI liveness without exposing internal service ports or credentials?",
        createdAt: "2026-12-26T09:14:00Z",
        isPreview: true,
      },
      {
        id: "arch-m2",
        role: "assistant",
        modelLabel: "Preview Fixture",
        createdAt: "2026-12-26T09:15:00Z",
        isPreview: true,
        content: [
          "### Same-Origin Health Proxy Flow",
          "",
          "> **Preview Data Notice:** This thread is a static Phase 2.4 formatting preview, not output from a live LLM.",
          "",
          "The browser never connects directly to FastAPI port `8000` for foundation diagnostics. Instead, requests cross a strict server boundary:",
          "",
          "1. The browser calls `GET /api/health` on Next.js (`apps/web/src/app/api/health/route.ts`).",
          "2. The Route Handler reads server-only `BACKEND_API_BASE_URL` and enforces a **4-second** upstream `AbortSignal.timeout`.",
          "3. FastAPI responds at `GET /api/v1/health` without requiring database dependencies.",
          "",
          "| Layer | Responsibility | Timeout |",
          "| :--- | :--- | :--- |",
          "| Browser Client | Fetch `/api/health` with `AbortController` | `8,000 ms` |",
          "| Next.js Proxy | Validate payload & hide upstream URL | `4,000 ms` |",
          "| FastAPI Liveness | Return `{ status, service, version }` | Immediate |",
          "",
          "```typescript",
          "export interface BackendHealthPayload {",
          "  status: string;",
          "  service: string;",
          "  version: string;",
          "}",
          "```",
        ].join("\n"),
      },
    ],
  },
  {
    id: "hybrid-rag-roadmap",
    title: "Phase 4 Hybrid RAG Blueprint",
    summary: "Static preview of PostgreSQL pgvector + tsvector architecture notes.",
    group: "Architecture & Security",
    updatedAt: "2026-12-25T16:40:00Z",
    isPreview: true,
    messages: [
      {
        id: "rag-m1",
        role: "user",
        content:
          "Show an example SQL schema pattern for per-user isolated hybrid retrieval planned for Phase 4.",
        createdAt: "2026-12-25T16:39:00Z",
        isPreview: true,
      },
      {
        id: "rag-m2",
        role: "assistant",
        modelLabel: "Preview Fixture",
        createdAt: "2026-12-25T16:40:00Z",
        isPreview: true,
        content: [
          "### User-Isolated Retrieval Design (Phase 4 Plan)",
          "",
          "When **NOVA Knowledge** is implemented in Phase 4, every document chunk will remain scoped to `user_id` before scoring:",
          "",
          "- **Vector lane:** `pgvector` cosine similarity on normalized embeddings",
          "- **Lexical lane:** PostgreSQL `tsvector` + `plainto_tsquery` GIN index",
          "- **Fusion:** Reciprocal Rank Fusion (`RRF`) combined with citation source IDs",
          "",
          "```sql",
          "SELECT id, document_id, content",
          "FROM document_chunks",
          "WHERE user_id = :current_user_id",
          "ORDER BY embedding <=> :query_vector",
          "LIMIT 20;",
          "```",
          "",
          "Reference specification: [NEO NOVA Architecture Docs](https://github.com/adityasahani001/Neo-nova).",
        ].join("\n"),
      },
    ],
  },
  {
    id: "markdown-safety-check",
    title: "Safe Markdown & Sanitization Fixture",
    summary: "Static preview verifying code blocks, task lists, and HTML stripping.",
    group: "Architecture & Security",
    updatedAt: "2026-12-24T14:20:00Z",
    isPreview: true,
    messages: [
      {
        id: "sec-m1",
        role: "user",
        content:
          "Demonstrate task lists, untagged code blocks, and safe sanitization rules in the UI.",
        createdAt: "2026-12-24T14:19:00Z",
        isPreview: true,
      },
      {
        id: "sec-m2",
        role: "assistant",
        modelLabel: "Preview Fixture",
        createdAt: "2026-12-24T14:20:00Z",
        isPreview: true,
        content: [
          "### Security Checklist for Rendered Messages",
          "",
          "- [x] `rehype-sanitize` removes raw HTML tags and event handlers",
          "- [x] Markdown `<img>` nodes are blocked to prevent silent external network pings",
          "- [x] Only `http:`, `https:`, and `mailto:` links are permitted",
          "- [ ] Live SSE token streaming (scheduled for Phase 3)",
          "",
          "Example untagged plain-text block (must stay inert and scroll horizontally when wide):",
          "",
          "```",
          "GET /api/v1/ready -> 200 OK | checks: { configuration: ok, lifecycle: ok } | X-Request-ID: 7f3c9b2e1a444d5c9a1234567890abcd",
          "```",
          "",
          "Example sanitized Python diagnostic helper:",
          "",
          "```python",
          "def sanitize_field(key: str, value: str) -> str:",
          '    sensitive = {"authorization", "cookie", "password", "token"}',
          '    return "[REDACTED]" if key.lower() in sensitive else value',
          "```",
        ].join("\n"),
      },
    ],
  },
] as const;

export function findPreviewConversation(id: string): PreviewConversation | undefined {
  return PREVIEW_CONVERSATIONS.find((thread) => thread.id === id);
}
