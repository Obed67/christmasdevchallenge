"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  ClipboardCheck,
  FolderGit2,
  LayoutDashboard,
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
  "ma-soumission": Send,
  resultats: Award,
};

function getCurrentNavKey(pathname: string): DashboardRouteKey {
  const match = DASHBOARD_NAV_ITEMS.find((item) =>
    item.href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(item.href),
  );
  return match?.key ?? "overview";
}

export function DashboardShell({
  user,
  schemaReady,
  submissionDeadline,
  children,
}: {
  user: DashboardUser;
  schemaReady: boolean;
  submissionDeadline: string | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = React.useState(false);

  const navItems = React.useMemo(
    () => getNavItemsForRole(user.effectiveRole),
    [user.effectiveRole],
  );
  const active = getCurrentNavKey(pathname);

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
    <div className="dashboard-app relative h-svh w-full overflow-hidden">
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
        sidebarCard={{
          title: "Édition 2026",
          value: "21–25 déc.",
          detail: submissionDeadline
            ? `Dépôt jusqu’au ${new Date(submissionDeadline).toLocaleString("fr-FR", {
                day: "numeric",
                month: "long",
                hour: "2-digit",
                minute: "2-digit",
              })}, résultats le 25.`
            : "Dépôt selon la date limite définie par l’admin, résultats le 25.",
          percent: 40,
        }}
        headerActions={<></>}
        onSignOut={handleSignOut}
        signOutDisabled={signingOut}
      >
        {schemaReady ? children : <SchemaSetup />}
      </AppDashboardShell>
    </div>
  );
}
