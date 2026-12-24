import type { CriterionRecord } from "@/lib/dashboard/types";

export const DEFAULT_PUBLIC_CRITERIA: CriterionRecord[] = [
  {
    id: "crit-presentation",
    name: "Présentation du sapin",
    description: "Qualité visuelle, mise en scène, ambiance et soin du rendu final.",
    maxScore: 20,
    isDefault: false,
  },
  {
    id: "crit-creativite",
    name: "Créativité",
    description: "Originalité du concept, interactions, animations ou approche 2D/3D.",
    maxScore: 20,
    isDefault: false,
  },
  {
    id: "crit-ergonomie",
    name: "Ergonomie",
    description: "Fluidité, lisibilité, accessibilité et confort sur mobile et desktop.",
    maxScore: 20,
    isDefault: false,
  },
  {
    id: "crit-intention",
    name: "Intention et cohérence",
    description: "Le concept est clair. Animations, couleurs et interactions vont dans le même sens.",
    maxScore: 15,
    isDefault: false,
  },
  {
    id: "crit-maitrise",
    name: "Maîtrise du projet",
    description: "Le dépôt est lisible, le README explique les choix, le rendu correspond au code.",
    maxScore: 15,
    isDefault: false,
  },
  {
    id: "crit-soin",
    name: "Soin des détails",
    description: "Finitions, retours au clic, sons, surprises, états vides ou messages.",
    maxScore: 10,
    isDefault: false,
  },
];
