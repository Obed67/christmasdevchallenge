import { JuryView } from "@/components/dashboard/jury-view";
import { getDashboardContext } from "@/lib/dashboard/session";

export default async function JuryPage() {
  const { user, initialData } = await getDashboardContext();

  return (
    <JuryView
      user={user}
      juryMembers={initialData.juryMembers}
      submissions={initialData.submissions}
      evaluations={initialData.evaluations}
    />
  );
}
