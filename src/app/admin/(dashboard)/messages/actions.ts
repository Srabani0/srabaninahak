"use server";

import { eq, inArray } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db/client";
import { messages, messageStatus } from "@/db/schema";
import type { ActionResult } from "@/lib/admin/actions";
import { requireAdmin } from "@/lib/auth/server";

const ids = z.array(z.uuid()).min(1).max(200);
const status = z.enum(messageStatus.enumValues);

export async function setMessageStatusAction(input: string[], next: string): Promise<ActionResult> {
  await requireAdmin();
  const parsedIds = ids.safeParse(input);
  const parsedStatus = status.safeParse(next);
  if (!parsedIds.success || !parsedStatus.success) return { ok: false, error: "Invalid request" };
  await db.update(messages).set({ status: parsedStatus.data }).where(inArray(messages.id, parsedIds.data));
  return { ok: true, data: undefined };
}

export async function deleteMessagesAction(input: string[]): Promise<ActionResult> {
  await requireAdmin();
  const parsed = ids.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid request" };
  await db.delete(messages).where(inArray(messages.id, parsed.data));
  const n = parsed.data.length;
  return { ok: true, data: undefined, message: `${n} message${n === 1 ? "" : "s"} deleted` };
}

/** Opening an unread message marks it read. */
export async function markReadAction(id: string): Promise<void> {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return;
  const [row] = await db.select({ status: messages.status }).from(messages).where(eq(messages.id, id)).limit(1);
  if (row?.status === "new") await db.update(messages).set({ status: "read" }).where(eq(messages.id, id));
}
