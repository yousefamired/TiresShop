import { useState } from "react";
import MainLayout from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CreditCard, DollarSign, Clock, Users, ChevronDown, Package } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, CustomerInstallmentSummary } from "@/lib/api";
import { showApiError } from "@/lib/errors";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useApp } from "@/contexts/AppContext";
import StatCard from "@/components/dashboard/StatCard";
import { PageScaffold, EmptyState } from "@/components/common/PageScaffold";
import { SearchInput } from "@/components/common/SearchInput";
import { formatOrderDate } from "@/lib/date";

const Installments = () => {
  const queryClient = useQueryClient();
  const { t, language } = useApp();
  const [searchQuery, setSearchQuery] = useState("");
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});

  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerInstallmentSummary | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentNote, setPaymentNote] = useState("");

  const { data: customers = [], isLoading } = useQuery({ queryKey: ["installmentCustomers"], queryFn: api.getInstallmentCustomers });
  const { data: summary } = useQuery({ queryKey: ["installmentSummary"], queryFn: api.getInstallmentSummary });

  const recordPaymentMutation = useMutation({
    mutationFn: ({ customerId, amount, note }: { customerId: number; amount: number; note?: string }) =>
      api.recordCustomerPayment(customerId, { amount, note }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["installmentCustomers"] });
      queryClient.invalidateQueries({ queryKey: ["installmentSummary"] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      toast.success(t("installment.paymentRecorded"));
      setIsPaymentOpen(false);
      setSelectedCustomer(null);
      setPaymentAmount("");
      setPaymentNote("");
    },
    onError: (error) => showApiError(error),
  });

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;
    const amount = Number(paymentAmount);
    if (!amount || amount <= 0) {
      toast.error(t("msg.validPaymentAmount"));
      return;
    }
    recordPaymentMutation.mutate({ customerId: selectedCustomer.customerId, amount, note: paymentNote || undefined });
  };

  const openPaymentDialog = (customer: CustomerInstallmentSummary) => {
    setSelectedCustomer(customer);
    setPaymentAmount("");
    setPaymentNote("");
    setIsPaymentOpen(true);
  };

  const toggleExpand = (id: number) => setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  const filteredCustomers = customers.filter(
    (c) =>
      (c.customerName || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.customerPhone || "").includes(searchQuery),
  );

  const totalOutstanding = summary?.totalOutstanding ?? 0;
  const ongoingCount = summary?.ongoingCount ?? 0;

  const initials = (n: string) =>
    (n || "")
      .split(" ")
      .filter(Boolean)
      .map((p) => p[0])
      .slice(0, 2)
      .join("");

  return (
    <MainLayout title="title.installments" subtitle="subtitle.installments">
      {/* Summary */}
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard title={t("installment.totalOutstanding")} value={`${Number(totalOutstanding).toLocaleString()} EGP`} icon={DollarSign} accent />
        <StatCard title={t("installment.customerBalance")} value={customers.length} icon={Users} />
        <StatCard title={t("installment.ongoingPlans")} value={ongoingCount} icon={Clock} />
      </div>

      <PageScaffold toolbar={<SearchInput value={searchQuery} onChange={setSearchQuery} placeholder={t("search.customers")} />}>
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </div>
        ) : filteredCustomers.length === 0 ? (
          <EmptyState icon={CreditCard} title={t("installment.noCustomers")} />
        ) : (
          <div className="space-y-3">
            {filteredCustomers.map((c) => {
              const isOpen = !!expanded[c.customerId];
              return (
                <div key={c.customerId} className="stat-card">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary font-semibold uppercase text-foreground">
                        {initials(c.customerName)}
                      </div>
                      <div>
                        <h3 className="font-bold capitalize">{c.customerName}</h3>
                        <p className="font-mono text-xs text-muted-foreground">{c.customerPhone}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                      <div className="text-center">
                        <p className="text-[11px] text-muted-foreground">{t("installment.totalAmount")}</p>
                        <p className="font-bold">{Number(c.totalAmount).toLocaleString()} EGP</p>
                      </div>
                      <div className="text-center">
                        <p className="text-[11px] text-muted-foreground">{t("installment.paidAmount")}</p>
                        <p className="font-bold text-success">{Number(c.totalPaid).toLocaleString()} EGP</p>
                      </div>
                      <div className="text-center">
                        <p className="text-[11px] text-muted-foreground">{t("installment.remaining")}</p>
                        <p className="font-bold text-warning">{Number(c.totalRemaining).toLocaleString()} EGP</p>
                      </div>
                      <div className="text-center">
                        <p className="text-[11px] text-muted-foreground">{t("installment.ordersCount")}</p>
                        <p className="font-bold">{c.ordersCount}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button size="sm" className="h-8 text-xs" onClick={() => openPaymentDialog(c)}>
                        <CreditCard className="me-1 h-3.5 w-3.5" />
                        {t("installment.recordPayment")}
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        onClick={() => toggleExpand(c.customerId)}
                        aria-label="details"
                      >
                        <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                      </Button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="mt-4 grid gap-4 border-t border-border pt-4 md:grid-cols-2">
                      <div>
                        <p className="mb-2 flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                          <Package className="h-3.5 w-3.5" /> {t("installment.itemsPurchased")}
                        </p>
                        {c.items.length === 0 && c.services.length === 0 ? (
                          <p className="text-xs text-muted-foreground">—</p>
                        ) : (
                          <div className="space-y-1">
                            {c.items.map((it, idx) => (
                              <div key={`i-${idx}`} className="flex justify-between rounded bg-muted/40 p-2 text-xs">
                                <span className="capitalize">
                                  {it.productName} × {it.quantity}
                                </span>
                                <span className="font-mono text-muted-foreground">{Number(it.price).toLocaleString()} EGP</span>
                              </div>
                            ))}
                            {c.services.map((sv, idx) => (
                              <div key={`s-${idx}`} className="flex justify-between rounded bg-muted/40 p-2 text-xs">
                                <span>
                                  {sv.serviceName} × {sv.quantity}{" "}
                                  <span className="italic text-muted-foreground">({t("installment.services")})</span>
                                </span>
                                <span className="font-mono text-muted-foreground">{Number(sv.price).toLocaleString()} EGP</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div>
                        <p className="mb-2 text-xs font-semibold text-muted-foreground">{t("installment.paymentHistory")}</p>
                        {c.payments.length === 0 ? (
                          <p className="text-xs text-muted-foreground">{t("installment.noPayments")}</p>
                        ) : (
                          <div className="max-h-40 space-y-1 overflow-y-auto">
                            {c.payments.map((p) => (
                              <div key={p.id} className="flex items-center justify-between rounded bg-muted/40 p-2 text-xs">
                                <span className="text-muted-foreground">
                                  {formatOrderDate(p.paidAt, language)}
                                  {p.note && <span className="ms-1 italic">— {p.note}</span>}
                                </span>
                                <span className="font-bold text-success">+{Number(p.amount).toLocaleString()} EGP</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </PageScaffold>

      {/* Record Payment Dialog */}
      <Dialog open={isPaymentOpen} onOpenChange={setIsPaymentOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-primary" />
              {t("installment.recordPayment")}
            </DialogTitle>
          </DialogHeader>
          {selectedCustomer && (
            <div className="space-y-4 py-2">
              <div>
                <p className="font-semibold capitalize">{selectedCustomer.customerName}</p>
                <p className="font-mono text-xs text-muted-foreground">{selectedCustomer.customerPhone}</p>
              </div>

              <div className="grid grid-cols-3 gap-3 rounded-lg bg-muted/40 p-3 text-center text-xs">
                <div>
                  <div className="text-muted-foreground">{t("installment.totalAmount")}</div>
                  <div className="font-bold">{Number(selectedCustomer.totalAmount).toLocaleString()} EGP</div>
                </div>
                <div>
                  <div className="text-muted-foreground">{t("installment.paidAmount")}</div>
                  <div className="font-bold text-success">{Number(selectedCustomer.totalPaid).toLocaleString()} EGP</div>
                </div>
                <div>
                  <div className="text-muted-foreground">{t("installment.remaining")}</div>
                  <div className="font-bold text-warning">{Number(selectedCustomer.totalRemaining).toLocaleString()} EGP</div>
                </div>
              </div>

              <form onSubmit={handleRecordPayment} className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="pay-amount">{t("installment.paymentAmount")}</Label>
                  <Input
                    id="pay-amount"
                    type="number"
                    step="any"
                    min="0"
                    max={selectedCustomer.totalRemaining}
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    placeholder={`e.g. ${Math.min(500, Number(selectedCustomer.totalRemaining))}`}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pay-note">{t("installment.paymentNote")}</Label>
                  <Input id="pay-note" value={paymentNote} onChange={(e) => setPaymentNote(e.target.value)} placeholder="Optional note..." />
                </div>

                <DialogFooter className="pt-2">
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
            </div>
          )}
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

export default Installments;
