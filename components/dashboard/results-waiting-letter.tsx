const LINES = [
  { text: "Les sapins sont en délibération.", tone: "strong" },
  { text: "Reviens le 25 décembre.", tone: "soft" },
] as const;

export function ResultsWaitingLetter() {
  return (
    <section className="flex min-h-[calc(100svh-8.5rem)] items-center justify-center px-2 sm:px-4">
      <h1 className="sr-only">Résultats 2026</h1>
      <div className="mx-auto w-full max-w-3xl text-center">
        {LINES.map((line, index) => (
          <p
            key={line.text}
            className={
              line.tone === "strong"
                ? "results-letter-line font-[family-name:var(--font-display)] text-2xl leading-snug text-white sm:text-5xl"
                : "results-letter-line mt-6 font-[family-name:var(--font-display)] text-xl italic leading-snug text-sky-100/80 sm:text-4xl"
            }
            style={{ animationDelay: index === 0 ? "0.3s" : "1.65s" }}
          >
            {line.text}
          </p>
        ))}
      </div>
    </section>
  );
}
