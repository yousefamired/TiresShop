import { useState } from "react";
import MainLayout from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Eye, Trash2, Filter, X, ChevronsUpDown, CreditCard, Banknote } from "lucide-react";
import { SearchInput } from "@/components/common/SearchInput";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, OrderItemRequest } from "@/lib/api";
import { showApiError } from "@/lib/errors";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useApp } from "@/contexts/AppContext";

interface FormItemRow {
  inventoryItemId: string;
  quantity: number;
  searchQuery?: string;
  isPopoverOpen?: boolean;
  productType?: "all" | "tire" | "battery";
}

interface FormServiceRow {
  serviceCatalogId: string;
  customServiceName?: string;
  quantity: number;
  price: string;
  searchQuery?: string;
  isPopoverOpen?: boolean;
}

const parseOrderDate = (dateStr: string): Date => {
  const d = new Date(dateStr);
  if (!isNaN(d.getTime())) return d;
  
  const parts = dateStr.split(" ");
  if (parts.length >= 2) {
    const dateParts = parts[0].split("-");
    if (dateParts.length === 3) {
      const year = parseInt(dateParts[0], 10);
      const month = parseInt(dateParts[1], 10) - 1;
      const day = parseInt(dateParts[2], 10);
      
      const timeParts = parts[1].split(":");
      let hours = parseInt(timeParts[0], 10);
      const minutes = parseInt(timeParts[1], 10);
      
      if (parts[2] && parts[2].toUpperCase() === "PM" && hours < 12) {
        hours += 12;
      } else if (parts[2] && parts[2].toUpperCase() === "AM" && hours === 12) {
        hours = 0;
      }
      
      return new Date(year, month, day, hours, minutes);
    }
  }
  return d;
};

/**
 * Render a stored rate fraction (e.g. 0.125) as the exact percentage that was entered at
 * creation — strips floating-point noise and trailing zeros (0.125 → "12.5",
 * 0.123456 → "12.3456", 0.07 → "7"), instead of a fixed 2-decimal approximation.
 */
const formatRate = (fraction: number | null | undefined): string => {
  const pct = (Number(fraction) || 0) * 100;
  return `${parseFloat(pct.toFixed(4))}`;
};

