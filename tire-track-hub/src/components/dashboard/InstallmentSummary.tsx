import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useApp } from "@/contexts/AppContext";
import { CreditCard, DollarSign, TrendingDown } from "lucide-react";
import { Link } from "react-router-dom";

const InstallmentSummary = () => {
  const { t } = useApp();

  const { data: summary } = useQuery({
    queryKey: ["installmentSummary"],
    queryFn: api.getInstallmentSummary,
  });

  const { data: plans = [] } = useQuery({
    queryKey: ["installments"],
    queryFn: api.getAllInstallmentPlans,
  });

  const totalOutstanding = Number(summary?.totalOutstanding ?? 0);
  const ongoingCount = Number(summary?.ongoingCount ?? 0);
  const recentPayments = plans
    .flatMap((p) => p.payments.map((pay) => ({ ...pay, customerName: p.customerName, invoiceNumber: p.invoiceNumber })))
    .sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime())
    .slice(0, 5);

  return (
    <div className="stat-card space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-warning/15">
            <CreditCard className="h-4 w-4 text-warning" />
          </div>
          <h3 className="text-sm font-semibold">{t("installment.title")}</h3>
        </div>
        <Link to="/installments" className="text-xs font-medium text-primary hover:underline">
          {t("btn.viewAll")} &rarr;
        </Link>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-warning/20 bg-warning/5 p-3">
          <div className="mb-1 flex items-center gap-1.5">
            <DollarSign className="h-3.5 w-3.5 text-warning" />
            <span className="text-[10px] font-medium text-muted-foreground">{t("installment.totalOutstanding")}</span>
          </div>
          <p className="text-base font-bold text-warning">{totalOutstanding.toLocaleString()} EGP</p>
        </div>
        <div className="rounded-lg border border-primary/20 bg-primary/5 p-3">
          <div className="mb-1 flex items-center gap-1.5">
            <TrendingDown className="h-3.5 w-3.5 text-primary" />
            <span className="text-[10px] font-medium text-muted-foreground">{t("installment.ongoingPlans")}</span>
          </div>
          <p className="text-base font-bold">{ongoingCount}</p>
        </div>
      </div>

      {/* Recent payments */}
      {recentPayments.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-muted-foreground">{t("installment.paymentHistory")}</p>
          <div className="space-y-1.5">
            {recentPayments.map((pay, idx) => (
              <div key={idx} className="flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <span className="font-medium capitalize">{pay.customerName}</span>
                  <span className="ms-1 font-mono text-[10px] text-muted-foreground">{pay.invoiceNumber}</span>
                </div>
                <span className="shrink-0 font-bold text-success">+{Number(pay.amount).toLocaleString()} EGP</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {ongoingCount === 0 && recentPayments.length === 0 && (
        <p className="py-2 text-center text-xs text-muted-foreground">{t("installment.noPlans")}</p>
      )}
    </div>
  );
};

export default InstallmentSummary;
