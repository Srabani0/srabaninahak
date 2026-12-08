import { cn } from "@/lib/utils";

interface ChipProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: "default" | "accent" | "teal" | "ink";
}

/** Small mono label — tech stack, categories, statuses. */
export function Chip({ tone = "default", className, ...props }: ChipProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.12em]",
        tone === "default" && "border border-line bg-surface text-fg",
        tone === "accent" && "border border-fg bg-accent text-on-accent",
        tone === "teal" && "border border-teal/40 bg-teal/10 text-teal",
        tone === "ink" && "bg-fg text-bg",
        className,
      )}
      {...props}
    />
  );
}
