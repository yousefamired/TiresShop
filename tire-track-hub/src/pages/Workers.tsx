import { useState, useEffect } from "react";
import MainLayout from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Play, Square, MoreHorizontal, Clock, DollarSign, Pencil, UserCog } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, ShiftDTO, Worker } from "@/lib/api";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { PageScaffold, EmptyState } from "@/components/common/PageScaffold";
import { SearchInput } from "@/components/common/SearchInput";
import { StatusBadge, StatusVariant } from "@/components/common/StatusBadge";

const STANDARD_SHIFT_HOURS = 12;

const statusLabelKey: Record<string, string> = {
  ACTIVE: "word.active",
  ON_LEAVE: "word.onLeave",
  FIRED: "word.fired",
};

const formatDuration = (ms: number) => {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
};

// Live-ticking shift counter with pay accruing at dailyRate / STANDARD_SHIFT_HOURS.
const ShiftTimer = ({ startTime, dailyRate }: { startTime: string; dailyRate: number }) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const start = new Date(startTime).getTime();
  const elapsedMs = Math.max(0, now - start);
  const hoursWorked = elapsedMs / 3_600_000;
  const pay = (dailyRate || 0) * (hoursWorked / STANDARD_SHIFT_HOURS);
  return (
    <div className="flex items-center justify-between rounded-lg bg-primary/10 px-3 py-2">
      <span className="flex items-center gap-2 font-mono text-lg font-bold tabular-nums text-primary">
        <Clock className="h-4 w-4" />
        {formatDuration(elapsedMs)}
      </span>
      <span className="text-sm font-bold text-primary">≈ {pay.toFixed(2)} EGP</span>
    </div>
  );
};

