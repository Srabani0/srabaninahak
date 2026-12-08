"use client";

import { Eye, EyeOff } from "lucide-react";
import { forwardRef, useState } from "react";

import { cn } from "@/lib/utils";
import { Input } from "./input";

/** Password field with a show/hide toggle and a Caps Lock hint. */
export const PasswordInput = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  function PasswordInput({ className, onKeyUp, ...props }, ref) {
    const [visible, setVisible] = useState(false);
    const [capsLock, setCapsLock] = useState(false);
    return (
      <div>
        <div className="relative">
          <Input
            ref={ref}
            type={visible ? "text" : "password"}
            className={cn("pr-12", className)}
            onKeyUp={(e) => {
              setCapsLock(e.getModifierState("CapsLock"));
              onKeyUp?.(e);
            }}
            {...props}
          />
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "Hide password" : "Show password"}
            aria-pressed={visible}
            className="absolute right-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-muted transition-colors hover:bg-fg/[0.06] hover:text-fg"
          >
            {visible ? <EyeOff className="size-[18px]" aria-hidden /> : <Eye className="size-[18px]" aria-hidden />}
          </button>
        </div>
        {capsLock && (
          <p className="mt-1.5 font-hand text-lg leading-none text-accent-ink" role="status">
            psst — caps lock is on
          </p>
        )}
      </div>
    );
  },
);
