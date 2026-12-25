"use client";

import * as React from "react";
import { UserPlus } from "lucide-react";
import { AccessRestricted } from "@/components/dashboard/access-restricted";
import { AdminRowActions } from "@/components/dashboard/admin-row-actions";
import { canAccessRoute } from "@/lib/dashboard/access";
import { useDashboardMutations } from "@/lib/dashboard/client-mutations";
import type {
  DashboardUser,
  EvaluationRecord,
  JuryMemberRecord,
  SubmissionRecord,
} from "@/lib/dashboard/types";
import {
  TablePagination,
  useDashboardPagination,
} from "@/components/dashboard/table-pagination";
import { DashboardDataTable } from "@/components/dashboard/data-table";
import type { DashboardTableFeatures } from "@/components/dashboard/data-table-features";
import type { ColumnDef } from "@tanstack/react-table";
import { formatDashboardDate, formatDashboardDateTime } from "@/lib/dashboard/format";
import { toastError, toastSuccess } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const SHEET_CLASS =
  "w-full border-[#6a87a3] bg-[#4d6d8c] text-[#f2f7fb] sm:max-w-md [&_[data-slot=sheet-title]]:text-[#f2f7fb] [&_[data-slot=sheet-description]]:text-[#c5d4e2]";

export function JuryView({
  user,
  juryMembers,
  submissions,
  evaluations,
}: {
  user: DashboardUser;
  juryMembers: JuryMemberRecord[];
  submissions: SubmissionRecord[];
  evaluations: EvaluationRecord[];
}) {
  const { addJuryMember, deleteJuryMember } = useDashboardMutations();
  const [open, setOpen] = React.useState(false);
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [specialty, setSpecialty] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const pagination = useDashboardPagination(juryMembers, "jury", 8);

  const columns = React.useMemo<ColumnDef<DashboardTableFeatures, JuryMemberRecord>[]>(
    () => [
      {
        accessorKey: "fullName",
        header: "Nom complet",
        cell: ({ row }) => (
          <span className="font-medium text-white">{row.original.fullName}</span>
        ),
      },
      {
        accessorKey: "email",
        header: "Email",
        cell: ({ row }) => <span className="text-sky-100/80">{row.original.email}</span>,
      },
      {
        accessorKey: "status",
        header: "Statut",
        cell: ({ row }) => (
          <span
            className={cn(
              "inline-flex items-center gap-1.5 text-xs font-medium",
              row.original.status === "actif" ? "text-emerald-200" : "text-amber-200",
            )}
          >
            <span
              className={cn(
                "size-1.5 rounded-full",
                row.original.status === "actif" ? "bg-emerald-300" : "bg-amber-300",
              )}
              aria-hidden="true"
            />
            {row.original.status === "actif" ? "Actif" : "Invité"}
          </span>
        ),
      },
      {
        accessorKey: "specialty",
        header: "Spécialité",
        cell: ({ row }) => (
          <span className="text-sky-100/85">{row.original.specialty || "—"}</span>
        ),
      },
      {
        accessorKey: "addedBy",
        header: "Ajouté par",
        cell: ({ row }) => <span className="text-sky-100/75">{row.original.addedBy}</span>,
      },
      {
        accessorKey: "addedAt",
        header: "Date d'ajout",
        cell: ({ row }) => (
          <span className="text-xs text-sky-100/80">
            {formatDashboardDate(row.original.addedAt)}
          </span>
        ),
      },
      {
        id: "evaluations",
        header: "Évaluations",
        cell: ({ row }) => {
          const doneCount = evaluations.filter(
            (evaluation) =>
              evaluation.juryId === row.original.id && evaluation.status === "soumise",
          ).length;
          return (
            <span className="font-mono text-sm text-white">
              {doneCount} / {submissions.length}
            </span>
          );
        },
      },
      {
        id: "drafts",
        header: "Brouillons",
        cell: ({ row }) => {
          const draftCount = evaluations.filter(
            (evaluation) =>
              evaluation.juryId === row.original.id && evaluation.status === "brouillon",
          ).length;
          return <span className="font-mono text-sm text-white">{draftCount}</span>;
        },
      },
      {
        accessorKey: "lastSignInAt",
        header: "Dernière connexion",
        cell: ({ row }) => (
          <span className="text-xs text-sky-100/80">
            {formatDashboardDateTime(
              row.original.lastSignInAt,
              row.original.status === "invite" ? "Jamais" : "—",
            )}
          </span>
        ),
      },
      {
        id: "action",
        header: "Action",
        meta: { className: "text-right" },
        cell: ({ row }) =>
          row.original.isAdmin ? (
            <span className="text-xs text-sky-100/55">Compte admin</span>
          ) : (
            <AdminRowActions
              label={`Actions pour ${row.original.fullName}`}
              actions={[
                {
                  kind: "delete",
                  title:
                    row.original.status === "invite"
                      ? "Supprimer cette invitation"
                      : "Supprimer ce membre du jury",
                  description:
                    row.original.status === "invite"
                      ? `L'invitation de ${row.original.fullName} sera annulée. Le lien reçu par e-mail ne fonctionnera plus.`
                      : `Le compte de ${row.original.fullName} et toutes ses évaluations seront définitivement supprimés.`,
                  successTitle: "Jury mis à jour",
                  onConfirm: () =>
                    deleteJuryMember({
                      id: row.original.id,
                      email: row.original.email,
                      status: row.original.status,
                    }),
                },
              ]}
            />
          ),
      },
    ],
    [deleteJuryMember, evaluations, submissions.length],
  );

  if (!canAccessRoute(user.effectiveRole, "jury")) {
    return (
      <AccessRestricted
        currentRole={user.effectiveRole}
        requiredDescription="les administrateurs uniquement"
      />
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const result = await addJuryMember({ fullName, email, specialty });
      if (!result.ok) {
        toastError(result.message, "Ajout impossible");
        return;
      }
      toastSuccess(result.message, "Membre du jury ajouté");
      setFullName("");
      setEmail("");
      setSpecialty("");
      setOpen(false);
    } catch (error) {
      toastError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-w-0 space-y-6 sm:space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-4xl">
            Gestion du{" "}
            <span className="serif-italic font-normal text-sky-200">jury</span>
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-sky-100/75 sm:text-base">
            Un membre du jury ne passe jamais par l&apos;inscription classique : seul un
            administrateur ajoute son compte ici et lui ouvre l&apos;accès à
            l&apos;espace d&apos;évaluation.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => setOpen(true)}
          className="h-10 w-full rounded-full bg-white px-5 text-sm font-medium text-[#050a1a] hover:bg-white/90 sm:w-auto"
        >
          <UserPlus className="size-4" aria-hidden="true" />
          Ajouter
        </Button>
      </header>

      <DashboardDataTable
        columns={columns}
        data={pagination.pageItems}
        getRowId={(row) => row.id}
        emptyMessage="Aucun membre du jury pour le moment. Ajoute un premier membre pour ouvrir l'espace d'évaluation."
      />

      <TablePagination
        page={pagination.page}
        pageCount={pagination.pageCount}
        pageSize={pagination.pageSize}
        total={pagination.total}
        onPageChange={pagination.setPage}
      />

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className={SHEET_CLASS}>
          <SheetHeader>
            <SheetTitle>Ajouter un membre du jury</SheetTitle>
            <SheetDescription>
              Si la personne a déjà un compte, elle passe immédiatement au rôle
              jury. Sinon, un e-mail d&apos;invitation lui permet de créer son
              mot de passe et d&apos;ouvrir l&apos;espace d&apos;évaluation.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            <div className="space-y-4 px-4">
              <div className="space-y-1.5">
                <Label htmlFor="jury-name" className="text-[#f2f7fb]">
                  Nom complet
                </Label>
                <Input
                  id="jury-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nom et prénom"
                  className="h-10 border-[#6a87a3] bg-[#456684] text-[#f2f7fb] placeholder:text-[#c5d4e2]"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="jury-email" className="text-[#f2f7fb]">
                  Adresse e-mail
                </Label>
                <Input
                  id="jury-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="jury@exemple.com"
                  className="h-10 border-[#6a87a3] bg-[#456684] text-[#f2f7fb] placeholder:text-[#c5d4e2]"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="jury-specialty" className="text-[#f2f7fb]">
                  Spécialité ou rôle (optionnel)
                </Label>
                <Input
                  id="jury-specialty"
                  type="text"
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  placeholder="UI/UX, Creative Coding, Front-End"
                  className="h-10 border-[#6a87a3] bg-[#456684] text-[#f2f7fb] placeholder:text-[#c5d4e2]"
                />
              </div>
            </div>

            <SheetFooter>
              <Button
                type="submit"
                disabled={submitting}
                className="h-10 rounded-full bg-[#f2f7fb] text-[#1b3148] hover:bg-white"
              >
                <UserPlus className="size-4" aria-hidden="true" />
                {submitting ? "Ajout en cours…" : "Ajouter au jury"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