const Workers = () => {
  const queryClient = useQueryClient();
  const { t } = useApp();
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isRateOpen, setIsRateOpen] = useState(false);
  const [selectedWorkerId, setSelectedWorkerId] = useState<number | null>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [dailyRate, setDailyRate] = useState("");
  const [status, setStatus] = useState("ACTIVE");
  const [monthlySalary, setMonthlySalary] = useState("");
  const [newRate, setNewRate] = useState("");

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingWorker, setEditingWorker] = useState<Worker | null>(null);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editJobTitle, setEditJobTitle] = useState("");
  const [editDailyRate, setEditDailyRate] = useState("");
  const [editMonthlySalary, setEditMonthlySalary] = useState("");
  const [editStatus, setEditStatus] = useState("ACTIVE");

  const { data: activeShiftList = [] } = useQuery({ queryKey: ["activeShifts"], queryFn: api.getActiveShifts });
  const activeShiftMap: Record<number, ShiftDTO> = {};
  activeShiftList.forEach((s) => {
    if (s.workerId != null) activeShiftMap[s.workerId] = s;
  });

  const { data: workers = [], isLoading } = useQuery({ queryKey: ["workers"], queryFn: api.getWorkers });

  const createWorkerMutation = useMutation({
    mutationFn: api.createWorker,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workers"] });
      toast.success(t("msg.workerCreated"));
      setIsCreateOpen(false);
      setName("");
      setPhone("");
      setJobTitle("");
      setDailyRate("");
      setMonthlySalary("");
      setStatus("ACTIVE");
    },
    onError: (error) => showApiError(error),
  });

  const startShiftMutation = useMutation({
    mutationFn: api.startShift,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["activeShifts"] });
      toast.success(t("msg.shiftStarted"));
    },
    onError: (error) => showApiError(error),
  });

  const endShiftMutation = useMutation({
    mutationFn: api.endShift,
    onSuccess: (summary) => {
      queryClient.invalidateQueries({ queryKey: ["activeShifts"] });
      const mins = summary?.durationMinutes ?? 0;
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      toast.success(`${t("msg.shiftEnded")}: ${h}h ${m}m — ${Number(summary?.amount ?? 0).toLocaleString()} EGP`);
    },
    onError: (error) => showApiError(error),
  });

  const updateRateMutation = useMutation({
    mutationFn: ({ id, rate }: { id: number; rate: number }) => api.updateWorkerRate(id, rate),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workers"] });
      toast.success(t("msg.rateUpdated"));
      setIsRateOpen(false);
      setNewRate("");
      setSelectedWorkerId(null);
    },
    onError: (error) => showApiError(error),
  });

  const editWorkerMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Worker> }) => api.patchWorker(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workers"] });
      toast.success(t("msg.workerUpdated"));
      setIsEditOpen(false);
      setEditingWorker(null);
    },
    onError: (error) => showApiError(error),
  });

  const handleOpenEditWorker = (worker: Worker) => {
    setEditingWorker(worker);
    setEditName(worker.name || "");
    setEditPhone(worker.phone || "");
    setEditJobTitle(worker.jobTitle || "");
    setEditDailyRate(worker.dailyRate != null ? worker.dailyRate.toString() : "");
    setEditMonthlySalary(worker.monthlySalary != null ? worker.monthlySalary.toString() : "");
    setEditStatus(worker.status || "ACTIVE");
    setIsEditOpen(true);
  };

  const handleEditWorker = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim() || !editPhone.trim() || !editJobTitle.trim() || !editDailyRate) {
      toast.error(t("msg.fillRequired"));
      return;
    }
    if (!editingWorker?.id) return;
    editWorkerMutation.mutate({
      id: editingWorker.id,
      data: {
        name: editName,
        phone: editPhone,
        jobTitle: editJobTitle,
        dailyRate: Number(editDailyRate),
        monthlySalary: editMonthlySalary ? Number(editMonthlySalary) : undefined,
        status: editStatus,
      },
    });
  };

  const handleCreateWorker = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !jobTitle.trim() || !dailyRate) {
      toast.error(t("msg.fillRequired"));
      return;
    }
    createWorkerMutation.mutate({
      name,
      phone,
      jobTitle,
      dailyRate: Number(dailyRate),
      monthlySalary: monthlySalary ? Number(monthlySalary) : undefined,
      status,
    });
  };

  const handleUpdateRate = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedWorkerId === null || !newRate) {
      toast.error(t("msg.validRate"));
      return;
    }
    updateRateMutation.mutate({ id: selectedWorkerId, rate: Number(newRate) });
  };

  const filteredWorkers = workers.filter(
    (worker) =>
      (worker.name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (worker.jobTitle || "").toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const workerStatusBadge = (worker: Worker, isWorking: boolean): { variant: StatusVariant; label: string } => {
    if (isWorking) return { variant: "success", label: t("word.workerShiftActive") };
    const s = worker.status || "ACTIVE";
    const variant: StatusVariant = s === "ACTIVE" ? "neutral" : s === "ON_LEAVE" ? "warning" : "destructive";
    return { variant, label: t(statusLabelKey[s] || "word.active") };
  };

  return (
    <MainLayout title="title.workers" subtitle="subtitle.workers">
      <PageScaffold
        toolbar={<SearchInput value={searchQuery} onChange={setSearchQuery} placeholder={t("search.workers")} />}
        actions={
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="me-2 h-4 w-4" />
                {t("btn.addWorker")}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t("btn.addWorker")}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateWorker} className="space-y-4 py-2">
                <div className="space-y-2">
                  <Label htmlFor="worker-name">{t("label.workerName")}</Label>
                  <Input id="worker-name" placeholder="e.g. Hassan Mohamed" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="worker-phone">{t("label.workerPhone")}</Label>
                  <Input id="worker-phone" placeholder="e.g. 0123456789" value={phone} onChange={(e) => setPhone(e.target.value)} required />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="worker-title">{t("label.jobTitle")}</Label>
                    <Input id="worker-title" placeholder="e.g. Technician" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="worker-rate">{t("label.dailyRate")}</Label>
                    <Input id="worker-rate" type="number" step="any" min="0" placeholder="e.g. 350" value={dailyRate} onChange={(e) => setDailyRate(e.target.value)} required />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="worker-monthly-salary">{t("label.monthlySalary")}</Label>
                  <Input id="worker-monthly-salary" type="number" step="any" min="0" placeholder="e.g. 8000" value={monthlySalary} onChange={(e) => setMonthlySalary(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="worker-status">{t("table.status")}</Label>
                  <Select value={status} onValueChange={setStatus}>
                    <SelectTrigger id="worker-status">
                      <SelectValue placeholder={t("table.status")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACTIVE">{t("word.active")}</SelectItem>
                      <SelectItem value="ON_LEAVE">{t("word.onLeave")}</SelectItem>
                      <SelectItem value="FIRED">{t("word.fired")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <DialogFooter className="pt-4">
                  <DialogClose asChild>
                    <Button type="button" variant="outline">
                      {t("btn.cancel")}
                    </Button>
                  </DialogClose>
                  <Button type="submit" disabled={createWorkerMutation.isPending}>
                    {createWorkerMutation.isPending ? t("btn.creating") : t("btn.create")}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      >
        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-56 rounded-xl" />
            ))}
          </div>
        ) : filteredWorkers.length === 0 ? (
          <EmptyState icon={UserCog} title={t("word.noWorkers")} />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredWorkers.map((worker) => {
              const activeShift = activeShiftMap[worker.id!];
              const isWorking = !!activeShift;
              const badge = workerStatusBadge(worker, isWorking);
              return (
                <div key={worker.id} className="stat-card">
                  <div className="mb-4 flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary font-semibold uppercase text-foreground">
                        {(worker.name || "")
                          .split(" ")
                          .filter(Boolean)
                          .map((n) => n[0])
                          .slice(0, 2)
                          .join("")}
                      </div>
                      <div>
                        <h3 className="font-bold capitalize">{worker.name}</h3>
                        <p className="text-sm capitalize text-muted-foreground">{worker.jobTitle}</p>
                      </div>
                    </div>
                    <StatusBadge variant={badge.variant} dot={isWorking}>
                      {badge.label}
                    </StatusBadge>
                  </div>

                  <div className="space-y-3 border-t border-border pt-4">
                    {isWorking && activeShift && <ShiftTimer startTime={activeShift.startTime} dailyRate={Number(worker.dailyRate) || 0} />}
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">{t("table.dailyRate")}</span>
                      <span className="font-bold">{worker.dailyRate} EGP</span>
                    </div>
                    {worker.monthlySalary != null && (
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">{t("table.monthlySalary")}</span>
                        <span className="font-bold">{worker.monthlySalary} EGP</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">{t("table.phone")}</span>
                      <span className="font-mono text-sm">{worker.phone}</span>
                    </div>
                  </div>

                  <div className="mt-4 flex gap-2 border-t border-border pt-4">
                    {!isWorking ? (
                      <Button
                        className="flex-1"
                        size="sm"
                        onClick={() => startShiftMutation.mutate(worker.id!)}
                        disabled={startShiftMutation.isPending || worker.status !== "ACTIVE"}
                      >
                        <Play className="me-2 h-4 w-4" />
                        {t("btn.startShift")}
                      </Button>
                    ) : (
                      <Button
                        variant="destructive"
                        className="flex-1"
                        size="sm"
                        onClick={() => endShiftMutation.mutate(worker.id!)}
                        disabled={endShiftMutation.isPending}
                      >
                        <Square className="me-2 h-4 w-4" />
                        {t("btn.endShift")}
                      </Button>
                    )}

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="icon" className="h-9 w-9">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleOpenEditWorker(worker)}>
                          <Pencil className="me-2 h-4 w-4" />
                          {t("btn.edit")}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => {
                            setSelectedWorkerId(worker.id!);
                            setNewRate(worker.dailyRate.toString());
                            setIsRateOpen(true);
                          }}
                        >
                          <DollarSign className="me-2 h-4 w-4" />
                          {t("btn.edit")} {t("table.dailyRate")}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </PageScaffold>

      {/* Edit Rate Dialog */}
      <Dialog open={isRateOpen} onOpenChange={setIsRateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("table.dailyRate")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdateRate} className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="new-rate">{t("table.dailyRate")}</Label>
              <Input id="new-rate" type="number" step="any" min="0" placeholder="e.g. 400" value={newRate} onChange={(e) => setNewRate(e.target.value)} required />
            </div>
            <DialogFooter className="pt-4">
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  {t("btn.cancel")}
                </Button>
              </DialogClose>
              <Button type="submit" disabled={updateRateMutation.isPending}>
                {updateRateMutation.isPending ? t("btn.updating") : t("btn.update")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Worker Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("title.editWorker")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditWorker} className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="edit-worker-name">{t("label.workerName")}</Label>
              <Input id="edit-worker-name" value={editName} onChange={(e) => setEditName(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-worker-phone">{t("label.workerPhone")}</Label>
              <Input id="edit-worker-phone" value={editPhone} onChange={(e) => setEditPhone(e.target.value)} required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-worker-title">{t("label.jobTitle")}</Label>
                <Input id="edit-worker-title" value={editJobTitle} onChange={(e) => setEditJobTitle(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-worker-rate">{t("label.dailyRate")}</Label>
                <Input id="edit-worker-rate" type="number" step="any" min="0" value={editDailyRate} onChange={(e) => setEditDailyRate(e.target.value)} required />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-worker-monthly-salary">{t("label.monthlySalary")}</Label>
              <Input id="edit-worker-monthly-salary" type="number" step="any" min="0" value={editMonthlySalary} onChange={(e) => setEditMonthlySalary(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-worker-status">{t("table.status")}</Label>
              <Select value={editStatus} onValueChange={setEditStatus}>
                <SelectTrigger id="edit-worker-status">
                  <SelectValue placeholder={t("table.status")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">{t("word.active")}</SelectItem>
                  <SelectItem value="ON_LEAVE">{t("word.onLeave")}</SelectItem>
                  <SelectItem value="FIRED">{t("word.fired")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter className="pt-4">
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  {t("btn.cancel")}
                </Button>
              </DialogClose>
              <Button type="submit" disabled={editWorkerMutation.isPending}>
                {editWorkerMutation.isPending ? t("btn.updating") : t("btn.update")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

export default Workers;
