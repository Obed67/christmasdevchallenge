export function SchemaSetup() {
  return (
    <section className="criteria-glass w-full min-w-0 rounded-[1.5rem] p-4 sm:p-8">
      <p className="font-mono text-xs tracking-wide text-sky-200/80 uppercase">Configuration requise</p>
      <h1 className="mt-3 text-xl font-semibold tracking-tight text-white sm:text-3xl">
        Les tables du challenge ne sont pas encore créées
      </h1>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-sky-100/75 sm:text-base">
        Le tableau de bord lit les vrais participants, soumissions et notes dans Supabase. Ouvre le
        SQL Editor de ton projet, colle le contenu de{" "}
        <span className="font-mono text-sky-100">supabase/schema.sql</span>, puis exécute le script.
        Recharge ensuite cette page.
      </p>
      <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
        <p className="text-sm font-medium text-white">Compte administrateur</p>
        <p className="mt-1.5 text-sm leading-relaxed text-sky-100/70">
          Après le script, promeus ton compte avec cette requête, en remplaçant l&apos;e-mail :
        </p>
        <pre className="mt-3 overflow-x-auto rounded-xl border border-white/10 bg-[#050a1a]/70 p-3 font-mono text-xs text-sky-100">
          {`update public.profiles set role = 'admin' where lower(email) = lower('TON_EMAIL');`}
        </pre>
      </div>
    </section>
  );
}
