/** Fin officielle du challenge : 24 décembre 2026 à 23h59, heure du Bénin. */
export const DEFAULT_SUBMISSION_DEADLINE = "2026-12-24T22:59:59.000Z";

const CHALLENGE_TIME_ZONE = "Africa/Porto-Novo";

export function formatChallengeEndLabel(deadline: string) {
  const date = new Date(deadline);
  if (Number.isNaN(date.getTime())) {
    return "Fin du défi";
  }

  const day = new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    timeZone: CHALLENGE_TIME_ZONE,
  }).format(date);
  const time = new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: CHALLENGE_TIME_ZONE,
  })
    .format(date)
    .replace(":", "h");

  return `Fin du défi · ${day} ${time}`;
}
