"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

import { cn } from "@/lib/utils";

const subscribe = () => () => {};

/** Paper ↔ Blueprint theme switch. Renders a neutral placeholder until mounted to avoid hydration mismatch. */
export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const isDark = mounted && resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Switch to paper (light) theme" : "Switch to blueprint (dark) theme"}
      className={cn(
        "relative grid size-10 place-items-center rounded-full border border-line text-fg transition-colors hover:border-fg",
        className,
      )}
    >
      {mounted ? (
        isDark ? <Sun className="size-[18px]" aria-hidden /> : <Moon className="size-[18px]" aria-hidden />
      ) : (
        <span className="size-[18px]" aria-hidden />
      )}
    </button>
  );
}
