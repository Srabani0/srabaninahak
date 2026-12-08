import { cn } from "@/lib/utils";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** "ink" = bold outline + offset shadow; "paper" = soft surface; "tape" = paper with a tape strip. */
  tone?: "ink" | "paper" | "tape";
  interactive?: boolean;
}

export function Card({ tone = "ink", interactive, className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        "relative rounded-3xl bg-surface",
        tone === "ink" && "border-2 border-fg shadow-ink",
        tone === "paper" && "border border-line",
        tone === "tape" && "tape border border-line shadow-[0_18px_40px_-24px_rgb(0_0_0/0.35)]",
        interactive &&
          "transition-[transform,box-shadow] duration-300 ease-out-expo hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-ink-lg",
        className,
      )}
      {...props}
    />
  );
}
