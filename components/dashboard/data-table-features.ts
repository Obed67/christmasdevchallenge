import { tableFeatures } from "@tanstack/react-table";

export const dashboardTableFeatures = tableFeatures({
  columnMeta: {} as { className?: string },
});

export type DashboardTableFeatures = typeof dashboardTableFeatures;