export interface OrderFilters {
  datePreset: "all" | "today" | "yesterday" | "week" | "month" | "custom";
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

const Orders = () => {
  const queryClient = useQueryClient();
  const { t, isRtl } = useApp();
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const [filters, setFilters] = useState<OrderFilters>(initialFilters);

  const activeFiltersCount = [
    filters.datePreset !== "all",
    filters.minAmount !== "",
    filters.maxAmount !== "",
    filters.brandName !== "all",
    filters.customerName !== "all",
  ].filter(Boolean).length;

  const formatOrderDateTime = (dateStr: string) => {
    if (!dateStr) return { date: "N/A", time: "" };
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      return {
        date: d.toLocaleDateString(),
        time: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
    }
    const parts = dateStr.split(" ");
    if (parts.length >= 2) {
      return {
        date: parts[0],
        time: parts.slice(1).join(" "),
      };
    }
    return { date: dateStr, time: "" };
  };

  // Form states
  const [customerId, setCustomerId] = useState("");
  const [isNewCustomer, setIsNewCustomer] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerPhone, setNewCustomerPhone] = useState("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [isCustomerPopoverOpen, setIsCustomerPopoverOpen] = useState(false);

  const [itemsRows, setItemsRows] = useState<FormItemRow[]>([
    { inventoryItemId: "", quantity: 1, searchQuery: "", isPopoverOpen: false, productType: "all" },
  ]);
  const [servicesRows, setServicesRows] = useState<FormServiceRow[]>([]);
  const [taxRate, setTaxRate] = useState("0");
  const [discountRate, setDiscountRate] = useState("0");
  const [targetPrice, setTargetPrice] = useState("");

  // Installment form state
  const [paymentMethod, setPaymentMethod] = useState<"full" | "installment">("full");
  const [downPayment, setDownPayment] = useState("");
  const [installmentNotes, setInstallmentNotes] = useState("");

  // Queries
  const { data: orders = [], isLoading: isOrdersLoading } = useQuery({
    queryKey: ["orders"],
    queryFn: api.getOrders,
  });

  const { data: customersData } = useQuery({
    queryKey: ["customers"],
    queryFn: () => api.getCustomers(0, 500),
  });
  const customers = customersData?.content || [];

  const { data: inventory = [] } = useQuery({
    queryKey: ["inventoryItems"],
    queryFn: api.getInventoryItems,
  });

  const { data: servicesData } = useQuery({
    queryKey: ["services"],
    queryFn: () => api.getServices(0, 1000),
  });
  const serviceCatalog = servicesData?.content || [];

  // Mutations
  const placeOrderMutation = useMutation({
    mutationFn: api.placeOrder,
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["inventoryItems"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardInfo"] });
      queryClient.invalidateQueries({ queryKey: ["customers"] });

      // Chain installment plan creation if user chose installment
      if (paymentMethod === "installment" && data?.id) {
        api.createInstallmentPlan({
          orderId: data.id,
          downPayment: downPayment ? Number(downPayment) : undefined,
          notes: installmentNotes || undefined,
        }).then(() => {
          queryClient.invalidateQueries({ queryKey: ["installments"] });
          queryClient.invalidateQueries({ queryKey: ["orders"] });
          toast.success(t("installment.planCreated"));
        }).catch((err: any) => {
          toast.error(t("msg.installmentPartialFail"));
        });
      } else {
        toast.success(t("msg.orderPlaced"));
      }

      setIsCreateOpen(false);
      // Reset form
      setCustomerId("");
      setIsNewCustomer(false);
      setNewCustomerName("");
      setNewCustomerPhone("");
      setCustomerSearch("");
      setItemsRows([{ inventoryItemId: "", quantity: 1 }]);
      setServicesRows([]);
      setTaxRate("0");
      setDiscountRate("0");
      setTargetPrice("");
      setPaymentMethod("full");
      setDownPayment("");
      setInstallmentNotes("");
    },
    onError: (error: any) => {
      showApiError(error);
    },
  });

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    
    let custName = "";
    let custPhone = "";
    let custId: number | undefined = undefined;

    if (isNewCustomer) {
      if (!newCustomerName.trim() || !newCustomerPhone.trim()) {
        toast.error(t("msg.enterNewCustomer"));
        return;
      }
      custName = newCustomerName.trim();
      custPhone = newCustomerPhone.trim();
    } else {
      if (!customerId) {
        toast.error(t("msg.selectCustomer"));
        return;
      }
      const selectedCust = customers.find((c) => c.id?.toString() === customerId);
      if (!selectedCust) {
        toast.error(t("msg.customerNotFound"));
        return;
      }
      custName = selectedCust.name;
      custPhone = selectedCust.phone;
      custId = selectedCust.id;
    }

    // Validate and build items payload
    const validItemsRows = itemsRows.filter(r => r.inventoryItemId !== "");
    const itemsPayload: OrderItemRequest[] = [];
    for (const row of validItemsRows) {
      const invItem = inventory.find((i) => i.id.toString() === row.inventoryItemId);
      if (!invItem) {
        toast.error(t("msg.stockItemNotFound"));
        return;
      }
      if (row.quantity <= 0) {
        toast.error(t("msg.quantityGreaterZero"));
        return;
      }
      if (row.quantity > invItem.quantity) {
        toast.error(`${t("msg.insufficientStockFor")} ${invItem.itemCode}. ${t("msg.available")}: ${invItem.quantity}`);
        return;
      }
      itemsPayload.push({
        productId: invItem.product.id,
        quantity: row.quantity,
      });
    }

    const validServicesRows = servicesRows.filter(r => r.serviceCatalogId !== "" || (r.customServiceName && r.customServiceName.trim() !== ""));
    const servicesPayload: any[] = [];
    for (const row of validServicesRows) {
      if (row.quantity <= 0) {
        toast.error(t("msg.serviceQuantityGreaterZero"));
        return;
      }
      if (!row.price || Number(row.price) < 0) {
        toast.error(t("msg.validServicePrice"));
        return;
      }
      if (row.serviceCatalogId) {
        servicesPayload.push({
          serviceCatalogId: Number(row.serviceCatalogId),
          quantity: row.quantity,
          price: Number(row.price),
        });
      } else if (row.customServiceName) {
        servicesPayload.push({
          customServiceName: row.customServiceName,
          quantity: row.quantity,
          price: Number(row.price),
        });
      }
    }

    if (itemsPayload.length === 0 && servicesPayload.length === 0) {
      toast.error(t("msg.addAtLeastOneItem"));
      return;
    }

    placeOrderMutation.mutate({
      customerId: custId,
      customerName: custName,
      customerPhone: custPhone,
      items: itemsPayload,
      services: servicesPayload,
      taxRate: Number(taxRate) / 100,
      discountRate: Number(discountRate) / 100,
    });
  };

  const handleAddRow = () => {
    setItemsRows((prev) => [...prev, { inventoryItemId: "", quantity: 1, searchQuery: "", isPopoverOpen: false, productType: "all" }]);
  };

  const handleAddServiceRow = () => {
    setServicesRows((prev) => [...prev, { serviceCatalogId: "", quantity: 1, price: "", searchQuery: "", isPopoverOpen: false }]);
  };

