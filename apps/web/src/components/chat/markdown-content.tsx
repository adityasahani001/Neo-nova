import { isValidElement, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import remarkGfm from "remark-gfm";

import { CodeBlock } from "@/components/chat/code-block";

interface MarkdownContentProps {
  content: string;
}

const SANITIZE_SCHEMA = {
  ...defaultSchema,
  tagNames: (defaultSchema.tagNames ?? []).filter((tag) => tag !== "img"),
  protocols: {
    ...defaultSchema.protocols,
    href: ["http", "https", "mailto"],
  },
};

const CONTROL_CHAR_PATTERN = /[\u0000-\u001f\u007f]/;

function sanitizeUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed || CONTROL_CHAR_PATTERN.test(trimmed)) {
    return "";
  }

  // Reject protocol-relative URLs (//host) and backslash bypasses (\, /\, \/ or %5c prefix).
  if (
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    /^\/(%5c|%2f)/i.test(trimmed)
  ) {
    return "";
  }

  if (trimmed.startsWith("#")) {
    return trimmed;
  }

  if (trimmed.startsWith("/")) {
    try {
      const resolved = new URL(trimmed, "https://neonova.invalid");
      if (resolved.origin !== "https://neonova.invalid") {
        return "";
      }
      return `${resolved.pathname}${resolved.search}${resolved.hash}`;
    } catch {
      return "";
    }
  }

  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === "http:" ||
      parsed.protocol === "https:" ||
      parsed.protocol === "mailto:"
    ) {
      return parsed.toString();
    }
    return "";
  } catch {
    return "";
  }
}

function extractPlainText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractPlainText).join("");
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractPlainText(node.props.children);
  }
  return "";
}

function extractLanguageFromCodeChild(node: ReactNode): string | undefined {
  const target = Array.isArray(node) ? node[0] : node;
  if (isValidElement<{ className?: string }>(target)) {
    const className = target.props.className ?? "";
    const match = /language-([a-zA-Z0-9_+-]+)/.exec(className);
    return match?.[1];
  }
  return undefined;
}

const MARKDOWN_COMPONENTS: Components = {
  img: () => null,
  a: ({ href, children, ...props }) => {
    const safeHref = typeof href === "string" ? sanitizeUrl(href) : "";
    if (!safeHref) {
      return <span className="text-muted-foreground underline">{children}</span>;
    }
    const isExternal =
      safeHref.startsWith("http://") || safeHref.startsWith("https://");
    return (
      <a
        {...props}
        href={safeHref}
        target={isExternal ? "_blank" : undefined}
        rel={isExternal ? "noopener noreferrer" : undefined}
        className="font-medium text-link underline decoration-border hover:text-link-hover"
      >
        {children}
      </a>
    );
  },
  pre: ({ children }) => {
    const language = extractLanguageFromCodeChild(children);
    const code = extractPlainText(children).replace(/\n$/, "");
    return <CodeBlock code={code} language={language} />;
  },
  code: ({ className, children, ...props }) => {
    return (
      <code
        className={
          className ??
          "rounded-md border border-border/70 bg-muted px-1.5 py-0.5 font-mono text-[0.82em] text-code-inline"
        }
        {...props}
      >
        {children}
      </code>
    );
  },
  table: ({ children, ...props }) => (
    <div className="nova-scroll my-3 w-full overflow-x-auto rounded-xl border border-border bg-surface-subtle">
      <table {...props}>{children}</table>
    </div>
  ),
};

export function MarkdownContent({ content }: MarkdownContentProps) {
  return (
    <div className="nova-prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[[rehypeSanitize, SANITIZE_SCHEMA]]}
        urlTransform={sanitizeUrl}
        components={MARKDOWN_COMPONENTS}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
