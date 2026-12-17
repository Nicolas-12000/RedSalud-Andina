import type { UserRole } from "@/lib/types";

export const USER_ROLES: readonly UserRole[] = [
  "patient",
  "rural-doctor",
  "specialist",
  "auditor",
  "network-manager",
] as const;

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === "string" && USER_ROLES.includes(value as UserRole);
}

export type PortalRoute =
  | "/dashboard"
  | "/agenda"
  | "/interconsultas"
  | "/episodios"
  | "/recetas"
  | "/sincronizacion"
  | "/auditoria"
  | "/analitica";

export const routeRoles: Record<PortalRoute, readonly UserRole[] | undefined> = {
  "/dashboard": undefined,
  "/agenda": undefined,
  "/interconsultas": ["patient", "rural-doctor", "specialist", "network-manager"],
  "/episodios": ["patient", "rural-doctor", "specialist"],
  "/recetas": ["patient", "rural-doctor", "specialist"],
  "/sincronizacion": ["rural-doctor", "specialist"],
  "/auditoria": ["auditor"],
  "/analitica": ["network-manager"],
};

export function canAccessRoute(groups: readonly UserRole[], route: PortalRoute): boolean {
  const allowed = routeRoles[route];
  return !allowed || allowed.some((role) => groups.includes(role));
}
