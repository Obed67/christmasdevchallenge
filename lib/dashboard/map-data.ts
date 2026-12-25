import { DEFAULT_SUBMISSION_DEADLINE } from "@/lib/challenge/constants";
import type {
  CriterionRecord,
  DashboardInitialData,
  EvaluationRecord,
  JuryMemberRecord,
  ParticipantRecord,
  SubmissionRecord,
} from "@/lib/dashboard/types";

type ProfileRow = {
  id: string;
  full_name: string;
  email: string;
  role: string;
  specialty: string | null;
  created_at: string;
  last_seen_at?: string | null;
};

type LastSignInRow = {
  user_id: string;
  last_sign_in_at: string | null;
};

type SubmissionRow = {
  id: string;
  participant_id: string;
  project_title: string;
  description: string | null;
  live_url: string;
  github_url: string;
  stack: string[] | null;
  status: string;
  submitted_at: string;
  updated_at: string;
};

type CriterionRow = {
  id: string;
  name: string;
  description: string | null;
  max_score: number | null;
  is_default: boolean | null;
};

type EvaluationRow = {
  id: string;
  submission_id: string;
  jury_id: string;
  scores: Record<string, number> | null;
  comment: string | null;
  status: string;
  updated_at: string;
};

type JuryInvitationRow = {
  id: string;
  full_name: string;
  email: string;
  specialty: string | null;
  status: string;
  created_at: string;
  invited_by?: string | null;
};

export const EMPTY_DASHBOARD_DATA: DashboardInitialData = {
  participants: [],
  submissions: [],
  juryMembers: [],
  criteria: [],
  evaluations: [],
  resultsPublished: false,
  submissionDeadline: DEFAULT_SUBMISSION_DEADLINE,
  schemaReady: false,
};

