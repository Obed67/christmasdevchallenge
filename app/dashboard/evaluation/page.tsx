import { Suspense } from "react";
import { EvaluationView } from "@/components/dashboard/evaluation-view";
import { SiteLoader } from "@/components/ui/site-loader";
import { getDashboardContext } from "@/lib/dashboard/session";

export default async function EvaluationPage() {
  const { user, initialData } = await getDashboardContext();

  return (
    <Suspense
      fallback={
        <SiteLoader
          compact
          tone="dashboard"
          label="Ouverture de l’atelier…"
        />
      }
    >
      <EvaluationView
        user={user}
        submissions={initialData.submissions}
        criteria={initialData.criteria}
        evaluations={initialData.evaluations}
      />
    </Suspense>
  );
}
