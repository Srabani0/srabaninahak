import { z } from "zod";

export const MAX_STATS = 6;

export const statSchema = z.object({
  label: z.string().trim().min(1, "Give it a label").max(60, "Keep labels under 60 characters"),
  value: z.coerce
    .number({ message: "Enter a number" })
    .min(0, "Use 0 or more")
    .max(999_999_999, "That number is too big")
    .refine((n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6, "Use at most 2 decimal places"),
  /** Shown instead of the number, e.g. "Winner". */
  text: z.string().trim().max(24, "Keep it under 24 characters"),
  prefix: z.string().trim().max(4, "Max 4 characters"),
  suffix: z.string().trim().max(6, "Max 6 characters"),
});

/** Shared by the admin form (client) and the save action (server). */
export const statsSchema = z.object({
  stats: z.array(statSchema).max(MAX_STATS, `Up to ${MAX_STATS} stats`),
});

export type StatsInput = z.input<typeof statsSchema>;
export type StatsValues = z.output<typeof statsSchema>;
