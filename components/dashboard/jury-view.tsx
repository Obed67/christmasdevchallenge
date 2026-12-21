"use client";

import * as React from "react";
import { UserPlus } from "lucide-react";
import { AccessRestricted } from "@/components/dashboard/access-restricted";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  const { addJuryMember } = useDashboardMutations();
  const [open, setOpen] = React.useState(false);
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [specialty, setSpecialty] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const pagination = useDashboardPagination(juryMembers, "jury", 8);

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
    <div className="space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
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
          className="h-10 rounded-full bg-white px-5 text-sm font-medium text-[#050a1a] hover:bg-white/90"
        >
          <UserPlus className="size-4" aria-hidden="true" />
          Ajouter
        </Button>
      </header>

      <div className="criteria-glass overflow-hidden rounded-[1.75rem]">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="px-5 py-3.5">Nom complet</TableHead>
              <TableHead className="px-5 py-3.5">Email</TableHead>
              <TableHead className="px-5 py-3.5">Statut</TableHead>
              <TableHead className="px-5 py-3.5">Spécialité</TableHead>
              <TableHead className="px-5 py-3.5">Ajouté par</TableHead>
              <TableHead className="px-5 py-3.5">Date d&apos;ajout</TableHead>
              <TableHead className="px-5 py-3.5">Évaluations</TableHead>
              <TableHead className="px-5 py-3.5">Brouillons</TableHead>
              <TableHead className="px-5 py-3.5">Dernière connexion</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pagination.pageItems.map((member) => {
              const doneCount = evaluations.filter(
                (e) => e.juryId === member.id && e.status === "soumise",
              ).length;
              const draftCount = evaluations.filter(
                (e) => e.juryId === member.id && e.status === "brouillon",
              ).length;

              return (
                <TableRow key={member.id}>
                  <TableCell className="px-5 py-4 font-medium text-white">
                    {member.fullName}
                  </TableCell>
                  <TableCell className="px-5 py-4 text-sky-100/80">{member.email}</TableCell>
                  <TableCell className="px-5 py-4">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 text-xs font-medium",
                        member.status === "actif" ? "text-emerald-200" : "text-amber-200",
                      )}
                    >
                      <span
                        className={cn(
                          "size-1.5 rounded-full",
                          member.status === "actif" ? "bg-emerald-300" : "bg-amber-300",
                        )}
                        aria-hidden="true"
                      />
                      {member.status === "actif" ? "Actif" : "Invité"}
                    </span>
                  </TableCell>
                  <TableCell className="px-5 py-4 text-sky-100/85">
                    {member.specialty || "—"}
                  </TableCell>
                  <TableCell className="px-5 py-4 text-sky-100/75">
                    {member.addedBy}
                  </TableCell>
                  <TableCell className="px-5 py-4 text-xs text-sky-100/80">
                    {formatDashboardDate(member.addedAt)}
                  </TableCell>
                  <TableCell className="px-5 py-4 font-mono text-sm text-white">
                    {doneCount} / {submissions.length}
                  </TableCell>
                  <TableCell className="px-5 py-4 font-mono text-sm text-white">
                    {draftCount}
                  </TableCell>
                  <TableCell className="px-5 py-4 text-xs text-sky-100/80">
                    {formatDashboardDateTime(
                      member.lastSignInAt,
                      member.status === "invite" ? "Jamais" : "—",
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
            {juryMembers.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} className="px-5 py-8 text-center text-sm text-sky-100/60">
                  Aucun membre du jury pour le moment. Ajoute un premier membre
                  pour ouvrir l&apos;espace d&apos;évaluation.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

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
              jury. Sinon, l&apos;invitation est enregistrée jusqu&apos;à sa
              première connexion avec cet e-mail.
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
