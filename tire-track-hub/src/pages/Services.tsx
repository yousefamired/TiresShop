import { useState } from "react";
import MainLayout from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Wrench, Edit, Trash2 } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, ServiceCatalog } from "@/lib/api";
import { showApiError } from "@/lib/errors";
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
import { toast } from "sonner";
import { useApp } from "@/contexts/AppContext";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { PageScaffold, EmptyState } from "@/components/common/PageScaffold";
import { SearchInput } from "@/components/common/SearchInput";
import { DataTable, DataTableColumn } from "@/components/common/DataTable";

const Services = () => {
  const { t } = useApp();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceCatalog | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");

  const { data: servicesData, isLoading } = useQuery({
    queryKey: ["services"],
    queryFn: () => api.getServices(0, 1000),
  });
  const services = servicesData?.content || [];

  const addMutation = useMutation({
    mutationFn: api.createService,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["services"] });
      toast.success(t("msg.serviceCreated"));
      setIsAddOpen(false);
      resetForm();
    },
    onError: (error) => showApiError(error),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<ServiceCatalog> }) => api.patchService(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["services"] });
      toast.success(t("msg.serviceUpdated"));
      setIsEditOpen(false);
      resetForm();
    },
    onError: (error) => showApiError(error),
  });

  const deleteMutation = useMutation({
    mutationFn: api.deleteService,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["services"] });
      toast.success(t("msg.serviceDeleted"));
    },
    onError: (error) => showApiError(error),
  });

  const resetForm = () => {
    setName("");
    setDescription("");
    setPrice("");
    setEditingService(null);
  };

  const handleAddService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error(t("msg.serviceNameRequired"));
      return;
    }
    addMutation.mutate({ name: name.trim(), description: description.trim(), price: price ? Number(price) : 0 });
  };

  const handleUpdateService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingService?.id) return;
    if (!name.trim()) {
      toast.error(t("msg.serviceNameRequired"));
      return;
    }
    updateMutation.mutate({
      id: editingService.id,
      data: { name: name.trim(), description: description.trim(), price: price ? Number(price) : 0 },
    });
  };

  const openEdit = (service: ServiceCatalog) => {
    setEditingService(service);
    setName(service.name);
    setDescription(service.description || "");
    setPrice(service.price ? service.price.toString() : "");
    setIsEditOpen(true);
  };

  const filteredServices = services.filter((s) => {
    const query = searchQuery.toLowerCase();
    return s.name.toLowerCase().includes(query) || (s.description || "").toLowerCase().includes(query);
  });

  const columns: DataTableColumn<ServiceCatalog>[] = [
    {
      key: "name",
      header: t("table.name"),
      cell: (s) => (
        <div className="flex items-center gap-2.5 font-medium">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Wrench className="h-4 w-4" />
          </span>
          {s.name}
        </div>
      ),
    },
    {
      key: "desc",
      header: t("table.description"),
      cell: (s) => <span className="block max-w-[18rem] truncate text-muted-foreground">{s.description || "—"}</span>,
    },
    {
      key: "price",
      header: t("label.defaultPrice"),
      align: "end",
      cell: (s) => <span className="font-mono">{s.price > 0 ? `${s.price.toLocaleString()} EGP` : "—"}</span>,
    },
    {
      key: "actions",
      header: t("table.actions"),
      align: "end",
      cell: (s) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-primary"
            onClick={() => openEdit(s)}
          >
            <Edit className="h-4 w-4" />
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive">
                <Trash2 className="h-4 w-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("title.deleteService")}</AlertDialogTitle>
                <AlertDialogDescription>
                  <span className="font-semibold text-foreground">{s.name}</span>
                  <br />
                  {t("msg.deleteWarning")}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("btn.cancel")}</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => deleteMutation.mutate(s.id!)}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  {t("btn.delete")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      ),
    },
  ];

  return (
    <MainLayout title="title.services" subtitle="subtitle.services">
      <PageScaffold
        toolbar={<SearchInput value={searchQuery} onChange={setSearchQuery} placeholder={t("search.services")} />}
        actions={
          <Dialog
            open={isAddOpen}
            onOpenChange={(open) => {
              if (!open) resetForm();
              setIsAddOpen(open);
            }}
          >
            <DialogTrigger asChild>
              <Button>
                <Plus className="me-2 h-4 w-4" />
                {t("btn.addService")}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t("title.addService")}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleAddService} className="space-y-4 py-2">
                <div className="space-y-2">
                  <Label htmlFor="service-name">{t("table.name")} *</Label>
                  <Input id="service-name" placeholder="e.g. Alignment, Balance" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="service-desc">{t("table.description")}</Label>
                  <Input id="service-desc" placeholder="e.g. 4-wheel alignment" value={description} onChange={(e) => setDescription(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="service-price">
                    {t("label.defaultPrice")} ({t("label.optional")})
                  </Label>
                  <Input id="service-price" type="number" step="any" min="0" placeholder="e.g. 350" value={price} onChange={(e) => setPrice(e.target.value)} />
                  <p className="mt-1 text-xs text-muted-foreground">{t("msg.priceDecidedAtOrder")}</p>
                </div>
                <DialogFooter className="pt-4">
                  <DialogClose asChild>
                    <Button type="button" variant="outline">
                      {t("btn.cancel")}
                    </Button>
                  </DialogClose>
                  <Button type="submit" disabled={addMutation.isPending}>
                    {addMutation.isPending ? t("btn.adding") : t("btn.add")}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      >
        <DataTable
          columns={columns}
          rows={filteredServices}
          getRowKey={(s) => s.id ?? s.name}
          isLoading={isLoading}
          empty={<EmptyState icon={Wrench} title={t("word.noServices")} />}
        />
      </PageScaffold>

      {/* Edit Service Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("title.editService")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdateService} className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="edit-service-name">{t("table.name")} *</Label>
              <Input id="edit-service-name" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-service-desc">{t("table.description")}</Label>
              <Input id="edit-service-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-service-price">
                {t("label.defaultPrice")} ({t("label.optional")})
              </Label>
              <Input id="edit-service-price" type="number" step="any" min="0" value={price} onChange={(e) => setPrice(e.target.value)} />
              <p className="mt-1 text-xs text-muted-foreground">{t("msg.priceDecidedAtOrder")}</p>
            </div>
            <DialogFooter className="pt-4">
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  {t("btn.cancel")}
                </Button>
              </DialogClose>
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? t("btn.updating") : t("btn.update")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

export default Services;
