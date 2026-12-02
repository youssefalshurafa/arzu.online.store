// Client-safe role helpers.

export type AppRole = "CUSTOMER" | "ADMIN" | "SUPER_ADMIN";

/** Can use the admin dashboard. */
export function isAdminRole(role: string | null | undefined): boolean {
  return role === "ADMIN" || role === "SUPER_ADMIN";
}

/** Can also invite and remove admins. */
export function isSuperAdmin(role: string | null | undefined): boolean {
  return role === "SUPER_ADMIN";
}

export const ROLE_LABELS: Record<AppRole, string> = {
  CUSTOMER: "Customer",
  ADMIN: "Admin",
  SUPER_ADMIN: "Super admin",
};
