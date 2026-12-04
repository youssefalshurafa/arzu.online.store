import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { isAdminRole, isSuperAdmin, type AppRole } from "@/lib/roles";

export type SessionUser = { id: string; role: AppRole; name: string | null; email: string };

/**
 * Current signed-in user, or null. The role is read from the database on every
 * request (not from the login cookie), so promoting or removing an admin takes
 * effect immediately. Reads the request, so render callers inside <Suspense>.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  // Reading the session may refresh the login cookie (random values), which is only
  // allowed while rendering for a real request, not during prerendering/prefetching.
  await connection();
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;
  const user = await db.user.findUnique({ where: { id }, select: { id: true, role: true, name: true, email: true } });
  return user;
});

/** For admin pages: redirects to sign-in, or to the store for non-admins. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login?callbackUrl=/admin");
  if (!isAdminRole(user.role)) redirect("/");
  return user;
}

/** For pages only the store owner may open. */
export async function requireSuperAdmin(): Promise<SessionUser> {
  const user = await requireAdmin();
  if (!isSuperAdmin(user.role)) redirect("/admin");
  return user;
}

/** For admin Server Actions: throws instead of redirecting. */
export async function assertAdmin(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user || !isAdminRole(user.role)) throw new Error("Unauthorized");
  return user;
}

export async function assertSuperAdmin(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user || !isSuperAdmin(user.role)) throw new Error("Unauthorized");
  return user;
}
