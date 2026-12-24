import { Suspense } from "react";
import type { Metadata } from "next";
import { getDashboardContext } from "@/lib/dashboard/session";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { SiteLoader } from "@/components/ui/site-loader";

export const metadata: Metadata = {
  title: {
    default: "Tableau de bord · Christmas Dev Challenge",
    template: "%s · Christmas Dev Challenge",
  },
  description:
    "Espace multi-rôles du Christmas Dev Challenge 2026 pour les administrateurs, le jury et les participants.",
};

async function DashboardDataBoundary({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, initialData } = await getDashboardContext();
  return (
    <DashboardShell
      user={user}
      schemaReady={initialData.schemaReady}
    >
      {children}
    </DashboardShell>
  );
}

function DashboardLoadingFallback() {
  return <SiteLoader tone="dashboard" label="Ouverture de ton espace…" />;
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<DashboardLoadingFallback />}>
      <DashboardDataBoundary>{children}</DashboardDataBoundary>
    </Suspense>
  );
}
