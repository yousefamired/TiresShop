import { useState } from "react";
import { Filter, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { api, OrderDTO } from "@/lib/api";
import { useNavigate } from "react-router-dom";
import { useApp } from "@/contexts/AppContext";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DataTable, DataTableColumn } from "@/components/common/DataTable";
import { StatusBadge } from "@/components/common/StatusBadge";
import { matchesDatePreset, formatOrderDateTime, DatePreset } from "@/lib/date";

interface OrderFilters {
  datePreset: DatePreset;
  startDate: string;
  endDate: string;
  minAmount: string;
  maxAmount: string;
  brandName: string;
  customerName: string;
}

const initialFilters: OrderFilters = {
  datePreset: "all",
  startDate: "",
  endDate: "",
  minAmount: "",
  maxAmount: "",
  brandName: "all",
  customerName: "all",
};

const RecentOrders = () => {
  const navigate = useNavigate();
  const { t, language } = useApp();
  const { data: orders, isLoading } = useQuery({ queryKey: ["orders"], queryFn: api.getOrders });

  const [filters, setFilters] = useState<OrderFilters>(initialFilters);

  const activeFiltersCount = [
    filters.datePreset !== "all",
    filters.minAmount !== "",
    filters.maxAmount !== "",
    filters.brandName !== "all",
    filters.customerName !== "all",
  ].filter(Boolean).length;

  const filteredOrders = (orders ?? []).filter((order) => {
    if (!matchesDatePreset(order.orderDate, filters.datePreset, { startDate: filters.startDate, endDate: filters.endDate }))
      return false;
    if (filters.minAmount && order.totalAmount < Number(filters.minAmount)) return false;
    if (filters.maxAmount && order.totalAmount > Number(filters.maxAmount)) return false;
    if (filters.customerName !== "all" && order.customerName !== filters.customerName) return false;
    if (filters.brandName !== "all") {
      const hasBrand = order.items?.some((item) =>
        item.productName?.toLowerCase().includes(filters.brandName.toLowerCase()),
      );
      if (!hasBrand) return false;
    }
    return true;
  });

  const recentOrders = [...filteredOrders].sort((a, b) => b.id - a.id).slice(0, 5);

  const uniqueBrands = Array.from(
    new Set((orders ?? []).flatMap((o) => o.items?.map((item) => item.productName?.split(" ")[0]) || [])),
  ).filter(Boolean) as string[];

  const uniqueCustomers = Array.from(new Set((orders ?? []).map((o) => o.customerName))).filter(Boolean) as string[];

  const orderStatus = (order: OrderDTO) => {
    if (order.hasInstallmentPlan) {
      return order.installmentStatus === "PAID"
        ? { variant: "success" as const, label: t("installment.paid") }
        : { variant: "warning" as const, label: t("installment.ongoing") };
    }
    return { variant: "success" as const, label: t("installment.paid") };
  };

  const columns: DataTableColumn<OrderDTO>[] = [
    { key: "id", header: t("table.orderId"), cell: (o) => <span className="font-mono font-medium text-primary">ORD-{o.id}</span> },
    { key: "customer", header: t("table.customer"), cell: (o) => <span className="capitalize">{o.customerName}</span> },
    { key: "items", header: t("table.items"), align: "center", cell: (o) => o.itemsQuantity },
    {
      key: "total",
      header: t("word.total"),
      align: "end",
      cell: (o) => <span className="font-medium">{o.totalAmount.toLocaleString()} EGP</span>,
    },
    { key: "status", header: t("table.status"), cell: (o) => {
        const s = orderStatus(o);
        return <StatusBadge variant={s.variant} dot>{s.label}</StatusBadge>;
      } },
    {
      key: "date",
      header: t("table.orderDate"),
      cell: (o) => <span className="whitespace-nowrap text-muted-foreground">{formatOrderDateTime(o.orderDate, language)}</span>,
    },
  ];

  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h3 className="section-header mb-0">{t("widget.recentOrders")}</h3>
        <div className="flex items-center gap-1.5">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="sm" className="relative h-8 gap-1.5 px-2">
                <Filter className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t("filter.filters")}</span>
                {activeFiltersCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground">
                    {activeFiltersCount}
                  </span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 space-y-4 p-4" align="end">
              <div className="flex items-center justify-between border-b pb-2">
                <h4 className="text-sm font-semibold">{t("filter.filterOrders")}</h4>
                {activeFiltersCount > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setFilters(initialFilters)}
                    className="h-auto p-0 text-xs text-muted-foreground hover:text-primary"
                  >
                    {t("filter.reset")}
                  </Button>
                )}
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">{t("filter.dateRange")}</label>
                <Select value={filters.datePreset} onValueChange={(val: DatePreset) => setFilters((p) => ({ ...p, datePreset: val }))}>
                  <SelectTrigger className="h-8 w-full text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("filter.allTime")}</SelectItem>
                    <SelectItem value="today">{t("filter.today")}</SelectItem>
                    <SelectItem value="yesterday">{t("filter.yesterday")}</SelectItem>
                    <SelectItem value="week">{t("filter.last7Days")}</SelectItem>
                    <SelectItem value="month">{t("filter.thisMonth")}</SelectItem>
                    <SelectItem value="custom">{t("filter.customRange")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {filters.datePreset === "custom" && (
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-medium text-muted-foreground">{t("filter.startDate")}</label>
                    <Input type="date" value={filters.startDate} onChange={(e) => setFilters((p) => ({ ...p, startDate: e.target.value }))} className="h-8 px-2 text-xs" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-medium text-muted-foreground">{t("filter.endDate")}</label>
                    <Input type="date" value={filters.endDate} onChange={(e) => setFilters((p) => ({ ...p, endDate: e.target.value }))} className="h-8 px-2 text-xs" />
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">{t("filter.orderValue")}</label>
                <div className="grid grid-cols-2 gap-2">
                  <Input type="number" placeholder="Min" value={filters.minAmount} onChange={(e) => setFilters((p) => ({ ...p, minAmount: e.target.value }))} className="h-8 px-2 text-xs" />
                  <Input type="number" placeholder="Max" value={filters.maxAmount} onChange={(e) => setFilters((p) => ({ ...p, maxAmount: e.target.value }))} className="h-8 px-2 text-xs" />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">{t("filter.brand")}</label>
                <Select value={filters.brandName} onValueChange={(val) => setFilters((p) => ({ ...p, brandName: val }))}>
                  <SelectTrigger className="h-8 w-full text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("filter.allBrands")}</SelectItem>
                    {uniqueBrands.map((brand) => (
                      <SelectItem key={brand} value={brand}>
                        {brand}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">{t("filter.customer")}</label>
                <Select value={filters.customerName} onValueChange={(val) => setFilters((p) => ({ ...p, customerName: val }))}>
                  <SelectTrigger className="h-8 w-full text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("filter.allCustomers")}</SelectItem>
                    {uniqueCustomers.map((name) => (
                      <SelectItem key={name} value={name}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </PopoverContent>
          </Popover>

          {activeFiltersCount > 0 && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setFilters(initialFilters)}
              className="h-8 w-8 text-muted-foreground hover:text-destructive"
              title={t("filter.clearFilters")}
            >
              <X className="h-4 w-4" />
            </Button>
          )}

          <Button variant="ghost" size="sm" onClick={() => navigate("/orders")}>
            {t("btn.viewAll")}
          </Button>
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={recentOrders}
        getRowKey={(o) => o.id}
        isLoading={isLoading}
        loadingRows={5}
        empty={t("widget.noOrders")}
        onRowClick={() => navigate("/orders")}
        className="border-0 shadow-none"
      />
    </div>
  );
};

export default RecentOrders;
