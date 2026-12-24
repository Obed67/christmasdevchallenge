import type { Metadata } from "next";
import { SubmissionsView } from "@/components/dashboard/submissions-view";
import { getDashboardContext } from "@/lib/dashboard/session";

export const metadata: Metadata = {
  title: "Soumissions",
};

export default async function SubmissionsPage() {
  const { user, initialData } = await getDashboardContext();

  return (
    <SubmissionsView
      user={user}
      submissions={initialData.submissions}
      juryMembers={initialData.juryMembers}
      criteria={initialData.criteria}
      evaluations={initialData.evaluations}
      submissionDeadline={initialData.submissionDeadline}
    />
  );
}
