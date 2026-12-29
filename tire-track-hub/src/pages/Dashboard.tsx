import { useState } from "react";
import MainLayout from "@/components/layout/MainLayout";
import StatCard from "@/components/dashboard/StatCard";
import RecentOrders from "@/components/dashboard/RecentOrders";
import LowStockAlert from "@/components/dashboard/LowStockAlert";
import TopBrands from "@/components/dashboard/TopBrands";
import InstallmentSummary from "@/components/dashboard/InstallmentSummary";
import RevenueChart, { RevenuePoint } from "@/components/dashboard/RevenueChart";
import StockStatusChart, { StockSlice } from "@/components/dashboard/StockStatusChart";
import { CountUp } from "@/components/common/CountUp";
import { Package, ShoppingCart, Users, TrendingUp, CreditCard, CalendarDays } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useApp } from "@/contexts/AppContext";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { matchesDatePreset, parseOrderDate, DatePreset } from "@/lib/date";

const Dashboard = () => {
  const { t, language } = useApp();

  const [datePreset, setDatePreset] = useState<DatePreset>("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const { data: inventoryItems, isLoading: isInvLoading } = useQuery({
    queryKey: ["inventoryItems"],
    queryFn: api.getInventoryItems,
  });
  const { data: customersData, isLoading: isCustLoading } = useQuery({
    queryKey: ["customers"],
    queryFn: () => api.getCustomers(0, 1000),
  });
  const { data: orders = [], isLoading: isOrdersLoading } = useQuery({
    queryKey: ["orders"],
    queryFn: api.getOrders,
  });
  const { data: installmentSummary } = useQuery({
    queryKey: ["installmentSummary"],
    queryFn: api.getInstallmentSummary,
  });

  const totalInventory = inventoryItems ? inventoryItems.reduce((acc, item) => acc + item.quantity, 0) : 0;

  const filteredOrders = orders.filter((order) =>
    matchesDatePreset(order.orderDate, datePreset, { startDate, endDate }),
  );

  const totalOrders = filteredOrders.length;
  const totalRevenue = filteredOrders.reduce((acc, order) => acc + (order.totalAmount || 0), 0);
  const activeCustomers = new Set(filteredOrders.map((o) => o.customerPhone).filter(Boolean)).size;
  const totalCustomers = datePreset === "all" ? (customersData?.content?.length ?? 0) : activeCustomers;

  const isLoading = isInvLoading || isCustLoading || isOrdersLoading;

  const rangeLabel =
    datePreset === "all"
      ? null
      : t(`filter.${datePreset === "week" ? "last7Days" : datePreset === "month" ? "thisMonth" : datePreset}`);

  // Revenue trend — last 14 days present in the filtered orders
  const revenueData: RevenuePoint[] = (() => {
    const map = new Map<string, { date: Date; revenue: number; orders: number }>();
    filteredOrders.forEach((o) => {
      const d = parseOrderDate(o.orderDate);
      if (isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      const existing = map.get(key);
      if (existing) {
        existing.revenue += o.totalAmount || 0;
        existing.orders += 1;
      } else {
        map.set(key, { date: new Date(d.getFullYear(), d.getMonth(), d.getDate()), revenue: o.totalAmount || 0, orders: 1 });
      }
    });
    return Array.from(map.values())
      .sort((a, b) => a.date.getTime() - b.date.getTime())
      .slice(-14)
      .map((d) => ({
        label: d.date.toLocaleDateString(language === "ar" ? "ar-EG" : "en-GB", { day: "2-digit", month: "short" }),
        revenue: d.revenue,
        orders: d.orders,
      }));
  })();

  // Stock health donut
  const stockData: StockSlice[] = (() => {
    let inStock = 0;
    let low = 0;
    let critical = 0;
    (inventoryItems || []).forEach((item) => {
      if (item.quantity >= 5) inStock += 1;
      else if (item.quantity >= 2) low += 1;
      else critical += 1;
    });
    return [
      { name: t("filter.inStock"), value: inStock, color: "hsl(var(--success))" },
      { name: t("filter.lowStock"), value: low, color: "hsl(var(--warning))" },
      { name: t("filter.critical"), value: critical, color: "hsl(var(--destructive))" },
    ];
  })();

  return (
    <MainLayout title="title.dashboard" subtitle="subtitle.dashboard">
      {/* Date filter bar */}
      <div className="mb-6 flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium text-muted-foreground">{t("filter.dateRange")}:</span>
          <Select value={datePreset} onValueChange={(val: DatePreset) => setDatePreset(val)}>
            <SelectTrigger className="h-9 w-44 text-xs">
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

        {datePreset === "custom" && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-muted-foreground">{t("filter.startDate")}:</span>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="h-9 w-36 text-xs" />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-muted-foreground">{t("filter.endDate")}:</span>
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="h-9 w-36 text-xs" />
            </div>
          </div>
        )}
      </div>

      {/* Stats grid — 5 across on xl */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard
          title={t("widget.totalInventory")}
          value={<CountUp value={totalInventory} />}
          change={t("widget.availableStockDesc")}
          changeType="positive"
          icon={Package}
          accent
          isLoading={isLoading}
        />
        <StatCard
          title={t("widget.totalOrders")}
          value={<CountUp value={totalOrders} />}
          change={rangeLabel ? `${t("title.orders")} (${rangeLabel})` : t("widget.lifetimeOrdersDesc")}
          changeType="positive"
          icon={ShoppingCart}
          isLoading={isLoading}
        />
        <StatCard
          title={t("widget.activeCustomers")}
          value={<CountUp value={totalCustomers} />}
          change={rangeLabel ? `${t("widget.activeCustomers")} (${rangeLabel})` : t("widget.registeredCustomersDesc")}
          changeType="positive"
          icon={Users}
          isLoading={isLoading}
        />
        <StatCard
          title={t("widget.revenue")}
          value={<CountUp value={totalRevenue} suffix=" EGP" compact />}
          change={rangeLabel ? `${t("widget.revenue")} (${rangeLabel})` : t("widget.revenueDesc")}
          changeType="positive"
          icon={TrendingUp}
          isLoading={isLoading}
        />
        <StatCard
          title={t("installment.totalOutstanding")}
          value={<CountUp value={Number(installmentSummary?.totalOutstanding ?? 0)} suffix=" EGP" compact />}
          change={`${installmentSummary?.ongoingCount ?? 0} ${t("installment.ongoingPlans")}`}
          changeType="neutral"
          icon={CreditCard}
          isLoading={isLoading}
        />
      </div>

      {/* Charts */}
      <div className="mb-6 grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="section-header mb-0">{t("widget.revenue")}</h3>
            {rangeLabel && <span className="text-xs font-medium text-muted-foreground">{rangeLabel}</span>}
          </div>
          <RevenueChart data={revenueData} />
        </div>
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6">
          <h3 className="section-header">{t("table.stock")}</h3>
          <StockStatusChart data={stockData} />
        </div>
      </div>

      {/* Content grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RecentOrders />
        </div>
        <div className="space-y-6">
          <LowStockAlert />
          <InstallmentSummary />
          <TopBrands />
        </div>
      </div>
    </MainLayout>
  );
};

export default Dashboard;
