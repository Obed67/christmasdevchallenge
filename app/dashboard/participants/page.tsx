import type { Metadata } from "next";
import { ParticipantsView } from "@/components/dashboard/participants-view";
import { getDashboardContext } from "@/lib/dashboard/session";

export const metadata: Metadata = {
  title: "Participants",
};

export default async function ParticipantsPage() {
  const { user, initialData } = await getDashboardContext();

  return (
    <ParticipantsView
      user={user}
      participants={initialData.participants}
      submissions={initialData.submissions}
    />
  );
}
