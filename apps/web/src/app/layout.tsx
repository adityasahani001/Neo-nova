import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";

export const metadata: Metadata = {
  title: "NEO NOVA 2.0 — Agentic AI & Knowledge Intelligence Platform",
  description: "Reason. Retrieve. Remember. Act. Phase 2.2 workspace foundation.",
  icons: {
    icon: "/images/neo-nova-logo.jpg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-background text-foreground antialiased">
        {children}
      </body>
    </html>
  );
}
