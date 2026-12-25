export type UserRole = "admin" | "jury" | "participant";

export type DashboardRouteKey =
  | "overview"
  | "participants"
  | "soumissions"
  | "jury"
  | "evaluation"
  | "criteres"
  | "ma-soumission"
  | "resultats";

export interface DashboardUser {
  id: string;
  fullName: string;
  email: string;
  realRole: UserRole;
  effectiveRole: UserRole;
}

export interface ParticipantRecord {
  id: string;
  fullName: string;
  email: string;
  registeredAt: string;
  lastSignInAt?: string | null;
  status: "inscrit" | "soumis" | "evalue";
  submissionId?: string;
  projectTitle?: string;
  liveUrl?: string;
  githubUrl?: string;
  stack?: string[];
}

export interface SubmissionRecord {
  id: string;
  participantId: string;
  participantName: string;
  participantEmail: string;
  projectTitle: string;
  description: string;
  liveUrl: string;
  githubUrl: string;
  stack: string[];
  submittedAt: string;
  updatedAt: string;
  status: "soumis" | "en_evaluation" | "evalue";
}

export interface JuryMemberRecord {
  id: string;
  fullName: string;
  email: string;
  specialty: string;
  status: "actif" | "invite";
  addedAt: string;
  addedBy: string;
  lastSignInAt?: string | null;
  isAdmin?: boolean;
}

export function countActiveJuryMembers(juryMembers: JuryMemberRecord[]) {
  return juryMembers.filter((member) => member.status === "actif").length;
}

export interface CriterionRecord {
  id: string;
  name: string;
  description: string;
  maxScore: number;
  isDefault: boolean;
}

export interface EvaluationRecord {
  id: string;
  submissionId: string;
  juryId: string;
  juryName: string;
  scores: Record<string, number>;
  comment: string;
  status: "brouillon" | "soumise";
  updatedAt: string;
}

export interface DashboardInitialData {
  participants: ParticipantRecord[];
  submissions: SubmissionRecord[];
  juryMembers: JuryMemberRecord[];
  criteria: CriterionRecord[];
  evaluations: EvaluationRecord[];
  resultsPublished: boolean;
  submissionDeadline: string | null;
  schemaReady: boolean;
}
