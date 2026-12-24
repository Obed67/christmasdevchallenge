"use client";

import * as React from "react";
import { MoreHorizontal, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLinkItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toastError, toastSuccess } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/errors";

export type AdminRowAction =
  | {
      kind: "item";
      label: string;
      icon?: React.ReactNode;
      onSelect: () => void;
    }
  | {
      kind: "link";
      label: string;
      href: string;
      icon?: React.ReactNode;
    }
  | {
      kind: "delete";
      label?: string;
      title: string;
      description: string;
      successTitle?: string;
      onConfirm: () => Promise<{ ok: boolean; message: string }>;
    };

export function AdminRowActions({
  label,
  actions,
}: {
  label: string;
  actions: AdminRowAction[];
}) {
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const deleteAction = actions.find((action) => action.kind === "delete");

  async function handleConfirm() {
    if (!deleteAction || deleteAction.kind !== "delete") return;
    setPending(true);
    try {
      const result = await deleteAction.onConfirm();
      if (!result.ok) {
        toastError(result.message, "Suppression impossible");
        return;
      }
      toastSuccess(result.message, deleteAction.successTitle ?? "Supprimé");
      setConfirmOpen(false);
    } catch (error) {
      toastError(getErrorMessage(error));
    } finally {
      setPending(false);
    }
  }

  if (actions.length === 0) return null;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={label}
              className="text-sky-100/75 hover:bg-white/10 hover:text-white"
            />
          }
        >
          <MoreHorizontal className="size-4" aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          {actions.map((action, index) => {
            if (action.kind === "delete") {
              return (
                <React.Fragment key={`delete-${action.title}`}>
                  {index > 0 ? <DropdownMenuSeparator /> : null}
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => setConfirmOpen(true)}
                  >
                    <Trash2 aria-hidden="true" />
                    {action.label ?? "Supprimer"}
                  </DropdownMenuItem>
                </React.Fragment>
              );
            }

            if (action.kind === "link") {
              return (
                <DropdownMenuLinkItem key={action.href} href={action.href}>
                  {action.icon}
                  {action.label}
                </DropdownMenuLinkItem>
              );
            }

            return (
              <DropdownMenuItem key={action.label} onClick={action.onSelect}>
                {action.icon}
                {action.label}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>

      {deleteAction && deleteAction.kind === "delete" ? (
        <AlertDialog
          open={confirmOpen}
          onOpenChange={(nextOpen) => {
            if (pending) return;
            setConfirmOpen(nextOpen);
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{deleteAction.title}</AlertDialogTitle>
              <AlertDialogDescription>
                {deleteAction.description}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel
                disabled={pending}
                className="h-10 rounded-full border-white/20 bg-transparent text-[#f2f7fb] hover:bg-white/10"
              >
                Annuler
              </AlertDialogCancel>
              <AlertDialogAction
                type="button"
                disabled={pending}
                onClick={() => void handleConfirm()}
                className="h-10 rounded-full bg-rose-100 text-rose-950 hover:bg-white"
              >
                {pending ? "Suppression…" : "Supprimer"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}
    </>
  );
}
