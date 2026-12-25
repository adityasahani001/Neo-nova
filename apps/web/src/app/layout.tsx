import type { Metadata } from "next";
import type { ReactNode } from "react";

import { HealthProvider } from "@/context/health-context";
import { ThemeProvider } from "@/context/theme-context";
import { WorkspacePreferencesProvider } from "@/context/workspace-preferences-context";

import "./globals.css";

const THEME_INIT_SCRIPT =
  '(function(){try{var t=localStorage.getItem("neonova.theme");var r=document.documentElement;if(t==="light"){r.classList.remove("dark");r.classList.add("light");}else{r.classList.remove("light");r.classList.add("dark");}}catch(e){}})();';

export const metadata: Metadata = {
  title: "NEO NOVA 2.0 — Agentic AI & Knowledge Intelligence Platform",
  description: "Reason. Retrieve. Remember. Act. Modular AI workspace foundation.",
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
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script>{THEME_INIT_SCRIPT}</script>
      </head>
      <body className="min-h-dvh bg-background text-foreground antialiased">
        <ThemeProvider>
          <HealthProvider>
            <WorkspacePreferencesProvider>{children}</WorkspacePreferencesProvider>
          </HealthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
