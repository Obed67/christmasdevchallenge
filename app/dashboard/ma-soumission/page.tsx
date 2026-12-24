import type { Metadata } from "next";
import { MySubmissionView } from "@/components/dashboard/my-submission-view";
import { getDashboardContext } from "@/lib/dashboard/session";

export const metadata: Metadata = {
  title: "Ma soumission",
};

export default async function MySubmissionPage() {
  const { user, initialData } = await getDashboardContext();
  const submission =
    initialData.submissions.find((item) => item.participantId === user.id) ?? null;

  return (
    <MySubmissionView
      user={user}
      submission={submission}
      submissionDeadline={initialData.submissionDeadline}
    />
  );
}
