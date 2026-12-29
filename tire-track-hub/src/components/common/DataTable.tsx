import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

export interface DataTableColumn<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  align?: "start" | "center" | "end";
  /** extra classes on the <td> */
  className?: string;
  /** extra classes on the <th> */
  headerClassName?: string;
  /** hide the column entirely (e.g. responsive trimming) */
  hidden?: boolean;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowKey: (row: T, index: number) => string | number;
  isLoading?: boolean;
  loadingRows?: number;
  empty?: ReactNode;
  onRowClick?: (row: T) => void;
  className?: string;
}

const alignClass = { start: "text-start", center: "text-center", end: "text-end" } as const;

/**
 * One table to rule them all — replaces both the `.data-table` markup and the bespoke
 * `<table className="w-full text-sm">` used across pages. RTL-aware (logical text-start/end),
 * with built-in skeleton loading and empty states.
 */
export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  isLoading,
  loadingRows = 6,
  empty,
  onRowClick,
  className,
}: DataTableProps<T>) {
  const cols = columns.filter((c) => !c.hidden);

  return (
    <div className={cn("overflow-hidden rounded-xl border border-border bg-card shadow-sm", className)}>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40">
              {cols.map((c) => (
                <th
                  key={c.key}
                  className={cn(
                    "px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground",
                    alignClass[c.align ?? "start"],
                    c.headerClassName,
                  )}
                >
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: loadingRows }).map((_, r) => (
                <tr key={r} className="border-b border-border last:border-0">
                  {cols.map((c) => (
                    <td key={c.key} className={cn("px-4 py-3", c.className)}>
                      <Skeleton
                        className={cn(
                          "h-4 w-full max-w-[8rem]",
                          c.align === "end" && "ms-auto",
                          c.align === "center" && "mx-auto",
                        )}
                      />
                    </td>
                  ))}
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={cols.length} className="px-4 py-12 text-center text-sm text-muted-foreground">
                  {empty ?? "No data found."}
                </td>
              </tr>
            ) : (
              rows.map((row, i) => (
                <tr
                  key={getRowKey(row, i)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    "border-b border-border transition-colors last:border-0 hover:bg-muted/50",
                    onRowClick && "cursor-pointer",
                  )}
                >
                  {cols.map((c) => (
                    <td
                      key={c.key}
                      className={cn("px-4 py-3 align-middle", alignClass[c.align ?? "start"], c.className)}
                    >
                      {c.cell(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default DataTable;
