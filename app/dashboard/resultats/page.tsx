import type { Metadata } from "next";
import { ResultsView } from "@/components/dashboard/results-view";
import { getRankedSubmissions } from "@/lib/dashboard/rank";
import { getDashboardContext } from "@/lib/dashboard/session";

export const metadata: Metadata = {
  title: "Résultats",
};

export default async function ResultsPage() {
  const { user, initialData } = await getDashboardContext();
  const ranked = getRankedSubmissions(
    initialData.submissions,
    initialData.criteria,
    initialData.evaluations,
  );

  return (
    <ResultsView
      user={user}
      resultsPublished={initialData.resultsPublished}
      ranked={ranked}
    />
  );
}
