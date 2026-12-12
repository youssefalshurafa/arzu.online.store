"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { assertAdmin } from "@/lib/auth-guard";

const idsSchema = z.array(z.string().min(1).max(64)).min(1).max(1000);

/** The customers were told their size is back (after messaging them on WhatsApp). */
export async function markRestockNotified(ids: string[]): Promise<void> {
  await assertAdmin();
  const parsed = idsSchema.safeParse(ids);
  if (!parsed.success) return;
  await db.restockRequest.updateMany({ where: { id: { in: parsed.data }, notifiedAt: null }, data: { notifiedAt: new Date() } });
  refresh();
}

/** Undo "notified": the request goes back to the waiting list. */
export async function reopenRestockRequest(id: string): Promise<void> {
  await assertAdmin();
  const parsed = idsSchema.safeParse([id]);
  if (!parsed.success) return;
  await db.restockRequest.updateMany({ where: { id }, data: { notifiedAt: null } });
  refresh();
}

export async function deleteRestockRequest(id: string): Promise<void> {
  await assertAdmin();
  const parsed = idsSchema.safeParse([id]);
  if (!parsed.success) return;
  await db.restockRequest.deleteMany({ where: { id } });
  refresh();
}
