"use client";

import {
  useTable,
  type ColumnDef,
  type RowData,
} from "@tanstack/react-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  dashboardTableFeatures,
  type DashboardTableFeatures,
} from "@/components/dashboard/data-table-features";
import { cn } from "@/lib/utils";

export function DashboardDataTable<TData extends RowData>({
  columns,
  data,
  emptyMessage,
  getRowId,
}: {
  columns: ColumnDef<DashboardTableFeatures, TData>[];
  data: TData[];
  emptyMessage: string;
  getRowId?: (row: TData, index: number) => string;
}) {
  const table = useTable({
    features: dashboardTableFeatures,
    columns,
    data,
    getRowId,
  });

  return (
    <div className="criteria-glass w-full max-w-full min-w-0 overflow-hidden rounded-[1.5rem] sm:rounded-[1.75rem]">
      <Table containerClassName="dashboard-data-table-scroll">
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id} className="hover:bg-transparent">
              {headerGroup.headers.map((header) => (
                <TableHead
                  key={header.id}
                  className={cn(
                    "px-3 py-3 sm:px-5 sm:py-3.5",
                    header.column.columnDef.meta?.className,
                  )}
                >
                  {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.length ? (
            table.getRowModel().rows.map((row) => (
              <TableRow key={row.id}>
                {row.getAllCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    className={cn(
                      "px-3 py-3 sm:px-5 sm:py-4",
                      cell.column.columnDef.meta?.className,
                    )}
                  >
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell
                colSpan={columns.length}
                className="px-3 py-8 text-center text-sm whitespace-normal text-sky-100/60 sm:px-5"
              >
                {emptyMessage}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
