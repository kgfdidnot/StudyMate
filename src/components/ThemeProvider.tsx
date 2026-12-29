"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";

export type AccentName = "emerald" | "slate" | "blue" | "teal" | "violet";

export const ACCENT_STORAGE_KEY = "studymate-accent";

export const ACCENT_OPTIONS: {
  id: AccentName;
  label: string;
  swatch: string;
}[] = [
  { id: "emerald", label: "Emerald", swatch: "#0F9D63" },
  { id: "slate", label: "Slate", swatch: "#1F2937" },
  { id: "blue", label: "Blue", swatch: "#2563EB" },
  { id: "teal", label: "Teal", swatch: "#0E7490" },
  { id: "violet", label: "Violet", swatch: "#7C3AED" },
];

const VALID_ACCENTS = new Set<string>(ACCENT_OPTIONS.map((a) => a.id));

interface AccentContextValue {
  accent: AccentName;
  setAccent: (accent: AccentName) => void;
}

const AccentContext = createContext<AccentContextValue>({
  accent: "emerald",
  setAccent: () => {},
});

function AccentProvider({ children }: { children: React.ReactNode }) {
  const [accent, setAccentState] = useState<AccentName>("emerald");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(ACCENT_STORAGE_KEY);
      if (saved && VALID_ACCENTS.has(saved)) {
        setAccentState(saved as AccentName);
        document.documentElement.setAttribute("data-accent", saved);
        return;
      }
    } catch {
      // Ignore storage access errors
    }
    document.documentElement.setAttribute("data-accent", "emerald");
  }, []);

  function setAccent(next: AccentName) {
    setAccentState(next);
    document.documentElement.setAttribute("data-accent", next);
    try {
      window.localStorage.setItem(ACCENT_STORAGE_KEY, next);
    } catch {
      // Ignore storage access errors
    }
  }

  return (
    <AccentContext.Provider value={{ accent, setAccent }}>
      {children}
    </AccentContext.Provider>
  );
}

export function useAccent() {
  return useContext(AccentContext);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange={false}
    >
      <AccentProvider>{children}</AccentProvider>
    </NextThemesProvider>
  );
}
