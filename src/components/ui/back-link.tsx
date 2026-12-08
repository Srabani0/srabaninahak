import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-muted hover:text-fg">
      <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" aria-hidden />
      {label}
    </Link>
  );
}
