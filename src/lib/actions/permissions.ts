export const ADMIN_ROLES = ["AGENT", "SUPERVISOR", "ADMIN"] as const;
export type AdminRoleName = (typeof ADMIN_ROLES)[number];

export const PERMISSIONS = [
  "office.read",
  "booking.cancel",
  "booking.amend",
  "booking.create",
  "audit.read",
  "voucher.write",
  "loyalty.write",
  "supply.write",
  "match.write",
  "users.manage",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const GRANTS: Record<AdminRoleName, readonly Permission[]> = {
  AGENT: ["office.read"],
  SUPERVISOR: ["office.read", "booking.cancel", "booking.amend", "booking.create", "audit.read"],
  ADMIN: [
    "office.read",
    "booking.cancel",
    "booking.amend",
    "booking.create",
    "audit.read",
    "voucher.write",
    "loyalty.write",
    "supply.write",
    "match.write",
    "users.manage",
  ],
};

export function hasPermission(role: AdminRoleName, permission: Permission) {
  return GRANTS[role].includes(permission);
}
