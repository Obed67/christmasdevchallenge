import type { Metadata } from "next";
import { CriteriaView } from "@/components/dashboard/criteria-view";
import { getDashboardContext } from "@/lib/dashboard/session";

export const metadata: Metadata = {
  title: "Critères",
};

export default async function CriteriaPage() {
  const { user, initialData } = await getDashboardContext();

  return <CriteriaView user={user} criteria={initialData.criteria} />;
}
