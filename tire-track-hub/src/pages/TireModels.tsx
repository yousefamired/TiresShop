import { useState } from "react";
import MainLayout from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Pencil, Layers } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, TireModel } from "@/lib/api";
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
import { EntityCombobox, ComboboxOption } from "@/components/common/EntityCombobox";

const seasonColors: Record<string, string> = {
  SUMMER: "bg-orange-500/10 text-orange-500",
  WINTER: "bg-blue-500/10 text-blue-500",
  ALL_SEASON: "bg-emerald-500/10 text-emerald-500",
  OFF_ROAD: "bg-amber-500/10 text-amber-500",
};

const seasonLabelKey: Record<string, string> = {
  SUMMER: "season.summer",
  WINTER: "season.winter",
  ALL_SEASON: "season.allSeason",
  OFF_ROAD: "season.offRoad",
};

const SeasonSelect = ({ value, onChange, id }: { value: string; onChange: (v: TireModel["season"]) => void; id: string }) => {
  const { t } = useApp();
  return (
    <Select value={value} onValueChange={(val) => onChange(val as TireModel["season"])} required>
      <SelectTrigger id={id}>
        <SelectValue placeholder={t("label.season")} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="SUMMER">{t("season.summer")}</SelectItem>
        <SelectItem value="WINTER">{t("season.winter")}</SelectItem>
        <SelectItem value="ALL_SEASON">{t("season.allSeason")}</SelectItem>
        <SelectItem value="OFF_ROAD">{t("season.offRoad")}</SelectItem>
      </SelectContent>
    </Select>
  );
};

