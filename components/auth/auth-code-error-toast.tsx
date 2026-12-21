"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { toastError } from "@/components/ui/toast";

export function AuthCodeErrorToast() {
  const searchParams = useSearchParams();
  const message = searchParams.get("message");

  useEffect(() => {
    toastError(message || "Code d’autorisation manquant.", "Erreur", "auth-code-error");
  }, [message]);

  return null;
}
