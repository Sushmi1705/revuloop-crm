import type { SessionUser } from "./auth";

export type RoleName = SessionUser["role"];

export type PermissionKey =
  | "view_platform_admin"
  | "view_business_dashboard"
  | "compare_branches"
  | "manage_customers"
  | "manage_visits"
  | "manage_pos"
  | "approve_ai_reply"
  | "manage_complaints"
  | "manage_followups"
  | "send_whatsapp"
  | "send_campaigns"
  | "manage_google_reviews"
  | "manage_social"
  | "view_staff_performance"
  | "manage_services"
  | "manage_settings"
  | "manage_extensions";

export const DEFAULT_ROLE_PERMISSIONS: Record<
  RoleName,
  Record<PermissionKey, boolean>
> = {
  IGHNA_ADMIN: {
    view_platform_admin: true,
    view_business_dashboard: true,
    compare_branches: true,
    manage_customers: true,
    manage_visits: true,
    manage_pos: true,
    approve_ai_reply: true,
    manage_complaints: true,
    manage_followups: true,
    send_whatsapp: true,
    send_campaigns: true,
    manage_google_reviews: true,
    manage_social: true,
    view_staff_performance: true,
    manage_services: true,
    manage_settings: true,
    manage_extensions: true,
  },
  OWNER_GM: {
    view_platform_admin: false,
    view_business_dashboard: true,
    compare_branches: true,
    manage_customers: true,
    manage_visits: true,
    manage_pos: true,
    approve_ai_reply: true,
    manage_complaints: true,
    manage_followups: true,
    send_whatsapp: true,
    send_campaigns: true,
    manage_google_reviews: true,
    manage_social: true,
    view_staff_performance: true,
    manage_services: true,
    manage_settings: true,
    manage_extensions: true,
  },
  BRANCH_MANAGER: {
    view_platform_admin: false,
    view_business_dashboard: true,
    compare_branches: false,
    manage_customers: true,
    manage_visits: true,
    manage_pos: true,
    approve_ai_reply: true,
    manage_complaints: true,
    manage_followups: true,
    send_whatsapp: true,
    send_campaigns: false,
    manage_google_reviews: true,
    manage_social: true,
    view_staff_performance: true,
    manage_services: true,
    manage_settings: false,
    manage_extensions: true,
  },
  STAFF: {
    view_platform_admin: false,
    view_business_dashboard: false,
    compare_branches: false,
    manage_customers: true,
    manage_visits: true,
    manage_pos: false,
    approve_ai_reply: false,
    manage_complaints: false,
    manage_followups: true,
    send_whatsapp: false,
    send_campaigns: false,
    manage_google_reviews: false,
    manage_social: false,
    view_staff_performance: false,
    manage_services: false,
    manage_settings: false,
    manage_extensions: true,
  },
};

export function hasPermission(user: SessionUser, perm: PermissionKey): boolean {
  if (typeof user.permissions?.[perm] === "boolean") {
    return user.permissions[perm];
  }
  return DEFAULT_ROLE_PERMISSIONS[user.role]?.[perm] ?? false;
}

/**
 * Returns Prisma-compatible scope filter to enforce Workspace (Business) and Branch boundaries.
 */
export function getScopeWhere(
  user: SessionUser,
  requestedBusinessId?: string | null,
  requestedBranchId?: string | null
): { businessId?: string; branchId?: string | { in: string[] } } {
  if (user.role === "IGHNA_ADMIN") {
    const filter: { businessId?: string; branchId?: string } = {};
    if (requestedBusinessId) filter.businessId = requestedBusinessId;
    if (requestedBranchId) filter.branchId = requestedBranchId;
    return filter;
  }

  const filter: { businessId?: string; branchId?: string | { in: string[] } } =
    {};
  if (user.businessId) {
    filter.businessId = user.businessId;
  }

  if (user.role === "BRANCH_MANAGER" || user.role === "STAFF") {
    const allowed = user.assignedBranchIds;
    if (requestedBranchId && allowed.includes(requestedBranchId)) {
      filter.branchId = requestedBranchId;
    } else if (allowed.length > 0) {
      filter.branchId = { in: allowed };
    }
  } else if (requestedBranchId) {
    filter.branchId = requestedBranchId;
  }

  return filter;
}

