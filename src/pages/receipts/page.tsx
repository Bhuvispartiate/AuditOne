import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Receipt,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Calendar,
  Building2,
  DollarSign,
  Printer,
  Eye,
  CreditCard,
  ArrowRight,
  TrendingUp,
  FileText,
  AlertCircle,
  FileCheck,
  CheckSquare,
  Square,
  Layers,
  Sparkles,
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
import { FeatureLockdown } from "@/components/subscription/feature-lockdown";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Receipt as ReceiptType, ReceiptAllocation, ReceiptType as RType, Task } from "@/types";
import { toast } from "sonner";

export default function ReceiptsPage() {
  const [, setTick] = useState(0);
  useEffect(() => pmsStore.subscribe(() => setTick((t) => t + 1)), []);
  if (pmsStore.isFeatureLocked("billing")) {
    return <FeatureLockdown feature="billing" />;
  }
  return <ReceiptsPageInner />;
}

function ReceiptsPageInner() {
  const [, setTick] = useState(0);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 20;

  useEffect(() => {
    setPage(1);
  }, [typeFilter, search]);

  // Create Receipt Modal State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [clientId, setClientId] = useState("");
  const [description, setDescription] = useState("");
  const [bankReference, setBankReference] = useState("");
  const [transactionDate, setTransactionDate] = useState(new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState<number | "">("");
  const [receiptType, setReceiptType] = useState<RType>("Set-off Claim");

  // Selected tasks for receipt allocation: taskId[]
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
  // Allocations map: taskId -> allocated amount
  const [allocations, setAllocations] = useState<Record<string, number>>({});

  // View / Print Receipt Dialog
  const [viewingReceipt, setViewingReceipt] = useState<ReceiptType | null>(null);

  useEffect(() => {
    const unsub = pmsStore.subscribe(() => setTick((t) => t + 1));
    return unsub;
  }, []);

  const clients = pmsStore.getClients();
  const receipts = pmsStore.getReceipts();
  const invoices = pmsStore.getInvoices();
  const tasks = pmsStore.getTasks();
  const projects = pmsStore.getProjects();

  useEffect(() => {
    if (!clientId && clients.length > 0) {
      setClientId(clients[0].id);
    }
  }, [clients, clientId]);

  // Client available advance
  const clientAdvanceBalance = useMemo(() => {
    if (!clientId) return 0;
    return pmsStore.getClientAdvanceBalance(clientId);
  }, [clientId]);

  // Helper to determine a task's bill status and financial values
  const getTaskBillInfo = (t: Task) => {
    const bp = t.billing_payload || pmsStore.getTaskBillingPayload(t.id);
    // Bill status: Saved bill vs Draft bill
    const isSaved = bp?.status === "saved_billing" || t.billing_status === "Billed";
    const status: "Saved" | "Draft" = isSaved ? "Saved" : "Draft";
    const billAmount = bp?.final_payable_amount ?? (bp?.service_subtotal ?? (t.billing_amount || 0));
    const paidAmount = t.paid_amount || 0;
    const remainingAmount = t.remaining_amount !== undefined ? t.remaining_amount : Math.max(0, billAmount - paidAmount);
    const advanceAdjusted = bp?.advance_adjustment || 0;

    return {
      bp,
      status,
      billAmount,
      paidAmount,
      remainingAmount,
      advanceAdjusted,
    };
  };

  // Dynamic filtering of tasks based on selected client & receipt type:
  // - Set-off: ONLY tasks with successfully saved bills (Saved)
  // - Advance: ONLY tasks with bills in Draft status (Draft)
  const clientTasksForReceipt = useMemo(() => {
    if (!clientId) return [];

    return tasks
      .filter((t) => {
        const matchesDirect = t.client_id === clientId;
        const parentProj = t.project_id ? projects.find((p) => p.id === t.project_id) : undefined;
        const matchesProj = parentProj?.client_id === clientId;
        if (!matchesDirect && !matchesProj) return false;

        const info = getTaskBillInfo(t);
        if (receiptType === "Set-off Claim") {
          return info.status === "Saved";
        } else {
          return info.status === "Draft";
        }
      })
      .map((t) => ({
        task: t,
        ...getTaskBillInfo(t),
      }));
  }, [tasks, projects, clientId, receiptType]);

  // Calculate sum of allocations
  const totalAllocated = useMemo(() => {
    return Object.values(allocations).reduce((sum, v) => sum + (Number(v) || 0), 0);
  }, [allocations]);

  const numAmount = Number(amount) || 0;
  const unallocatedBalance = Math.max(0, numAmount - totalAllocated);

  const handleOpenCreate = () => {
    setDescription("Bank statement reconciliation received via NEFT/RTGS");
    setBankReference("");
    setTransactionDate(new Date().toISOString().slice(0, 10));
    setAmount("");
    setReceiptType("Set-off Claim");
    setSelectedTaskIds([]);
    setAllocations({});
    setIsCreateOpen(true);
  };

  const handleToggleTask = (taskId: string) => {
    setSelectedTaskIds((prev) => {
      const exists = prev.includes(taskId);
      if (exists) {
        // Deselect
        setAllocations((curr) => {
          const next = { ...curr };
          delete next[taskId];
          return next;
        });
        return prev.filter((id) => id !== taskId);
      } else {
        // Select
        const item = clientTasksForReceipt.find((it) => it.task.id === taskId);
        if (item) {
          const targetNeeded =
            receiptType === "Set-off Claim"
              ? item.remainingAmount > 0 ? item.remainingAmount : item.billAmount
              : Math.max(0, item.billAmount - item.advanceAdjusted);

          const suggest = Math.max(0, Math.min(targetNeeded, unallocatedBalance));
          if (suggest > 0) {
            setAllocations((curr) => ({
              ...curr,
              [taskId]: suggest,
            }));
          }
        }
        return [...prev, taskId];
      }
    });
  };

  const handleSelectAll = () => {
    if (selectedTaskIds.length === clientTasksForReceipt.length && clientTasksForReceipt.length > 0) {
      setSelectedTaskIds([]);
      setAllocations({});
    } else {
      const allIds = clientTasksForReceipt.map((it) => it.task.id);
      setSelectedTaskIds(allIds);
    }
  };

  const handleAutoAllocate = () => {
    if (!numAmount || numAmount <= 0) {
      toast.error("Please enter a valid received payment amount first.");
      return;
    }
    const targetIds = selectedTaskIds.length > 0 ? selectedTaskIds : clientTasksForReceipt.map((it) => it.task.id);
    if (targetIds.length === 0) {
      toast.error("No eligible tasks available to allocate.");
      return;
    }

    if (selectedTaskIds.length === 0) {
      setSelectedTaskIds(targetIds);
    }

    let remaining = numAmount;
    const newAllocations: Record<string, number> = {};

    for (const it of clientTasksForReceipt) {
      if (!targetIds.includes(it.task.id)) continue;
      if (remaining <= 0) {
        newAllocations[it.task.id] = 0;
        continue;
      }

      const maxNeeded =
        receiptType === "Set-off Claim"
          ? it.remainingAmount > 0 ? it.remainingAmount : it.billAmount
          : Math.max(0, it.billAmount - it.advanceAdjusted);

      const alloc = maxNeeded > 0 ? Math.min(remaining, maxNeeded) : remaining;
      newAllocations[it.task.id] = alloc;
      remaining -= alloc;
    }

    setAllocations(newAllocations);
    toast.success(`Allocated payment across ${targetIds.length} task(s).`);
  };

  const handleAllocationChange = (taskId: string, val: number) => {
    const clamped = Math.max(0, val);
    setAllocations((prev) => ({
      ...prev,
      [taskId]: clamped,
    }));
  };

  const handleCreateReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId) {
      toast.error("Please select a client.");
      return;
    }
    if (!numAmount || numAmount <= 0) {
      toast.error("Please enter a valid received payment amount.");
      return;
    }
    if (!bankReference.trim()) {
      toast.error("Please provide a bank reference or transaction ID.");
      return;
    }

    if (receiptType === "Set-off Claim") {
      if (totalAllocated > numAmount) {
        toast.error(`Allocated total (₹${totalAllocated}) cannot exceed received amount (₹${numAmount}).`);
        return;
      }
      if (totalAllocated <= 0) {
        toast.error("Please select and allocate the receipt amount to at least one task with a saved bill.");
        return;
      }
    } else {
      if (totalAllocated > numAmount) {
        toast.error(`Allocated advance total (₹${totalAllocated}) cannot exceed received amount (₹${numAmount}).`);
        return;
      }
    }

    try {
      const allocationList: ReceiptAllocation[] = Object.entries(allocations)
        .filter(([_, amt]) => amt > 0)
        .map(([taskId, amt]) => {
          const it = clientTasksForReceipt.find((i) => i.task.id === taskId);
          return {
            task_id: taskId,
            task_code: it?.task.task_code || "TASK",
            task_title: it?.task.title || "Deliverable",
            bill_status: receiptType === "Set-off Claim" ? "saved_billing" : "draft",
            allocated_amount: amt,
          };
        });

      const newReceipt = await pmsStore.recordReceipt({
        client_id: clientId,
        transaction_description: description.trim(),
        bank_reference: bankReference.trim(),
        transaction_date: transactionDate,
        amount: numAmount,
        receipt_type: receiptType,
        allocations: allocationList,
      });

      toast.success(
        receiptType === "Advance"
          ? allocationList.length > 0
            ? `Advance receipt #${newReceipt.receipt_number} linked to ${allocationList.length} draft task(s).`
            : `Advance receipt #${newReceipt.receipt_number} credited to client balance.`
          : `Set-off receipt #${newReceipt.receipt_number} allocated across ${allocationList.length} saved task bill(s).`
      );

      setIsCreateOpen(false);
      setViewingReceipt(newReceipt);
    } catch (err: any) {
      toast.error(err.message || "Failed to record receipt.");
    }
  };

  // Filtered Receipts
  const filteredReceipts = useMemo(() => {
    return receipts.filter((r) => {
      const matchesType = typeFilter === "ALL" || r.receipt_type === typeFilter;
      const q = search.toLowerCase();
      const matchesSearch =
        r.receipt_number.toLowerCase().includes(q) ||
        r.client_name.toLowerCase().includes(q) ||
        r.bank_reference.toLowerCase().includes(q) ||
        r.transaction_description.toLowerCase().includes(q);
      return matchesType && matchesSearch;
    });
  }, [receipts, typeFilter, search]);

  // Totals for KPIs
  const totalReceivedAll = receipts.reduce((sum, r) => sum + r.amount, 0);
  const totalAllocatedAll = receipts.reduce((sum, r) => sum + r.allocated_amount, 0);
  const totalAdvanceReceipts = receipts
    .filter((r) => r.receipt_type === "Advance")
    .reduce((sum, r) => sum + r.amount, 0);

  return (
    <div className="max-w-[1080px] mx-auto space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Receipt management
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Record client bank payments from statements, credit client advances, and allocate set-offs against outstanding invoices.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link to="/accounts-receivable">
            <Button variant="outline" size="sm" className="rounded-xl border-slate-200 font-semibold text-xs">
              Accounts Receivable
            </Button>
          </Link>
          <Button
            size="sm"
            onClick={handleOpenCreate}
            className="rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-semibold text-xs gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create Receipt</span>
          </Button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bento-card-navy">
          <span className="bento-label text-[#F5C13A] block">Total Payments Recorded</span>
          <div className="bento-value text-white tabular-nums">
            {formatCurrency(totalReceivedAll)}
          </div>
        </div>
        <div className="bento-card">
          <span className="bento-label text-indigo-700 block">Invoices Set-Off</span>
          <div className="bento-value text-emerald-700 tabular-nums">
            {formatCurrency(totalAllocatedAll)}
          </div>
        </div>
        <div className="bento-card-amber">
          <span className="bento-label text-[#7A3B00] block">Total Advance Receipts</span>
          <div className="bento-value text-[#7A3B00] tabular-nums">
            {formatCurrency(totalAdvanceReceipts)}
          </div>
        </div>
        <div className="bento-card-lavender">
          <span className="bento-label text-[#2B2A8F] block">Total Receipts Count</span>
          <div className="bento-value text-[#14104A] tabular-nums">{receipts.length}</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <Card className="rounded-[20px] border border-slate-200 shadow-2xs">
        <CardContent className="p-3.5 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              type="search"
              placeholder="Search receipt #, client name, bank reference..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 h-9 rounded-xl border-slate-200 text-xs font-medium"
            />
          </div>

          <div className="inline-flex items-center bg-[#F1EEE6] border border-[#E5E0D5] p-1 rounded-[14px] gap-1">
            <button
              type="button"
              onClick={() => setTypeFilter("ALL")}
              className={`inline-flex items-center gap-2 px-[18px] py-[10px] rounded-[10px] text-[14px] transition-all ${
                typeFilter === "ALL"
                  ? "bg-[#14131A] text-[#FBFAF7] font-semibold shadow-sm"
                  : "bg-transparent text-slate-600 hover:text-[#14131A] font-medium"
              }`}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={typeFilter === "ALL" ? "text-[#E6C98B]" : "text-slate-500"}>
                <rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" />
                <rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" />
              </svg>
              <span>All Types</span>
            </button>
            <button
              type="button"
              onClick={() => setTypeFilter("Set-off Claim")}
              className={`inline-flex items-center gap-2 px-[18px] py-[10px] rounded-[10px] text-[14px] transition-all ${
                typeFilter === "Set-off Claim"
                  ? "bg-[#14131A] text-[#FBFAF7] font-semibold shadow-sm"
                  : "bg-transparent text-slate-600 hover:text-[#14131A] font-medium"
              }`}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={typeFilter === "Set-off Claim" ? "text-[#E6C98B]" : "text-slate-500"}>
                <path d="m16 3 4 4-4 4" /><path d="M20 7H4" /><path d="m8 21-4-4 4-4" /><path d="M4 17h16" />
              </svg>
              <span>Set-off Claims</span>
            </button>
            <button
              type="button"
              onClick={() => setTypeFilter("Advance")}
              className={`inline-flex items-center gap-2 px-[18px] py-[10px] rounded-[10px] text-[14px] transition-all ${
                typeFilter === "Advance"
                  ? "bg-[#14131A] text-[#FBFAF7] font-semibold shadow-sm"
                  : "bg-transparent text-slate-600 hover:text-[#14131A] font-medium"
              }`}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={typeFilter === "Advance" ? "text-[#E6C98B]" : "text-slate-500"}>
                <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
                <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
              </svg>
              <span>Advances</span>
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Receipts Bento List */}
      <div className="space-y-3.5">
        <div className="flex items-center gap-3">
          <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 shrink-0">
            Receipts Ledger ({filteredReceipts.length})
          </span>
          <div className="h-px flex-1 bg-[#E6E4F0]" />
        </div>

        {filteredReceipts.length === 0 ? (
          <div className="bento-card py-12 text-center text-xs text-slate-400">
            No receipts found. Click &quot;+ Create Receipt&quot; to record bank payments.
          </div>
        ) : (
          <>
            <div className="rounded-[20px] border border-[#E6E4F0] bg-white overflow-hidden shadow-[0_4px_16px_rgba(30,30,79,0.04)]">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF9FD] border-b border-[#E6E4F0] text-[#2B2A8F] font-bold text-[10px] uppercase tracking-wider">
                    <tr>
                      <th className="py-3.5 px-4">Receipt #</th>
                      <th className="py-3.5 px-4">Client</th>
                      <th className="py-3.5 px-4">Date</th>
                      <th className="py-3.5 px-4">Bank Ref / Txn ID</th>
                      <th className="py-3.5 px-4">Description</th>
                      <th className="py-3.5 px-4 text-center">Type</th>
                      <th className="py-3.5 px-4 text-right">Amount (₹)</th>
                      <th className="py-3.5 px-4 text-right">Allocated (₹)</th>
                      <th className="py-3.5 px-4 text-right">Unallocated (₹)</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEAF4]">
                    {filteredReceipts
                      .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
                      .map((r) => (
                        <tr key={r.id} className="hover:bg-[#FAF9FD] transition-colors">
                          <td className="py-3 px-4">
                            <span className="font-mono text-[11px] font-bold text-[#14104A] bg-[#EEEDFB] border border-[#D9D6F5] px-2.5 py-0.5 rounded-full">
                              {r.receipt_number}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-bold text-slate-900">{r.client_name}</td>
                          <td className="py-3 px-4 font-mono text-slate-600">{formatDate(r.transaction_date)}</td>
                          <td className="py-3 px-4 font-mono text-slate-600">{r.bank_reference || "—"}</td>
                          <td className="py-3 px-4 text-slate-500 max-w-[200px] truncate" title={r.transaction_description}>
                            {r.transaction_description || "—"}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <Badge
                              variant="outline"
                              className={`text-[10px] font-bold rounded-full ${
                                r.receipt_type === "Advance"
                                  ? "bg-[#EEEDFB] text-[#2B2A8F] border-[#D9D6F5]"
                                  : "bg-emerald-50 text-emerald-800 border-emerald-200"
                              }`}
                            >
                              {r.receipt_type}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-extrabold text-slate-950">
                            {formatCurrency(r.amount)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700">
                            {formatCurrency(r.allocated_amount)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-slate-500">
                            {formatCurrency(r.unallocated_amount)}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setViewingReceipt(r)}
                              className="h-7 px-3 rounded-full border-[#E6E4F0] text-xs font-bold text-indigo-700 hover:bg-[#EEEDFB]/50 gap-1"
                            >
                              <Eye className="h-3 w-3" />
                              <span>Voucher</span>
                            </Button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>

            {filteredReceipts.length > PAGE_SIZE && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                <span className="text-xs font-medium text-slate-500">
                  Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filteredReceipts.length)} of {filteredReceipts.length} receipts
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={page === 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="h-8 px-3.5 rounded-full border-[#E6E4F0] text-xs font-semibold"
                  >
                    Previous
                  </Button>
                  <span className="text-xs font-bold text-[#14104A] px-2">
                    Page {page} of {Math.ceil(filteredReceipts.length / PAGE_SIZE)}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={page * PAGE_SIZE >= filteredReceipts.length}
                    onClick={() => setPage((p) => p + 1)}
                    className="h-8 px-3.5 rounded-full border-[#E6E4F0] text-xs font-semibold"
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* CREATE RECEIPT MODAL */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-[24px] border border-slate-200 p-6 space-y-4">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-slate-900">Record Bank Receipt</DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Reconcile incoming funds received in bank statement. Choose Advance or Set-off against outstanding invoices.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateReceipt} className="space-y-4">
            {/* Row 1: Client & Type */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Client *</label>
                <select
                  value={clientId}
                  onChange={(e) => {
                    setClientId(e.target.value);
                    setAllocations({});
                  }}
                  required
                  className="w-full h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800"
                >
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.client_name || c.legal_name}
                    </option>
                  ))}
                </select>
                {clientId && (
                  <p className="text-[10px] text-slate-500 font-bold mt-0.5">
                    Available Advance Balance:{" "}
                    <span className="text-[#272769] font-black">{formatCurrency(clientAdvanceBalance)}</span>
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Receipt Type *</label>
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setReceiptType("Set-off Claim")}
                    className={`py-1 text-xs font-black rounded-lg transition-all ${
                      receiptType === "Set-off Claim"
                        ? "bg-white text-emerald-900 shadow-xs"
                        : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    Set-off Claim
                  </button>
                  <button
                    type="button"
                    onClick={() => setReceiptType("Advance")}
                    className={`py-1 text-xs font-black rounded-lg transition-all ${
                      receiptType === "Advance"
                        ? "bg-white text-[#272769] shadow-xs"
                        : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    Advance
                  </button>
                </div>
              </div>
            </div>

            {/* Row 2: Amount, Date, Bank Ref */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Payment Amount (₹) *</label>
                <Input
                  type="number"
                  min={1}
                  placeholder="e.g. 25000"
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value) || "")}
                  required
                  className="h-9 rounded-xl border-slate-200 text-xs font-bold"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Transaction Date *</label>
                <Input
                  type="date"
                  value={transactionDate}
                  onChange={(e) => setTransactionDate(e.target.value)}
                  required
                  className="h-9 rounded-xl border-slate-200 text-xs font-medium"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Bank Ref / UTR / Chq *</label>
                <Input
                  placeholder="e.g. UTR198472918"
                  value={bankReference}
                  onChange={(e) => setBankReference(e.target.value)}
                  required
                  className="h-9 rounded-xl border-slate-200 text-xs font-medium"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Transaction Description</label>
              <Input
                placeholder="e.g. Client NEFT payment as per bank statement"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="h-9 rounded-xl border-slate-200 text-xs font-medium"
              />
            </div>

            {/* SECTION: DYNAMIC TASK SELECTION (FINALIZED SPECIFICATION) */}
            <div className="space-y-3 border-t border-slate-100 pt-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black uppercase text-slate-800 tracking-wider">
                      {receiptType === "Set-off Claim" ? "Saved Bill Tasks for Set-off" : "Draft Bill Tasks for Advance Allocation"}
                    </span>
                    <Badge
                      variant="outline"
                      className={`text-[10px] font-bold ${
                        receiptType === "Set-off Claim"
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                          : "bg-indigo-50 text-[#272769] border-indigo-200"
                      }`}
                    >
                      {receiptType === "Set-off Claim"
                        ? `${clientTasksForReceipt.length} Saved Task(s)`
                        : `${clientTasksForReceipt.length} Draft Task(s)`}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {receiptType === "Set-off Claim"
                      ? "Showing only tasks with successfully saved bills. Select tasks and allocate received payment to settle them."
                      : "Showing only tasks with Draft bills. Select one or more draft tasks to link and track advance funding."}
                  </p>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-auto">
                  {clientTasksForReceipt.length > 0 && (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleSelectAll}
                        className="h-7 px-2 text-[11px] font-bold rounded-lg border-slate-200 text-slate-700"
                      >
                        {selectedTaskIds.length === clientTasksForReceipt.length ? "Deselect All" : "Select All"}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleAutoAllocate}
                        className="h-7 px-2 text-[11px] font-bold rounded-lg border-slate-200 text-[#272769] hover:bg-slate-100 gap-1"
                        title="Auto-distribute received payment across selected tasks"
                      >
                        <Sparkles className="h-3 w-3 text-amber-500" />
                        <span>Auto Allocate</span>
                      </Button>
                    </>
                  )}
                </div>
              </div>

              {clientTasksForReceipt.length === 0 ? (
                <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl text-center space-y-1">
                  <div className="text-xs font-bold text-slate-700">
                    {receiptType === "Set-off Claim"
                      ? "No tasks with successfully saved bills found for this client."
                      : "No tasks with Draft bills found for this client."}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {receiptType === "Set-off Claim"
                      ? "Finalize task billings to 'Saved' status in the Task Overview before allocating set-off payments."
                      : "Advance payments without draft tasks will be credited directly to the client's general available advance balance."}
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold text-[10px] uppercase">
                      <tr>
                        <th className="p-2.5 text-center w-10">
                          <input
                            type="checkbox"
                            checked={selectedTaskIds.length === clientTasksForReceipt.length && clientTasksForReceipt.length > 0}
                            onChange={handleSelectAll}
                            className="rounded border-slate-300 text-[#272769] focus:ring-[#272769]"
                          />
                        </th>
                        <th className="p-2.5 text-left">Task / Deliverable</th>
                        <th className="p-2.5 text-center">Bill Status</th>
                        <th className="p-2.5 text-right">
                          {receiptType === "Set-off Claim" ? "Bill Total (₹)" : "Draft Total (₹)"}
                        </th>
                        <th className="p-2.5 text-right">
                          {receiptType === "Set-off Claim" ? "Balance Due (₹)" : "Existing Adv (₹)"}
                        </th>
                        <th className="p-2.5 text-right w-44">Allocate (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {clientTasksForReceipt.map((it) => {
                        const isSelected = selectedTaskIds.includes(it.task.id);
                        const currentAlloc = allocations[it.task.id] || 0;
                        const maxTarget =
                          receiptType === "Set-off Claim"
                            ? it.remainingAmount > 0 ? it.remainingAmount : it.billAmount
                            : Math.max(0, it.billAmount - it.advanceAdjusted);

                        return (
                          <tr
                            key={it.task.id}
                            className={`transition-colors ${isSelected ? "bg-indigo-50/20" : "hover:bg-slate-50/50"}`}
                          >
                            <td className="p-2.5 text-center">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => handleToggleTask(it.task.id)}
                                className="rounded border-slate-300 text-[#272769] focus:ring-[#272769]"
                              />
                            </td>
                            <td className="p-2.5">
                              <div className="font-mono font-bold text-slate-900">{it.task.task_code}</div>
                              <div className="text-[11px] text-slate-600 font-medium truncate max-w-[220px]" title={it.task.title}>
                                {it.task.title}
                              </div>
                            </td>
                            <td className="p-2.5 text-center">
                              <Badge
                                variant="outline"
                                className={`text-[10px] font-bold ${
                                  it.status === "Saved"
                                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                    : "bg-amber-50 text-amber-800 border-amber-200"
                                }`}
                              >
                                {it.status === "Saved" ? "Saved" : "Draft"}
                              </Badge>
                            </td>
                            <td className="p-2.5 text-right font-mono font-bold text-slate-700">
                              {formatCurrency(it.billAmount)}
                            </td>
                            <td className="p-2.5 text-right font-mono">
                              {receiptType === "Set-off Claim" ? (
                                <span className="font-bold text-rose-700">{formatCurrency(it.remainingAmount)}</span>
                              ) : (
                                <span className="font-medium text-slate-600">{formatCurrency(it.advanceAdjusted)}</span>
                              )}
                            </td>
                            <td className="p-2.5 text-right">
                              <div className="flex items-center gap-1 justify-end">
                                <Input
                                  type="number"
                                  min={0}
                                  value={currentAlloc || ""}
                                  placeholder="0"
                                  disabled={!isSelected}
                                  onChange={(e) =>
                                    handleAllocationChange(
                                      it.task.id,
                                      Number(e.target.value) || 0
                                    )
                                  }
                                  className={`h-7 w-24 text-right font-bold text-xs rounded-lg ${
                                    !isSelected ? "bg-slate-100 text-slate-400 border-dashed" : "border-slate-300"
                                  }`}
                                />
                                <button
                                  type="button"
                                  disabled={!isSelected}
                                  onClick={() => {
                                    const maxPossible = Math.min(
                                      maxTarget > 0 ? maxTarget : numAmount,
                                      unallocatedBalance + currentAlloc
                                    );
                                    handleAllocationChange(it.task.id, maxPossible);
                                  }}
                                  className="text-[9px] px-1.5 py-1 rounded bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 font-bold"
                                  title="Allocate max available"
                                >
                                  Max
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Allocation Summary Footer Bar */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row items-center justify-between text-xs gap-2">
                <div className="flex items-center gap-4 text-xs">
                  <div>
                    <span className="text-slate-500 font-medium">Received: </span>
                    <span className="font-mono font-black text-slate-900">{formatCurrency(numAmount)}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 font-medium">Allocated: </span>
                    <span className="font-mono font-black text-emerald-700">{formatCurrency(totalAllocated)}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 font-medium">Unallocated: </span>
                    <span className="font-mono font-bold text-slate-700">{formatCurrency(unallocatedBalance)}</span>
                  </div>
                </div>

                <div className="text-[11px] text-slate-500 font-medium text-right">
                  {receiptType === "Advance" ? (
                    unallocatedBalance > 0 ? (
                      <span className="text-[#272769] font-bold">
                        ₹{unallocatedBalance.toLocaleString("en-IN")} will credit client's general advance pool
                      </span>
                    ) : (
                      <span className="text-emerald-700 font-bold">100% Allocated to Selected Draft Tasks</span>
                    )
                  ) : (
                    unallocatedBalance > 0 && (
                      <span className="text-amber-700 font-bold">
                        ₹{unallocatedBalance.toLocaleString("en-IN")} remains unallocated
                      </span>
                    )
                  )}
                </div>
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateOpen(false)}
                className="rounded-xl text-xs font-bold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="rounded-xl bg-[#272769] hover:bg-[#1E1E4F] text-white text-xs font-bold"
              >
                Save Receipt
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* PRINTABLE RECEIPT VOUCHER MODAL */}
      {viewingReceipt && (
        <Dialog open={Boolean(viewingReceipt)} onOpenChange={(open) => !open && setViewingReceipt(null)}>
          <DialogContent className="max-w-xl rounded-[24px] border border-slate-200 p-6 space-y-4">
            <div id="receipt-printable-voucher" className="space-y-4 p-4 border border-slate-200 rounded-2xl bg-white">
              {/* Receipt Header */}
              <div className="flex justify-between items-start border-b border-slate-200 pb-3">
                <div>
                  <h3 className="text-lg font-black text-slate-900 tracking-tight">OXIS PMS</h3>
                  <p className="text-[10px] text-slate-400 font-bold">Official Payment &amp; Bank Voucher</p>
                </div>
                <div className="text-right">
                  <span className="font-mono text-xs font-black px-2 py-0.5 rounded bg-slate-900 text-white">
                    {viewingReceipt.receipt_number}
                  </span>
                  <p className="text-[10px] text-slate-400 mt-1 font-bold">
                    Date: {formatDate(viewingReceipt.transaction_date)}
                  </p>
                </div>
              </div>

              {/* Client & Bank Details */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">Received From:</span>
                  <span className="font-black text-slate-900 block text-sm">{viewingReceipt.client_name}</span>
                  <span className="text-slate-500">{viewingReceipt.transaction_description}</span>
                </div>
                <div className="text-right">
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">Bank Reference / UTR:</span>
                  <span className="font-mono font-bold text-slate-800">{viewingReceipt.bank_reference}</span>
                  <span className="text-[10px] text-slate-500 block">Type: {viewingReceipt.receipt_type}</span>
                </div>
              </div>

              {/* Deliverable / Task Allocation Breakdown Table */}
              {viewingReceipt.allocations && viewingReceipt.allocations.length > 0 && (
                <div className="rounded-xl border border-slate-200 overflow-hidden text-xs">
                  <table className="w-full">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                      <tr>
                        <th className="p-2.5 text-left">Deliverable / Task / Invoice</th>
                        <th className="p-2.5 text-center">Bill Status</th>
                        <th className="p-2.5 text-right">Allocated Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {viewingReceipt.allocations.map((a, idx) => (
                        <tr key={idx}>
                          <td className="p-2.5">
                            <span className="font-mono font-bold text-slate-900 block">
                              {a.task_code || a.invoice_number || "ALLOC"}
                            </span>
                            {a.task_title && (
                              <span className="text-[11px] text-slate-500 font-medium">
                                {a.task_title}
                              </span>
                            )}
                          </td>
                          <td className="p-2.5 text-center">
                            <Badge
                              variant="outline"
                              className={`text-[10px] font-bold ${
                                a.bill_status === "saved_billing"
                                  ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                  : a.bill_status === "draft"
                                  ? "bg-amber-50 text-amber-800 border-amber-200"
                                  : "bg-slate-50 text-slate-700 border-slate-200"
                              }`}
                            >
                              {a.bill_status === "saved_billing"
                                ? "Saved Bill"
                                : a.bill_status === "draft"
                                ? "Draft Bill"
                                : "Settled"}
                            </Badge>
                          </td>
                          <td className="p-2.5 text-right font-mono font-bold text-emerald-700">
                            {formatCurrency(a.allocated_amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Total Card */}
              <div className="p-3 bg-slate-50 rounded-xl flex items-center justify-between text-xs">
                <span className="font-bold text-slate-600">Total Payment Amount Received:</span>
                <span className="text-base font-black text-emerald-800">
                  {formatCurrency(viewingReceipt.amount)}
                </span>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-between items-end text-[10px] text-slate-400">
                <span>Generated electronically by OXIS PMS. Reconciled with Bank Statement.</span>
                <span className="font-bold text-slate-600">Authorized Signatory</span>
              </div>
            </div>

            <DialogFooter className="gap-2">
              <Button
                variant="outline"
                onClick={() => setViewingReceipt(null)}
                className="rounded-xl text-xs font-bold"
              >
                Close
              </Button>
              <Button
                onClick={() => window.print()}
                className="rounded-xl bg-[#272769] hover:bg-[#1E1E4F] text-white text-xs font-bold gap-1.5"
              >
                <Printer className="h-3.5 w-3.5 text-amber-300" />
                <span>Print Voucher</span>
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
