"use client";

interface TopProgressBarProps {
  active: boolean;
}

/**
 * Thin 2.5px navigation progress bar pinned to the top edge.
 * Gives instant visual feedback (<100ms) when switching tabs with zero layout shift.
 */
export function TopProgressBar({ active }: TopProgressBarProps) {
  if (!active) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2.5px] overflow-hidden bg-transparent"
    >
      <div
        className="h-full w-2/3 animate-pulse rounded-r-full"
        style={{ backgroundColor: "var(--primary)" }}
      />
    </div>
  );
}
