import type { PreviewConversation, SuggestedPrompt } from "@/types/chat";

export const SUGGESTED_PROMPTS: readonly SuggestedPrompt[] = [
  {
    id: "write",
    title: "Write",
    category: "Write",
    prompt:
      "Help me draft a clear, concise project update summarizing key milestones, blockers, and next steps.",
    futurePhaseNote: "Writing & creativity",
  },
  {
    id: "research",
    title: "Research",
    category: "Research",
    prompt:
      "Compare the strengths and trade-offs of hybrid semantic-plus-keyword search for technical knowledge bases.",
    futurePhaseNote: "Research & analysis",
  },
  {
    id: "code",
    title: "Code",
    category: "Code",
    prompt:
      "Review this TypeScript function for edge cases, error handling, and cleaner readability.",
    futurePhaseNote: "Coding & debugging",
  },
  {
    id: "learn",
    title: "Learn",
    category: "Learn",
    prompt:
      "Explain how Server-Sent Events (SSE) stream responses step by step using a practical example.",
    futurePhaseNote: "Learning & explanations",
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
          "> **Preview Fixture:** Static read-only example demonstrating structured Markdown formatting.",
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
    title: "Hybrid RAG Architecture Notes",
    summary: "Static preview of PostgreSQL pgvector + tsvector retrieval concepts.",
    group: "Architecture & Security",
    updatedAt: "2026-12-25T16:40:00Z",
    isPreview: true,
    messages: [
      {
        id: "rag-m1",
        role: "user",
        content:
          "Show an example SQL schema pattern for per-user isolated hybrid retrieval.",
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
          "### User-Isolated Retrieval Design",
          "",
          "Every indexed document chunk remains scoped to `user_id` before scoring:",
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
          "Reference specification: [NEO NOVA Repository](https://github.com/adityasahani001/Neo-nova).",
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
          "- [ ] Live streaming responses (pending model provider integration)",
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