const TireModels = () => {
  const queryClient = useQueryClient();
  const { t } = useApp();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBrandFilter, setSelectedBrandFilter] = useState("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [season, setSeason] = useState<TireModel["season"]>("ALL_SEASON");
  const [brandId, setBrandId] = useState("");

  const [editingModel, setEditingModel] = useState<TireModel | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editSeason, setEditSeason] = useState<TireModel["season"]>("ALL_SEASON");
  const [editBrandId, setEditBrandId] = useState("");

  const { data: models = [], isLoading: isModelsLoading } = useQuery({ queryKey: ["tireModels"], queryFn: api.getTireModels });
  const { data: brands = [] } = useQuery({ queryKey: ["brands"], queryFn: api.getBrands });
  const { data: tiresData } = useQuery({ queryKey: ["tires"], queryFn: () => api.getTires(0, 1000) });
  const tires = tiresData?.content || [];

  const brandOptions: ComboboxOption[] = brands.map((b) => ({ value: b.id!, label: b.name, sublabel: b.country }));

  const createModelMutation = useMutation({
    mutationFn: api.createTireModel,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tireModels"] });
      toast.success(t("msg.modelCreated"));
      setIsCreateOpen(false);
      setName("");
      setDescription("");
      setSeason("ALL_SEASON");
      setBrandId("");
    },
    onError: (error) => showApiError(error),
  });

  const handleCreateModel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error(t("msg.modelNameRequired"));
      return;
    }
    if (!brandId) {
      toast.error(t("msg.brandSelectionRequired"));
      return;
    }
    createModelMutation.mutate({ name, description: description || undefined, season, brandId: Number(brandId) });
  };

  const handleOpenEdit = (model: TireModel) => {
    setEditingModel(model);
    setEditName(model.name);
    setEditDescription(model.description || "");
    setEditSeason(model.season);
    setEditBrandId(model.brandId.toString());
    setIsEditOpen(true);
  };

  const editModelMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<TireModel> }) => api.patchTireModel(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tireModels"] });
      toast.success(t("msg.modelUpdated"));
      setIsEditOpen(false);
      setEditingModel(null);
    },
    onError: (error) => showApiError(error),
  });

  const handleEditModel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) {
      toast.error(t("msg.modelNameRequired"));
      return;
    }
    if (!editBrandId) {
      toast.error(t("msg.brandSelectionRequired"));
      return;
    }
    if (!editingModel?.id) return;
    editModelMutation.mutate({
      id: editingModel.id,
      data: { name: editName, description: editDescription || null, season: editSeason, brandId: Number(editBrandId) },
    });
  };

  const getModelTiresCount = (modelId?: number) => (modelId ? tires.filter((tire) => tire.modelId === modelId).length : 0);

  const filteredModels = models.filter((model) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      (model.name || "").toLowerCase().includes(q) ||
      (model.brandName?.toLowerCase().includes(q) ?? false) ||
      (model.brandCountry?.toLowerCase().includes(q) ?? false);
    const matchesBrand = selectedBrandFilter === "all" || model.brandId.toString() === selectedBrandFilter;
    return matchesSearch && matchesBrand;
  });

  return (
    <MainLayout title="title.tireModels" subtitle="subtitle.tireModels">
      <PageScaffold
        toolbar={
          <>
            <SearchInput value={searchQuery} onChange={setSearchQuery} placeholder={t("search.models")} />
            <Select value={selectedBrandFilter} onValueChange={setSelectedBrandFilter}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder={t("filter.allBrands")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("filter.allBrands")}</SelectItem>
                {brands.map((b) => (
                  <SelectItem key={b.id} value={b.id!.toString()}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        }
        actions={
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="me-2 h-4 w-4" />
                {t("btn.addModel")}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t("btn.addModel")}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateModel} className="space-y-4 py-2">
                <div className="space-y-2">
                  <Label>{t("table.brand")}</Label>
                  <EntityCombobox
                    options={brandOptions}
                    value={brandId}
                    onChange={(v) => setBrandId(String(v))}
                    placeholder={t("label.selectBrand")}
                    searchPlaceholder={t("search.brands")}
                    emptyText={t("word.noBrands")}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="model-name">{t("label.tireModel")}</Label>
                  <Input id="model-name" placeholder="e.g. Pilot Sport 5" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="model-description">{t("label.description")}</Label>
                  <Textarea id="model-description" placeholder={t("label.descriptionPlaceholder")} value={description} onChange={(e) => setDescription(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="model-season">{t("label.season")}</Label>
                  <SeasonSelect id="model-season" value={season} onChange={setSeason} />
                </div>
                <DialogFooter className="pt-4">
                  <DialogClose asChild>
                    <Button type="button" variant="outline">
                      {t("btn.cancel")}
                    </Button>
                  </DialogClose>
                  <Button type="submit" disabled={createModelMutation.isPending}>
                    {createModelMutation.isPending ? t("btn.creating") : t("btn.create")}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      >
        {isModelsLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-44 rounded-xl" />
            ))}
          </div>
        ) : filteredModels.length === 0 ? (
          <EmptyState icon={Layers} title={t("word.noModels")} />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredModels.map((model) => (
              <div key={model.id} className="stat-card">
                <div className="mb-3 flex items-start justify-between">
                  <div>
                    <span
                      className={cn(
                        "mb-2 inline-block rounded-md px-2 py-1 text-xs font-semibold",
                        seasonColors[model.season] || "bg-secondary text-foreground",
                      )}
                    >
                      {t(seasonLabelKey[model.season] || "season.allSeason")}
                    </span>
                    <h3 className="text-lg font-bold">{model.name || "—"}</h3>
                    <p className="text-sm text-muted-foreground">
                      {model.brandName}
                      {model.brandCountry ? ` (${model.brandCountry})` : ""}
                    </p>
                  </div>
                  <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-primary" onClick={() => handleOpenEdit(model)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                </div>

                <p className="mb-4 min-h-[40px] text-sm text-muted-foreground">{model.description || t("word.noDescription")}</p>

                <div className="flex items-center justify-between border-t border-border pt-3">
                  <span className="text-sm text-muted-foreground">{t("word.availableSizes")}</span>
                  <span className="font-bold">{getModelTiresCount(model.id)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </PageScaffold>

      {/* Edit Model Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("title.editTireModel")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditModel} className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>{t("table.brand")}</Label>
              <EntityCombobox
                options={brandOptions}
                value={editBrandId}
                onChange={(v) => setEditBrandId(String(v))}
                placeholder={t("label.selectBrand")}
                searchPlaceholder={t("search.brands")}
                emptyText={t("word.noBrands")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-model-name">{t("label.tireModel")}</Label>
              <Input id="edit-model-name" value={editName} onChange={(e) => setEditName(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-model-description">{t("label.description")}</Label>
              <Textarea id="edit-model-description" value={editDescription} onChange={(e) => setEditDescription(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-model-season">{t("label.season")}</Label>
              <SeasonSelect id="edit-model-season" value={editSeason} onChange={setEditSeason} />
            </div>
            <DialogFooter className="pt-4">
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  {t("btn.cancel")}
                </Button>
              </DialogClose>
              <Button type="submit" disabled={editModelMutation.isPending}>
                {editModelMutation.isPending ? t("btn.updating") : t("btn.update")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

export default TireModels;
