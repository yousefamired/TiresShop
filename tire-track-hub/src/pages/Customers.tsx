import { useState } from "react";
import MainLayout from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Phone, Car, Pencil, CreditCard, Users } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, InstallmentPlan, Customer } from "@/lib/api";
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
import { PageScaffold, EmptyState } from "@/components/common/PageScaffold";
import { SearchInput } from "@/components/common/SearchInput";
import { DataTable, DataTableColumn } from "@/components/common/DataTable";
import { StatusBadge } from "@/components/common/StatusBadge";

const Customers = () => {
  const queryClient = useQueryClient();
  const { t } = useApp();
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [carModel, setCarModel] = useState("");
  const [carPlateNumber, setCarPlateNumber] = useState("");

  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editCarModel, setEditCarModel] = useState("");
  const [editCarPlateNumber, setEditCarPlateNumber] = useState("");

  const [isInstallmentOpen, setIsInstallmentOpen] = useState(false);
  const [installmentCustomer, setInstallmentCustomer] = useState<Customer | null>(null);
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<InstallmentPlan | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentNote, setPaymentNote] = useState("");

  const { data: customersData, isLoading } = useQuery({
    queryKey: ["customers"],
    queryFn: () => api.getCustomers(0, 500),
  });
  const customers = customersData?.content || [];

  const { data: customerPlans = [] } = useQuery({
    queryKey: ["customerInstallments", installmentCustomer?.id],
    queryFn: () => api.getCustomerInstallments(installmentCustomer!.id!),
    enabled: !!installmentCustomer?.id && isInstallmentOpen,
  });

  const createCustomerMutation = useMutation({
    mutationFn: api.createCustomer,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardInfo"] });
      toast.success(t("msg.customerCreated"));
      setIsCreateOpen(false);
      setName("");
      setPhone("");
      setCarModel("");
      setCarPlateNumber("");
    },
    onError: (error) => showApiError(error),
  });

  const handleCreateCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      toast.error(t("msg.namePhoneRequired"));
      return;
    }
    createCustomerMutation.mutate({ name, phone, carModel: carModel || undefined, carPlateNumber: carPlateNumber || undefined });
  };

  const editCustomerMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Customer> }) => api.patchCustomer(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardInfo"] });
      toast.success(t("msg.customerUpdated"));
      setIsEditOpen(false);
      setEditingCustomer(null);
    },
    onError: (error) => showApiError(error),
  });

  const handleEditCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim() || !editPhone.trim()) {
      toast.error(t("msg.namePhoneRequired"));
      return;
    }
    if (!editingCustomer?.id) return;
    editCustomerMutation.mutate({
      id: editingCustomer.id,
      data: { name: editName, phone: editPhone, carModel: editCarModel || null, carPlateNumber: editCarPlateNumber || null },
    });
  };

  const handleOpenEdit = (customer: Customer) => {
    setEditingCustomer(customer);
    setEditName(customer.name);
    setEditPhone(customer.phone);
    setEditCarModel(customer.carModel || "");
    setEditCarPlateNumber(customer.carPlateNumber || "");
    setIsEditOpen(true);
  };

  const openInstallments = (customer: Customer) => {
    setInstallmentCustomer(customer);
    setIsInstallmentOpen(true);
  };

  const recordPaymentMutation = useMutation({
    mutationFn: ({ planId, amount, note }: { planId: number; amount: number; note?: string }) =>
      api.recordPayment(planId, { amount, note }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customerInstallments", installmentCustomer?.id] });
      queryClient.invalidateQueries({ queryKey: ["installments"] });
      queryClient.invalidateQueries({ queryKey: ["installmentSummary"] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      toast.success(t("installment.paymentRecorded"));
      setIsPaymentDialogOpen(false);
      setSelectedPlan(null);
      setPaymentAmount("");
      setPaymentNote("");
    },
    onError: (error) => showApiError(error),
  });

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan) return;
    const amount = Number(paymentAmount);
    if (!amount || amount <= 0) {
      toast.error(t("msg.validPaymentAmount"));
      return;
    }
    recordPaymentMutation.mutate({ planId: selectedPlan.id, amount, note: paymentNote || undefined });
  };

  const getInitials = (fullName: string) => {
    const parts = (fullName || "").trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "?";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const filteredCustomers = customers.filter((customer) => {
    const q = searchQuery.toLowerCase();
    return (
      (customer.name || "").toLowerCase().includes(q) ||
      (customer.phone || "").includes(searchQuery) ||
      (customer.carModel?.toLowerCase().includes(q) ?? false)
    );
  });

  const columns: DataTableColumn<Customer>[] = [
    {
      key: "customer",
      header: t("table.customer"),
      cell: (c) => (
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold uppercase text-primary">
            {getInitials(c.name)}
          </div>
          <span className="font-medium capitalize">{c.name}</span>
        </div>
      ),
    },
    {
      key: "phone",
      header: t("table.phone"),
      cell: (c) => (
        <div className="flex items-center gap-2 text-sm">
          <Phone className="h-3 w-3 text-muted-foreground" />
          <span className="font-mono">{c.phone}</span>
        </div>
      ),
    },
    {
      key: "car",
      header: t("table.carModel"),
      cell: (c) =>
        c.carModel ? (
          <div className="flex items-center gap-2 text-sm capitalize">
            <Car className="h-3 w-3 text-muted-foreground" />
            {c.carModel}
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
    },
    {
      key: "plate",
      header: t("table.carPlate"),
      cell: (c) =>
        c.carPlateNumber ? (
          <span className="font-mono text-sm uppercase">{c.carPlateNumber}</span>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
    },
    { key: "orders", header: t("table.ordersCount"), align: "center", cell: (c) => <span className="font-bold">{c.noOfOrders ?? 0}</span> },
    {
      key: "actions",
      header: t("table.actions"),
      align: "end",
      cell: (c) => (
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => handleOpenEdit(c)}>
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-warning hover:bg-warning/10 hover:text-warning"
            onClick={() => openInstallments(c)}
            title={t("installment.title")}
          >
            <CreditCard className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <MainLayout title="title.customers" subtitle="subtitle.customers">
      <PageScaffold
        toolbar={<SearchInput value={searchQuery} onChange={setSearchQuery} placeholder={t("search.customers")} />}
        actions={
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="me-2 h-4 w-4" />
                {t("btn.addCustomer")}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t("btn.addCustomer")}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateCustomer} className="space-y-4 py-2">
                <div className="space-y-2">
                  <Label htmlFor="cust-name">{t("label.customerName")}</Label>
                  <Input id="cust-name" placeholder="e.g. Ahmed Hassan" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cust-phone">{t("label.customerPhone")}</Label>
                  <Input id="cust-phone" placeholder="e.g. +201234567890" value={phone} onChange={(e) => setPhone(e.target.value)} required />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="car-model">{t("label.carModel")}</Label>
                    <Input id="car-model" placeholder="e.g. Toyota Corolla" value={carModel} onChange={(e) => setCarModel(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="car-plate">{t("label.carPlate")}</Label>
                    <Input id="car-plate" placeholder="e.g. 123-abc" value={carPlateNumber} onChange={(e) => setCarPlateNumber(e.target.value)} />
                  </div>
                </div>
                <DialogFooter className="pt-4">
                  <DialogClose asChild>
                    <Button type="button" variant="outline">
                      {t("btn.cancel")}
                    </Button>
                  </DialogClose>
                  <Button type="submit" disabled={createCustomerMutation.isPending}>
                    {createCustomerMutation.isPending ? t("btn.adding") : t("btn.addCustomer")}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      >
        <DataTable
          columns={columns}
          rows={filteredCustomers}
          getRowKey={(c) => c.id ?? c.phone}
          isLoading={isLoading}
          empty={<EmptyState icon={Users} title={t("word.noCustomers")} />}
        />
      </PageScaffold>

      {/* Installments Dialog */}
      <Dialog open={isInstallmentOpen} onOpenChange={setIsInstallmentOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-warning" />
              {t("installment.title")} — <span className="capitalize">{installmentCustomer?.name}</span>
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            {customerPlans.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">{t("installment.noPlans")}</p>
            ) : (
              customerPlans.map((plan) => (
                <div key={plan.id} className="space-y-2 rounded-lg border border-border p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-primary">{plan.invoiceNumber}</span>
                    <StatusBadge variant={plan.status === "PAID" ? "success" : "warning"} dot>
                      {plan.status === "PAID" ? t("installment.paid") : t("installment.ongoing")}
                    </StatusBadge>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="text-center">
                      <div className="text-muted-foreground">{t("installment.totalAmount")}</div>
                      <div className="font-bold">{Number(plan.totalAmount).toLocaleString()} EGP</div>
                    </div>
                    <div className="text-center">
                      <div className="text-muted-foreground">{t("installment.paidAmount")}</div>
                      <div className="font-bold text-success">{Number(plan.paidAmount).toLocaleString()} EGP</div>
                    </div>
                    <div className="text-center">
                      <div className="text-muted-foreground">{t("installment.remaining")}</div>
                      <div className="font-bold text-warning">{Number(plan.remainingAmount).toLocaleString()} EGP</div>
                    </div>
                  </div>
                  {plan.notes && <p className="text-xs italic text-muted-foreground">{plan.notes}</p>}
                  {plan.status === "ONGOING" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 w-full border-primary/40 text-xs text-primary hover:bg-primary/10"
                      onClick={() => {
                        setSelectedPlan(plan);
                        setPaymentAmount("");
                        setPaymentNote("");
                        setIsPaymentDialogOpen(true);
                      }}
                    >
                      {t("installment.recordPayment")}
                    </Button>
                  )}
                </div>
              ))
            )}
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">{t("btn.cancel")}</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Record Payment Dialog */}
      <Dialog open={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{t("installment.recordPayment")}</DialogTitle>
          </DialogHeader>
          {selectedPlan && (
            <form onSubmit={handleRecordPayment} className="space-y-4 py-2">
              <div className="grid grid-cols-2 gap-3 rounded-lg bg-muted/40 p-3 text-center text-xs">
                <div>
                  <div className="text-muted-foreground">{t("installment.paidAmount")}</div>
                  <div className="font-bold text-success">{Number(selectedPlan.paidAmount).toLocaleString()} EGP</div>
                </div>
                <div>
                  <div className="text-muted-foreground">{t("installment.remaining")}</div>
                  <div className="font-bold text-warning">{Number(selectedPlan.remainingAmount).toLocaleString()} EGP</div>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="cust-pay-amount">{t("installment.paymentAmount")}</Label>
                <Input
                  id="cust-pay-amount"
                  type="number"
                  step="any"
                  min="0"
                  max={selectedPlan.remainingAmount}
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  placeholder="e.g. 500"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cust-pay-note">{t("installment.paymentNote")}</Label>
                <Input id="cust-pay-note" value={paymentNote} onChange={(e) => setPaymentNote(e.target.value)} placeholder="Optional note..." />
              </div>
              <DialogFooter>
                <DialogClose asChild>
                  <Button type="button" variant="outline">
                    {t("btn.cancel")}
                  </Button>
                </DialogClose>
                <Button type="submit" disabled={recordPaymentMutation.isPending}>
                  {recordPaymentMutation.isPending ? t("btn.adding") : t("installment.recordPayment")}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Customer Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("title.editCustomer")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditCustomer} className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="edit-cust-name">{t("label.customerName")}</Label>
              <Input id="edit-cust-name" value={editName} onChange={(e) => setEditName(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-cust-phone">{t("label.customerPhone")}</Label>
              <Input id="edit-cust-phone" value={editPhone} onChange={(e) => setEditPhone(e.target.value)} required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-car-model">{t("label.carModel")}</Label>
                <Input id="edit-car-model" value={editCarModel} onChange={(e) => setEditCarModel(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-car-plate">{t("label.carPlate")}</Label>
                <Input id="edit-car-plate" value={editCarPlateNumber} onChange={(e) => setEditCarPlateNumber(e.target.value)} />
              </div>
            </div>
            <DialogFooter className="pt-4">
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  {t("btn.cancel")}
                </Button>
              </DialogClose>
              <Button type="submit" disabled={editCustomerMutation.isPending}>
                {editCustomerMutation.isPending ? t("btn.updating") : t("btn.update")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

export default Customers;
