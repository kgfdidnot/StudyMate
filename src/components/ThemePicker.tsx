"use client";

import { useEffect, useState } from "react";
import { ACCENT_OPTIONS, type AccentName, useAccent } from "@/components/ThemeProvider";

interface ThemePickerProps {
  /** Compact mode hides the "Theme" label (used in top bar popover or tight rows). */
  compact?: boolean;
}

export function ThemePicker({ compact = false }: ThemePickerProps) {
  const { accent, setAccent } = useAccent();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const currentAccent: AccentName = mounted ? accent : "emerald";

  function handleKeyDown(e: React.KeyboardEvent, index: number) {
    let nextIndex = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      nextIndex = (index + 1) % ACCENT_OPTIONS.length;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      nextIndex = (index - 1 + ACCENT_OPTIONS.length) % ACCENT_OPTIONS.length;
    }
    if (nextIndex >= 0) {
      e.preventDefault();
      setAccent(ACCENT_OPTIONS[nextIndex].id);
      const container = e.currentTarget.parentElement;
      const buttons = container?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
      buttons?.[nextIndex]?.focus();
    }
  }

  return (
    <div
      className={
        compact
          ? "inline-flex items-center"
          : "flex items-center justify-between gap-4"
      }
    >
      {!compact && (
        <span className="text-sm font-medium text-[var(--muted)]">Theme</span>
      )}

      <div
        role="radiogroup"
        aria-label="Theme"
        className="inline-flex items-center gap-0.5 rounded-full border border-[var(--border)] bg-[var(--surface-2)] p-1"
      >
        {ACCENT_OPTIONS.map((option, index) => {
          const selected = currentAccent === option.id;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`${option.label} theme`}
              title={`${option.label} theme`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setAccent(option.id)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className="group relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] sm:h-8 sm:w-8"
            >
              <span
                className="flex h-6 w-6 items-center justify-center rounded-full transition-transform duration-200 group-hover:scale-110"
                style={{
                  backgroundColor: option.swatch,
                  boxShadow: selected
                    ? `0 0 0 2px var(--surface-2), 0 0 0 4px ${option.swatch}`
                    : "none",
                }}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
