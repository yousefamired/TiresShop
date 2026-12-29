import { useState } from "react";
import MainLayout from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Filter, Pencil, Package } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, InventoryItem } from "@/lib/api";
import { showApiError } from "@/lib/errors";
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
import { cn } from "@/lib/utils";
import { PageScaffold } from "@/components/common/PageScaffold";
import { SearchInput } from "@/components/common/SearchInput";
import { DataTable, DataTableColumn } from "@/components/common/DataTable";
import { EntityCombobox, ComboboxOption } from "@/components/common/EntityCombobox";
import { StatusBadge, StatusVariant } from "@/components/common/StatusBadge";

type StockStatus = "in-stock" | "low-stock" | "critical";

const statusMeta: Record<StockStatus, { variant: StatusVariant; labelKey: string }> = {
  "in-stock": { variant: "success", labelKey: "filter.inStock" },
  "low-stock": { variant: "warning", labelKey: "filter.lowStock" },
  critical: { variant: "destructive", labelKey: "filter.critical" },
};

const getStockStatus = (qty: number): StockStatus => {
  if (qty >= 5) return "in-stock";
  if (qty >= 2) return "low-stock";
  return "critical";
};

const brandOf = (item: InventoryItem) => {
  const name = item.product?.tireModel?.brand?.name || item.product?.brand?.name || "";
  const country = item.product?.tireModel?.brand?.country || item.product?.brand?.country || "";
  return { name, country, display: country ? `${name} (${country})` : name };
};

const sizeOf = (item: InventoryItem) => {
  if (item.product?.width) {
    return `${item.product.width}/${item.product.aspectRatio} ${item.product.construction || "R"}${item.product.diameter}`;
  }
  if (item.product?.voltage) {
    return `${item.product.voltage}V ${item.product.capacityAh}Ah`;
  }
  return "N/A";
};

