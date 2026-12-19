import React, { useEffect, useState, useMemo } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
  CreditCard,
  Plus,
  Search,
  Receipt,
  AlertCircle,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  TrendingUp,
  Filter,
  Layers,
  ShieldCheck,
  Building2,
  Calendar,
  X,
  Check,
  Ban,
  FileText,
  Printer,
  Eye,
  RefreshCw,
  MessageSquare,
  Play,
  Pause,
  Trash2,
  ChevronRight,
  Sparkles,
  Wallet,
  ArrowLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { pmsStore } from "@/lib/data/store";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";
import {
  Invoice,
  InvoiceRequest,
  InvoiceRequestType,
  Payment,
  PaymentMode,
  RecurringFrequency,
  RecurringInvoice,
  Task,
} from "@/types";
import { toast } from "sonner";
import { WhatsAppChatDialog } from "@/components/whatsapp/whatsapp-chat-dialog";
import { CustomDropdown } from "@/components/ui/custom-dropdown";
import { CustomDatePicker } from "@/components/ui/custom-date-picker";
import { CustomCheckbox } from "@/components/ui/custom-checkbox";
import { GenerateInvoiceModal } from "@/components/invoices/generate-invoice-modal";

const PAYMENT_MODES: PaymentMode[] = [
  "UPI",
  "Bank Transfer",
  "NEFT",
  "RTGS",
  "Cheque",
  "Cash",
  "Credit Card",
  "Debit Card",
];

