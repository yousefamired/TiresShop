import { useState } from "react";
import MainLayout from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Grid, List, Pencil, Circle } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, Tire } from "@/lib/api";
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
import { PageScaffold, EmptyState } from "@/components/common/PageScaffold";
import { SearchInput } from "@/components/common/SearchInput";
import { DataTable, DataTableColumn } from "@/components/common/DataTable";
import { EntityCombobox, ComboboxOption } from "@/components/common/EntityCombobox";
import { StatusBadge } from "@/components/common/StatusBadge";

const seasonLabelKey: Record<string, string> = {
  SUMMER: "season.summer",
  WINTER: "season.winter",
  ALL_SEASON: "season.allSeason",
  OFF_ROAD: "season.offRoad",
};

const Tires = () => {
  const queryClient = useQueryClient();
  const { t } = useApp();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBrandFilter, setSelectedBrandFilter] = useState("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const [width, setWidth] = useState("");
  const [aspectRatio, setAspectRatio] = useState("");
  const [diameter, setDiameter] = useState("");
  const [construction, setConstruction] = useState("R");
  const [loadIndex, setLoadIndex] = useState("");
  const [speedRating, setSpeedRating] = useState("");
  const [productionWeek, setProductionWeek] = useState("");
  const [productionYear, setProductionYear] = useState("");
  const [modelId, setModelId] = useState("");

  const [editingTire, setEditingTire] = useState<Tire | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editWidth, setEditWidth] = useState("");
  const [editAspectRatio, setEditAspectRatio] = useState("");
  const [editDiameter, setEditDiameter] = useState("");
  const [editConstruction, setEditConstruction] = useState("R");
  const [editLoadIndex, setEditLoadIndex] = useState("");
  const [editSpeedRating, setEditSpeedRating] = useState("");
  const [editProductionWeek, setEditProductionWeek] = useState("");
  const [editProductionYear, setEditProductionYear] = useState("");
  const [editModelId, setEditModelId] = useState("");

  const { data: tiresData, isLoading: isTiresLoading } = useQuery({ queryKey: ["tires"], queryFn: () => api.getTires(0, 1000) });
  const tires = tiresData?.content || [];
  const { data: inventory = [] } = useQuery({ queryKey: ["inventoryItems"], queryFn: api.getInventoryItems });
  const { data: models = [] } = useQuery({ queryKey: ["tireModels"], queryFn: api.getTireModels });
  const { data: brands = [] } = useQuery({ queryKey: ["brands"], queryFn: api.getBrands });

  const getTireSeason = (id: number) => models.find((m) => m.id === id)?.season || "ALL_SEASON";
  const seasonLabel = (id: number) => t(seasonLabelKey[getTireSeason(id)] || "season.allSeason");

  const modelOptions: ComboboxOption[] = models.map((m) => ({
    value: m.id!,
    label: `${m.brandName} — ${m.name}`,
    sublabel: [m.brandCountry, t(seasonLabelKey[m.season] || "season.allSeason")].filter(Boolean).join(" · "),
  }));

  const createTireMutation = useMutation({
    mutationFn: api.createTire,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tires"] });
      toast.success(t("msg.tireCreated"));
      setIsCreateOpen(false);
      setWidth("");
      setAspectRatio("");
      setDiameter("");
      setConstruction("R");
      setLoadIndex("");
      setSpeedRating("");
      setProductionWeek("");
      setProductionYear("");
      setModelId("");
    },
    onError: (error) => showApiError(error),
  });

  const handleCreateTire = (e: React.FormEvent) => {
    e.preventDefault();
    if (!width || !aspectRatio || !diameter || !loadIndex || !speedRating || !modelId) {
      toast.error(t("msg.fillRequiredSpecs"));
      return;
    }
    createTireMutation.mutate({
      width: Number(width),
      aspectRatio: Number(aspectRatio),
      diameter: Number(diameter),
      construction,
      loadIndex: Number(loadIndex),
      speedRating: speedRating.toUpperCase(),
      productionWeek: productionWeek ? Number(productionWeek) : undefined,
      productionYear: productionYear ? Number(productionYear) : undefined,
      modelId: Number(modelId),
    });
  };

  const handleOpenEdit = (tire: Tire) => {
    setEditingTire(tire);
    setEditWidth(tire.width.toString());
    setEditAspectRatio(tire.aspectRatio.toString());
    setEditDiameter(tire.diameter.toString());
    setEditConstruction(tire.construction);
    setEditLoadIndex(tire.loadIndex.toString());
    setEditSpeedRating(tire.speedRating);
    setEditProductionWeek(tire.productionWeek != null ? tire.productionWeek.toString() : "");
    setEditProductionYear(tire.productionYear != null ? tire.productionYear.toString() : "");
    setEditModelId(tire.modelId.toString());
    setIsEditOpen(true);
  };

  const editTireMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Tire> }) => api.patchTire(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tires"] });
      queryClient.invalidateQueries({ queryKey: ["inventoryItems"] });
      toast.success(t("msg.tireUpdated"));
      setIsEditOpen(false);
      setEditingTire(null);
    },
    onError: (error) => showApiError(error),
  });

  const handleEditTire = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editWidth || !editAspectRatio || !editDiameter || !editLoadIndex || !editSpeedRating || !editModelId) {
      toast.error(t("msg.fillRequiredSpecs"));
      return;
    }
    if (!editingTire?.id) return;
    editTireMutation.mutate({
      id: editingTire.id,
      data: {
        width: Number(editWidth),
        aspectRatio: Number(editAspectRatio),
        diameter: Number(editDiameter),
        construction: editConstruction,
        loadIndex: Number(editLoadIndex),
        speedRating: editSpeedRating.toUpperCase(),
        productionWeek: editProductionWeek ? Number(editProductionWeek) : undefined,
        productionYear: editProductionYear ? Number(editProductionYear) : undefined,
        modelId: Number(editModelId),
      },
    });
  };

  const getInventoryDetails = (tireId?: number) => {
    if (!tireId) return { price: "N/A", stock: 0 };
    const stockItem = inventory.find((item) => item.product?.id === tireId);
    if (stockItem) return { price: `${stockItem.price.toLocaleString()} EGP`, stock: stockItem.quantity };
    return { price: "N/A", stock: 0 };
  };

  const dot = (tire: Tire) =>
    tire.productionWeek && tire.productionYear ? `${String(tire.productionWeek).padStart(2, "0")}/${tire.productionYear}` : "—";

  const filteredTires = tires.filter((tire) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      (tire.brandName || "").toLowerCase().includes(q) ||
      (tire.modelName || "").toLowerCase().includes(q) ||
      (tire.itemCode?.toLowerCase().includes(q) ?? false);
    const matchesBrand = selectedBrandFilter === "all" || (tire.brandName || "").toLowerCase() === selectedBrandFilter.toLowerCase();
    return matchesSearch && matchesBrand;
  });

  const columns: DataTableColumn<Tire>[] = [
    { key: "code", header: t("table.itemCode"), cell: (tire) => <span className="font-mono font-medium text-primary">{tire.itemCode}</span> },
    { key: "brand", header: t("table.brand"), cell: (tire) => `${tire.brandName}${tire.brandCountry ? ` (${tire.brandCountry})` : ""}` },
    { key: "model", header: t("table.model"), cell: (tire) => tire.modelName },
    { key: "size", header: t("table.size"), cell: (tire) => <span className="font-mono">{tire.width}/{tire.aspectRatio} {tire.construction}{tire.diameter}</span> },
    { key: "ls", header: `${t("label.loadIndex")}/${t("label.speedRating")}`, cell: (tire) => `${tire.loadIndex}${tire.speedRating}` },
    { key: "season", header: t("label.season"), cell: (tire) => seasonLabel(tire.modelId) },
    { key: "dot", header: "DOT", cell: (tire) => <span className="font-mono">{dot(tire)}</span> },
    { key: "price", header: t("table.price"), align: "end", cell: (tire) => <span className="font-semibold">{getInventoryDetails(tire.id).price}</span> },
    {
      key: "stock",
      header: t("table.stock"),
      align: "center",
      cell: (tire) => {
        const s = getInventoryDetails(tire.id).stock;
        return <StatusBadge variant={s > 0 ? "success" : "destructive"}>{s}</StatusBadge>;
      },
    },
    {
      key: "actions",
      header: t("table.actions"),
      align: "end",
      cell: (tire) => (
        <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => handleOpenEdit(tire)}>
          <Pencil className="h-4 w-4" />
        </Button>
      ),
    },
  ];

  return (
    <MainLayout title="title.tires" subtitle="subtitle.tires">
      <PageScaffold
        toolbar={
          <>
            <SearchInput value={searchQuery} onChange={setSearchQuery} placeholder={t("search.tires")} />
            <Select value={selectedBrandFilter} onValueChange={setSelectedBrandFilter}>
              <SelectTrigger className="w-full sm:w-44">
                <SelectValue placeholder={t("filter.allBrands")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("filter.allBrands")}</SelectItem>
                {brands.map((b) => (
                  <SelectItem key={b.id} value={b.name.toLowerCase()}>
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
                  {t("btn.addTire")}
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>{t("btn.addTire")}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCreateTire} className="space-y-4 py-2">
                  <div className="space-y-2">
                    <Label>{t("label.tireModel")}</Label>
                    <EntityCombobox
                      options={modelOptions}
                      value={modelId}
                      onChange={(v) => setModelId(String(v))}
                      placeholder={t("label.selectModel")}
                      searchPlaceholder={t("search.models")}
                      emptyText={t("word.noModels")}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-2">
                      <Label htmlFor="width">{t("label.width")}</Label>
                      <Input id="width" type="number" placeholder="205" value={width} onChange={(e) => setWidth(e.target.value)} required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="aspect-ratio">{t("label.aspectRatio")}</Label>
                      <Input id="aspect-ratio" type="number" placeholder="55" value={aspectRatio} onChange={(e) => setAspectRatio(e.target.value)} required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="diameter">{t("label.diameter")}</Label>
                      <Input id="diameter" type="number" placeholder="16" value={diameter} onChange={(e) => setDiameter(e.target.value)} required />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-2">
                      <Label htmlFor="construction">{t("label.construction")}</Label>
                      <Input id="construction" placeholder="R" value={construction} onChange={(e) => setConstruction(e.target.value)} required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="load-index">{t("label.loadIndex")}</Label>
                      <Input id="load-index" type="number" placeholder="91" value={loadIndex} onChange={(e) => setLoadIndex(e.target.value)} required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="speed-rating">{t("label.speedRating")}</Label>
                      <Input id="speed-rating" placeholder="V" value={speedRating} onChange={(e) => setSpeedRating(e.target.value)} required />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-2">
                      <Label htmlFor="production-week">{t("label.productionWeek")}</Label>
                      <Input id="production-week" type="number" placeholder="12" value={productionWeek} onChange={(e) => setProductionWeek(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="production-year">{t("label.productionYear")}</Label>
                      <Input id="production-year" type="number" placeholder="2024" value={productionYear} onChange={(e) => setProductionYear(e.target.value)} />
                    </div>
                  </div>
                  <DialogFooter className="pt-4">
                    <DialogClose asChild>
                      <Button type="button" variant="outline">
                        {t("btn.cancel")}
                      </Button>
                    </DialogClose>
                    <Button type="submit" disabled={createTireMutation.isPending}>
                      {createTireMutation.isPending ? t("btn.creating") : t("btn.create")}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </>
        }
      >
        {isTiresLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-48 rounded-xl" />
            ))}
          </div>
        ) : filteredTires.length === 0 ? (
          <EmptyState icon={Circle} title={t("word.noTires")} />
        ) : viewMode === "grid" ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredTires.map((tire) => {
              const { price, stock } = getInventoryDetails(tire.id);
              return (
                <div key={tire.id} className="stat-card">
                  <div className="mb-3 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-base font-bold">
                        {tire.brandName} — {tire.width}/{tire.aspectRatio}R{tire.diameter}
                      </h3>
                      <p className="mt-0.5 font-mono text-xs text-muted-foreground">{tire.itemCode}</p>
                    </div>
                    <div className="flex shrink-0 items-start gap-2">
                      <div className="text-end">
                        <p className="text-xl font-bold text-primary">{price}</p>
                        <StatusBadge variant={stock > 0 ? "success" : "destructive"} className="mt-1">
                          {stock} {t("word.units")}
                        </StatusBadge>
                      </div>
                      <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-primary" onClick={() => handleOpenEdit(tire)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3 text-sm">
                    <div>
                      <span className="text-muted-foreground">{t("table.size")}:</span>
                      <span className="ms-2 font-mono">
                        {tire.width}/{tire.aspectRatio} {tire.construction}
                        {tire.diameter}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">{t("label.loadIndex")}:</span>
                      <span className="ms-2">{tire.loadIndex}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">{t("label.speedRating")}:</span>
                      <span className="ms-2">{tire.speedRating}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">{t("label.season")}:</span>
                      <span className="ms-2">{seasonLabel(tire.modelId)}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">DOT:</span>
                      <span className="ms-2 font-mono">{dot(tire)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <DataTable columns={columns} rows={filteredTires} getRowKey={(tire, i) => tire.id ?? tire.itemCode ?? i} />
        )}
      </PageScaffold>

      {/* Edit Tire Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("title.editTire")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditTire} className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>{t("label.tireModel")}</Label>
              <div className="flex h-10 select-none items-center rounded-md border border-input bg-muted px-3 py-2 text-xs text-muted-foreground">
                {(() => {
                  const m = models.find((x) => x.id?.toString() === editModelId);
                  return m ? `${m.brandName}${m.brandCountry ? ` (${m.brandCountry})` : ""} — ${m.name}` : "";
                })()}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-2">
                <Label htmlFor="edit-width">{t("label.width")}</Label>
                <Input id="edit-width" type="number" value={editWidth} onChange={(e) => setEditWidth(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-aspect-ratio">{t("label.aspectRatio")}</Label>
                <Input id="edit-aspect-ratio" type="number" value={editAspectRatio} onChange={(e) => setEditAspectRatio(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-diameter">{t("label.diameter")}</Label>
                <Input id="edit-diameter" type="number" value={editDiameter} onChange={(e) => setEditDiameter(e.target.value)} required />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-2">
                <Label htmlFor="edit-construction">{t("label.construction")}</Label>
                <Input id="edit-construction" value={editConstruction} onChange={(e) => setEditConstruction(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-load-index">{t("label.loadIndex")}</Label>
                <Input id="edit-load-index" type="number" value={editLoadIndex} onChange={(e) => setEditLoadIndex(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-speed-rating">{t("label.speedRating")}</Label>
                <Input id="edit-speed-rating" value={editSpeedRating} onChange={(e) => setEditSpeedRating(e.target.value)} required />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-2">
                <Label htmlFor="edit-production-week">{t("label.productionWeek")}</Label>
                <Input id="edit-production-week" type="number" value={editProductionWeek} onChange={(e) => setEditProductionWeek(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-production-year">{t("label.productionYear")}</Label>
                <Input id="edit-production-year" type="number" value={editProductionYear} onChange={(e) => setEditProductionYear(e.target.value)} />
              </div>
            </div>
            <DialogFooter className="pt-4">
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  {t("btn.cancel")}
                </Button>
              </DialogClose>
              <Button type="submit" disabled={editTireMutation.isPending}>
                {editTireMutation.isPending ? t("btn.updating") : t("btn.update")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

export default Tires;
