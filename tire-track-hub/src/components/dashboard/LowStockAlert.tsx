import { AlertTriangle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useNavigate } from "react-router-dom";
import { useApp } from "@/contexts/AppContext";

const LowStockAlert = () => {
  const navigate = useNavigate();
  const { t } = useApp();
  const { data: inventoryItems, isLoading } = useQuery({
    queryKey: ["inventoryItems"],
    queryFn: api.getInventoryItems,
  });

  const lowStockItems = inventoryItems ? inventoryItems.filter((item) => item.quantity < 5) : [];

  return (
    <div className="stat-card border-warning/30 bg-warning/5">
      <div className="mb-4 flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-warning/15">
          <AlertTriangle className="h-4 w-4 text-warning" />
        </div>
        <h3 className="section-header mb-0">{t("widget.lowStock")}</h3>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      ) : lowStockItems.length === 0 ? (
        <div className="py-6 text-center text-sm text-muted-foreground">{t("widget.noAlerts")}</div>
      ) : (
        <div className="space-y-2.5">
          {lowStockItems.slice(0, 5).map((item) => {
            const brandName =
              item.product?.tireModel?.brand?.name || item.product?.brand?.name || t("word.unknown");
            const brandCountry =
              item.product?.tireModel?.brand?.country || item.product?.brand?.country || "";
            const brand = brandCountry ? `${brandName} (${brandCountry})` : brandName;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-card p-3"
              >
                <div className="min-w-0">
                  <p className="truncate font-mono text-sm font-medium">{item.itemCode}</p>
                  <p className="truncate text-xs text-muted-foreground">{brand}</p>
                </div>
                <div className="text-end">
                  <p className="text-lg font-bold text-warning">{item.quantity}</p>
                  <p className="whitespace-nowrap text-[10px] text-muted-foreground">{t("word.minThreshold")}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Button
        className="mt-4 w-full justify-center gap-2"
        variant="outline"
        onClick={() => navigate("/inventory")}
      >
        {t("btn.manageInventory")}
        <ArrowRight className="h-4 w-4 rtl:rotate-180" />
      </Button>
    </div>
  );
};

export default LowStockAlert;
