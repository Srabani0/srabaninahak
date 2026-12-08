"use client";

import { Printer } from "lucide-react";

import { buttonVariants } from "./button";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className={buttonVariants({ variant: "outline" })}>
      <Printer aria-hidden /> Print
    </button>
  );
}
