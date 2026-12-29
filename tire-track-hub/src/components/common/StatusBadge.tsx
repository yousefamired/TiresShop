import { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type StatusVariant = "success" | "warning" | "destructive" | "primary" | "info" | "neutral";

const variantStyles: Record<StatusVariant, string> = {
  success: "bg-success/10 text-success ring-success/20",
  warning: "bg-warning/10 text-warning ring-warning/20",
  destructive: "bg-destructive/10 text-destructive ring-destructive/20",
  primary: "bg-primary/10 text-primary ring-primary/20",
  info: "bg-chart-2/10 text-chart-2 ring-chart-2/20",
  neutral: "bg-muted text-muted-foreground ring-border",
};

const dotStyles: Record<StatusVariant, string> = {
  success: "bg-success",
  warning: "bg-warning",
  destructive: "bg-destructive",
  primary: "bg-primary",
  info: "bg-chart-2",
  neutral: "bg-muted-foreground",
};

interface StatusBadgeProps {
  variant?: StatusVariant;
  children: ReactNode;
  dot?: boolean;
  className?: string;
}

/** Unified status pill — replaces `.badge-*` utilities and ad-hoc `bg-green-100`/`bg-amber-100` pills. */
export const StatusBadge = ({ variant = "neutral", children, dot, className }: StatusBadgeProps) => (
  <span
    className={cn(
      "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
      variantStyles[variant],
      className,
    )}
  >
    {dot && <span className={cn("h-1.5 w-1.5 rounded-full", dotStyles[variant])} />}
    {children}
  </span>
);

export default StatusBadge;
