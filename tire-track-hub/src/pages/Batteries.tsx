import { useState } from "react";
import MainLayout from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Grid, List, Pencil, Battery as BatteryIcon } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, Battery } from "@/lib/api";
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
import { Skeleton } from "@/components/ui/skeleton";
import { useApp } from "@/contexts/AppContext";
import { cn } from "@/lib/utils";
import { PageScaffold, EmptyState } from "@/components/common/PageScaffold";
import { SearchInput } from "@/components/common/SearchInput";
import { DataTable, DataTableColumn } from "@/components/common/DataTable";
import { EntityCombobox, ComboboxOption } from "@/components/common/EntityCombobox";
import { StatusBadge } from "@/components/common/StatusBadge";

const TerminalSelect = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
  <Select value={value} onValueChange={onChange}>
    <SelectTrigger>
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="Standard">Standard</SelectItem>
      <SelectItem value="Small">Small</SelectItem>
      <SelectItem value="Side">Side</SelectItem>
    </SelectContent>
  </Select>
);

const Batteries = () => {
  const queryClient = useQueryClient();
  const { t } = useApp();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBrandFilter, setSelectedBrandFilter] = useState("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const [brandId, setBrandId] = useState("");
  const [modelName, setModelName] = useState("");
  const [voltage, setVoltage] = useState("12");
  const [capacityAh, setCapacityAh] = useState("");
  const [coldCrankingAmps, setColdCrankingAmps] = useState("");
  const [terminalType, setTerminalType] = useState("Standard");

  const [editingBattery, setEditingBattery] = useState<Battery | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editBrandId, setEditBrandId] = useState("");
  const [editModelName, setEditModelName] = useState("");
  const [editVoltage, setEditVoltage] = useState("");
  const [editCapacityAh, setEditCapacityAh] = useState("");
  const [editColdCrankingAmps, setEditColdCrankingAmps] = useState("");
  const [editTerminalType, setEditTerminalType] = useState("");

  const [stockBattery, setStockBattery] = useState<Battery | null>(null);
  const [isStockOpen, setIsStockOpen] = useState(false);
  const [stockQuantity, setStockQuantity] = useState("");
  const [stockPrice, setStockPrice] = useState("");

  const { data: batteries = [], isLoading: isBatteriesLoading } = useQuery({ queryKey: ["batteries"], queryFn: api.getBatteries });
  const { data: inventory = [] } = useQuery({ queryKey: ["inventoryItems"], queryFn: api.getInventoryItems });
  const { data: brands = [] } = useQuery({ queryKey: ["brands"], queryFn: api.getBrands });

  const brandOptions: ComboboxOption[] = brands.map((b) => ({ value: b.id!, label: b.name, sublabel: b.country }));

  const createBatteryMutation = useMutation({
    mutationFn: api.createBattery,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["batteries"] });
      toast.success(t("msg.batteryCreated"));
      setIsCreateOpen(false);
      setBrandId("");
      setModelName("");
      setVoltage("12");
      setCapacityAh("");
      setColdCrankingAmps("");
      setTerminalType("Standard");
    },
    onError: (error) => showApiError(error),
  });

  const handleCreateBattery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandId || !modelName || !voltage || !capacityAh || !coldCrankingAmps) {
      toast.error(t("msg.fillRequiredSpecs"));
      return;
    }
    createBatteryMutation.mutate({
      brandId: Number(brandId),
      modelName,
      voltage: Number(voltage),
      capacityAh: Number(capacityAh),
      coldCrankingAmps: Number(coldCrankingAmps),
      terminalType,
    });
  };

  const handleOpenEdit = (battery: Battery) => {
    setEditingBattery(battery);
    setEditBrandId(battery.brandId.toString());
    setEditModelName(battery.modelName);
    setEditVoltage(battery.voltage.toString());
    setEditCapacityAh(battery.capacityAh.toString());
    setEditColdCrankingAmps(battery.coldCrankingAmps.toString());
    setEditTerminalType(battery.terminalType || "Standard");
    setIsEditOpen(true);
  };

  const editBatteryMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Battery> }) => api.patchBattery(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["batteries"] });
      toast.success(t("msg.batteryUpdated"));
      setIsEditOpen(false);
      setEditingBattery(null);
    },
    onError: (error) => showApiError(error),
  });

  const handleEditBattery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBattery?.id) return;
    if (!editModelName || !editVoltage || !editCapacityAh || !editColdCrankingAmps) {
      toast.error(t("msg.fillRequiredSpecs"));
      return;
    }
    editBatteryMutation.mutate({
      id: editingBattery.id,
      data: {
        brandId: Number(editBrandId),
        modelName: editModelName,
        voltage: Number(editVoltage),
        capacityAh: Number(editCapacityAh),
        coldCrankingAmps: Number(editColdCrankingAmps),
        terminalType: editTerminalType,
      },
    });
  };

  const addStockMutation = useMutation({
    mutationFn: api.addBatteryStock,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventoryItems"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardInfo"] });
      toast.success(t("msg.stockAdded"));
      setIsStockOpen(false);
      setStockBattery(null);
      setStockQuantity("");
      setStockPrice("");
    },
    onError: (error) => showApiError(error),
  });

  const handleAddStock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stockBattery?.id || !stockQuantity || !stockPrice) {
      toast.error(t("msg.fillRequired"));
      return;
    }
    addStockMutation.mutate({ productId: stockBattery.id, quantity: Number(stockQuantity), price: Number(stockPrice) });
  };

  const getBatteryStock = (batteryId?: number) => {
    if (!batteryId) return 0;
    const invItem = inventory.find((i) => i.product.id === batteryId);
    return invItem ? invItem.quantity : 0;
  };

  const filteredBatteries = batteries.filter((battery) => {
    const searchString = `${battery.brandName || ""} ${battery.modelName || ""} ${battery.voltage}V ${battery.capacityAh}Ah`.toLowerCase();
    const matchesSearch = searchString.includes(searchQuery.toLowerCase());
    const matchesBrand = selectedBrandFilter === "all" || battery.brandId.toString() === selectedBrandFilter;
    return matchesSearch && matchesBrand;
  });

  const openStock = (battery: Battery) => {
    setStockBattery(battery);
    setStockQuantity("");
    setStockPrice("");
    setIsStockOpen(true);
  };

  const columns: DataTableColumn<Battery>[] = [
    { key: "brand", header: t("table.brand"), cell: (b) => <span className="font-medium">{b.brandName}</span> },
    { key: "model", header: t("table.model"), cell: (b) => <span className="font-medium">{b.modelName}</span> },
    { key: "voltage", header: t("table.voltage"), cell: (b) => `${b.voltage}V` },
    { key: "capacity", header: t("table.capacityAh"), cell: (b) => `${b.capacityAh}Ah` },
    { key: "cca", header: t("table.coldCrankingAmps"), cell: (b) => b.coldCrankingAmps },
    {
      key: "stock",
      header: t("table.stock"),
      align: "center",
      cell: (b) => {
        const s = getBatteryStock(b.id);
        return <StatusBadge variant={s > 0 ? "success" : "destructive"}>{s}</StatusBadge>;
      },
    },
    {
      key: "actions",
      header: t("table.actions"),
      align: "end",
      cell: (b) => (
        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => openStock(b)}>
            <Plus className="me-1 h-4 w-4" />
            {t("btn.addStock")}
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleOpenEdit(b)}>
            <Pencil className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <MainLayout title="title.batteries" subtitle="subtitle.batteries">
      <PageScaffold
        toolbar={
          <>
            <SearchInput value={searchQuery} onChange={setSearchQuery} placeholder={t("filter.searchNameCode")} />
            <Select value={selectedBrandFilter} onValueChange={setSelectedBrandFilter}>
              <SelectTrigger className="w-full sm:w-44">
                <SelectValue placeholder={t("filter.allBrands")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("filter.allBrands")}</SelectItem>
                {brands.map((b) => (
                  <SelectItem key={b.id} value={b.id?.toString() || ""}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        }
        actions={
          <>
            <div className="flex gap-1 rounded-md bg-secondary/60 p-1">
              <Button variant={viewMode === "grid" ? "default" : "ghost"} size="sm" className="h-8 px-2" onClick={() => setViewMode("grid")}>
                <Grid className="h-4 w-4" />
              </Button>
              <Button variant={viewMode === "list" ? "default" : "ghost"} size="sm" className="h-8 px-2" onClick={() => setViewMode("list")}>
                <List className="h-4 w-4" />
              </Button>
            </div>

            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="me-2 h-4 w-4" />
                  {t("btn.addBattery")}
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>{t("btn.addBattery")}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCreateBattery} className="space-y-4 py-2">
                  <div className="space-y-2">
                    <Label>{t("table.brand")}</Label>
                    <EntityCombobox
                      options={brandOptions}
                      value={brandId}
                      onChange={(v) => setBrandId(String(v))}
                      placeholder={t("widget.selectBrand")}
                      searchPlaceholder={t("search.brands")}
                      emptyText={t("word.noBrands")}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("table.model")}</Label>
                    <Input value={modelName} onChange={(e) => setModelName(e.target.value)} required />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>{t("table.voltage")}</Label>
                      <Input type="number" step="any" value={voltage} onChange={(e) => setVoltage(e.target.value)} required />
                    </div>
                    <div className="space-y-2">
                      <Label>{t("table.capacityAh")}</Label>
                      <Input type="number" step="any" value={capacityAh} onChange={(e) => setCapacityAh(e.target.value)} required />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>{t("table.coldCrankingAmps")}</Label>
                      <Input type="number" step="any" value={coldCrankingAmps} onChange={(e) => setColdCrankingAmps(e.target.value)} required />
                    </div>
                    <div className="space-y-2">
                      <Label>{t("table.terminalType")}</Label>
                      <TerminalSelect value={terminalType} onChange={setTerminalType} />
                    </div>
                  </div>
                  <DialogFooter className="pt-4">
                    <DialogClose asChild>
                      <Button type="button" variant="outline">
                        {t("btn.cancel")}
                      </Button>
                    </DialogClose>
                    <Button type="submit" disabled={createBatteryMutation.isPending}>
                      {createBatteryMutation.isPending ? t("btn.creating") : t("btn.create")}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </>
        }
      >
        {isBatteriesLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-52 rounded-xl" />
            ))}
          </div>
        ) : filteredBatteries.length === 0 ? (
          <EmptyState icon={BatteryIcon} title={t("word.noBatteries")} />
        ) : viewMode === "grid" ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredBatteries.map((battery) => {
              const stock = getBatteryStock(battery.id);
              return (
                <div key={battery.id} className="stat-card">
                  <div className="mb-4 flex items-start justify-between">
                    <div>
                      <span className="mb-2 inline-block rounded-md bg-secondary px-2 py-1 text-xs font-semibold text-foreground">
                        {battery.brandName}
                      </span>
                      <h3 className="text-lg font-bold leading-tight">{battery.modelName}</h3>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <StatusBadge variant={stock > 0 ? "success" : "destructive"} dot>
                        {stock > 0 ? t("word.inStock") : t("word.outOfStock")}
                      </StatusBadge>
                      <span className="text-sm font-medium">
                        {stock} {t("word.units")}
                      </span>
                    </div>
                  </div>
                  <div className="mb-4 grid grid-cols-2 gap-y-2 text-sm text-muted-foreground">
                    <div>
                      {t("table.voltage")}: <span className="font-medium text-foreground">{battery.voltage}V</span>
                    </div>
                    <div>
                      {t("table.capacityAh")}: <span className="font-medium text-foreground">{battery.capacityAh}Ah</span>
                    </div>
                    <div>
                      {t("table.coldCrankingAmps")}: <span className="font-medium text-foreground">{battery.coldCrankingAmps}</span>
                    </div>
                    <div>
                      {t("label.terminal")}: <span className="font-medium text-foreground">{battery.terminalType}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button className="flex-1" variant={stock > 0 ? "outline" : "default"} onClick={() => openStock(battery)}>
                      <Plus className="me-2 h-4 w-4" />
                      {t("btn.addStock")}
                    </Button>
                    <Button variant="outline" size="icon" onClick={() => handleOpenEdit(battery)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <DataTable columns={columns} rows={filteredBatteries} getRowKey={(b) => b.id ?? b.modelName} />
        )}
      </PageScaffold>

      {/* Add Stock Dialog */}
      <Dialog open={isStockOpen} onOpenChange={setIsStockOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{t("btn.addStock")}</DialogTitle>
          </DialogHeader>
          <div className="rounded-lg bg-secondary p-3">
            <p className="text-sm font-medium">
              {stockBattery?.brandName} {stockBattery?.modelName} {stockBattery?.voltage}V {stockBattery?.capacityAh}Ah
            </p>
          </div>
          <form onSubmit={handleAddStock} className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="bat-stock-quantity">{t("table.quantity")}</Label>
              <Input id="bat-stock-quantity" type="number" min="1" value={stockQuantity} onChange={(e) => setStockQuantity(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="bat-stock-price">{t("table.price")} (EGP)</Label>
              <Input id="bat-stock-price" type="number" step="any" min="0" value={stockPrice} onChange={(e) => setStockPrice(e.target.value)} required />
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

      {/* Edit Battery Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("title.editBattery")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditBattery} className="space-y-4 py-2">
            <div className="rounded-lg bg-secondary p-3">
              <p className="text-sm font-medium">
                {editingBattery?.brandName} {editingBattery?.modelName}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t("table.voltage")}</Label>
                <Input type="number" step="any" value={editVoltage} onChange={(e) => setEditVoltage(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label>{t("table.capacityAh")}</Label>
                <Input type="number" step="any" value={editCapacityAh} onChange={(e) => setEditCapacityAh(e.target.value)} required />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t("table.coldCrankingAmps")}</Label>
                <Input type="number" step="any" value={editColdCrankingAmps} onChange={(e) => setEditColdCrankingAmps(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label>{t("table.terminalType")}</Label>
                <TerminalSelect value={editTerminalType} onChange={setEditTerminalType} />
              </div>
            </div>
            <DialogFooter className="pt-4">
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  {t("btn.cancel")}
                </Button>
              </DialogClose>
              <Button type="submit" disabled={editBatteryMutation.isPending}>
                {editBatteryMutation.isPending ? t("btn.updating") : t("btn.update")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

export default Batteries;