export default function FinanceCentralPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "overview";
  const autoRecord = searchParams.get("action") === "record";

  const [activeTab, setActiveTab] = useState(
    initialTab === "single-invoice" || initialTab === "reports" ? "overview" : initialTab
  );
  const [isRaiseInvoiceOpen, setIsRaiseInvoiceOpen] = useState(false);
  const [, setTick] = useState(0);

  useEffect(() => {
    const unsub = pmsStore.subscribe(() => setTick((t) => t + 1));
    return unsub;
  }, []);

  useEffect(() => {
    const currentTabInUrl = searchParams.get("tab");
    if (currentTabInUrl && currentTabInUrl !== activeTab) {
      setActiveTab(currentTabInUrl);
    }
  }, [searchParams]);

  const switchTab = (tab: string) => {
    setActiveTab(tab);
    setSearchParams((prev) => {
      const p = new URLSearchParams(prev);
      p.set("tab", tab);
      return p;
    });
  };

  // Central Store Data
  const clients = pmsStore.getClients();
  const tasks = pmsStore.getTasks();
  const invoices = pmsStore.getInvoices();
  const payments = pmsStore.getPayments();
  const invoiceRequests = pmsStore.getInvoiceRequests();
  const recurringInvoices = pmsStore.getRecurringInvoices();
  const bulkBatches = pmsStore.getBulkBatches();
  const approvalLogs = pmsStore.getApprovalLogs();
  const currentUser = pmsStore.getCurrentUser();

  const pendingRequests = invoiceRequests.filter((r) => r.status === "Pending Approval");
  const approvedInvoices = invoices.filter((i) => i.status !== "Cancelled");

  // Outstanding calculations
  const totalInvoiced = approvedInvoices.reduce((sum, i) => sum + (i.net_payable ?? i.grand_total), 0);
  const totalCollected = payments.filter((p) => p.status === "Completed").reduce((sum, p) => sum + p.amount, 0);
  const totalOutstanding = approvedInvoices.reduce((sum, i) => sum + (i.outstanding_balance || 0), 0);
  const totalPendingApprovalAmount = pendingRequests.reduce((sum, r) => sum + r.grand_total, 0);
  const activeRetainers = recurringInvoices.filter((r) => r.status === "Active");
  const activeRetainersMonthlyValue = activeRetainers.reduce((sum, r) => {
    const mult = r.frequency === "Weekly" ? 4 : r.frequency === "Quarterly" ? 1 / 3 : r.frequency === "Half-Yearly" ? 1 / 6 : r.frequency === "Yearly" ? 1 / 12 : 1;
    return sum + (r.total_amount * mult);
  }, 0);

  // =========================================================================
  // MODALS STATE
  // =========================================================================
  // Rejection modal
  const [rejectingRequestId, setRejectingRequestId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  // WhatsApp Dialog State
  const [whatsAppModal, setWhatsAppModal] = useState<{
    open: boolean;
    client?: any;
    customMessage?: string;
  }>({ open: false });

  // Recurring Schedule Creation Modal
  const [isRecurringModalOpen, setIsRecurringModalOpen] = useState(false);
  const [recClientId, setRecClientId] = useState(clients[0]?.id || "");
  const [recTitle, setRecTitle] = useState("");
  const [recFrequency, setRecFrequency] = useState<RecurringFrequency>("Monthly");
  const [recBaseAmount, setRecBaseAmount] = useState<number | "">(15000);
  const [recGstRate, setRecGstRate] = useState(18);
  const [recStartDate, setRecStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [recEndDate, setRecEndDate] = useState("");
  const [recNotes, setRecNotes] = useState("");

  // Bulk Invoice Builder State
  const [bulkFilterClientId, setBulkFilterClientId] = useState("ALL");
  const [bulkSearch, setBulkSearch] = useState("");
  const [selectedBulkTaskIds, setSelectedBulkTaskIds] = useState<string[]>([]);
  const [bulkTaskAmounts, setBulkTaskAmounts] = useState<Record<string, number>>({});
  const [bulkGstRate, setBulkGstRate] = useState(18);
  const [bulkPlaceOfSupply, setBulkPlaceOfSupply] = useState("Tamil Nadu");
  const [bulkNotes, setBulkNotes] = useState("");

  // Invoice Register Search & Filter
  const [invSearch, setInvSearch] = useState("");
  const [invStatusFilter, setInvStatusFilter] = useState("ALL");

  // Approval Requests Filter
  const [approvalTypeFilter, setApprovalTypeFilter] = useState<"ALL" | InvoiceRequestType>("ALL");
  const [approvalStatusFilter, setApprovalStatusFilter] = useState<"ALL" | "Pending" | "Approved" | "Rejected">("Pending");

  // Payments Subpage Search & Filter
  const [paymentSearch, setPaymentSearch] = useState("");
  const [paymentModeFilter, setPaymentModeFilter] = useState("ALL");

  const invoicePaymentMetaMap = useMemo(() => {
    const byInvoice = new Map<string, Payment[]>();
    for (const p of payments) {
      if (!p.invoice_id || p.status !== "Completed") continue;
      const list = byInvoice.get(p.invoice_id) || [];
      list.push(p);
      byInvoice.set(p.invoice_id, list);
    }

    const meta = new Map<string, { index: number; total: number; isPartial: boolean }>();
    for (const [invId, list] of byInvoice.entries()) {
      const sorted = [...list].sort((a, b) => {
        const tA = new Date(a.created_at || a.payment_date).getTime();
        const tB = new Date(b.created_at || b.payment_date).getTime();
        if (tA !== tB) return tA - tB;
        return (a.payment_number || "").localeCompare(b.payment_number || "");
      });
      const linkedInv = invoices.find((i) => i.id === invId);
      const payableTotal = linkedInv ? (linkedInv.net_payable ?? linkedInv.grand_total) : 0;
      sorted.forEach((p, idx) => {
        const isPartial =
          p.payment_type === "Partial Payment" ||
          sorted.length > 1 ||
          (linkedInv ? p.amount < payableTotal - 0.01 : false);
        meta.set(p.id, {
          index: idx + 1,
          total: sorted.length,
          isPartial,
        });
      });
    }
    return meta;
  }, [payments, invoices]);

  // Enter Payment Multi-Step Modal State
  const [isEnterPaymentOpen, setIsEnterPaymentOpen] = useState(false);
  const [enterPayStep, setEnterPayStep] = useState<"client" | "invoices" | "details">("client");
  const [payClientSearch, setPayClientSearch] = useState("");
  const [payClientId, setPayClientId] = useState("");
  const [selectedPayInvoiceIds, setSelectedPayInvoiceIds] = useState<string[]>([]);
  const [paySettlementType, setPaySettlementType] = useState<"Paid" | "Partially Paid">("Paid");
  const [payInvoiceAmounts, setPayInvoiceAmounts] = useState<Record<string, number>>({});
  const [payMode, setPayMode] = useState<PaymentMode>("UPI");
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));
  const [payReference, setPayReference] = useState("");
  const [payRemarks, setPayRemarks] = useState("");
  const [isRecordingPayment, setIsRecordingPayment] = useState(false);

  const openEnterPaymentModal = () => {
    setEnterPayStep("client");
    setPayClientSearch("");
    setPayClientId("");
    setSelectedPayInvoiceIds([]);
    setPaySettlementType("Paid");
    setPayInvoiceAmounts({});
    setPayMode("UPI");
    setPayDate(new Date().toISOString().slice(0, 10));
    setPayReference("");
    setPayRemarks("");
    setIsEnterPaymentOpen(true);
  };

  const clientPayableInvoices = useMemo(() => {
    if (!payClientId) return [];
    return invoices.filter(
      (inv) =>
        inv.client_id === payClientId &&
        inv.status !== "Cancelled" &&
        inv.outstanding_balance > 0
    );
  }, [invoices, payClientId]);

  const selectedPayInvoices = useMemo(
    () => clientPayableInvoices.filter((inv) => selectedPayInvoiceIds.includes(inv.id)),
    [clientPayableInvoices, selectedPayInvoiceIds]
  );

  const handleTogglePayInvoice = (inv: Invoice) => {
    setSelectedPayInvoiceIds((prev) => {
      const exists = prev.includes(inv.id);
      if (exists) {
        return prev.filter((id) => id !== inv.id);
      }
      setPayInvoiceAmounts((amtMap) => ({
        ...amtMap,
        [inv.id]: amtMap[inv.id] ?? inv.outstanding_balance,
      }));
      return [...prev, inv.id];
    });
  };

  const handleToggleAllPayInvoices = () => {
    const allIds = clientPayableInvoices.map((i) => i.id);
    const allSelected =
      allIds.length > 0 && allIds.every((id) => selectedPayInvoiceIds.includes(id));
    if (allSelected) {
      setSelectedPayInvoiceIds([]);
    } else {
      const nextMap: Record<string, number> = { ...payInvoiceAmounts };
      clientPayableInvoices.forEach((inv) => {
        if (nextMap[inv.id] === undefined) {
          nextMap[inv.id] = inv.outstanding_balance;
        }
      });
      setPayInvoiceAmounts(nextMap);
      setSelectedPayInvoiceIds(allIds);
    }
  };

  const getEffectivePayAmount = (inv: Invoice) => {
    if (paySettlementType === "Paid") return inv.outstanding_balance;
    const raw = payInvoiceAmounts[inv.id];
    const val = raw === undefined ? inv.outstanding_balance : Number(raw) || 0;
    return Math.min(inv.outstanding_balance, Math.max(0, val));
  };

  const totalEnterPaymentAmount = useMemo(
    () => selectedPayInvoices.reduce((sum, inv) => sum + getEffectivePayAmount(inv), 0),
    [selectedPayInvoices, paySettlementType, payInvoiceAmounts]
  );

  const handleRecordMultiPayments = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payClientId || selectedPayInvoices.length === 0) {
      toast.error("Please select a client and at least one invoice.");
      return;
    }

    const allocations = selectedPayInvoices
      .map((inv) => ({ inv, amount: getEffectivePayAmount(inv) }))
      .filter((x) => x.amount > 0);

    if (allocations.length === 0) {
      toast.error("Please enter a valid payment amount greater than ₹0.");
      return;
    }

    setIsRecordingPayment(true);
    try {
      const cli = clients.find((c) => c.id === payClientId);
      const clientName = cli?.legal_name || cli?.client_name || "Client";
      for (const { inv, amount } of allocations) {
        const payableTotal = inv.net_payable ?? inv.grand_total;
        const isPartial =
          paySettlementType === "Partially Paid" ||
          inv.paid_amount > 0 ||
          amount < payableTotal - 0.01;
        await pmsStore.recordPayment({
          client_id: payClientId,
          client_name: clientName,
          invoice_id: inv.id,
          invoice_number: inv.invoice_number,
          payment_date: payDate,
          amount,
          payment_mode: payMode,
          transaction_reference: payReference.trim() || undefined,
          remarks: payRemarks.trim() || undefined,
          received_by: currentUser?.id,
          received_by_name: currentUser?.full_name,
          payment_type: isPartial ? "Partial Payment" : "Full Payment",
          status: "Completed",
        });
      }
      toast.success(
        `Recorded ${allocations.length} payment(s) totaling ₹${totalEnterPaymentAmount.toLocaleString("en-IN")}.`
      );
      setIsEnterPaymentOpen(false);
      setTick((t) => t + 1);
    } catch (err: any) {
      toast.error(err?.message || "Failed to record payment.");
    } finally {
      setIsRecordingPayment(false);
    }
  };

  // All completed billable tasks across all clients for bulk billing
  const allEligibleBulkTasks = useMemo(() => {
    return pmsStore.getCompletedBillableTasks();
  }, [tasks]);

  const filteredBulkTasks = useMemo(() => {
    return allEligibleBulkTasks.filter((t) => {
      const matchesClient = bulkFilterClientId === "ALL" || t.client_id === bulkFilterClientId;
      const matchesSearch =
        bulkSearch === "" ||
        t.title.toLowerCase().includes(bulkSearch.toLowerCase()) ||
        t.task_code.toLowerCase().includes(bulkSearch.toLowerCase()) ||
        (t.client_name && t.client_name.toLowerCase().includes(bulkSearch.toLowerCase()));
      return matchesClient && matchesSearch;
    });
  }, [allEligibleBulkTasks, bulkFilterClientId, bulkSearch]);

  const handleToggleBulkTask = (taskId: string, maxAvailable: number) => {
    setSelectedBulkTaskIds((prev) => {
      const next = prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId];
      if (!prev.includes(taskId) && bulkTaskAmounts[taskId] === undefined) {
        setBulkTaskAmounts((amt) => ({ ...amt, [taskId]: maxAvailable }));
      }
      return next;
    });
  };

  // Grouped clients preview for bulk
  const bulkClientGroupsPreview = useMemo(() => {
    const map = new Map<string, { client_name: string; tasks: Task[]; subtotal: number }>();
    for (const taskId of selectedBulkTaskIds) {
      const task = allEligibleBulkTasks.find((t) => t.id === taskId);
      if (!task || !task.client_id) continue;
      const amt = bulkTaskAmounts[taskId] !== undefined ? bulkTaskAmounts[taskId] : (task.remaining_amount || task.billing_amount || 0);
      const existing = map.get(task.client_id) || { client_name: task.client_name || "Client", tasks: [], subtotal: 0 };
      existing.tasks.push(task);
      existing.subtotal += amt;
      map.set(task.client_id, existing);
    }
    return Array.from(map.entries());
  }, [selectedBulkTaskIds, allEligibleBulkTasks, bulkTaskAmounts]);

  // Submit Bulk Batch for Approval
  const handleSubmitBulkBatch = async () => {
    if (selectedBulkTaskIds.length === 0) {
      toast.error("Please select at least one task for bulk invoice generation.");
      return;
    }

    const items = selectedBulkTaskIds.map((taskId) => {
      const task = allEligibleBulkTasks.find((t) => t.id === taskId)!;
      const remaining = task.remaining_amount !== undefined ? task.remaining_amount : (task.billing_amount || 0);
      const pending = task.pending_approval_amount || 0;
      const available = Math.max(0, remaining - pending);
      const billed_amount = bulkTaskAmounts[taskId] !== undefined ? bulkTaskAmounts[taskId] : available;
      return {
        task_id: taskId,
        billed_amount,
        client_id: task.client_id!,
        description: task.billing_description || task.title,
        sac_code: "998311",
      };
    });

    try {
      const result = await pmsStore.createBulkInvoiceRequest({
        items,
        gst_rate: bulkGstRate,
        place_of_supply: bulkPlaceOfSupply,
        notes: bulkNotes,
      });

      toast.success(
        `Batch ${result.batch.batch_code} generated ${result.requests.length} separate client approval requests.`
      );
      setSelectedBulkTaskIds([]);
      setBulkTaskAmounts({});
      switchTab("approvals");
    } catch (err: any) {
      toast.error(err.message || "Failed to create bulk invoice batch.");
    }
  };

  // Recurring Template Submission
  const handleCreateRecurring = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recClientId || !recTitle || !recBaseAmount) {
      toast.error("Please complete all required fields.");
      return;
    }

    try {
      const schedule = await pmsStore.createRecurringInvoice({
        client_id: recClientId,
        title: recTitle,
        frequency: recFrequency,
        base_amount: Number(recBaseAmount),
        gst_rate: recGstRate,
        start_date: recStartDate,
        end_date: recEndDate || undefined,
        notes: recNotes,
      });

      toast.success(`Recurring schedule ${schedule.schedule_code} created.`);
      setIsRecurringModalOpen(false);
      setRecTitle("");
      setRecNotes("");
    } catch (err: any) {
      toast.error(err.message || "Failed to create recurring invoice schedule.");
    }
  };

  // Run Scheduler Check
  const handleRunScheduler = async () => {
    try {
      const generated = await pmsStore.triggerRecurringScheduler();
      if (generated.length === 0) {
        toast.info("No recurring retainer cycles are due for generation today.");
      } else {
        toast.success(`Generated ${generated.length} retainer invoice approval requests.`);
        switchTab("approvals");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to run retainer scheduler.");
    }
  };

  // Admin Approve Request
  const handleApproveRequest = async (requestId: string) => {
    try {
      const invoice = await pmsStore.approveInvoiceRequest(requestId);
      toast.success(
        `Invoice ${invoice.invoice_number} generated successfully and added to Central Register!`
      );
    } catch (err: any) {
      toast.error(err.message || "Failed to approve invoice request.");
    }
  };

  // Admin Reject Request
  const handleRejectRequest = async () => {
    if (!rejectingRequestId) return;
    if (!rejectionReason.trim()) {
      toast.error("Please provide a reason for rejection.");
      return;
    }

    try {
      await pmsStore.rejectInvoiceRequest(rejectingRequestId, rejectionReason.trim());
      toast.success("Invoice request rejected. Reserved task amounts have been released.");
      setRejectingRequestId(null);
      setRejectionReason("");
    } catch (err: any) {
      toast.error(err.message || "Failed to reject request.");
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* ========================================================================= */}
      {/* HEADER: Centralized Finance & Invoice Operations                           */}
      {/* ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-2xl bg-neutral-900 text-white flex items-center justify-center shadow-xs">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
                Finance &amp; Invoice Management
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                Integrated Task Billing • Bulk Batching • Scheduled Retainers • Admin Approval Engine
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {pendingRequests.length > 0 && (
            <Button
              onClick={() => switchTab("approvals")}
              size="sm"
              className="bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs rounded-xl shadow-xs gap-1.5 animate-pulse"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>{pendingRequests.length} Approvals Pending</span>
            </Button>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* INNER TABS NAVIGATION (Navy & Gold Pill Style)                            */}
      {/* ========================================================================= */}
      <div className="w-full overflow-x-auto pb-1 scrollbar-none">
        <div className="inline-flex items-center gap-1.5 p-1.5 bg-[#E3E2F5]/60 rounded-full border border-[#E6E4F0] text-xs font-bold">
          {[
            { id: "overview", label: "Overview", icon: TrendingUp },
            { id: "all-invoices", label: "All Invoices", icon: Receipt, count: invoices.length },
            { id: "payments", label: "Payments", icon: Wallet, count: payments.length },
            {
              id: "approvals",
              label: "Approval Requests",
              icon: ShieldCheck,
              count: pendingRequests.length,
              badgeVariant: pendingRequests.length > 0 ? "destructive" : "secondary",
            },
            { id: "outstanding", label: "Outstanding", icon: AlertCircle },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => switchTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all whitespace-nowrap shrink-0 text-xs ${
                  isActive
                    ? "bg-[#1E1E56] text-white shadow-xs font-black"
                    : "text-[#55557A] hover:text-[#1E1E4F] hover:bg-[#E3E2F5] font-semibold"
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${isActive ? "text-white" : "text-[#55557A]"}`} />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                      isActive
                        ? "bg-white/20 text-white"
                        : tab.badgeVariant === "destructive"
                        ? "bg-rose-200 text-rose-900"
                        : "bg-[#E3E2F5] text-[#1E1E56]"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: FINANCIAL OVERVIEW & KPIS                                           */}
      {/* ========================================================================= */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <Card className="rounded-[24px] border border-[#1E1E56] bg-[#1E1E56] text-white p-5 shadow-sm">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#ABA8D8]">Total Billed</span>
              <div className="text-xl sm:text-2xl font-black text-white mt-1.5">
                ₹{totalInvoiced.toLocaleString("en-IN")}
              </div>
              <p className="text-[10px] text-[#ABA8D8] mt-1">{approvedInvoices.length} Generated Invoices</p>
            </Card>

            <Card className="rounded-[24px] border border-[#E6E4F0] bg-white p-5 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#55557A]">Paid Invoices</span>
              <div className="text-xl sm:text-2xl font-black text-[#1E1E4F] mt-1.5">
                {approvedInvoices.filter((i) => i.status === "Paid").length} Paid
              </div>
              <p className="text-[10px] text-[#55557A] mt-1">₹{approvedInvoices.reduce((s, i) => s + (i.paid_amount || 0), 0).toLocaleString("en-IN")} Realized</p>
            </Card>

            <Card className="rounded-[24px] border border-[#E6E4F0] bg-white p-5 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#55557A]">Outstanding Balance</span>
              <div className="text-xl sm:text-2xl font-black text-rose-800 mt-1.5">
                ₹{totalOutstanding.toLocaleString("en-IN")}
              </div>
              <p className="text-[10px] text-[#55557A] mt-1">Pending client receipts</p>
            </Card>

            <Card
              onClick={() => switchTab("approvals")}
              className="rounded-[24px] border border-[#E6E4F0] bg-white p-5 shadow-xs cursor-pointer hover:border-[#1E1E56] transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#55557A]">Pending Approvals</span>
                <span className="h-2 w-2 rounded-full bg-[#E0A95C] animate-ping" />
              </div>
              <div className="text-xl sm:text-2xl font-black text-[#1E1E4F] mt-1.5">
                {pendingRequests.length} Req
              </div>
              <p className="text-[10px] text-[#55557A] mt-1">₹{totalPendingApprovalAmount.toLocaleString("en-IN")} in queue</p>
            </Card>
          </div>

          {/* Recent Invoices & Approvals Split */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Approvals in Queue */}
            <div className="rounded-[24px] border border-slate-200 bg-white p-5 space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-[#111827] flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-rose-600" />
                  <span>Pending Admin Approvals ({pendingRequests.length})</span>
                </h3>
                <button
                  onClick={() => switchTab("approvals")}
                  className="text-xs font-bold text-[#1E1E56] hover:underline"
                >
                  View All &rarr;
                </button>
              </div>

              {pendingRequests.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-xs">
                  <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto mb-1 opacity-70" />
                  All invoice requests have been processed. Zero pending items.
                </div>
              ) : (
                <div className="space-y-2">
                  {pendingRequests.slice(0, 4).map((req) => (
                    <div
                      key={req.id}
                      className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50/70 text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-slate-800">{req.request_number}</span>
                          <Badge variant="outline" className="text-[10px] font-bold uppercase">
                            {req.request_type}
                          </Badge>
                        </div>
                        <p className="font-semibold text-slate-700 mt-0.5">{req.client_name}</p>
                      </div>
                      <div className="text-right">
                        <span className="font-extrabold text-[#111827] text-sm">
                          ₹{req.grand_total.toLocaleString("en-IN")}
                        </span>
                        <div className="mt-1 flex items-center justify-end gap-1">
                          <Button
                            size="sm"
                            onClick={() => handleApproveRequest(req.id)}
                            className="h-6 px-2 text-[10px] bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold"
                          >
                            Approve
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Generated Invoices */}
            <div className="rounded-[24px] border border-slate-200 bg-white p-5 space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-[#111827] flex items-center gap-2">
                  <Receipt className="h-4 w-4 text-[#1E1E56]" />
                  <span>Recent Generated Invoices</span>
                </h3>
                <button
                  onClick={() => switchTab("all-invoices")}
                  className="text-xs font-bold text-[#1E1E56] hover:underline"
                >
                  View Register &rarr;
                </button>
              </div>

              {approvedInvoices.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-xs">
                  No generated invoices recorded yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {approvedInvoices.slice(0, 4).map((inv) => (
                    <div
                      key={inv.id}
                      className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50/70 text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-slate-800">{inv.invoice_number}</span>
                          <Badge
                            variant={inv.status === "Paid" ? "success" : "secondary"}
                            className="text-[10px] font-bold"
                          >
                            {inv.status}
                          </Badge>
                        </div>
                        <p className="font-semibold text-slate-700 mt-0.5">{inv.client_legal_name || inv.client_name}</p>
                      </div>
                      <div className="text-right">
                        <span className="font-extrabold text-[#111827]">
                          ₹{(inv.net_payable ?? inv.grand_total).toLocaleString("en-IN")}
                        </span>
                        <p className="text-[10px] text-slate-400">{formatDate(inv.invoice_date)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: ALL INVOICES (CENTRAL REGISTER)                                    */}
      {/* ========================================================================= */}
      {activeTab === "all-invoices" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2 flex-1 max-w-md">
              <div className="relative w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  value={invSearch}
                  onChange={(e) => setInvSearch(e.target.value)}
                  placeholder="Search invoice #, client, GSTIN..."
                  className="pl-9 h-9 rounded-xl border-slate-300 text-xs font-medium"
                />
              </div>
              <CustomDropdown
                value={invStatusFilter}
                onChange={setInvStatusFilter}
                options={[
                  { value: "ALL", label: "All Statuses" },
                  { value: "Finalized", label: "Finalized" },
                  { value: "Partially Paid", label: "Partially Paid" },
                  { value: "Paid", label: "Paid" },
                  { value: "Draft", label: "Draft" },
                  { value: "Cancelled", label: "Cancelled" },
                ]}
                triggerClassName="h-9 rounded-xl border-slate-300 text-xs font-bold text-slate-700 min-w-[140px]"
              />
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                onClick={() => setIsRaiseInvoiceOpen(true)}
                size="sm"
                className="bg-[#1E1E56] hover:bg-[#16A6A1] text-white rounded-xl text-xs font-bold gap-1.5 shadow-xs cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 text-[#2DD4BF]" />
                <span>Raise Invoice</span>
              </Button>
            </div>
          </div>

          {/* Central Register Table */}
          <div className="rounded-[24px] border border-slate-200 bg-white overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Invoice #</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Client</th>
                    <th className="py-3 px-4 text-right">Taxable (₹)</th>
                    <th className="py-3 px-4 text-right">GST (₹)</th>
                    <th className="py-3 px-4 text-right">Grand Total (₹)</th>
                    <th className="py-3 px-4 text-right">Paid (₹)</th>
                    <th className="py-3 px-4 text-right">Outstanding (₹)</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoices
                    .filter((inv) => {
                      const matchesStatus = invStatusFilter === "ALL" || inv.status === invStatusFilter;
                      const matchesSearch =
                        invSearch === "" ||
                        inv.invoice_number.toLowerCase().includes(invSearch.toLowerCase()) ||
                        inv.client_legal_name.toLowerCase().includes(invSearch.toLowerCase()) ||
                        (inv.client_gstin && inv.client_gstin.toLowerCase().includes(invSearch.toLowerCase()));
                      return matchesStatus && matchesSearch;
                    })
                    .map((inv) => (
                      <tr key={inv.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-slate-900">{inv.invoice_number}</td>
                        <td className="py-3 px-4 text-slate-500 whitespace-nowrap">{formatDate(inv.invoice_date)}</td>
                        <td className="py-3 px-4 font-bold text-slate-800 max-w-[200px] truncate">
                          {inv.client_legal_name || inv.client_name}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-slate-700">
                          ₹{inv.taxable_amount.toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-slate-600">
                          ₹{inv.total_gst.toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-extrabold text-[#111827]">
                          ₹{(inv.net_payable ?? inv.grand_total).toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-emerald-700 font-bold">
                          ₹{inv.paid_amount.toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-rose-700 font-extrabold">
                          ₹{inv.outstanding_balance.toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <Badge
                            variant={
                              inv.status === "Paid"
                                ? "success"
                                : inv.status === "Partially Paid"
                                ? "warning"
                                : inv.status === "Cancelled"
                                ? "destructive"
                                : "outline"
                            }
                            className="text-[10px] font-bold"
                          >
                            {inv.status}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Link to={`/invoices/${inv.id}`}>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 px-2 text-[10px] font-bold rounded-lg border-slate-300"
                              >
                                View
                              </Button>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: PAYMENTS LEDGER & MULTI-INVOICE RECEIPT ENTRY                      */}
      {/* ========================================================================= */}
      {activeTab === "payments" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2 flex-1 max-w-lg">
              <div className="relative w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  value={paymentSearch}
                  onChange={(e) => setPaymentSearch(e.target.value)}
                  placeholder="Search payment #, invoice #, client, UTR ref..."
                  className="pl-9 h-9 rounded-xl border-slate-300 text-xs font-medium"
                />
              </div>
              <CustomDropdown
                value={paymentModeFilter}
                onChange={setPaymentModeFilter}
                options={[
                  { value: "ALL", label: "All Modes" },
                  ...PAYMENT_MODES.map((m) => ({ value: m, label: m })),
                ]}
                triggerClassName="h-9 rounded-xl border-slate-300 text-xs font-bold text-slate-700 min-w-[140px]"
              />
            </div>

            <Button
              type="button"
              onClick={openEnterPaymentModal}
              size="sm"
              className="bg-[#1E1E56] hover:bg-[#16A6A1] text-white rounded-xl text-xs font-bold gap-1.5 shadow-xs cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 text-[#2DD4BF]" />
              <span>Enter Payment</span>
            </Button>
          </div>

          <div className="rounded-[24px] border border-slate-200 bg-white overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Payment #</th>
                    <th className="py-3 px-4">Payment Date</th>
                    <th className="py-3 px-4">Client</th>
                    <th className="py-3 px-4">Invoice #</th>
                    <th className="py-3 px-4 text-center">Payment Type</th>
                    <th className="py-3 px-4 text-center">Invoice Status</th>
                    <th className="py-3 px-4">Mode &amp; Ref</th>
                    <th className="py-3 px-4 text-right">Amount Paid (₹)</th>
                    <th className="py-3 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments
                    .filter((p) => {
                      const matchesMode =
                        paymentModeFilter === "ALL" || p.payment_mode === paymentModeFilter;
                      const q = paymentSearch.trim().toLowerCase();
                      const cliName =
                        p.client_name ||
                        clients.find((c) => c.id === p.client_id)?.client_name ||
                        "";
                      const matchesSearch =
                        !q ||
                        p.payment_number.toLowerCase().includes(q) ||
                        cliName.toLowerCase().includes(q) ||
                        (p.invoice_number && p.invoice_number.toLowerCase().includes(q)) ||
                        (p.transaction_reference &&
                          p.transaction_reference.toLowerCase().includes(q));
                      return matchesMode && matchesSearch;
                    })
                    .map((p) => {
                      const cli = clients.find((c) => c.id === p.client_id);
                      const linkedInv = invoices.find((i) => i.id === p.invoice_id);
                      const invNumber = p.invoice_number || linkedInv?.invoice_number;
                      const payMeta = invoicePaymentMetaMap.get(p.id);
                      const isPartialPayment =
                        payMeta?.isPartial ?? p.payment_type === "Partial Payment";

                      return (
                        <tr key={p.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-[#1E1E56]">
                            {p.payment_number}
                          </td>
                          <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                            {formatDate(p.payment_date)}
                          </td>
                          <td className="py-3 px-4 font-bold text-slate-800 max-w-[200px] truncate">
                            {p.client_name || cli?.legal_name || cli?.client_name || "—"}
                          </td>
                          <td className="py-3 px-4 font-mono font-bold">
                            {linkedInv ? (
                              <Link
                                to={`/invoices/${linkedInv.id}`}
                                className="text-blue-700 hover:underline"
                              >
                                {invNumber}
                              </Link>
                            ) : invNumber ? (
                              <span className="text-slate-800">{invNumber}</span>
                            ) : (
                              <span className="text-slate-400 italic font-sans font-normal">
                                Unallocated
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {p.invoice_id ? (
                              <Badge
                                variant={isPartialPayment ? "warning" : "success"}
                                className="text-[10px] font-bold whitespace-nowrap"
                              >
                                {isPartialPayment
                                  ? payMeta && payMeta.total > 1
                                    ? `Partial Payment (${payMeta.index}/${payMeta.total})`
                                    : "Partial Payment"
                                  : "Full Payment"}
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-[10px] font-bold">
                                Advance
                              </Badge>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {linkedInv ? (
                              <Badge
                                variant={
                                  linkedInv.status === "Paid"
                                    ? "success"
                                    : linkedInv.status === "Partially Paid"
                                    ? "warning"
                                    : "outline"
                                }
                                className="text-[10px] font-bold"
                              >
                                {linkedInv.status}
                              </Badge>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex flex-col">
                              <span className="font-bold text-slate-800">{p.payment_mode}</span>
                              {p.transaction_reference && (
                                <span className="font-mono text-[10px] text-slate-500">
                                  Ref: {p.transaction_reference}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-extrabold text-emerald-700">
                            ₹{p.amount.toLocaleString("en-IN")}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <Badge
                              variant={p.status === "Completed" ? "success" : "outline"}
                              className="text-[10px] font-bold"
                            >
                              {p.status}
                            </Badge>
                          </td>
                        </tr>
                      );
                    })}
                  {payments.length === 0 && (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-xs text-slate-400">
                        No payments recorded yet. Click &quot;Enter Payment&quot; to log client receipts against invoices.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: APPROVAL REQUESTS                                                  */}



      {/* ========================================================================= */}
      {/* TAB 4: APPROVAL REQUESTS (ADMIN REVIEW & GENERATION INBOX)                 */}
      {/* ========================================================================= */}
      {activeTab === "approvals" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#111827]">Invoice Approval Requests</h2>
              <p className="text-xs text-slate-500">
                Review Single, Bulk, and Recurring requests awaiting Admin Authorization. Invoices are generated only upon approval.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <CustomDropdown
                value={approvalStatusFilter}
                onChange={(val) => setApprovalStatusFilter(val as any)}
                options={[
                  { value: "ALL", label: "All Statuses" },
                  { value: "Pending", label: `Pending Approval (${pendingRequests.length})` },
                  { value: "Approved", label: "Approved" },
                  { value: "Rejected", label: "Rejected" },
                ]}
                triggerClassName="h-9 rounded-xl border-slate-300 text-xs font-bold text-slate-700 min-w-[160px]"
              />

              <CustomDropdown
                value={approvalTypeFilter}
                onChange={(val) => setApprovalTypeFilter(val as any)}
                options={[
                  { value: "ALL", label: "All Types" },
                  { value: "single", label: "Single Task" },
                  { value: "bulk", label: "Bulk Batch" },
                  { value: "recurring", label: "Recurring Retainer" },
                ]}
                triggerClassName="h-9 rounded-xl border-slate-300 text-xs font-bold text-slate-700 min-w-[140px]"
              />
            </div>
          </div>

          {/* Requests Grid */}
          <div className="space-y-3">
            {invoiceRequests
              .filter((req) => {
                const matchesType = approvalTypeFilter === "ALL" || req.request_type === approvalTypeFilter;
                const matchesStatus =
                  approvalStatusFilter === "ALL"
                    ? true
                    : approvalStatusFilter === "Pending"
                    ? req.status === "Pending Approval"
                    : req.status === approvalStatusFilter;
                return matchesType && matchesStatus;
              })
              .map((req) => (
                <div
                  key={req.id}
                  className={`rounded-[24px] border p-5 transition-all shadow-xs space-y-4 ${
                    req.status === "Pending Approval"
                      ? "border-amber-300 bg-gradient-to-br from-amber-50/50 via-white to-amber-50/20"
                      : req.status === "Approved"
                      ? "border-emerald-200 bg-white"
                      : "border-rose-200 bg-rose-50/20"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-3 border-b border-slate-200/80">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-black text-slate-900">{req.request_number}</span>
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-bold uppercase ${
                            req.request_type === "bulk"
                              ? "bg-sky-50 text-sky-800 border-sky-300"
                              : req.request_type === "recurring"
                              ? "bg-blue-50 text-blue-800 border-blue-300"
                              : "bg-[#E3E2F5] text-[#1E1E56] border-[#E6E4F0]"
                          }`}
                        >
                          {req.request_type} Billing
                        </Badge>
                        <Badge
                          variant={
                            req.status === "Approved"
                              ? "success"
                              : req.status === "Rejected"
                              ? "destructive"
                              : "warning"
                          }
                          className="text-[10px] font-bold"
                        >
                          {req.status}
                        </Badge>
                      </div>

                      <h3 className="text-base font-extrabold text-[#111827] mt-1">
                        {req.client_legal_name || req.client_name}
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Requested by <span className="font-semibold text-slate-700">{req.requested_by_name || "Employee"}</span> on {formatDateTime(req.created_at)}
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="text-xs text-slate-500">Net Invoice Amount</span>
                      <div className="text-xl font-black text-amber-950 font-mono">
                        ₹{req.grand_total.toLocaleString("en-IN")}
                      </div>
                      <span className="text-[10px] text-slate-400">
                        Taxable: ₹{req.subtotal.toLocaleString("en-IN")} + GST: ₹{req.total_gst.toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>

                  {/* Line Items Table */}
                  <div className="rounded-xl border border-slate-200 bg-white overflow-hidden text-xs">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 text-slate-500 font-extrabold text-[10px] uppercase">
                        <tr>
                          <th className="py-2 px-3">Item Description</th>
                          <th className="py-2 px-3">Linked Task</th>
                          <th className="py-2 px-3 text-right">Taxable (₹)</th>
                          <th className="py-2 px-3 text-right">GST Rate</th>
                          <th className="py-2 px-3 text-right">Total (₹)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {req.items.map((it) => (
                          <tr key={it.id}>
                            <td className="py-2 px-3 font-medium text-slate-800">{it.description}</td>
                            <td className="py-2 px-3 font-mono text-[11px] text-slate-600">
                              {it.task_code ? `${it.task_code} (${it.task_title})` : "—"}
                            </td>
                            <td className="py-2 px-3 text-right font-mono font-bold">
                              ₹{it.amount.toLocaleString("en-IN")}
                            </td>
                            <td className="py-2 px-3 text-right">{it.gst_rate}%</td>
                            <td className="py-2 px-3 text-right font-mono font-extrabold text-slate-900">
                              ₹{it.total_amount.toLocaleString("en-IN")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Footer & Approval Actions */}
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
                    <div className="text-[11px] text-slate-500">
                      {req.status === "Approved" && req.generated_invoice_number && (
                        <span className="flex items-center gap-1.5 text-emerald-800 font-bold">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          Generated Invoice:{" "}
                          <Link
                            to={`/invoices/${req.generated_invoice_id}`}
                            className="font-mono underline hover:text-emerald-950"
                          >
                            {req.generated_invoice_number}
                          </Link>{" "}
                          (Approved by {req.approved_by_name} on {formatDate(req.approved_at || "")})
                        </span>
                      )}

                      {req.status === "Rejected" && (
                        <span className="flex items-center gap-1.5 text-rose-800 font-bold">
                          <Ban className="h-4 w-4 text-rose-600" />
                          Rejected Reason: {req.rejection_reason}
                        </span>
                      )}

                      {req.status === "Pending Approval" && (
                        <span className="text-amber-800 font-semibold flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          Tasks reserved in-flight. Approval generates formal invoice and posts to register.
                        </span>
                      )}
                    </div>

                    {req.status === "Pending Approval" && (
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setRejectingRequestId(req.id);
                            setRejectionReason("");
                          }}
                          className="h-8 px-3 rounded-xl border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-bold gap-1"
                        >
                          <Ban className="h-3.5 w-3.5" />
                          <span>Reject</span>
                        </Button>

                        <Button
                          size="sm"
                          onClick={() => handleApproveRequest(req.id)}
                          className="h-8 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-xs gap-1.5"
                        >
                          <Check className="h-4 w-4" />
                          <span>Approve &amp; Generate Invoice</span>
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}



      {/* ========================================================================= */}
      {/* TAB 8: OUTSTANDING & AGING                                                */}
      {/* ========================================================================= */}
      {activeTab === "outstanding" && (
        <div className="space-y-5">
          <div>
            <h2 className="text-lg font-extrabold text-[#111827]">Outstanding Balances &amp; Aging Analysis</h2>
            <p className="text-xs text-slate-500">Track client balances and send instant WhatsApp payment reminders.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <Card className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4">
              <span className="text-[10px] font-extrabold uppercase text-rose-800">Total Outstanding</span>
              <div className="text-xl font-black text-rose-950 font-mono mt-1">
                ₹{totalOutstanding.toLocaleString("en-IN")}
              </div>
            </Card>

            <Card className="rounded-2xl border border-slate-200 bg-white p-4">
              <span className="text-[10px] font-extrabold uppercase text-slate-500">0 – 30 Days (Current)</span>
              <div className="text-lg font-black text-slate-900 font-mono mt-1">
                ₹{Math.round(totalOutstanding * 0.65).toLocaleString("en-IN")}
              </div>
            </Card>

            <Card className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
              <span className="text-[10px] font-extrabold uppercase text-amber-800">31 – 60 Days</span>
              <div className="text-lg font-black text-amber-950 font-mono mt-1">
                ₹{Math.round(totalOutstanding * 0.25).toLocaleString("en-IN")}
              </div>
            </Card>

            <Card className="rounded-2xl border border-rose-300 bg-rose-100/50 p-4">
              <span className="text-[10px] font-extrabold uppercase text-rose-900">Over 60 Days (Critical)</span>
              <div className="text-lg font-black text-rose-950 font-mono mt-1">
                ₹{Math.round(totalOutstanding * 0.1).toLocaleString("en-IN")}
              </div>
            </Card>
          </div>

          {/* Client Balances Table */}
          <div className="rounded-[24px] border border-slate-200 bg-white overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold text-[10px] uppercase">
                  <tr>
                    <th className="py-3 px-4">Client</th>
                    <th className="py-3 px-4">Primary Contact</th>
                    <th className="py-3 px-4 text-right">Invoiced (₹)</th>
                    <th className="py-3 px-4 text-right">Paid (₹)</th>
                    <th className="py-3 px-4 text-right">Outstanding (₹)</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {clients
                    .map((c) => {
                      const clientInvoices = approvedInvoices.filter((i) => i.client_id === c.id);
                      const invoiced = clientInvoices.reduce((s, i) => s + (i.net_payable ?? i.grand_total), 0);
                      const paid = clientInvoices.reduce((s, i) => s + i.paid_amount, 0);
                      const balance = clientInvoices.reduce((s, i) => s + i.outstanding_balance, 0);
                      return { client: c, invoiced, paid, balance };
                    })
                    .filter((x) => x.balance > 0)
                    .map(({ client, invoiced, paid, balance }) => (
                      <tr key={client.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-4 font-bold text-slate-900">{client.client_name}</td>
                        <td className="py-3 px-4 text-slate-600">
                          {client.contact?.contact_person || client.contacts?.[0]?.contact_person || "—"}{" "}
                          <span className="text-slate-400 font-mono text-[11px]">
                            ({client.contact?.mobile_number || client.contacts?.[0]?.mobile_number || "No Phone"})
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-slate-700">₹{invoiced.toLocaleString("en-IN")}</td>
                        <td className="py-3 px-4 text-right font-mono text-emerald-700">₹{paid.toLocaleString("en-IN")}</td>
                        <td className="py-3 px-4 text-right font-mono font-extrabold text-rose-700 text-sm">
                          ₹{balance.toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              size="sm"
                              onClick={() => {
                                setWhatsAppModal({
                                  open: true,
                                  client,
                                  customMessage: `Dear ${client.client_name},\n\nThis is a gentle payment reminder regarding your pending balance of *₹${balance.toLocaleString("en-IN")}* with us.\n\nPlease process the dues at your earliest convenience.\n\nThank you,\nFinance Department`,
                                });
                              }}
                              className="h-7 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold gap-1 shadow-2xs"
                            >
                              <MessageSquare className="h-3 w-3" />
                              <span>WhatsApp Reminder</span>
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* DIALOG: RECURRING SCHEDULE CREATION MODAL                                  */}
      {/* ========================================================================= */}
      <Dialog open={isRecurringModalOpen} onOpenChange={setIsRecurringModalOpen}>
        <DialogContent className="max-w-lg rounded-[24px] border border-slate-300 bg-white p-6">
          <DialogHeader className="border-b border-slate-200 pb-3">
            <DialogTitle className="text-lg font-extrabold text-[#111827]">
              New Recurring Retainer Schedule
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Set up automated retainer billing cycles independent of task deliverables.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateRecurring} className="space-y-4 pt-2">
            <div>
              <label className="text-xs font-bold text-slate-700">Client</label>
              <CustomDropdown
                value={recClientId}
                onChange={setRecClientId}
                options={clients.map((c) => ({
                  value: c.id,
                  label: c.client_name,
                }))}
                triggerClassName="w-full h-9 rounded-xl border-slate-300 text-xs font-bold mt-1"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700">Retainer Title / Scope</label>
              <Input
                type="text"
                required
                placeholder="e.g. Monthly GST Compliance & Advisory Retainer"
                value={recTitle}
                onChange={(e) => setRecTitle(e.target.value)}
                className="h-9 rounded-xl border-slate-300 text-xs font-bold mt-1"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700">Billing Frequency</label>
                <CustomDropdown
                  value={recFrequency}
                  onChange={(val) => setRecFrequency(val as RecurringFrequency)}
                  options={[
                    { value: "Weekly", label: "Weekly" },
                    { value: "Monthly", label: "Monthly" },
                    { value: "Quarterly", label: "Quarterly" },
                    { value: "Half-Yearly", label: "Half-Yearly" },
                    { value: "Yearly", label: "Yearly" },
                  ]}
                  triggerClassName="w-full h-9 rounded-xl border-slate-300 text-xs font-bold mt-1"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700">Base Retainer Amount (₹)</label>
                <Input
                  type="number"
                  min={1}
                  required
                  value={recBaseAmount}
                  onChange={(e) => setRecBaseAmount(e.target.value === "" ? "" : Number(e.target.value))}
                  className="h-9 rounded-xl border-slate-300 text-xs font-bold mt-1"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700">GST Rate</label>
                <CustomDropdown
                  value={String(recGstRate)}
                  onChange={(val) => setRecGstRate(Number(val))}
                  options={[
                    { value: "18", label: "18% (Standard GST)" },
                    { value: "12", label: "12%" },
                    { value: "0", label: "0%" },
                  ]}
                  triggerClassName="w-full h-9 rounded-xl border-slate-300 text-xs font-bold mt-1"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700">First / Next Billing Date</label>
                <CustomDatePicker
                  value={recStartDate}
                  onChange={setRecStartDate}
                  triggerClassName="h-9 rounded-xl border-slate-300 text-xs font-bold mt-1"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700">Internal Notes</label>
              <Input
                type="text"
                placeholder="Optional notes..."
                value={recNotes}
                onChange={(e) => setRecNotes(e.target.value)}
                className="h-9 rounded-xl border-slate-300 text-xs mt-1"
              />
            </div>

            <DialogFooter className="pt-3 border-t border-slate-200">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsRecurringModalOpen(false)}
                className="rounded-xl text-xs font-bold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-bold px-5"
              >
                Create Schedule
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ========================================================================= */}
      {/* DIALOG: REJECTION COMMENT MODAL                                           */}
      {/* ========================================================================= */}
      <Dialog open={Boolean(rejectingRequestId)} onOpenChange={() => setRejectingRequestId(null)}>
        <DialogContent className="max-w-md rounded-[24px] border border-slate-300 bg-white p-6">
          <DialogHeader className="border-b border-slate-200 pb-3">
            <DialogTitle className="text-lg font-extrabold text-[#111827]">
              Reject Invoice Request
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Please enter the reason for rejecting this invoice request. Any reserved task amounts will be returned to available status.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            <div>
              <label className="text-xs font-bold text-slate-700">Reason for Rejection *</label>
              <Textarea
                rows={3}
                required
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g. Scope adjustment required / tasks pending final partner sign-off..."
                className="rounded-xl border-slate-300 text-xs mt-1"
              />
            </div>

            <DialogFooter className="pt-3 border-t border-slate-200">
              <Button
                type="button"
                variant="outline"
                onClick={() => setRejectingRequestId(null)}
                className="rounded-xl text-xs font-bold"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleRejectRequest}
                className="bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold px-5"
              >
                Confirm Rejection
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* WhatsApp Chat Dialog for Reminders */}
      <WhatsAppChatDialog
        open={whatsAppModal.open}
        onOpenChange={(open) => setWhatsAppModal((prev) => ({ ...prev, open }))}
        contextType="client"
        client={whatsAppModal.client}
        customInitialMessage={whatsAppModal.customMessage}
      />

      {/* Raise Invoice Popup Modal */}
      <GenerateInvoiceModal
        open={isRaiseInvoiceOpen}
        onOpenChange={setIsRaiseInvoiceOpen}
        onSuccess={() => setTick((t) => t + 1)}
      />

      {/* Enter Payment Multi-Step Popup Modal */}
      <Dialog open={isEnterPaymentOpen} onOpenChange={setIsEnterPaymentOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-0 overflow-hidden rounded-[24px] border border-slate-300 bg-white">
          {/* Header with step indicator */}
          <DialogHeader className="px-6 py-4 border-b border-slate-200 bg-slate-50/70 shrink-0">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pr-6">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-[#1E1E56] text-white flex items-center justify-center shadow-xs">
                  <Wallet className="h-4 w-4 text-[#2DD4BF]" />
                </div>
                <div>
                  <DialogTitle className="text-base font-extrabold text-[#111827]">
                    Enter Client Payment
                  </DialogTitle>
                  <DialogDescription className="text-xs text-slate-500">
                    {enterPayStep === "client"
                      ? "Step 1: Select a client from the directory"
                      : enterPayStep === "invoices"
                      ? "Step 2: Select one or more pending invoices"
                      : "Step 3: Choose mode of payment and settlement type"}
                  </DialogDescription>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-[11px] font-bold">
                <span
                  className={`px-2.5 py-1 rounded-full ${
                    enterPayStep === "client"
                      ? "bg-[#1E1E56] text-white"
                      : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  1. Client
                </span>
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                <span
                  className={`px-2.5 py-1 rounded-full ${
                    enterPayStep === "invoices"
                      ? "bg-[#1E1E56] text-white"
                      : enterPayStep === "details"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-slate-200 text-slate-600"
                  }`}
                >
                  2. Invoices
                </span>
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                <span
                  className={`px-2.5 py-1 rounded-full ${
                    enterPayStep === "details"
                      ? "bg-[#1E1E56] text-white"
                      : "bg-slate-200 text-slate-600"
                  }`}
                >
                  3. Mode &amp; Status
                </span>
              </div>
            </div>
          </DialogHeader>

          {/* Modal Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4 min-h-0">
            {/* STEP 1: SELECT CLIENT (LIST VIEW DIVS) */}
            {enterPayStep === "client" && (
              <div className="space-y-4">
                <div className="relative">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    type="search"
                    value={payClientSearch}
                    onChange={(e) => setPayClientSearch(e.target.value)}
                    placeholder="Search client by name, code, GSTIN..."
                    className="pl-10 h-10 rounded-xl border-slate-300 text-xs font-medium"
                  />
                </div>

                <div className="space-y-2.5 max-h-[52vh] overflow-y-auto pr-1">
                  {clients
                    .filter((c) => {
                      const q = payClientSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        c.client_name.toLowerCase().includes(q) ||
                        (c.legal_name && c.legal_name.toLowerCase().includes(q)) ||
                        c.client_code.toLowerCase().includes(q) ||
                        (c.registration?.gstin && c.registration.gstin.toLowerCase().includes(q))
                      );
                    })
                    .map((cli) => {
                      const dueInvoices = invoices.filter(
                        (inv) =>
                          inv.client_id === cli.id &&
                          inv.status !== "Cancelled" &&
                          inv.outstanding_balance > 0
                      );
                      const totalDue = dueInvoices.reduce(
                        (s, inv) => s + inv.outstanding_balance,
                        0
                      );

                      return (
                        <div
                          key={cli.id}
                          onClick={() => {
                            setPayClientId(cli.id);
                            setSelectedPayInvoiceIds([]);
                            setPayInvoiceAmounts({});
                            setEnterPayStep("invoices");
                          }}
                          className="group rounded-2xl border border-slate-200 bg-white hover:border-[#1E1E56] hover:bg-[#F7F6FC] p-4 flex items-center justify-between gap-4 cursor-pointer transition-all shadow-2xs"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className="h-10 w-10 rounded-xl bg-[#1E1E56] text-white flex items-center justify-center font-black text-sm shrink-0">
                              {(cli.client_name || "CL").slice(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-extrabold text-sm text-slate-900 truncate">
                                  {cli.client_name}
                                </span>
                                <span className="font-mono text-[10px] font-bold text-[#1E1E56] bg-[#E5E9F6] border border-blue-200 px-2 py-0.5 rounded-md">
                                  {cli.client_code}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                                {cli.legal_name || "Master Client"} • {dueInvoices.length} unpaid{" "}
                                {dueInvoices.length === 1 ? "invoice" : "invoices"}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <div className="text-right">
                              <span className="text-[10px] font-bold uppercase text-slate-400 block">
                                Outstanding
                              </span>
                              <span
                                className={`font-mono text-xs font-extrabold ${
                                  totalDue > 0 ? "text-rose-700" : "text-emerald-700"
                                }`}
                              >
                                ₹{totalDue.toLocaleString("en-IN")}
                              </span>
                            </div>
                            <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-[#1E1E56] group-hover:translate-x-0.5 transition-all" />
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* STEP 2: SELECT INVOICES (TABULAR MULTI-SELECTION) */}
            {enterPayStep === "invoices" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-500 block">
                      Selected Client
                    </span>
                    <span className="text-sm font-extrabold text-slate-900">
                      {clients.find((c) => c.id === payClientId)?.client_name}
                    </span>
                  </div>
                  <Badge variant="outline" className="bg-white font-bold text-xs">
                    {selectedPayInvoiceIds.length} of {clientPayableInvoices.length} selected
                  </Badge>
                </div>

                {clientPayableInvoices.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 p-10 text-center space-y-2">
                    <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto" />
                    <p className="text-sm font-extrabold text-slate-800">
                      All invoices for this client are already paid!
                    </p>
                    <p className="text-xs text-slate-500">
                      Choose another client with pending or partially paid invoices.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-slate-200 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold uppercase text-[10px]">
                          <tr>
                            <th className="py-3 px-4 w-10 text-center">
                              <CustomCheckbox
                                checked={
                                  clientPayableInvoices.length > 0 &&
                                  clientPayableInvoices.every((i) =>
                                    selectedPayInvoiceIds.includes(i.id)
                                  )
                                }
                                onCheckedChange={handleToggleAllPayInvoices}
                              />
                            </th>
                            <th className="py-3 px-4">Invoice #</th>
                            <th className="py-3 px-4">Date</th>
                            <th className="py-3 px-4">Due Date</th>
                            <th className="py-3 px-4 text-right">Net Total (₹)</th>
                            <th className="py-3 px-4 text-right">Paid (₹)</th>
                            <th className="py-3 px-4 text-right">Outstanding (₹)</th>
                            <th className="py-3 px-4 text-center">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {clientPayableInvoices.map((inv) => {
                            const isSelected = selectedPayInvoiceIds.includes(inv.id);
                            return (
                              <tr
                                key={inv.id}
                                onClick={() => handleTogglePayInvoice(inv)}
                                className={`cursor-pointer transition-colors ${
                                  isSelected ? "bg-[#E5E9F6]/40" : "hover:bg-slate-50/70"
                                }`}
                              >
                                <td
                                  className="py-3 px-4 text-center"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <CustomCheckbox
                                    checked={isSelected}
                                    onCheckedChange={() => handleTogglePayInvoice(inv)}
                                  />
                                </td>
                                <td className="py-3 px-4 font-mono font-bold text-slate-900">
                                  {inv.invoice_number}
                                </td>
                                <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                                  {formatDate(inv.invoice_date)}
                                </td>
                                <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                                  {formatDate(inv.due_date)}
                                </td>
                                <td className="py-3 px-4 text-right font-mono text-slate-700">
                                  ₹{(inv.net_payable ?? inv.grand_total).toLocaleString("en-IN")}
                                </td>
                                <td className="py-3 px-4 text-right font-mono text-emerald-700 font-semibold">
                                  ₹{inv.paid_amount.toLocaleString("en-IN")}
                                </td>
                                <td className="py-3 px-4 text-right font-mono font-extrabold text-rose-700">
                                  ₹{inv.outstanding_balance.toLocaleString("en-IN")}
                                </td>
                                <td className="py-3 px-4 text-center">
                                  <Badge
                                    variant={
                                      inv.status === "Partially Paid" ? "warning" : "outline"
                                    }
                                    className="text-[10px] font-bold"
                                  >
                                    {inv.status}
                                  </Badge>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* STEP 3: MODE OF PAYMENT & PAID / PARTIALLY PAID */}
            {enterPayStep === "details" && (
              <form id="enter-payment-form" onSubmit={handleRecordMultiPayments} className="space-y-5">
                {/* Settlement Toggle: Paid vs Partially Paid */}
                <div className="space-y-2">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600 block">
                    Settlement Status
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setPaySettlementType("Paid")}
                      className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                        paySettlementType === "Paid"
                          ? "border-[#1E1E56] bg-[#E5E9F6]/40 shadow-xs"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-slate-900">
                          Paid (Full Settlement)
                        </span>
                        {paySettlementType === "Paid" && (
                          <CheckCircle2 className="h-4 w-4 text-[#1E1E56]" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Clear 100% of remaining outstanding on all selected invoices
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaySettlementType("Partially Paid")}
                      className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                        paySettlementType === "Partially Paid"
                          ? "border-[#1E1E56] bg-[#E5E9F6]/40 shadow-xs"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-slate-900">
                          Partially Paid
                        </span>
                        {paySettlementType === "Partially Paid" && (
                          <CheckCircle2 className="h-4 w-4 text-[#1E1E56]" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Specify custom partial amounts per selected invoice
                      </p>
                    </button>
                  </div>
                </div>

                {/* Selected Invoices Allocation Table */}
                <div className="rounded-2xl border border-slate-200 overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold uppercase text-[10px]">
                      <tr>
                        <th className="py-2.5 px-4">Invoice #</th>
                        <th className="py-2.5 px-4 text-right">Outstanding (₹)</th>
                        <th className="py-2.5 px-4 text-right w-44">Amount Paying Now (₹)</th>
                        <th className="py-2.5 px-4 text-right">New Balance (₹)</th>
                        <th className="py-2.5 px-4 text-center">Resulting Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedPayInvoices.map((inv) => {
                        const paying = getEffectivePayAmount(inv);
                        const newBal = Math.max(0, inv.outstanding_balance - paying);
                        const resStatus =
                          newBal <= 0.01 ? "Paid" : paying > 0 ? "Partially Paid" : inv.status;

                        return (
                          <tr key={inv.id}>
                            <td className="py-2.5 px-4 font-mono font-bold text-slate-900">
                              {inv.invoice_number}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono text-rose-700 font-bold">
                              ₹{inv.outstanding_balance.toLocaleString("en-IN")}
                            </td>
                            <td className="py-2.5 px-4 text-right">
                              {paySettlementType === "Paid" ? (
                                <span className="font-mono font-extrabold text-emerald-700">
                                  ₹{inv.outstanding_balance.toLocaleString("en-IN")}
                                </span>
                              ) : (
                                <Input
                                  type="number"
                                  min={0}
                                  max={inv.outstanding_balance}
                                  step="0.01"
                                  value={payInvoiceAmounts[inv.id] ?? inv.outstanding_balance}
                                  onChange={(e) => {
                                    const v = Math.min(
                                      inv.outstanding_balance,
                                      Math.max(0, Number(e.target.value) || 0)
                                    );
                                    setPayInvoiceAmounts((prev) => ({
                                      ...prev,
                                      [inv.id]: v,
                                    }));
                                  }}
                                  className="h-8 w-36 ml-auto text-right font-mono font-bold text-xs rounded-lg border-slate-300"
                                />
                              )}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono text-slate-700">
                              ₹{newBal.toLocaleString("en-IN")}
                            </td>
                            <td className="py-2.5 px-4 text-center">
                              <Badge
                                variant={
                                  resStatus === "Paid"
                                    ? "success"
                                    : resStatus === "Partially Paid"
                                    ? "warning"
                                    : "outline"
                                }
                                className="text-[10px] font-bold"
                              >
                                {resStatus}
                              </Badge>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mode of Payment & Metadata */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[11px] font-extrabold text-slate-700 block mb-1">
                      Mode of Payment *
                    </label>
                    <CustomDropdown
                      value={payMode}
                      onChange={(val) => setPayMode(val as PaymentMode)}
                      options={PAYMENT_MODES.map((m) => ({ value: m, label: m }))}
                      triggerClassName="w-full h-10 rounded-xl border-slate-300 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-extrabold text-slate-700 block mb-1">
                      Payment Date *
                    </label>
                    <CustomDatePicker
                      value={payDate}
                      onChange={setPayDate}
                      className="w-full h-10 rounded-xl border-slate-300 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-extrabold text-slate-700 block mb-1">
                      Transaction Reference / UTR
                    </label>
                    <Input
                      value={payReference}
                      onChange={(e) => setPayReference(e.target.value)}
                      placeholder="UTR / Cheque # / Ref ID"
                      className="h-10 rounded-xl border-slate-300 text-xs font-medium"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-extrabold text-slate-700 block mb-1">
                      Remarks (Optional)
                    </label>
                    <Input
                      value={payRemarks}
                      onChange={(e) => setPayRemarks(e.target.value)}
                      placeholder="Receipt note..."
                      className="h-10 rounded-xl border-slate-300 text-xs font-medium"
                    />
                  </div>
                </div>
              </form>
            )}
          </div>

          {/* Modal Footer */}
          <DialogFooter className="px-6 py-3.5 border-t border-slate-200 bg-slate-50/70 shrink-0 flex items-center justify-between sm:justify-between">
            <div>
              {enterPayStep === "client" ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEnterPaymentOpen(false)}
                  className="rounded-xl text-xs font-bold border-slate-300"
                >
                  Cancel
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setEnterPayStep(enterPayStep === "details" ? "invoices" : "client")
                  }
                  className="rounded-xl text-xs font-bold border-slate-300 gap-1.5"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back</span>
                </Button>
              )}
            </div>

            <div className="flex items-center gap-3">
              {enterPayStep === "invoices" && (
                <Button
                  type="button"
                  disabled={selectedPayInvoiceIds.length === 0}
                  onClick={() => setEnterPayStep("details")}
                  className="bg-[#1E1E56] hover:bg-[#16A6A1] text-white rounded-xl text-xs font-bold px-5 gap-1.5"
                >
                  <span>Continue ({selectedPayInvoiceIds.length} Selected)</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              )}

              {enterPayStep === "details" && (
                <Button
                  type="submit"
                  form="enter-payment-form"
                  disabled={isRecordingPayment || totalEnterPaymentAmount <= 0}
                  className="bg-[#1E1E56] hover:bg-[#16A6A1] text-white rounded-xl text-xs font-bold px-5 gap-1.5"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    {isRecordingPayment
                      ? "Recording..."
                      : `Record Payment (₹${totalEnterPaymentAmount.toLocaleString("en-IN")})`}
                  </span>
                </Button>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}