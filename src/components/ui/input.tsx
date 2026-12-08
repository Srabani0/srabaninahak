import { forwardRef } from "react";

import { cn } from "@/lib/utils";

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return (
      <input
        ref={ref}
        className={cn(
          "h-12 w-full rounded-xl border-2 border-line bg-surface px-4 text-[15px] text-fg placeholder:text-muted/70",
          "transition-[border-color,box-shadow] outline-none hover:border-fg/40",
          "focus-visible:border-fg focus-visible:shadow-[3px_3px_0_0_var(--accent)] focus-visible:outline-none",
          "aria-[invalid=true]:border-[#d93a1f] aria-[invalid=true]:focus-visible:shadow-[3px_3px_0_0_#d93a1f]",
          "disabled:cursor-not-allowed disabled:opacity-60",
          className,
        )}
        {...props}
      />
    );
  },
);
