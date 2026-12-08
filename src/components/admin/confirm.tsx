"use client";

import { AlertTriangle } from "lucide-react";
import { createContext, useCallback, useContext, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

interface ConfirmOptions {
  title: string;
  body?: React.ReactNode;
  confirmLabel?: string;
  danger?: boolean;
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

/** `const confirm = useConfirm(); if (await confirm({ title: "Delete?" })) …` */
export function useConfirm(): ConfirmFn {
  const fn = useContext(ConfirmContext);
  if (!fn) throw new Error("useConfirm must be used inside <ConfirmProvider>");
  return fn;
}

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((value: boolean) => void) | null>(null);

  const confirm = useCallback<ConfirmFn>((opts) => {
    resolver.current?.(false);
    setOptions(opts);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const settle = (value: boolean) => {
    resolver.current?.(value);
    resolver.current = null;
    setOptions(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Modal open={options !== null} onClose={() => settle(false)} label={options?.title ?? "Confirm"} tone="paper" className="items-center justify-center p-4">
        {options && (
          <div role="document" className="w-full max-w-md rounded-3xl border-2 border-fg bg-surface p-7 shadow-[6px_6px_0_0_var(--fg)]">
            <div className="flex items-start gap-4">
              {options.danger && (
                <span className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-fg bg-[#ffe1da] text-[#b3301a]">
                  <AlertTriangle className="size-5" aria-hidden />
                </span>
              )}
              <div>
                <h2 className="text-xl font-bold">{options.title}</h2>
                {options.body && <div className="mt-2 text-sm text-muted">{options.body}</div>}
              </div>
            </div>
            <div className="mt-7 flex justify-end gap-3">
              {/* Destructive dialogs focus Cancel so a stray Enter can't delete anything. */}
              <Button data-autofocus={options.danger ? true : undefined} variant="ghost" onClick={() => settle(false)}>
                Cancel
              </Button>
              <Button data-autofocus={options.danger ? undefined : true} variant={options.danger ? "danger" : "primary"} onClick={() => settle(true)}>
                {options.confirmLabel ?? "Confirm"}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </ConfirmContext.Provider>
  );
}
