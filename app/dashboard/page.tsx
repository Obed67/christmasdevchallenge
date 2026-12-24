import type { Metadata } from "next";
import { OverviewView } from "@/components/dashboard/overview-view";
import { getDashboardContext } from "@/lib/dashboard/session";

export const metadata: Metadata = {
  title: { absolute: "Vue d'ensemble · Christmas Dev Challenge" },
};

export default async function DashboardPage() {
  const { user, initialData } = await getDashboardContext();
  const mySubmission =
    initialData.submissions.find((submission) => submission.participantId === user.id) ?? null;

  return (
    <OverviewView
      user={user}
      participants={initialData.participants}
      submissions={initialData.submissions}
      juryMembers={initialData.juryMembers}
      evaluations={initialData.evaluations}
      resultsPublished={initialData.resultsPublished}
      submissionDeadline={initialData.submissionDeadline}
      mySubmission={mySubmission}
    />
  );
}
