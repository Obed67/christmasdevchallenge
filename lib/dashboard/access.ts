import type { DashboardRouteKey, UserRole } from "@/lib/dashboard/types";

export interface DashboardNavItem {
  key: DashboardRouteKey;
  href: string;
  label: string;
  shortLabel: string;
  roles: UserRole[];
}

export const DASHBOARD_NAV_ITEMS: DashboardNavItem[] = [
  {
    key: "overview",
    href: "/dashboard",
    label: "Vue d'ensemble",
    shortLabel: "Aperçu",
    roles: ["admin", "jury", "participant"],
  },
  {
    key: "participants",
    href: "/dashboard/participants",
    label: "Participants",
    shortLabel: "Participants",
    roles: ["admin"],
  },
  {
    key: "soumissions",
    href: "/dashboard/soumissions",
    label: "Soumissions",
    shortLabel: "Soumissions",
    roles: ["admin"],
  },
  {
    key: "jury",
    href: "/dashboard/jury",
    label: "Jury",
    shortLabel: "Jury",
    roles: ["admin"],
  },
  {
    key: "evaluation",
    href: "/dashboard/evaluation",
    label: "Évaluation",
    shortLabel: "Évaluation",
    roles: ["admin", "jury"],
  },
  {
    key: "criteres",
    href: "/dashboard/criteres",
    label: "Critères",
    shortLabel: "Critères",
    roles: ["admin", "jury"],
  },
  {
    key: "ma-soumission",
    href: "/dashboard/ma-soumission",
    label: "Ma soumission",
    shortLabel: "Soumettre",
    roles: ["participant"],
  },
  {
    key: "resultats",
    href: "/dashboard/resultats",
    label: "Résultats",
    shortLabel: "Résultats",
    roles: ["admin", "jury", "participant"],
  },
];

export function getNavItemsForRole(role: UserRole): DashboardNavItem[] {
  return DASHBOARD_NAV_ITEMS.filter((item) => item.roles.includes(role));
}

export function canAccessRoute(role: UserRole, key: DashboardRouteKey): boolean {
  const item = DASHBOARD_NAV_ITEMS.find((entry) => entry.key === key);
  if (!item) return false;
  return item.roles.includes(role);
}

export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case "admin":
      return "Administrateur";
    case "jury":
      return "Jury";
    case "participant":
      return "Participant";
  }
}

export function isValidRole(value: unknown): value is UserRole {
  return value === "admin" || value === "jury" || value === "participant";
}
