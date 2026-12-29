import { ReactNode } from "react";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

interface StatCardProps {
  title: string;
  value: ReactNode;
  change?: string;
  changeType?: "positive" | "negative" | "neutral";
  icon: LucideIcon;
  accent?: boolean;
  isLoading?: boolean;
  className?: string;
}

const changeColor: Record<NonNullable<StatCardProps["changeType"]>, string> = {
  positive: "text-success",
  negative: "text-destructive",
  neutral: "text-muted-foreground",
};

const StatCard = ({
  title,
  value,
  change,
  changeType = "neutral",
  icon: Icon,
  accent = false,
  isLoading,
  className,
}: StatCardProps) => (
  <div className={cn("stat-card", accent && "stat-card-accent", className)}>
    <div className="flex items-start justify-between gap-3">
      <p className="line-clamp-2 text-sm font-medium leading-tight text-muted-foreground">{title}</p>
      <div
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
          accent ? "bg-primary text-primary-foreground shadow-sm shadow-primary/30" : "bg-secondary text-foreground",
        )}
      >
        <Icon className="h-5 w-5" />
      </div>
    </div>

    {isLoading ? (
      <Skeleton className="mt-3 h-8 w-28" />
    ) : (
      <p className="mt-3 truncate text-2xl font-bold tracking-tight text-foreground">{value}</p>
    )}
    {change && !isLoading && <p className={cn("mt-1 text-xs font-medium", changeColor[changeType])}>{change}</p>}
  </div>
);

export default StatCard;
