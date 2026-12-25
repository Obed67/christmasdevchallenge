"use client";

import type { ComponentType, ReactNode } from "react";
import Link from "next/link";
import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FolderGit2,
  Scale,
  Send,
  UserPlus,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";
import { formatDashboardDeadline } from "@/lib/dashboard/format";
import {
  countActiveJuryMembers,
  type DashboardUser,
  type EvaluationRecord,
  type JuryMemberRecord,
  type ParticipantRecord,
  type SubmissionRecord,
} from "@/lib/dashboard/types";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const STATUS_COLORS = {
  inscrit: "#b9d9ea",
  soumis: "#f0c36a",
  evalue: "#9be0b8",
} as const;

const statusChartConfig = {
  inscrit: { label: "Inscrits", color: STATUS_COLORS.inscrit },
  soumis: { label: "Soumis", color: STATUS_COLORS.soumis },
  evalue: { label: "Évalués", color: STATUS_COLORS.evalue },
} satisfies ChartConfig;

const evalChartConfig = {
  soumises: { label: "Soumises", color: "#9be0b8" },
  brouillons: { label: "Brouillons", color: "#f0c36a" },
  restantes: { label: "Restantes", color: "#b9d9ea" },
} satisfies ChartConfig;

export function OverviewView({
  user,
  participants,
  submissions,
  juryMembers,
  evaluations,
  resultsPublished,
  submissionDeadline,
  mySubmission,
}: {
  user: DashboardUser;
  participants: ParticipantRecord[];
  submissions: SubmissionRecord[];
  juryMembers: JuryMemberRecord[];
  evaluations: EvaluationRecord[];
  resultsPublished: boolean;
  submissionDeadline: string | null;
  mySubmission: SubmissionRecord | null;
}) {
  const role = user.effectiveRole;

  if (role === "admin") {
    const submittedEvals = evaluations.filter((e) => e.status === "soumise").length;
    const draftEvals = evaluations.filter((e) => e.status === "brouillon").length;
    const activeJuryCount = countActiveJuryMembers(juryMembers);
    const totalExpectedEvals = Math.max(submissions.length * activeJuryCount, 0);
    const remainingEvals = Math.max(totalExpectedEvals - submittedEvals, 0);

    const participantStatusData = [
      {
        name: "inscrit",
        label: "Inscrits",
        value: participants.filter((p) => p.status === "inscrit").length,
        fill: STATUS_COLORS.inscrit,
      },
      {
        name: "soumis",
        label: "Soumis",
        value: participants.filter((p) => p.status === "soumis").length,
        fill: STATUS_COLORS.soumis,
      },
      {
        name: "evalue",
        label: "Évalués",
        value: participants.filter((p) => p.status === "evalue").length,
        fill: STATUS_COLORS.evalue,
      },
    ];

    const activityData = [
      { label: "Inscrits", count: participants.length },
      { label: "Soumissions", count: submissions.length },
      { label: "Jury", count: juryMembers.length },
      { label: "Notes", count: submittedEvals },
    ];

    const evalProgressData = [
      { name: "soumises", label: "Soumises", value: submittedEvals, fill: "#9be0b8" },
      { name: "brouillons", label: "Brouillons", value: draftEvals, fill: "#f0c36a" },
      { name: "restantes", label: "Restantes", value: remainingEvals, fill: "#b9d9ea" },
    ];

    return (
      <div className="min-w-0 space-y-6 sm:space-y-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-4xl">
              Tableau de bord{" "}
              <span className="serif-italic font-normal text-sky-200">
                administrateur
              </span>
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-sky-100/75 sm:text-base">
              Vue globale sur les inscriptions, les sapins soumis, le jury et la
              publication des résultats de l&apos;édition 2026.
            </p>
          </div>
          <Link
            href="/dashboard/jury"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-[#050a1a] transition-transform hover:-translate-y-0.5 sm:w-fit"
          >
            <UserPlus className="size-4" aria-hidden="true" />
            <span>Ajouter un jury</span>
          </Link>
        </header>

        <section className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            icon={Users}
            label="Participants inscrits"
            value={String(participants.length)}
            hint={`${submissions.length} ont déjà soumis`}
          />
          <MetricCard
            icon={FolderGit2}
            label="Soumissions reçues"
            value={String(submissions.length)}
            hint="Liens en ligne + GitHub public"
          />
          <MetricCard
            icon={ClipboardCheck}
            label="Évaluations soumises"
            value={`${submittedEvals}${totalExpectedEvals ? ` / ${totalExpectedEvals}` : ""}`}
            hint="Notes enregistrées par le jury"
          />
          <MetricCard
            icon={Scale}
            label="Membres du jury"
            value={String(juryMembers.length)}
            hint={`${juryMembers.filter((j) => j.status === "actif").length} actifs · ${juryMembers.filter((j) => j.status === "invite").length} invités`}
          />
        </section>

        <section className="grid gap-6 xl:grid-cols-12">
          <ChartCard
            title="Statut des participants"
            description="Répartition entre inscrits, sapins soumis et rendus déjà évalués."
            className="xl:col-span-4"
          >
            <StatusPieChart data={participantStatusData} />
          </ChartCard>

          <ChartCard
            title="Activité de l'édition"
            description="Volume actuel des inscriptions, soumissions, membres du jury et notes."
            className="xl:col-span-8"
          >
            <CountBarChart data={activityData} />
          </ChartCard>

          <ChartCard
            title="Avancement des évaluations"
            description={
              resultsPublished
                ? "Les résultats sont publiés. Voici l'état des notes du jury."
                : "Suivi des notes soumises, des brouillons et des évaluations encore attendues."
            }
            className="xl:col-span-12"
          >
            <EvalPieChart data={evalProgressData} />
          </ChartCard>
        </section>
      </div>
    );
  }

  if (role === "jury") {
    const juryId = user.id;
    const mySubmitted = evaluations.filter(
      (e) => e.juryId === juryId && e.status === "soumise",
    );
    const myDrafts = evaluations.filter(
      (e) => e.juryId === juryId && e.status === "brouillon",
    );
    const evaluatedIds = new Set(mySubmitted.map((e) => e.submissionId));
    const remaining = submissions.filter((s) => !evaluatedIds.has(s.id));

    const progressData = [
      { name: "soumises", label: "Évalués", value: mySubmitted.length, fill: "#9be0b8" },
      { name: "brouillons", label: "Brouillons", value: myDrafts.length, fill: "#f0c36a" },
      { name: "restantes", label: "Restants", value: remaining.length, fill: "#b9d9ea" },
    ];

    const scoreData = submissions.map((sub) => {
      const evaluation = evaluations.find(
        (e) => e.submissionId === sub.id && e.juryId === juryId && e.status === "soumise",
      );
      const total = evaluation
        ? Object.values(evaluation.scores).reduce((sum, score) => sum + score, 0)
        : 0;
      return {
        label: sub.projectTitle.length > 18 ? `${sub.projectTitle.slice(0, 18)}…` : sub.projectTitle,
        count: total,
      };
    });

    return (
      <div className="min-w-0 space-y-6 sm:space-y-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-4xl">
              Espace{" "}
              <span className="serif-italic font-normal text-sky-200">jury</span>
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-sky-100/75 sm:text-base">
              Découvre les sapins soumis, évalue chaque rendu selon les critères
              officiels et prépare la délibération après la clôture du 24 décembre.
            </p>
          </div>
          <Link
            href="/dashboard/evaluation"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-[#050a1a] transition-transform hover:-translate-y-0.5 sm:w-fit"
          >
            <ClipboardCheck className="size-4" aria-hidden="true" />
            <span>Évaluer les sapins</span>
          </Link>
        </header>

        <section className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:grid-cols-3">
          <MetricCard
            icon={FolderGit2}
            label="Sapins à évaluer"
            value={String(submissions.length)}
            hint="Soumissions de l'édition 2026"
          />
          <MetricCard
            icon={CheckCircle2}
            label="Déjà évalués"
            value={String(mySubmitted.length)}
            hint={`${myDrafts.length} brouillon${myDrafts.length > 1 ? "s" : ""} en cours`}
          />
          <MetricCard
            icon={Clock}
            label="Restants"
            value={String(remaining.length)}
            hint="Après la clôture du 24 déc."
          />
        </section>

        <section className="grid gap-6 xl:grid-cols-12">
          <ChartCard
            title="Progression de tes évaluations"
            description="Répartition entre sapins notés, brouillons et rendus encore à évaluer."
            className="xl:col-span-5"
          >
            <EvalPieChart data={progressData} />
          </ChartCard>
          <ChartCard
            title="Notes attribuées"
            description="Total des points déjà soumis pour chaque sapin."
            className="xl:col-span-7"
          >
            <CountBarChart
              data={scoreData.length ? scoreData : [{ label: "Aucun sapin", count: 0 }]}
              valueLabel="Points"
            />
          </ChartCard>
        </section>
      </div>
    );
  }

  const statusLabel = !mySubmission
    ? "Inscrit · en attente de soumission"
    : mySubmission.status === "evalue"
      ? "Évalué par le jury"
      : "Soumis · encore modifiable jusqu'à la date limite";

  const communityData = [
    {
      name: "inscrit",
      label: "Inscrits",
      value: participants.filter((p) => p.status === "inscrit").length,
      fill: STATUS_COLORS.inscrit,
    },
    {
      name: "soumis",
      label: "Soumis",
      value: participants.filter((p) => p.status === "soumis").length,
      fill: STATUS_COLORS.soumis,
    },
    {
      name: "evalue",
      label: "Évalués",
      value: participants.filter((p) => p.status === "evalue").length,
      fill: STATUS_COLORS.evalue,
    },
  ];

  const personalProgress = [
    { label: "Inscription", count: 1 },
    { label: "Soumission", count: mySubmission ? 1 : 0 },
    { label: "Évaluation", count: mySubmission?.status === "evalue" ? 1 : 0 },
    { label: "Résultats", count: resultsPublished ? 1 : 0 },
  ];

  return (
    <div className="min-w-0 space-y-6 sm:space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-4xl">
            Bienvenue,{" "}
            <span className="serif-italic font-normal text-sky-200">
              {user.fullName.split(" ")[0]}
            </span>
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-sky-100/75 sm:text-base">
            Crée ta plateforme web pour présenter un sapin de Noël en solo, avec
            la technologie de ton choix, puis dépose ton lien avant le{" "}
            {formatDashboardDeadline(submissionDeadline)}.
          </p>
        </div>
        <Link
          href="/dashboard/ma-soumission"
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-[#050a1a] transition-transform hover:-translate-y-0.5 sm:w-fit"
        >
          <Send className="size-4" aria-hidden="true" />
          <span>{mySubmission ? "Modifier ma soumission" : "Déposer mon sapin"}</span>
        </Link>
      </header>

      <section className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:grid-cols-3">
        <MetricCard
          icon={CheckCircle2}
          label="Statut actuel"
          value={mySubmission ? (mySubmission.status === "evalue" ? "Évalué" : "Soumis") : "Inscrit"}
          hint={statusLabel}
        />
        <MetricCard
          icon={Clock}
          label="Date limite"
          value={
            submissionDeadline
              ? new Date(submissionDeadline).toLocaleDateString("fr-FR", {
                  day: "numeric",
                  month: "short",
                })
              : "—"
          }
          hint={
            submissionDeadline
              ? new Date(submissionDeadline).toLocaleString("fr-FR", {
                  dateStyle: "full",
                  timeStyle: "short",
                })
              : "Date limite non définie"
          }
        />
        <MetricCard
          icon={Award}
          label="Résultats"
          value={resultsPublished ? "Publiés" : "25 déc."}
          hint={resultsPublished ? "Le classement est disponible" : "Annonce le jour de Noël"}
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-12">
        <ChartCard
          title="Ton avancement"
          description="Les étapes déjà franchies dans le défi, de l'inscription à la publication des résultats."
          className="xl:col-span-7"
        >
          <CountBarChart data={personalProgress} valueLabel="Étape" />
        </ChartCard>
        <ChartCard
          title="Communauté 2026"
          description="Où en sont les participants inscrits : encore en cours, déjà soumis ou évalués."
          className="xl:col-span-5"
        >
          <StatusPieChart data={communityData} />
        </ChartCard>
      </section>
    </div>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="criteria-glass min-w-0 rounded-[1.5rem] p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-sky-100/70">{label}</p>
        <Icon className="size-4 text-sky-200/80" aria-hidden="true" />
      </div>
      <p className="mt-3 break-words font-mono text-2xl font-semibold tracking-tight text-white sm:text-3xl">
        {value}
      </p>
      <p className="mt-1.5 text-xs leading-relaxed text-sky-100/60">{hint}</p>
    </div>
  );
}

function ChartCard({
  title,
  description,
  className,
  children,
}: {
  title: string;
  description: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card className={`min-w-0 rounded-[1.5rem] py-4 sm:rounded-[1.75rem] sm:py-7 ${className ?? ""}`}>
      <CardHeader className="px-4 sm:px-7">
        <CardTitle className="font-sans text-base font-semibold text-white sm:text-lg">{title}</CardTitle>
        <CardDescription className="text-sm leading-relaxed text-sky-100/70">
          {description}
        </CardDescription>
      </CardHeader>
      <CardContent className="min-w-0 px-4 sm:px-7">{children}</CardContent>
    </Card>
  );
}

function StatusPieChart({
  data,
}: {
  data: { name: string; label: string; value: number; fill: string }[];
}) {
  const hasData = data.some((item) => item.value > 0);

  return (
    <ChartContainer config={statusChartConfig} className="mx-auto aspect-square h-[220px] w-full max-w-[320px] sm:h-[260px]">
      <PieChart>
        <ChartTooltip
          content={
            <ChartTooltipContent
              nameKey="name"
              hideLabel
              className="border-border bg-background text-foreground"
            />
          }
        />
        <Pie
          data={hasData ? data : data.map((item) => ({ ...item, value: 0.0001 }))}
          dataKey="value"
          nameKey="name"
          innerRadius={58}
          stroke="var(--card)"
          strokeWidth={2}
        >
          {data.map((item) => (
            <Cell key={item.name} fill={item.fill} />
          ))}
        </Pie>
        <ChartLegend content={<ChartLegendContent nameKey="name" className="text-muted-foreground" />} />
      </PieChart>
    </ChartContainer>
  );
}

function EvalPieChart({
  data,
}: {
  data: { name: string; label: string; value: number; fill: string }[];
}) {
  const hasData = data.some((item) => item.value > 0);

  return (
    <ChartContainer config={evalChartConfig} className="mx-auto aspect-square h-[220px] w-full max-w-[360px] sm:h-[260px]">
      <PieChart>
        <ChartTooltip
          content={
            <ChartTooltipContent
              nameKey="name"
              hideLabel
              className="border-border bg-background text-foreground"
            />
          }
        />
        <Pie
          data={hasData ? data : data.map((item) => ({ ...item, value: 0.0001 }))}
          dataKey="value"
          nameKey="name"
          innerRadius={58}
          stroke="var(--card)"
          strokeWidth={2}
        >
          {data.map((item) => (
            <Cell key={item.name} fill={item.fill} />
          ))}
        </Pie>
        <ChartLegend content={<ChartLegendContent nameKey="name" className="text-muted-foreground" />} />
      </PieChart>
    </ChartContainer>
  );
}

function CountBarChart({
  data,
  valueLabel = "Nombre",
}: {
  data: { label: string; count: number }[];
  valueLabel?: string;
}) {
  const config = {
    count: { label: valueLabel, color: "#b9d9ea" },
  } satisfies ChartConfig;

  return (
    <ChartContainer config={config} className="aspect-auto h-[220px] w-full min-w-0 sm:h-[260px]">
      <BarChart data={data} margin={{ left: 8, right: 8 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
        />
        <YAxis
          allowDecimals={false}
          tickLine={false}
          axisLine={false}
          width={32}
          tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
        />
        <ChartTooltip
          content={<ChartTooltipContent className="border-border bg-background text-foreground" />}
        />
        <Bar dataKey="count" fill="var(--color-count)" radius={[8, 8, 0, 0]} />
      </BarChart>
    </ChartContainer>
  );
}
