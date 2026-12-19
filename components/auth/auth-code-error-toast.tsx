"use client";

import { useEffect } from "react";
import { toastError } from "@/components/ui/toast";

export function AuthCodeErrorToast() {
  useEffect(() => {
    toastError(
      "Le lien de confirmation ou la connexion Google n'a pas pu être finalisé. Réessaie depuis la page d'inscription.",
      "Erreur",
      "auth-code-error",
    );
  }, []);

  return null;
}
