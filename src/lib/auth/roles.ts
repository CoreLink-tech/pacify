import type { UserRole } from "@/database/schema";

export const ROLES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  ADMIN: "ADMIN",
  CONTENT_MANAGER: "CONTENT_MANAGER",
  STUDENT: "STUDENT",
} as const satisfies Record<UserRole, UserRole>;

/** Roles that can access the admin dashboard */
export const ADMIN_ROLES: UserRole[] = [
  "SUPER_ADMIN",
  "ADMIN",
  "CONTENT_MANAGER",
];

/** Roles that can manage academic structure and content */
export const CONTENT_ROLES: UserRole[] = [
  "SUPER_ADMIN",
  "ADMIN",
  "CONTENT_MANAGER",
];

/** Roles that can manage students, subscriptions and codes */
export const MANAGEMENT_ROLES: UserRole[] = ["SUPER_ADMIN", "ADMIN"];

/** Only the CEO / owner role can see the executive dashboard */
export function isSuperAdminRole(role: UserRole | null | undefined): boolean {
  return role === "SUPER_ADMIN";
}

export function isAdminRole(role: UserRole | null | undefined): boolean {
  return !!role && ADMIN_ROLES.includes(role);
}

export function isContentManager(role: UserRole | null | undefined): boolean {
  return !!role && CONTENT_ROLES.includes(role);
}

export function canManageStudents(role: UserRole | null | undefined): boolean {
  return !!role && MANAGEMENT_ROLES.includes(role);
}

export function canManageCodes(role: UserRole | null | undefined): boolean {
  return !!role && MANAGEMENT_ROLES.includes(role);
}
