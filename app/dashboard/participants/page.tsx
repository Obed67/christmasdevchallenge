import { ParticipantsView } from "@/components/dashboard/participants-view";
import { getDashboardContext } from "@/lib/dashboard/session";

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
