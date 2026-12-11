import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/*
 * Dates are formatted by hand (not Intl/toLocaleDateString): Node's ICU and the browser's can
 * disagree (e.g. "Sep" vs "Sept" for en-IN), which breaks hydration (React error #418).
 * Everything is UTC so the server and every visitor's browser produce identical text.
 */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

function toUtcDate(value: string | Date): Date | null {
  const d = typeof value === "string" ? new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00Z` : value) : value;
  return Number.isNaN(d.getTime()) ? null : d;
}

/** "2025-06-01" → "Jun 2025" */
export function formatMonthYear(value: string | Date | null | undefined): string {
  if (!value) return "";
  const d = toUtcDate(value);
  return d ? `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}` : "";
}

/** "2025-06-01" → "1 Jun 2025" */
export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "";
  const d = toUtcDate(value);
  return d ? `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}` : "";
}

/** Lowercase, ASCII, dash-separated slug. */
export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 200);
}

/** wa.me deep link with URL-encoded prefilled text. Number must be digits incl. country code. */
export function whatsappLink(number: string, text?: string): string {
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
