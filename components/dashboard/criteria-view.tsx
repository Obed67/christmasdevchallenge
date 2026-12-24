"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { AccessRestricted } from "@/components/dashboard/access-restricted";
import { AdminRowActions } from "@/components/dashboard/admin-row-actions";
import { canAccessRoute } from "@/lib/dashboard/access";
import { useDashboardMutations } from "@/lib/dashboard/client-mutations";
import { DashboardDataTable } from "@/components/dashboard/data-table";
import type { DashboardTableFeatures } from "@/components/dashboard/data-table-features";
import type { ColumnDef } from "@tanstack/react-table";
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
import type { CriterionRecord, DashboardUser } from "@/lib/dashboard/types";

const SHEET_CLASS =
  "w-full overflow-y-auto border-[#6a87a3] bg-[#4d6d8c] text-[#f2f7fb] sm:max-w-xl [&_[data-slot=sheet-title]]:text-[#f2f7fb] [&_[data-slot=sheet-description]]:text-[#c5d4e2]";

export function CriteriaView({
  user,
  criteria,
}: {
  user: DashboardUser;
  criteria: CriterionRecord[];
}) {
  const { addCriterion, removeCriterion } = useDashboardMutations();
  const isAdmin = user.effectiveRole === "admin";
  const [criterionOpen, setCriterionOpen] = React.useState(false);
  const [newCritName, setNewCritName] = React.useState("");
  const [newCritDesc, setNewCritDesc] = React.useState("");
  const [newCritMax, setNewCritMax] = React.useState("20");

  const columns = React.useMemo<ColumnDef<DashboardTableFeatures, CriterionRecord>[]>(() => {
    const base: ColumnDef<DashboardTableFeatures, CriterionRecord>[] = [
      {
        accessorKey: "name",
        header: "Critère",
        cell: ({ row }) => (
          <span className="font-medium text-white">{row.original.name}</span>
        ),
      },
      {
        accessorKey: "description",
        header: "Description",
        cell: ({ row }) => (
          <span className="whitespace-normal text-sky-100/75">
            {row.original.description || "—"}
          </span>
        ),
      },
      {
        accessorKey: "maxScore",
        header: "Barème",
        cell: ({ row }) => (
          <span className="font-mono text-sky-200">/ {row.original.maxScore}</span>
        ),
      },
    ];

    if (!isAdmin) return base;

    return [
      ...base,
      {
        id: "action",
        header: "Action",
        meta: { className: "text-right" },
        cell: ({ row }) =>
          !row.original.isDefault ? (
            <AdminRowActions
              label={`Actions pour le critère ${row.original.name}`}
              actions={[
                {
                  kind: "delete",
                  title: "Supprimer ce critère",
                  description: `Le critère « ${row.original.name} » sera retiré du barème. Les notes déjà enregistrées pour ce critère ne seront plus prises en compte.`,
                  successTitle: "Critère supprimé",
                  onConfirm: () => removeCriterion(row.original.id),
                },
              ]}
            />
          ) : (
            <span className="text-xs text-sky-100/45">Par défaut</span>
          ),
      },
    ];
  }, [isAdmin, removeCriterion]);

  if (!canAccessRoute(user.effectiveRole, "criteres")) {
    return (
      <AccessRestricted
        currentRole={user.effectiveRole}
        requiredDescription="le jury et les administrateurs"
      />
    );
  }

  async function handleAddCriterion(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    try {
      const res = await addCriterion({
        name: newCritName,
        description: newCritDesc,
        maxScore: Number(newCritMax) || 20,
      });
      if (!res.ok) {
        toastError(res.message, "Critère invalide");
        return;
      }
      toastSuccess(res.message, "Critère ajouté");
      setNewCritName("");
      setNewCritDesc("");
      setNewCritMax("20");
      setCriterionOpen(false);
    } catch (error) {
      toastError(getErrorMessage(error));
    }
  }

  const maxTotal = criteria.reduce((sum, criterion) => sum + criterion.maxScore, 0);

  return (
    <div className="min-w-0 space-y-6 sm:space-y-7">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-4xl">
            Critères{" "}
            <span className="serif-italic font-normal text-sky-200">d&apos;évaluation</span>
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-sky-100/75 sm:text-base">
            {isAdmin
              ? "Consulte le barème, ajoute un critère complémentaire ou retire ceux qui ne sont pas des critères de base."
              : "Voici le barème utilisé pour noter les sapins. Tu peux le lire ici avant d'évaluer."}
          </p>
        </div>
        {isAdmin ? (
          <Button
            type="button"
            onClick={() => setCriterionOpen(true)}
            className="h-10 w-full rounded-full bg-white px-5 text-sm font-medium text-[#050a1a] hover:bg-white/90 sm:w-auto"
          >
            <Plus className="size-4" aria-hidden="true" />
            Ajouter un critère
          </Button>
        ) : null}
      </header>

      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
        <div className="criteria-glass h-fit min-w-0 rounded-2xl px-3 py-3 sm:px-4 sm:py-4">
          <p className="text-xs text-sky-100/65">Critères</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-white">{criteria.length}</p>
        </div>
        <div className="criteria-glass h-fit min-w-0 rounded-2xl px-3 py-3 sm:px-4 sm:py-4">
          <p className="text-xs text-sky-100/65">Total du barème</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-white">{maxTotal}</p>
        </div>
      </div>

      <DashboardDataTable
        columns={columns}
        data={criteria}
        getRowId={(row) => row.id}
        emptyMessage="Aucun critère d'évaluation n'est encore configuré."
      />

      {isAdmin ? (
        <Sheet open={criterionOpen} onOpenChange={setCriterionOpen}>
          <SheetContent className={SHEET_CLASS}>
            <SheetHeader>
              <SheetTitle>Ajouter un critère</SheetTitle>
              <SheetDescription>
                Les trois critères de base restent actifs. Tu peux en ajouter
                d&apos;autres avant la délibération.
              </SheetDescription>
            </SheetHeader>
            <form onSubmit={handleAddCriterion} className="flex min-h-0 flex-1 flex-col">
              <div className="space-y-4 px-4">
                <div className="space-y-1.5">
                  <Label htmlFor="crit-name" className="text-[#f2f7fb]">
                    Nom du critère
                  </Label>
                  <Input
                    id="crit-name"
                    type="text"
                    required
                    value={newCritName}
                    onChange={(e) => setNewCritName(e.target.value)}
                    placeholder="Ex. : Ambiance sonore & interactions"
                    className="h-10 border-[#6a87a3] bg-[#456684] text-[#f2f7fb] placeholder:text-[#c5d4e2]"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="crit-desc" className="text-[#f2f7fb]">
                    Description courte
                  </Label>
                  <Input
                    id="crit-desc"
                    type="text"
                    value={newCritDesc}
                    onChange={(e) => setNewCritDesc(e.target.value)}
                    placeholder="Ce que le jury observe sur ce point"
                    className="h-10 border-[#6a87a3] bg-[#456684] text-[#f2f7fb] placeholder:text-[#c5d4e2]"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="crit-max" className="text-[#f2f7fb]">
                    Barème maximum
                  </Label>
                  <Input
                    id="crit-max"
                    type="number"
                    min={5}
                    max={100}
                    value={newCritMax}
                    onChange={(e) => setNewCritMax(e.target.value)}
                    className="h-10 w-28 border-[#6a87a3] bg-[#456684] font-mono text-[#f2f7fb]"
                  />
                </div>
              </div>
              <SheetFooter>
                <Button
                  type="submit"
                  className="h-10 rounded-full bg-[#f2f7fb] text-[#1b3148] hover:bg-white"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  Ajouter le critère
                </Button>
              </SheetFooter>
            </form>
          </SheetContent>
        </Sheet>
      ) : null}
    </div>
  );
}
