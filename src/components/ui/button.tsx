import { cva, type VariantProps } from "class-variance-authority";
import { forwardRef } from "react";

import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap font-medium transition-[transform,background-color,color,border-color,box-shadow] duration-200 disabled:pointer-events-none disabled:opacity-55 active:translate-y-px [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        /* Ink offset-shadow, like a sticker on paper. */
        primary:
          "border-2 border-fg bg-accent text-on-accent shadow-[3px_3px_0_0_var(--fg)] hover:-translate-x-px hover:-translate-y-px hover:shadow-[5px_5px_0_0_var(--fg)] active:shadow-[1px_1px_0_0_var(--fg)]",
        ink: "border-2 border-fg bg-fg text-bg hover:bg-fg/90",
        outline: "border-2 border-fg bg-transparent text-fg hover:bg-fg hover:text-bg",
        ghost: "text-fg hover:bg-fg/[0.06]",
        danger:
          "border-2 border-fg bg-[#d93a1f] text-white shadow-[3px_3px_0_0_var(--fg)] hover:shadow-[5px_5px_0_0_var(--fg)]",
      },
      size: {
        sm: "h-9 rounded-lg px-3 text-sm",
        md: "h-11 rounded-xl px-5 text-sm",
        lg: "h-13 rounded-2xl px-7 text-base",
        icon: "size-10 rounded-full",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, loading, disabled, children, type = "button", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    >
      {loading && (
        <svg viewBox="0 0 24 24" className="animate-spin" aria-hidden>
          <path d="M21 12a9 9 0 1 1-6.2-8.56" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      )}
      {children}
    </button>
  );
});
