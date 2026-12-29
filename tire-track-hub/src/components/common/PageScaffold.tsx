import { ReactNode } from "react";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface PageScaffoldProps {
  /** start cluster — search + filters */
  toolbar?: ReactNode;
  /** end cluster — primary actions (e.g. "Add" buttons) */
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * Formalizes the universal page anatomy: an actions bar (search/filters on the start,
 * primary actions on the end) above the page content. Replaces the copy-pasted
 * `flex flex-col gap-4 sm:flex-row ... mb-6` header on every page.
 */
export const PageScaffold = ({ toolbar, actions, children, className }: PageScaffoldProps) => (
  <div className={cn("space-y-5", className)}>
    {(toolbar || actions) && (
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">{toolbar}</div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    )}
    {children}
  </div>
);

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

/** Consistent empty state with a subtle tread texture. */
export const EmptyState = ({ icon: Icon, title, description, action, className }: EmptyStateProps) => (
  <div
    className={cn(
      "tread-pattern flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/50 px-6 py-16 text-center",
      className,
    )}
  >
    {Icon && (
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon className="h-7 w-7" />
      </div>
    )}
    <p className="text-base font-semibold text-foreground">{title}</p>
    {description && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export default PageScaffold;
