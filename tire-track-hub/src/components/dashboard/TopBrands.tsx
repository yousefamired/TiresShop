import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useApp } from "@/contexts/AppContext";
import { Skeleton } from "@/components/ui/skeleton";

const TopBrands = () => {
  const { t } = useApp();
  const { data: inventoryItems, isLoading } = useQuery({
    queryKey: ["inventoryItems"],
    queryFn: api.getInventoryItems,
  });

  const getBrandStats = () => {
    if (!inventoryItems) return [];

    const brandCounts: Record<string, number> = {};
    let totalStock = 0;

    inventoryItems.forEach((item) => {
      const brandName =
        item.product?.tireModel?.brand?.name || item.product?.brand?.name || "Other";
      const brandCountry =
        item.product?.tireModel?.brand?.country || item.product?.brand?.country || "";
      const displayName = brandCountry ? `${brandName} (${brandCountry})` : brandName;

      brandCounts[displayName] = (brandCounts[displayName] || 0) + item.quantity;
      totalStock += item.quantity;
    });

    if (totalStock === 0) totalStock = 1;

    return Object.entries(brandCounts)
      .map(([name, sales]) => ({ name, sales, percentage: Math.round((sales / totalStock) * 100) }))
      .sort((a, b) => b.sales - a.sales)
      .slice(0, 5);
  };

  const brands = getBrandStats();

  return (
    <div className="stat-card">
      <h3 className="section-header">{t("widget.topBrands")}</h3>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-2 w-full rounded-full" />
            </div>
          ))}
        </div>
      ) : brands.length === 0 ? (
        <div className="py-6 text-center text-sm text-muted-foreground">{t("widget.noBrands")}</div>
      ) : (
        <div className="space-y-4">
          {brands.map((brand, index) => (
            <div key={brand.name}>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-bold text-foreground">
                    {index + 1}
                  </span>
                  <span className="truncate font-medium">{brand.name}</span>
                </div>
                <span className="shrink-0 text-sm text-muted-foreground">
                  {brand.sales} {t("word.units")}
                </span>
              </div>
              <div className="ms-9 h-2 overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-700"
                  style={{ width: `${brand.percentage}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TopBrands;
