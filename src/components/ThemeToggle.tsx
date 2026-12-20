"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Sun, Moon } from "lucide-react";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === "dark";

  return (
    <div
      role="group"
      aria-label="Theme switcher"
      className="inline-flex items-center rounded-full border p-[3px]"
      style={{
        background: "var(--card)",
        borderColor: "var(--line)",
        backdropFilter: "blur(14px)",
      }}
    >
      <button
        type="button"
        onClick={() => setTheme("light")}
        aria-pressed={mounted ? !isDark : false}
        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
          mounted && !isDark
            ? "btn-primary"
            : "text-[var(--muted)] hover:text-[var(--text)]"
        }`}
      >
        <Sun className="h-3.5 w-3.5" />
        <span>Day</span>
      </button>
      <button
        type="button"
        onClick={() => setTheme("dark")}
        aria-pressed={mounted ? isDark : false}
        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
          isDark
            ? "btn-primary"
            : "text-[var(--muted)] hover:text-[var(--text)]"
        }`}
      >
        <Moon className="h-3.5 w-3.5" />
        <span>Night</span>
      </button>
    </div>
  );
}