  const handleRemoveRow = (index: number) => {
    setItemsRows((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleRowChange = (index: number, field: keyof FormItemRow, value: any) => {
    setItemsRows((prev) => {
      const newRows = [...prev];
      newRows[index] = { ...newRows[index], [field]: value };
      return newRows;
    });
  };

  const handleRemoveServiceRow = (index: number) => {
    setServicesRows((prev) => prev.filter((_, i) => i !== index));
  };

  const handleServiceRowChange = (index: number, field: keyof FormServiceRow, value: any) => {
    setServicesRows((prev) => {
      const newRows = [...prev];
      newRows[index] = { ...newRows[index], [field]: value };
      return newRows;
    });
  };

  // Helper calculations
  const calculateSubtotal = () => {
    let subtotal = 0;
    itemsRows.forEach((row) => {
      const item = inventory.find((i) => i.id.toString() === row.inventoryItemId);
      if (item) {
        subtotal += item.price * row.quantity;
      }
    });

    servicesRows.forEach((row) => {
      if (row.price && row.quantity > 0) {
        subtotal += Number(row.price) * row.quantity;
      }
    });
    return subtotal;
  };

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    const taxVal = subtotal * (Number(taxRate) / 100);
    const discVal = subtotal * (Number(discountRate) / 100);
    return subtotal + taxVal - discVal;
  };

  // Enter a target final price → derive the discount % automatically.
  // target = subtotal*(1+tax) - subtotal*disc  =>  disc = (subtotal*(1+tax) - target) / subtotal
  const applyFinalPrice = (value: string) => {
    setTargetPrice(value);
    const subtotal = calculateSubtotal();
    const target = Number(value);
    if (!subtotal || value === "" || Number.isNaN(target)) return;
    const taxFrac = Number(taxRate) / 100;
    let discPct = ((subtotal * (1 + taxFrac) - target) / subtotal) * 100;
    discPct = Math.max(0, Math.min(100, discPct));
    setDiscountRate(String(Number(discPct.toFixed(4))));
  };

  const filteredOrders = orders.filter((order) => {
    // 1. Search Query Filter
    const customer = order.customerName || "";
    const phone = order.customerPhone || "";
    const idString = `ord-${order.id}`;
    const matchesSearch =
      customer.toLowerCase().includes(searchQuery.toLowerCase()) ||
      phone.includes(searchQuery) ||
      idString.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    // 2. Date Preset / Custom Filter
    if (filters.datePreset !== "all") {
      const orderDate = parseOrderDate(order.orderDate);
      if (isNaN(orderDate.getTime())) return false;
      
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      
      if (filters.datePreset === "today") {
        if (orderDate < startOfToday) return false;
      } else if (filters.datePreset === "yesterday") {
        const startOfYesterday = new Date(startOfToday);
        startOfYesterday.setDate(startOfYesterday.getDate() - 1);
        if (orderDate < startOfYesterday || orderDate >= startOfToday) return false;
      } else if (filters.datePreset === "week") {
        const oneWeekAgo = new Date(now);
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
        if (orderDate < oneWeekAgo) return false;
      } else if (filters.datePreset === "month") {
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        if (orderDate < startOfMonth) return false;
      } else if (filters.datePreset === "custom") {
        if (filters.startDate) {
          const start = new Date(filters.startDate);
          start.setHours(0, 0, 0, 0);
          if (orderDate < start) return false;
        }
        if (filters.endDate) {
          const end = new Date(filters.endDate);
          end.setHours(23, 59, 59, 999);
          if (orderDate > end) return false;
        }
      }
    }

    // 3. Price Filter
    if (filters.minAmount && order.totalAmount < Number(filters.minAmount)) return false;
    if (filters.maxAmount && order.totalAmount > Number(filters.maxAmount)) return false;

    // 4. Customer Filter
    if (filters.customerName !== "all" && order.customerName !== filters.customerName) return false;

    // 5. Brand Filter
    if (filters.brandName !== "all") {
      const hasBrand = order.items?.some((item: any) =>
        item.productName?.toLowerCase().includes(filters.brandName.toLowerCase())
      );
      if (!hasBrand) return false;
    }

    return true;
  });

  const uniqueBrands = Array.from(
    new Set(
      orders.flatMap((o: any) => o.items?.map((item: any) => item.productName?.split(" ")[0]) || [])
    )
  ).filter(Boolean) as string[];

  const uniqueCustomers = Array.from(
    new Set(orders.map((o: any) => o.customerName))
  ).filter(Boolean) as string[];

  return (
    <MainLayout title="title.orders" subtitle="subtitle.orders">
      {/* Actions Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
        <div className="flex flex-1 gap-3 items-center">
          <SearchInput value={searchQuery} onChange={setSearchQuery} placeholder={t("search.placeholder")} className="flex-1 sm:max-w-md" />

          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="relative gap-2 h-10">
                <Filter className="h-4 w-4" />
                <span>{t("filter.filters")}</span>
                {activeFiltersCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                    {activeFiltersCount}
                  </span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-4 space-y-4" align="start">
              <div className="flex items-center justify-between border-b pb-2">
                <h4 className="font-semibold text-sm">{t("filter.filterOrders")}</h4>
                {activeFiltersCount > 0 && (
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => setFilters(initialFilters)}
                    className="h-auto p-0 text-muted-foreground text-xs hover:text-primary"
                  >
                    {t("filter.reset")}
                  </Button>
                )}
              </div>

              {/* Date Filter */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">{t("filter.dateRange")}</label>
                <Select
                  value={filters.datePreset}
                  onValueChange={(val: any) => setFilters(prev => ({ ...prev, datePreset: val }))}
                >
                  <SelectTrigger className="w-full h-9 text-xs">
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

              {/* Custom Date Inputs */}
              {filters.datePreset === "custom" && (
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-medium text-muted-foreground">{t("filter.startDate")}</label>
                    <Input
                      type="date"
                      value={filters.startDate}
                      onChange={(e) => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
                      className="h-9 text-xs px-2"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-medium text-muted-foreground">{t("filter.endDate")}</label>
                    <Input
                      type="date"
                      value={filters.endDate}
                      onChange={(e) => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
                      className="h-9 text-xs px-2"
                    />
                  </div>
                </div>
              )}

              {/* Price Filter */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">{t("filter.orderValue")}</label>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    type="number"
                    placeholder="Min"
                    value={filters.minAmount}
                    onChange={(e) => setFilters(prev => ({ ...prev, minAmount: e.target.value }))}
                    className="h-9 text-xs px-2"
                  />
                  <Input
                    type="number"
                    placeholder="Max"
                    value={filters.maxAmount}
                    onChange={(e) => setFilters(prev => ({ ...prev, maxAmount: e.target.value }))}
                    className="h-9 text-xs px-2"
                  />
                </div>
              </div>

              {/* Brand Filter */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">{t("filter.brand")}</label>
                <Select
                  value={filters.brandName}
                  onValueChange={(val) => setFilters(prev => ({ ...prev, brandName: val }))}
                >
                  <SelectTrigger className="w-full h-9 text-xs">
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

              {/* Customer Filter */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">{t("filter.customer")}</label>
                <Select
                  value={filters.customerName}
                  onValueChange={(val) => setFilters(prev => ({ ...prev, customerName: val }))}
                >
                  <SelectTrigger className="w-full h-9 text-xs">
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
              size="sm"
              onClick={() => setFilters(initialFilters)}
              className="h-10 px-3 text-muted-foreground hover:text-destructive gap-1"
            >
              <X className="h-4 w-4" />
              <span className="text-xs font-medium">{t("filter.clear")}</span>
            </Button>
          )}
        </div>

        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 me-2" />
              {t("btn.placeOrder")}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{t("title.orders")}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handlePlaceOrder} className="space-y-4 py-2">
              {/* Customer Select */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <Label htmlFor="order-customer">{t("table.customer")}</Label>
                  <Button
                    type="button"
                    variant="link"
                    className="h-auto p-0 text-xs text-primary font-medium font-mono"
                    onClick={() => {
                      setIsNewCustomer(!isNewCustomer);
                      setCustomerId("");
                    }}
                  >
                    {isNewCustomer ? t("filter.chooseExisting") : t("filter.newCustomer")}
                  </Button>
                </div>
                
                {!isNewCustomer ? (
                  <Popover open={isCustomerPopoverOpen} onOpenChange={setIsCustomerPopoverOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        id="order-customer"
                        variant="outline"
                        role="combobox"
                        aria-expanded={isCustomerPopoverOpen}
                        className="w-full justify-between font-normal text-left h-10 text-xs"
                      >
                        <span>
                          {customerId 
                            ? `${customers.find(c => c.id?.toString() === customerId)?.name} (${customers.find(c => c.id?.toString() === customerId)?.phone})` 
                            : t("label.selectRegisteredCustomer")}
                        </span>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-80 p-2 space-y-2 max-h-[300px] overflow-y-auto" align="start">
                      <Input
                        placeholder={t("search.customers") || "Search customers..."}
                        value={customerSearch}
                        onChange={(e) => setCustomerSearch(e.target.value)}
                        className="h-9 text-xs"
                      />
                      <div className="space-y-1">
                        {customers.filter(c => 
                          c.name.toLowerCase().includes(customerSearch.toLowerCase()) || 
                          c.phone.includes(customerSearch)
                        ).length === 0 ? (
                          <div className="p-2 text-center text-xs text-muted-foreground">
                            {t("word.noCustomers")}
                          </div>
                        ) : (
                          customers.filter(c => 
                            c.name.toLowerCase().includes(customerSearch.toLowerCase()) || 
                            c.phone.includes(customerSearch)
                          ).map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => {
                                setCustomerId(c.id!.toString());
                                setIsCustomerPopoverOpen(false);
                              }}
                              className={`w-full text-left p-2 rounded text-xs hover:bg-muted flex justify-between items-center ${customerId === c.id!.toString() ? "bg-muted font-semibold" : ""}`}
                            >
                              <span className="capitalize">{c.name}</span>
                              <span className="font-mono text-muted-foreground">{c.phone}</span>
                            </button>
                          ))
                        )}
                      </div>
                    </PopoverContent>
                  </Popover>
                ) : (
                  <div className="space-y-3 p-3 bg-muted/40 border border-dashed rounded-lg">
                    <div className="flex justify-between items-center border-b border-border pb-1">
                      <span className="text-xs font-semibold text-muted-foreground">{t("filter.createNewCustomer")}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label htmlFor="new-customer-name" className="text-[10px]">{t("label.customerName")}</Label>
                        <Input
                          id="new-customer-name"
                          placeholder={t("label.customerName")}
                          value={newCustomerName}
                          onChange={(e) => setNewCustomerName(e.target.value)}
                          className="h-9 text-xs"
                          required
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="new-customer-phone" className="text-[10px]">{t("label.customerPhone")}</Label>
                        <Input
                          id="new-customer-phone"
                          placeholder={t("label.customerPhone")}
                          value={newCustomerPhone}
                          onChange={(e) => setNewCustomerPhone(e.target.value)}
                          className="h-9 text-xs"
                          required
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Items Section */}
              <div className="space-y-3 pt-2">
                <div className="flex justify-between items-center">
                  <Label>{t("label.productsOrdered")}</Label>
                  <Button type="button" variant="outline" size="sm" onClick={handleAddRow}>
                    {t("btn.addItem")}
                  </Button>
                </div>

                {itemsRows.map((row, index) => {
                  const selectedStockItem = inventory.find(
                    (i) => i.id.toString() === row.inventoryItemId
                  );

                  const rowSearch = row.searchQuery || "";
                  const filteredTireOptions = inventory.filter((i) => {
                    if (i.quantity <= 0) return false;
                    
                    const isBattery = !!i.product?.voltage;
                    const pType = row.productType || "all";
                    if (pType === "tire" && isBattery) return false;
                    if (pType === "battery" && !isBattery) return false;

                    const brandName = i.product?.tireModel?.brand?.name || i.product?.brand?.name || "";
                    const sizeSpec = i.product?.width 
                      ? `${i.product.width}/${i.product.aspectRatio}R${i.product.diameter}`
                      : `${i.product?.voltage}V ${i.product?.capacityAh}Ah`;
                    const fullName = `${brandName} - ${sizeSpec} - ${i.itemCode}`.toLowerCase();
                    return fullName.includes(rowSearch.toLowerCase());
                  });

                  return (
                    <div key={index} className="flex gap-2 items-end border-b border-border pb-3">
                      <div className="flex-1 space-y-2">
                        <Label className="text-xs">{t("label.productStockPrice")}</Label>
                        <Popover 
                          open={!!row.isPopoverOpen} 
                          onOpenChange={(open) => handleRowChange(index, "isPopoverOpen", open)}
                        >
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              role="combobox"
                              className="w-full justify-between font-normal text-left h-10 text-xs"
                            >
                              <span className="truncate max-w-[280px]">
                                {row.inventoryItemId 
                                  ? (() => {
                                      const i = inventory.find(x => x.id.toString() === row.inventoryItemId);
                                      if (!i) return t("label.chooseTire");
                                      const brandName = i.product?.tireModel?.brand?.name || i.product?.brand?.name || "";
                                      const sizeSpec = i.product?.width 
                                        ? `${i.product.width}/${i.product.aspectRatio}R${i.product.diameter}`
                                        : `${i.product?.voltage}V ${i.product?.capacityAh}Ah`;
                                      return `${brandName} - ${sizeSpec} - ${i.itemCode} (${i.price} EGP, Qty: ${i.quantity})`;
                                    })()
                                  : t("label.chooseProduct")}
                              </span>
                              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-96 p-2 space-y-2 max-h-[300px] overflow-y-auto" align="start">
                            <div className="grid grid-cols-3 gap-1 bg-secondary/50 p-1 rounded-md">
                              <Button
                                type="button"
                                variant={(!row.productType || row.productType === "all") ? "default" : "ghost"}
                                size="sm"
                                className={`h-7 text-xs ${(!row.productType || row.productType === "all") ? "shadow-sm" : ""}`}
                                onClick={() => handleRowChange(index, "productType", "all")}
                              >
                                {t("filter.all")}
                              </Button>
                              <Button
                                type="button"
                                variant={row.productType === "tire" ? "default" : "ghost"}
                                size="sm"
                                className={`h-7 text-xs ${row.productType === "tire" ? "shadow-sm" : ""}`}
                                onClick={() => handleRowChange(index, "productType", "tire")}
                              >
                                {t("nav.tires") || "Tires"}
                              </Button>
                              <Button
                                type="button"
                                variant={row.productType === "battery" ? "default" : "ghost"}
                                size="sm"
                                className={`h-7 text-xs ${row.productType === "battery" ? "shadow-sm" : ""}`}
                                onClick={() => handleRowChange(index, "productType", "battery")}
                              >
                                {t("nav.batteries") || "Batteries"}
                              </Button>
                            </div>
                            <Input
                              placeholder={t("search.inventory") || "Search products..."}
                              value={row.searchQuery || ""}
                              onChange={(e) => handleRowChange(index, "searchQuery", e.target.value)}
                              className="h-9 text-xs"
                            />
                            <div className="space-y-1">
                              {filteredTireOptions.length === 0 ? (
                                <div className="p-2 text-center text-xs text-muted-foreground">
                                  {t("word.noProducts") || "No products found"}
                                </div>
                              ) : (
                                filteredTireOptions.map((i) => {
                                  const brandName = i.product?.tireModel?.brand?.name || i.product?.brand?.name || "";
                                  const sizeSpec = i.product?.width 
                                    ? `${i.product.width}/${i.product.aspectRatio}R${i.product.diameter}`
                                    : `${i.product?.voltage}V ${i.product?.capacityAh}Ah`;
                                  return (
                                    <button
                                      key={i.id}
                                      type="button"
                                      onClick={() => {
                                        handleRowChange(index, "inventoryItemId", i.id.toString());
                                        handleRowChange(index, "isPopoverOpen", false);
                                      }}
                                      className={`w-full text-left p-2 rounded text-xs hover:bg-muted flex justify-between items-center ${row.inventoryItemId === i.id.toString() ? "bg-muted font-semibold" : ""}`}
                                    >
                                      <span>{brandName} - {sizeSpec}</span>
                                      <span className="font-mono text-muted-foreground">{i.itemCode} ({i.price} EGP, Qty: {i.quantity})</span>
                                    </button>
                                  );
                                })
                              )}
                            </div>
                          </PopoverContent>
                        </Popover>
                      </div>

                      <div className="w-24 space-y-2">
                        <Label className="text-xs">{t("label.quantity")}</Label>
                        <Input
                          type="number"
                          min="1"
                          max={selectedStockItem?.quantity || 100}
                          value={row.quantity}
                          onChange={(e) =>
                            handleRowChange(index, "quantity", Number(e.target.value))
                          }
                          required
                        />
                      </div>

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-destructive h-9 w-9"
                        onClick={() => handleRemoveRow(index)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  );
                })}
              </div>

              {/* Services Section */}
              <div className="space-y-3 pt-4 border-t border-border">
                <div className="flex justify-between items-center">
                  <Label>{t("word.services") || "Services"}</Label>
                  <Button type="button" variant="outline" size="sm" onClick={handleAddServiceRow}>
                    {t("word.addServices") || "Add Service"}
                  </Button>
                </div>

                {servicesRows.map((row, index) => {
                  const rowSearch = row.searchQuery || "";
                  const filteredServices = serviceCatalog.filter(s => 
                    s.name.toLowerCase().includes(rowSearch.toLowerCase())
                  );

                  return (
                    <div key={index} className="flex gap-2 items-end border-b border-border pb-3">
                      <div className="flex-1 space-y-2">
                        <Label className="text-xs">Service</Label>
                        <Popover 
                          open={!!row.isPopoverOpen} 
                          onOpenChange={(open) => handleServiceRowChange(index, "isPopoverOpen", open)}
                        >
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              role="combobox"
                              className="w-full justify-between font-normal text-left h-10 text-xs"
                            >
                              <span className="truncate">
                                {row.serviceCatalogId 
                                  ? (() => {
                                      const s = serviceCatalog.find(x => x.id?.toString() === row.serviceCatalogId);
                                      return s ? s.name : "Choose Service";
                                    })()
                                  : row.customServiceName 
                                    ? row.customServiceName 
                                    : "Choose Service"}
                              </span>
                              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-80 p-2 space-y-2" align="start">
                            <Input
                              placeholder="Search services..."
                              value={row.searchQuery || ""}
                              onChange={(e) => handleServiceRowChange(index, "searchQuery", e.target.value)}
                              className="h-9 text-xs"
                            />
                            <div className="space-y-1 max-h-40 overflow-y-auto">
                              {filteredServices.length === 0 && !rowSearch.trim() ? (
                                <div className="p-2 text-center text-xs text-muted-foreground">No services found. Type a name to add a custom service.</div>
                              ) : (
                                <>
                                  {filteredServices.map(s => (
                                    <button
                                      key={s.id}
                                      type="button"
                                      onClick={() => {
                                        handleServiceRowChange(index, "serviceCatalogId", s.id!.toString());
                                        handleServiceRowChange(index, "customServiceName", "");
                                        handleServiceRowChange(index, "isPopoverOpen", false);
                                        if (!row.price && s.price) {
                                          handleServiceRowChange(index, "price", s.price.toString());
                                        }
                                      }}
                                      className={`w-full text-left p-2 rounded text-xs hover:bg-muted ${row.serviceCatalogId === s.id?.toString() ? "bg-muted font-semibold" : ""}`}
                                    >
                                      <div className="flex justify-between items-center w-full">
                                        <span>{s.name}</span>
                                        <span className="text-muted-foreground">{s.price > 0 ? `${s.price} EGP` : ""}</span>
                                      </div>
                                    </button>
                                  ))}
                                  {rowSearch.trim() && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        handleServiceRowChange(index, "serviceCatalogId", "");
                                        handleServiceRowChange(index, "customServiceName", rowSearch.trim());
                                        handleServiceRowChange(index, "isPopoverOpen", false);
                                      }}
                                      className={`w-full text-left p-2 rounded text-xs text-primary font-medium hover:bg-muted mt-2 border border-primary border-dashed bg-primary/5 ${
                                        row.customServiceName === rowSearch.trim() ? "bg-primary/10 font-semibold" : ""
                                      }`}
                                    >
                                      + Use custom: "{rowSearch.trim()}"
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          </PopoverContent>
                        </Popover>
                      </div>

                      <div className="w-24 space-y-2">
                        <Label className="text-xs">{t("label.price")}</Label>
                        <Input
                          type="number"
                          step="any"
                          min="0"
                          value={row.price}
                          placeholder="e.g. 150"
                          onChange={(e) => handleServiceRowChange(index, "price", e.target.value)}
                          required
                        />
                      </div>

                      <div className="w-20 space-y-2">
                        <Label className="text-xs">{t("label.quantity")}</Label>
                        <Input
                          type="number"
                          min="1"
                          value={row.quantity}
                          onChange={(e) => handleServiceRowChange(index, "quantity", Number(e.target.value))}
                          required
                        />
                      </div>

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-destructive h-9 w-9"
                        onClick={() => handleRemoveServiceRow(index)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  );
                })}
              </div>

              {/* Tax & Discount rates */}
              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="space-y-2">
                  <Label htmlFor="tax-rate">{t("word.taxRate")}</Label>
                  <Input
                    id="tax-rate"
                    type="number"
                    step="any"
                    min="0"
                    max="100"
                    value={taxRate}
                    onChange={(e) => setTaxRate(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="discount-rate">{t("word.discountRate")}</Label>
                  <Input
                    id="discount-rate"
                    type="number"
                    step="any"
                    min="0"
                    max="100"
                    value={discountRate}
                    onChange={(e) => {
                      setTargetPrice("");
                      setDiscountRate(e.target.value);
                    }}
                  />
                </div>
              </div>

              {/* Enter a target final price → auto-calculate the discount % */}
              <div className="space-y-1.5 pt-2">
                <Label htmlFor="final-price">{t("word.finalPrice")}</Label>
                <Input
                  id="final-price"
                  type="number"
                  step="any"
                  min="0"
                  placeholder={calculateSubtotal().toLocaleString()}
                  value={targetPrice}
                  onChange={(e) => applyFinalPrice(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">{t("word.finalPriceHint")}</p>
              </div>

              {/* Payment Method */}
              <div className="space-y-3 pt-4 border-t border-border">
                <Label>{t("installment.paymentMethod")}</Label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("full")}
                    className={`flex items-center gap-2 p-3 rounded-lg border text-sm font-medium transition-all ${
                      paymentMethod === "full"
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border hover:border-primary/50 text-muted-foreground"
                    }`}
                  >
                    <Banknote className="h-4 w-4" />
                    {t("installment.payNow")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("installment")}
                    className={`flex items-center gap-2 p-3 rounded-lg border text-sm font-medium transition-all ${
                      paymentMethod === "installment"
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border hover:border-primary/50 text-muted-foreground"
                    }`}
                  >
                    <CreditCard className="h-4 w-4" />
                    {t("installment.payInstallments")}
                  </button>
                </div>

                {paymentMethod === "installment" && (
                  <div className="space-y-3 p-3 bg-amber-500/5 border border-amber-500/20 rounded-lg">
                    <div className="space-y-1">
                      <Label htmlFor="down-payment" className="text-xs">
                        {t("installment.downPaymentOptional")}
                      </Label>
                      <Input
                        id="down-payment"
                        type="number"
                        step="any"
                        min="0"
                        placeholder="0"
                        value={downPayment}
                        onChange={(e) => setDownPayment(e.target.value)}
                        className="h-9 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="inst-notes" className="text-xs">{t("installment.notes")}</Label>
                      <Input
                        id="inst-notes"
                        placeholder={t("installment.notesPlaceholder")}
                        value={installmentNotes}
                        onChange={(e) => setInstallmentNotes(e.target.value)}
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-border flex justify-between items-center">
                <span className="text-sm font-semibold">{t("word.total")}:</span>
                <span className="text-xl font-bold text-primary">
                  {calculateTotal().toLocaleString()} EGP
                </span>
              </div>

              <DialogFooter className="pt-4">
                <DialogClose asChild>
                  <Button type="button" variant="outline">
                    {t("btn.cancel")}
                  </Button>
                </DialogClose>
                <Button type="submit" disabled={placeOrderMutation.isPending}>
                  {placeOrderMutation.isPending ? t("btn.creating") : t("word.placeOrderBtn")}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Detail Dialog */}
      <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("title.orderDetails") || "Order Details"} (ORD-{selectedOrder?.id})</DialogTitle>
          </DialogHeader>
          {selectedOrder && (
            <div className="space-y-4 py-2">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-muted-foreground block">{t("table.customer")}:</span>
                  <span className="font-semibold capitalize">{selectedOrder.customerName}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">{t("table.phone")}:</span>
                  <span className="font-mono">{selectedOrder.customerPhone}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">{t("table.orderDate")}:</span>
                  <span>
                    {(() => {
                      const { date, time } = formatOrderDateTime(selectedOrder.orderDate);
                      return time ? `${date} ${time}` : date;
                    })()}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">{t("word.total")}:</span>
                  <span className="font-bold text-primary">
                    {selectedOrder.totalAmount.toLocaleString()} EGP
                  </span>
                </div>
              </div>

              {/* Price breakdown (only when a tax or discount was applied) */}
              {selectedOrder.subTotal != null &&
                (((selectedOrder.discountAmount ?? 0) > 0) || ((selectedOrder.taxAmount ?? 0) > 0)) && (
                <div className="rounded-lg bg-muted/40 p-3 space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{t("word.subtotal")}</span>
                    <span>{selectedOrder.subTotal.toLocaleString()} EGP</span>
                  </div>
                  {(selectedOrder.discountAmount ?? 0) > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>{t("word.discount")} ({formatRate(selectedOrder.discountRate)}%)</span>
                      <span>− {(selectedOrder.discountAmount ?? 0).toLocaleString()} EGP</span>
                    </div>
                  )}
                  {(selectedOrder.taxAmount ?? 0) > 0 && (
                    <div className="flex justify-between text-muted-foreground">
                      <span>{t("word.tax")} ({formatRate(selectedOrder.taxRate)}%)</span>
                      <span>+ {(selectedOrder.taxAmount ?? 0).toLocaleString()} EGP</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold pt-1 border-t border-border">
                    <span>{t("word.total")}</span>
                    <span className="text-primary">{selectedOrder.totalAmount.toLocaleString()} EGP</span>
                  </div>
                </div>
              )}

              {/* Installment Info */}
              {selectedOrder.hasInstallmentPlan && (
                <div className="border border-amber-500/30 bg-amber-500/5 rounded-lg p-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-4 w-4 text-amber-500" />
                    <span className="text-sm font-semibold text-amber-600">{t("installment.orderInstallment")}</span>
                    <StatusBadge variant={selectedOrder.installmentStatus === "PAID" ? "success" : "warning"} className="ms-auto">
                      {selectedOrder.installmentStatus === "PAID" ? t("installment.paid") : t("installment.ongoing")}
                    </StatusBadge>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="text-center">
                      <div className="text-muted-foreground">{t("installment.totalAmount")}</div>
                      <div className="font-bold">{selectedOrder.totalAmount?.toLocaleString()} EGP</div>
                    </div>
                    <div className="text-center">
                      <div className="text-muted-foreground">{t("installment.paidAmount")}</div>
                      <div className="font-bold text-green-600">{(selectedOrder.installmentPaidAmount ?? 0).toLocaleString()} EGP</div>
                    </div>
                    <div className="text-center">
                      <div className="text-muted-foreground">{t("installment.remaining")}</div>
                      <div className="font-bold text-amber-600">{(selectedOrder.installmentRemainingAmount ?? 0).toLocaleString()} EGP</div>
                    </div>
                  </div>
                </div>
              )}

              <div className="border-t border-border pt-3">
                <p className="font-semibold text-sm mb-2">{t("label.itemsServicesOrdered") || "Items & Services Ordered:"}</p>
                <div className="space-y-2">
                  {selectedOrder.items?.map((item: any, idx: number) => (
                    <div key={`item-${idx}`} className="flex justify-between items-center text-sm font-mono">
                      <span>
                        {item.quantity}x {item.productName}
                      </span>
                      <span>{item.price.toLocaleString()} EGP</span>
                    </div>
                  ))}
                  {selectedOrder.services?.map((svc: any, idx: number) => (
                    <div key={`svc-${idx}`} className="flex justify-between items-center text-sm font-mono text-primary">
                      <span>
                        {svc.quantity}x {svc.serviceName}
                      </span>
                      <span>{svc.price.toLocaleString()} EGP</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <DialogClose asChild>
              <Button>Close</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Orders Table */}
      {isOrdersLoading ? (
        <div className="py-12 text-center text-muted-foreground">
          {t("widget.loading")}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground">
          {t("widget.noOrders")}
        </div>
      ) : (
        <div className="stat-card overflow-hidden">
          <table className="data-table">
            <thead>
              <tr>
                <th className={isRtl ? "text-right" : "text-left"}>{t("table.orderId")}</th>
                <th className={isRtl ? "text-right" : "text-left"}>{t("table.customer")}</th>
                <th className={isRtl ? "text-right" : "text-left"}>{t("table.phone")}</th>
                <th className={isRtl ? "text-right" : "text-left"}>{t("table.items")}</th>
                <th className={isRtl ? "text-right" : "text-left"}>{t("word.total")}</th>
                <th className={isRtl ? "text-right" : "text-left"}>{t("table.status")}</th>
                <th className={isRtl ? "text-right" : "text-left"}>{t("table.orderDate")}</th>
                <th className={isRtl ? "text-right" : "text-left"}>{t("table.actions")}</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((order) => (
                <tr key={order.id}>
                  <td className="font-mono font-medium text-primary">
                    ORD-{order.id}
                  </td>
                  <td className="font-medium capitalize">{order.customerName}</td>
                  <td className="text-muted-foreground font-mono">{order.customerPhone}</td>
                  <td>
                    <div className="text-sm font-bold">
                      {order.itemsQuantity}
                    </div>
                  </td>
                  <td className="font-bold">{order.totalAmount.toLocaleString()} EGP</td>
                  <td>
                    {order.hasInstallmentPlan ? (
                      <StatusBadge variant={order.installmentStatus === "PAID" ? "success" : "warning"}>
                        <CreditCard className="h-3 w-3" />
                        {order.installmentStatus === "PAID" ? t("installment.paid") : t("installment.ongoing")}
                      </StatusBadge>
                    ) : (
                      <StatusBadge variant="success" dot>
                        {t("installment.paid")}
                      </StatusBadge>
                    )}
                  </td>
                  <td className="text-muted-foreground whitespace-nowrap">
                    {(() => {
                      const { date, time } = formatOrderDateTime(order.orderDate);
                      return (
                        <div className="flex items-center gap-2">
                          <span>{date}</span>
                          {time && (
                            <span className="text-xs font-medium bg-muted text-muted-foreground px-1.5 py-0.5 rounded">
                              {time}
                            </span>
                          )}
                        </div>
                      );
                    })()}
                  </td>
                  <td>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => {
                          setSelectedOrder(order);
                          setIsDetailOpen(true);
                        }}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </MainLayout>
  );
};

export default Orders;