const Inventory = () => {
  const queryClient = useQueryClient();
  const { t } = useApp();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [productTypeFilter, setProductTypeFilter] = useState<"all" | "tire" | "battery">("all");
  const [isAddOpen, setIsAddOpen] = useState(false);

  // Add-stock form
  const [stockProductType, setStockProductType] = useState<"tire" | "battery">("tire");
  const [productId, setProductId] = useState("");
  const [price, setPrice] = useState("");
  const [originalPrice, setOriginalPrice] = useState("");
  const [quantity, setQuantity] = useState("");

  // Edit form
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editPrice, setEditPrice] = useState("");
  const [editOriginalPrice, setEditOriginalPrice] = useState("");
  const [editQuantity, setEditQuantity] = useState("");

  const { data: inventory = [], isLoading: isInventoryLoading } = useQuery({
    queryKey: ["inventoryItems"],
    queryFn: api.getInventoryItems,
  });
  const { data: tiresData } = useQuery({ queryKey: ["tires"], queryFn: () => api.getTires(0, 1000) });
  const tires = tiresData?.content || [];
  const { data: batteries = [] } = useQuery({ queryKey: ["batteries"], queryFn: api.getBatteries });

  const tireOptions: ComboboxOption[] = tires.map((tObj) => ({
    value: tObj.id!,
    label: `${tObj.brandName} — ${tObj.width}/${tObj.aspectRatio}R${tObj.diameter}`,
    sublabel: tObj.itemCode,
  }));
  const batteryOptions: ComboboxOption[] = batteries.map((bObj) => ({
    value: bObj.id!,
    label: `${bObj.brandName} — ${bObj.modelName}`,
    sublabel: `${bObj.voltage}V · ${bObj.capacityAh}Ah`,
  }));

  const resetAddForm = () => {
    setProductId("");
    setPrice("");
    setOriginalPrice("");
    setQuantity("");
  };

  const addStockMutation = useMutation({
    mutationFn: (data: { productId: number; price: number; originalPrice?: number; quantity: number }) =>
      stockProductType === "battery" ? api.addBatteryStock(data) : api.addTireStock(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventoryItems"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardInfo"] });
      toast.success(t("msg.stockAdded"));
      setIsAddOpen(false);
      resetAddForm();
    },
    onError: (error) => showApiError(error),
  });

  const handleAddStock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productId || !price || !quantity) {
      toast.error(t("msg.fillRequired"));
      return;
    }
    addStockMutation.mutate({
      productId: Number(productId),
      price: Number(price),
      originalPrice: originalPrice ? Number(originalPrice) : undefined,
      quantity: Number(quantity),
    });
  };

  const handleOpenEdit = (item: InventoryItem) => {
    setEditingItem(item);
    setEditPrice(item.price.toString());
    setEditOriginalPrice(item.originalPrice != null ? item.originalPrice.toString() : "");
    setEditQuantity(item.quantity.toString());
    setIsEditOpen(true);
  };

  const editInventoryItemMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: { price: number; quantity: number; originalPrice?: number } }) =>
      api.patchInventoryItem(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventoryItems"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardInfo"] });
      toast.success(t("msg.stockUpdated"));
      setIsEditOpen(false);
      setEditingItem(null);
    },
    onError: (error) => showApiError(error),
  });

  const handleEditInventoryItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editPrice || !editQuantity || !editingItem) {
      toast.error(t("msg.priceQuantityRequired"));
      return;
    }
    editInventoryItemMutation.mutate({
      id: editingItem.id,
      data: {
        price: Number(editPrice),
        originalPrice: editOriginalPrice ? Number(editOriginalPrice) : undefined,
        quantity: Number(editQuantity),
      },
    });
  };

  const filteredInventory = inventory.filter((item) => {
    const { name, country } = brandOf(item);
    const model = item.product?.tireModel?.name || item.product?.modelName || "";
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      name.toLowerCase().includes(q) ||
      country.toLowerCase().includes(q) ||
      model.toLowerCase().includes(q) ||
      (item.itemCode || "").toLowerCase().includes(q);

    const matchesStatus = statusFilter === "all" || getStockStatus(item.quantity) === statusFilter;

    const isBattery = !!item.product?.voltage;
    const matchesType =
      productTypeFilter === "all" || (productTypeFilter === "battery" ? isBattery : !isBattery);

    return matchesSearch && matchesStatus && matchesType;
  });

  const typeTabs: { key: "all" | "tire" | "battery"; label: string }[] = [
    { key: "all", label: t("filter.all") },
    { key: "tire", label: t("nav.tires") },
    { key: "battery", label: t("nav.batteries") },
  ];

  const columns: DataTableColumn<InventoryItem>[] = [
    { key: "code", header: t("table.itemCode"), cell: (item) => <span className="font-mono font-medium text-primary">{item.itemCode}</span> },
    { key: "brand", header: t("table.brand"), cell: (item) => brandOf(item).display || t("word.unknown") },
    { key: "model", header: t("table.model"), cell: (item) => item.product?.tireModel?.name || item.product?.modelName || t("word.unknown") },
    { key: "size", header: t("table.size"), cell: (item) => <span className="font-mono text-sm">{sizeOf(item)}</span> },
    { key: "qty", header: t("table.quantity"), align: "center", cell: (item) => <span className="font-bold">{item.quantity}</span> },
    { key: "price", header: t("table.price"), align: "end", cell: (item) => `${item.price.toLocaleString()} EGP` },
    {
      key: "orig",
      header: t("label.originalPrice"),
      align: "end",
      cell: (item) => <span className="text-muted-foreground">{item.originalPrice != null ? `${item.originalPrice.toLocaleString()} EGP` : "—"}</span>,
    },
    {
      key: "status",
      header: t("table.status"),
      cell: (item) => {
        const s = getStockStatus(item.quantity);
        return <StatusBadge variant={statusMeta[s].variant} dot>{t(statusMeta[s].labelKey)}</StatusBadge>;
      },
    },
    {
      key: "actions",
      header: t("table.actions"),
      align: "end",
      cell: (item) => (
        <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => handleOpenEdit(item)}>
          <Pencil className="h-4 w-4" />
        </Button>
      ),
    },
  ];

  const productOptions = stockProductType === "tire" ? tireOptions : batteryOptions;

  return (
    <MainLayout title="title.inventory" subtitle="subtitle.inventory">
      <PageScaffold
        toolbar={
          <>
            <SearchInput value={searchQuery} onChange={setSearchQuery} placeholder={t("search.inventory")} />
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-44">
                <Filter className="me-2 h-4 w-4" />
                <SelectValue placeholder={t("table.status")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("filter.allStatus")}</SelectItem>
                <SelectItem value="in-stock">{t("filter.inStock")}</SelectItem>
                <SelectItem value="low-stock">{t("filter.lowStock")}</SelectItem>
                <SelectItem value="critical">{t("filter.critical")}</SelectItem>
              </SelectContent>
            </Select>
            <div className="grid grid-cols-3 gap-1 rounded-md bg-secondary/60 p-1">
              {typeTabs.map((tab) => (
                <Button
                  key={tab.key}
                  type="button"
                  variant={productTypeFilter === tab.key ? "default" : "ghost"}
                  size="sm"
                  className={cn("h-8 text-xs", productTypeFilter === tab.key && "shadow-sm")}
                  onClick={() => setProductTypeFilter(tab.key)}
                >
                  {tab.label}
                </Button>
              ))}
            </div>
          </>
        }
        actions={
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="me-2 h-4 w-4" />
                {t("btn.addStock")}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t("title.addUpdateStock")}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleAddStock} className="space-y-4 py-2">
                <div className="space-y-2">
                  <Label>{t("label.productType")}</Label>
                  <div className="grid grid-cols-2 gap-1 rounded-lg bg-secondary/60 p-1">
                    {(["tire", "battery"] as const).map((type) => (
                      <Button
                        key={type}
                        type="button"
                        variant={stockProductType === type ? "default" : "ghost"}
                        size="sm"
                        className={cn("w-full", stockProductType === type && "shadow-sm")}
                        onClick={() => {
                          setStockProductType(type);
                          setProductId("");
                        }}
                      >
                        {type === "tire" ? t("nav.tires") : t("nav.batteries")}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>{t("label.selectProduct")}</Label>
                  <EntityCombobox
                    options={productOptions}
                    value={productId}
                    onChange={(v) => setProductId(String(v))}
                    placeholder={stockProductType === "tire" ? t("label.chooseTire") : t("label.chooseBattery")}
                    searchPlaceholder={stockProductType === "tire" ? t("search.tires") : t("search.batteries")}
                    emptyText={stockProductType === "tire" ? t("word.noTires") : t("word.noBatteries")}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="stock-price">{t("label.price")}</Label>
                    <Input id="stock-price" type="number" placeholder="e.g. 3500" value={price} onChange={(e) => setPrice(e.target.value)} required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="stock-quantity">{t("label.quantity")}</Label>
                    <Input id="stock-quantity" type="number" placeholder="e.g. 10" value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="stock-original-price">{t("label.originalPrice")}</Label>
                  <Input id="stock-original-price" type="number" placeholder="e.g. 2800" value={originalPrice} onChange={(e) => setOriginalPrice(e.target.value)} />
                </div>

                <DialogFooter className="pt-4">
                  <DialogClose asChild>
                    <Button type="button" variant="outline">
                      {t("btn.cancel")}
                    </Button>
                  </DialogClose>
                  <Button type="submit" disabled={addStockMutation.isPending}>
                    {addStockMutation.isPending ? t("btn.adding") : t("btn.addStockSubmit")}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      >
        <DataTable
          columns={columns}
          rows={filteredInventory}
          getRowKey={(item) => item.id}
          isLoading={isInventoryLoading}
          empty={
            <EmptyStateInline t={t} />
          }
        />
      </PageScaffold>

      {/* Edit dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("title.editStockItem")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditInventoryItem} className="space-y-4 py-2">
            <div className="space-y-2">
              <Label className="text-sm font-semibold">{t("label.tireProduct")}</Label>
              <div className="rounded-md border bg-muted p-2 font-mono text-xs">{editingItem?.itemCode}</div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-stock-price">{t("label.price")}</Label>
                <Input id="edit-stock-price" type="number" placeholder="e.g. 3500" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-stock-quantity">{t("label.quantity")}</Label>
                <Input id="edit-stock-quantity" type="number" placeholder="e.g. 10" value={editQuantity} onChange={(e) => setEditQuantity(e.target.value)} required />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-stock-original-price">{t("label.originalPrice")}</Label>
              <Input id="edit-stock-original-price" type="number" placeholder="e.g. 2800" value={editOriginalPrice} onChange={(e) => setEditOriginalPrice(e.target.value)} />
            </div>
            <DialogFooter className="pt-4">
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  {t("btn.cancel")}
                </Button>
              </DialogClose>
              <Button type="submit" disabled={editInventoryItemMutation.isPending}>
                {editInventoryItemMutation.isPending ? t("btn.updating") : t("btn.update")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

/** Small inline empty-state used inside the DataTable's empty slot. */
const EmptyStateInline = ({ t }: { t: (k: string) => string }) => (
  <div className="flex flex-col items-center gap-2 py-6">
    <Package className="h-8 w-8 text-muted-foreground/60" />
    <span>{t("word.noProducts")}</span>
  </div>
);

export default Inventory;
