"use client";

import * as React from "react";
import { usePathname, useRouter, useSelectedLayoutSegment } from "next/navigation";
import {
  Award,
  ClipboardCheck,
  FolderGit2,
  LayoutDashboard,
  ListChecks,
  Scale,
  Send,
  Users,
} from "lucide-react";
import { SchemaSetup } from "@/components/dashboard/schema-setup";
import {
  AppDashboardShell,
  type DashboardNavGroup,
} from "@/components/bjork-ui/blocks/app-dashboard-shell";
import { DASHBOARD_NAV_ITEMS, getNavItemsForRole, getRoleLabel } from "@/lib/dashboard/access";
import { createClient } from "@/lib/supabase/client";
import { toastSuccess } from "@/components/ui/toast";
import type { DashboardRouteKey, DashboardUser } from "@/lib/dashboard/types";

const NAV_ICONS: Record<DashboardRouteKey, DashboardNavGroup["items"][number]["icon"]> = {
  overview: LayoutDashboard,
  participants: Users,
  soumissions: FolderGit2,
  jury: Scale,
  evaluation: ClipboardCheck,
  criteres: ListChecks,
  "ma-soumission": Send,
  resultats: Award,
};

function normalizePathname(pathname: string) {
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.slice(0, -1);
  }
  return pathname;
}

function getCurrentNavKey(pathname: string, segment: string | null): DashboardRouteKey {
  if (segment) {
    const bySegment = DASHBOARD_NAV_ITEMS.find((item) => item.key === segment);
    if (bySegment) return bySegment.key;
  }

  const normalized = normalizePathname(pathname);
  const match = [...DASHBOARD_NAV_ITEMS]
    .sort((a, b) => b.href.length - a.href.length)
    .find((item) =>
      item.href === "/dashboard"
        ? normalized === "/dashboard"
        : normalized === item.href || normalized.startsWith(`${item.href}/`),
    );

  return match?.key ?? "overview";
}

export function DashboardShell({
  user,
  schemaReady,
  children,
}: {
  user: DashboardUser;
  schemaReady: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const segment = useSelectedLayoutSegment();
  const router = useRouter();
  const [signingOut, setSigningOut] = React.useState(false);

  const navItems = React.useMemo(
    () => getNavItemsForRole(user.effectiveRole),
    [user.effectiveRole],
  );
  const active = getCurrentNavKey(pathname, segment);

  const nav = React.useMemo<DashboardNavGroup[]>(
    () => [
      {
        items: navItems.map((item) => ({
          id: item.key,
          label: item.label,
          href: item.href,
          icon: NAV_ICONS[item.key],
        })),
      },
    ],
    [navItems],
  );

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } finally {
      toastSuccess("Tu es bien déconnecté.", "À bientôt");
      router.push("/auth?mode=connexion");
      router.refresh();
      setSigningOut(false);
    }
  }

  return (
    <div className="dashboard-app relative h-svh w-full min-w-0 overflow-hidden">
      <AppDashboardShell
        className="relative z-10 h-full"
        theme="dark"
        locale="fr-FR"
        searchPlaceholder="Rechercher…"
        workspace={{ name: "Christmas Dev Challenge", plan: getRoleLabel(user.effectiveRole) }}
        user={{ name: user.fullName, email: user.email }}
        nav={nav}
        active={active}
        onNavigate={(id) => {
          const item = navItems.find((entry) => entry.key === id);
          if (item) router.push(item.href);
        }}
        sidebarCard={null}
        headerActions={<></>}
        onSignOut={handleSignOut}
        signOutDisabled={signingOut}
      >
        {schemaReady ? (
          children
        ) : (
          <SchemaSetup />
        )}
      </AppDashboardShell>
    </div>
  );
}