export function mapDashboardData(input: {
  profiles: ProfileRow[];
  submissions: SubmissionRow[];
  criteria: CriterionRow[];
  evaluations: EvaluationRow[];
  invitations: JuryInvitationRow[];
  lastSignIns?: LastSignInRow[];
  resultsPublished: boolean;
  submissionDeadline: string | null;
}): DashboardInitialData {
  const profileById = new Map(input.profiles.map((profile) => [profile.id, profile]));
  const lastSignInById = new Map(
    (input.lastSignIns ?? []).map((row) => [row.user_id, row.last_sign_in_at]),
  );
  const invitationByEmail = new Map(
    input.invitations.map((invitation) => [invitation.email.toLowerCase(), invitation]),
  );

  function resolveLastSignIn(userId: string, lastSeenAt?: string | null) {
    return lastSignInById.get(userId) ?? lastSeenAt ?? null;
  }

  function resolveAddedBy(invitedBy?: string | null) {
    if (!invitedBy) return "Administration";
    return profileById.get(invitedBy)?.full_name ?? "Administration";
  }

  const criteria: CriterionRecord[] = input.criteria.map((criterion) => ({
    id: criterion.id,
    name: criterion.name,
    description: criterion.description ?? "",
    maxScore: criterion.max_score ?? 20,
    isDefault: false,
  }));

  const submittedBySubmission = new Map<string, number>();
  const draftBySubmission = new Map<string, number>();
  for (const evaluation of input.evaluations) {
    const map = evaluation.status === "soumise" ? submittedBySubmission : draftBySubmission;
    map.set(evaluation.submission_id, (map.get(evaluation.submission_id) ?? 0) + 1);
  }

  const submissions: SubmissionRecord[] = input.submissions.map((submission) => {
    const owner = profileById.get(submission.participant_id);
    const submittedCount = submittedBySubmission.get(submission.id) ?? 0;
    const draftCount = draftBySubmission.get(submission.id) ?? 0;
    return {
      id: submission.id,
      participantId: submission.participant_id,
      participantName: owner?.full_name ?? "Participant",
      participantEmail: owner?.email ?? "",
      projectTitle: submission.project_title,
      description: submission.description ?? "",
      liveUrl: submission.live_url,
      githubUrl: submission.github_url,
      stack: Array.isArray(submission.stack) ? submission.stack : [],
      submittedAt: submission.submitted_at,
      updatedAt: submission.updated_at,
      status: submittedCount > 0 ? "evalue" : draftCount > 0 ? "en_evaluation" : "soumis",
    };
  });

  const submissionByParticipant = new Map(
    submissions.map((submission) => [submission.participantId, submission]),
  );

  const participants: ParticipantRecord[] = input.profiles
    .filter((profile) => profile.role === "participant")
    .map((profile) => {
      const submission = submissionByParticipant.get(profile.id);
      return {
        id: profile.id,
        fullName: profile.full_name,
        email: profile.email,
        registeredAt: profile.created_at,
        lastSignInAt: resolveLastSignIn(profile.id, profile.last_seen_at),
        status: submission ? (submission.status === "evalue" ? "evalue" : "soumis") : "inscrit",
        submissionId: submission?.id,
        projectTitle: submission?.projectTitle,
        liveUrl: submission?.liveUrl,
        githubUrl: submission?.githubUrl,
        stack: submission?.stack,
      };
    });

  const adminJury: JuryMemberRecord[] = input.profiles
    .filter((profile) => profile.role === "admin")
    .map((profile) => ({
      id: profile.id,
      fullName: profile.full_name,
      email: profile.email,
      specialty: profile.specialty || "Administration",
      status: "actif" as const,
      addedAt: profile.created_at,
      addedBy: "Administration",
      lastSignInAt: resolveLastSignIn(profile.id, profile.last_seen_at),
      isAdmin: true,
    }));

  const activeJury: JuryMemberRecord[] = input.profiles
    .filter((profile) => profile.role === "jury")
    .map((profile) => {
      const invitation = invitationByEmail.get(profile.email.toLowerCase());
      return {
        id: profile.id,
        fullName: profile.full_name,
        email: profile.email,
        specialty: profile.specialty || "Membre du jury",
        status: "actif" as const,
        addedAt: invitation?.created_at ?? profile.created_at,
        addedBy: resolveAddedBy(invitation?.invited_by),
        lastSignInAt: resolveLastSignIn(profile.id, profile.last_seen_at),
        isAdmin: false,
      };
    });

  const activeEmails = new Set(
    [...adminJury, ...activeJury].map((member) => member.email.toLowerCase()),
  );
  const invitedJury: JuryMemberRecord[] = input.invitations
    .filter((invitation) => !activeEmails.has(invitation.email.toLowerCase()))
    .map((invitation) => ({
      id: invitation.id,
      fullName: invitation.full_name,
      email: invitation.email,
      specialty: invitation.specialty || "Membre du jury",
      status: invitation.status === "actif" ? "actif" : "invite",
      addedAt: invitation.created_at,
      addedBy: resolveAddedBy(invitation.invited_by),
      lastSignInAt: null,
      isAdmin: false,
    }));

  const evaluations: EvaluationRecord[] = input.evaluations.map((evaluation) => {
    const juryProfile = profileById.get(evaluation.jury_id);
    return {
      id: evaluation.id,
      submissionId: evaluation.submission_id,
      juryId: evaluation.jury_id,
      juryName: juryProfile?.full_name ?? "Jury",
      scores: evaluation.scores ?? {},
      comment: evaluation.comment ?? "",
      status: evaluation.status === "soumise" ? "soumise" : "brouillon",
      updatedAt: evaluation.updated_at,
    };
  });

  return {
    participants,
    submissions,
    juryMembers: [...adminJury, ...activeJury, ...invitedJury],
    criteria,
    evaluations,
    resultsPublished: input.resultsPublished,
    submissionDeadline: input.submissionDeadline,
    schemaReady: true,
  };
}
