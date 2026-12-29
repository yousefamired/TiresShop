import { useState } from "react";
import MainLayout from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Pencil, Tag } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, Brand } from "@/lib/api";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useApp } from "@/contexts/AppContext";
import { PageScaffold, EmptyState } from "@/components/common/PageScaffold";
import { SearchInput } from "@/components/common/SearchInput";

const Brands = () => {
  const queryClient = useQueryClient();
  const { t } = useApp();
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [brandName, setBrandName] = useState("");
  const [country, setCountry] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [selectedCountryFilter, setSelectedCountryFilter] = useState("all");

  const [editingBrand, setEditingBrand] = useState<Brand | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editBrandName, setEditBrandName] = useState("");
  const [editCountry, setEditCountry] = useState("");
  const [editLogoUrl, setEditLogoUrl] = useState("");

  const { data: brands = [], isLoading: isBrandsLoading } = useQuery({
    queryKey: ["brands"],
    queryFn: api.getBrands,
  });

  const { data: countryBrandsData } = useQuery({
    queryKey: ["brands", "country", selectedCountryFilter],
    queryFn: () => api.getBrandsByCountry(selectedCountryFilter, 0, 1000),
    enabled: selectedCountryFilter !== "all",
  });

  const displayedBrands = selectedCountryFilter === "all" ? brands : countryBrandsData?.content || [];
  const countries = Array.from(new Set(brands.map((b) => b.country).filter(Boolean)));

  const { data: models = [] } = useQuery({ queryKey: ["tireModels"], queryFn: api.getTireModels });
  const { data: tiresData } = useQuery({ queryKey: ["tires"], queryFn: () => api.getTires(0, 1000) });
  const tires = tiresData?.content || [];

  const createBrandMutation = useMutation({
    mutationFn: api.createBrand,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["brands"] });
      toast.success(t("msg.brandCreated"));
      setIsCreateOpen(false);
      setBrandName("");
      setCountry("");
      setLogoUrl("");
    },
    onError: (error) => showApiError(error),
  });

  const handleCreateBrand = (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandName.trim()) {
      toast.error(t("msg.brandNameRequired"));
      return;
    }
    if (!country.trim()) {
      toast.error(t("msg.brandCountryRequired"));
      return;
    }
    createBrandMutation.mutate({ name: brandName, country, logoUrl: logoUrl || undefined });
  };

  const handleOpenEdit = (brand: Brand) => {
    setEditingBrand(brand);
    setEditBrandName(brand.name);
    setEditCountry(brand.country);
    setEditLogoUrl(brand.logoUrl || "");
    setIsEditOpen(true);
  };

  const editBrandMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Brand> }) => api.patchBrand(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["brands"] });
      toast.success(t("msg.brandUpdated"));
      setIsEditOpen(false);
      setEditingBrand(null);
    },
    onError: (error) => showApiError(error),
  });

  const handleEditBrand = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editBrandName.trim()) {
      toast.error(t("msg.brandNameRequired"));
      return;
    }
    if (!editCountry.trim()) {
      toast.error(t("msg.brandCountryRequired"));
      return;
    }
    if (!editingBrand?.id) return;
    editBrandMutation.mutate({
      id: editingBrand.id,
      data: { name: editBrandName, country: editCountry, logoUrl: editLogoUrl || null },
    });
  };

  const filteredBrands = displayedBrands.filter(
    (brand) =>
      (brand.name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (brand.country && brand.country.toLowerCase().includes(searchQuery.toLowerCase())),
  );

  const getBrandModelsCount = (brandId?: number) => (brandId ? models.filter((m) => m.brandId === brandId).length : 0);
  const getBrandTiresCount = (name: string) => tires.filter((tire) => tire.brandName === name).length;

  return (
    <MainLayout title="title.brands" subtitle="subtitle.brands">
      <PageScaffold
        toolbar={
          <>
            <SearchInput value={searchQuery} onChange={setSearchQuery} placeholder={t("search.brands")} />
            <Select value={selectedCountryFilter} onValueChange={setSelectedCountryFilter}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder={t("filter.allCountries")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("filter.allCountries")}</SelectItem>
                {countries.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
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
                {t("btn.addBrand")}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t("btn.addBrand")}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateBrand} className="space-y-4 py-2">
                <div className="space-y-2">
                  <Label htmlFor="brand-name">{t("label.brandName")}</Label>
                  <Input id="brand-name" placeholder="e.g. Michelin" value={brandName} onChange={(e) => setBrandName(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="brand-country">{t("label.brandCountry")}</Label>
                  <Input id="brand-country" placeholder="e.g. France" value={country} onChange={(e) => setCountry(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="logo-url">{t("label.logoUrl")}</Label>
                  <Input id="logo-url" placeholder={t("label.logoUrlPlaceholder")} value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} />
                </div>
                <DialogFooter className="pt-4">
                  <DialogClose asChild>
                    <Button type="button" variant="outline">
                      {t("btn.cancel")}
                    </Button>
                  </DialogClose>
                  <Button type="submit" disabled={createBrandMutation.isPending}>
                    {createBrandMutation.isPending ? t("btn.creating") : t("btn.create")}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      >
        {isBrandsLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-40 rounded-xl" />
            ))}
          </div>
        ) : filteredBrands.length === 0 ? (
          <EmptyState icon={Tag} title={t("word.noBrandsMsg")} />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredBrands.map((brand) => (
              <div key={brand.id} className="stat-card">
                <div className="mb-4 flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    {brand.logoUrl ? (
                      <img
                        src={brand.logoUrl}
                        alt={brand.name}
                        className="h-12 w-12 rounded-xl border border-border bg-white object-contain p-1"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = "none";
                        }}
                      />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-lg font-bold text-primary">
                        {brand.name[0]?.toUpperCase()}
                      </div>
                    )}
                    <div>
                      <h3 className="text-lg font-bold">{brand.name}</h3>
                      <p className="text-xs text-muted-foreground">
                        {brand.country} • {t("word.id")}: {brand.id}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0 text-primary"
                    onClick={() => handleOpenEdit(brand)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-border pt-4">
                  <div className="text-center">
                    <p className="text-2xl font-bold">{getBrandModelsCount(brand.id)}</p>
                    <p className="text-xs text-muted-foreground">{t("word.models")}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold">{getBrandTiresCount(brand.name)}</p>
                    <p className="text-xs text-muted-foreground">{t("word.tireSpecs")}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </PageScaffold>

      {/* Edit Brand Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("title.editBrand")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditBrand} className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="edit-brand-name">{t("label.brandName")}</Label>
              <Input id="edit-brand-name" value={editBrandName} onChange={(e) => setEditBrandName(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-brand-country">{t("label.brandCountry")}</Label>
              <Input id="edit-brand-country" value={editCountry} onChange={(e) => setEditCountry(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-logo-url">{t("label.logoUrl")}</Label>
              <Input id="edit-logo-url" value={editLogoUrl} onChange={(e) => setEditLogoUrl(e.target.value)} />
            </div>
            <DialogFooter className="pt-4">
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  {t("btn.cancel")}
                </Button>
              </DialogClose>
              <Button type="submit" disabled={editBrandMutation.isPending}>
                {editBrandMutation.isPending ? t("btn.updating") : t("btn.update")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

export default Brands;
