import type {
  CriterionRecord,
  EvaluationRecord,
  SubmissionRecord,
} from "@/lib/dashboard/types";

export interface RankedSubmission {
  submission: SubmissionRecord;
  averageScore: number | null;
  maxPossibleScore: number;
  normalizedOutOf20: number | null;
  evaluationsCount: number;
  comments: { juryName: string; comment: string }[];
}

export function getSubmissionAverage(
  submissionId: string,
  criteria: CriterionRecord[],
  evaluations: EvaluationRecord[],
) {
  const submittedEvals = evaluations.filter(
    (evaluation) => evaluation.submissionId === submissionId && evaluation.status === "soumise",
  );
  const maxTotal = criteria.reduce((sum, criterion) => sum + criterion.maxScore, 0);
  if (submittedEvals.length === 0 || maxTotal === 0) {
    return { average: null, maxTotal, count: 0 };
  }

  const totals = submittedEvals.map((evaluation) =>
    criteria.reduce((sum, criterion) => sum + (evaluation.scores[criterion.id] ?? 0), 0),
  );
  const avg = totals.reduce((sum, value) => sum + value, 0) / totals.length;
  return {
    average: Math.round(avg * 10) / 10,
    maxTotal,
    count: submittedEvals.length,
  };
}

export function getRankedSubmissions(
  submissions: SubmissionRecord[],
  criteria: CriterionRecord[],
  evaluations: EvaluationRecord[],
): RankedSubmission[] {
  const maxPossibleScore = criteria.reduce((sum, criterion) => sum + criterion.maxScore, 0);
  return submissions
    .map((submission) => {
      const submittedEvals = evaluations.filter(
        (evaluation) => evaluation.submissionId === submission.id && evaluation.status === "soumise",
      );
      const { average, count } = getSubmissionAverage(submission.id, criteria, evaluations);
      const normalizedOutOf20 =
        average !== null && maxPossibleScore > 0
          ? Math.round((average / maxPossibleScore) * 200) / 10
          : null;
      return {
        submission,
        averageScore: average,
        maxPossibleScore,
        normalizedOutOf20,
        evaluationsCount: count,
        comments: submittedEvals
          .filter((evaluation) => evaluation.comment.trim().length > 0)
          .map((evaluation) => ({ juryName: evaluation.juryName, comment: evaluation.comment })),
      };
    })
    .sort((a, b) => {
      if (a.averageScore === null && b.averageScore === null) return 0;
      if (a.averageScore === null) return 1;
      if (b.averageScore === null) return -1;
      return b.averageScore - a.averageScore;
    });
}
