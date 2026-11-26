import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  FileText,
  CheckCircle2,
  Clock,
  Search,
  Filter,
  Eye,
  Send,
  Download,
  AlertCircle,
  Receipt,
  Building2,
  Calendar,
  Layers,
  ChevronRight,
  Sparkles,
  ArrowRight,
  CheckSquare,
  Printer,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { pmsStore } from "@/lib/data/store";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Task, Invoice } from "@/types";
import { TaskBillingOverviewDialog } from "@/components/tasks/task-billing-overview-dialog";
import { InvoiceScreenNav } from "@/components/invoices/invoice-screen-nav";
import { toast } from "sonner";

export default function SingleInvoicePage() {
  const [activeTab, setActiveTab] = useState<"drafts" | "saved">("drafts");
  const [search, setSearch] = useState("");
  const [clientFilter, setClientFilter] = useState("ALL");
  const [, setTick] = useState(0);

  // Selection for multi-submit
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Modal to edit/view a task billing payload
  const [viewingTask, setViewingTask] = useState<Task | null>(null);

  // Modal to view finalized invoice details / printable
  const [viewingInvoice, setViewingInvoice] = useState<Invoice | null>(null);

  useEffect(() => {
    const unsub = pmsStore.subscribe(() => setTick((t) => t + 1));
    return unsub;
  }, []);

  const clients = pmsStore.getClients();
  const eligibleBillings = pmsStore.getEligibleCompletedTaskBillings();
  const invoices = pmsStore.getInvoices();

  // Direct Invoice Drafts (status === "Draft")
  const draftInvoices = useMemo(() => {
    return invoices.filter((inv) => inv.status === "Draft");
  }, [invoices]);

  const filteredDraftInvoices = useMemo(() => {
    return draftInvoices.filter((inv) => {
      const matchesSearch =
        inv.invoice_number.toLowerCase().includes(search.toLowerCase()) ||
        inv.client_legal_name.toLowerCase().includes(search.toLowerCase()) ||
        (inv.client_name && inv.client_name.toLowerCase().includes(search.toLowerCase()));
      const matchesClient = clientFilter === "ALL" || inv.client_id === clientFilter;
      return matchesSearch && matchesClient;
    });
  }, [draftInvoices, search, clientFilter]);

  // Tab 1 Filtered Task Billing Drafts
  const filteredDrafts = useMemo(() => {
    return eligibleBillings.map(({ task, billing }) => ({
      task,
      payload: billing,
      client: clients.find((c) => c.id === task.client_id),
    })).filter(({ task, payload, client }) => {
      const clientName = client?.client_name || client?.legal_name || task.client_name || "";
      const matchesSearch =
        task.title.toLowerCase().includes(search.toLowerCase()) ||
        task.task_code.toLowerCase().includes(search.toLowerCase()) ||
        clientName.toLowerCase().includes(search.toLowerCase());
      const matchesClient = clientFilter === "ALL" || client?.id === clientFilter || task.client_id === clientFilter;
      return matchesSearch && matchesClient;
    });
  }, [eligibleBillings, clients, search, clientFilter]);

  const totalDraftsCount = filteredDrafts.length + filteredDraftInvoices.length;

  // Tab 2 Saved Invoices (Approved & Finalized)
  const savedInvoices = useMemo(() => {
    return invoices.filter((inv) => inv.status !== "Draft");
  }, [invoices]);

  const filteredSavedInvoices = useMemo(() => {
    return savedInvoices.filter((inv) => {
      const matchesSearch =
        inv.invoice_number.toLowerCase().includes(search.toLowerCase()) ||
        inv.client_legal_name.toLowerCase().includes(search.toLowerCase()) ||
        (inv.client_name && inv.client_name.toLowerCase().includes(search.toLowerCase()));
      const matchesClient = clientFilter === "ALL" || inv.client_id === clientFilter;
      return matchesSearch && matchesClient;
    });
  }, [savedInvoices, search, clientFilter]);

  const handleToggleSelect = (taskId: string) => {
    setSelectedTaskIds((prev) =>
      prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId]
    );
  };

  const handleSelectAllDrafts = () => {
    if (selectedTaskIds.length === filteredDrafts.length) {
      setSelectedTaskIds([]);
    } else {
      setSelectedTaskIds(filteredDrafts.map((d) => d.task.id));
    }
  };

  const handleSubmitSelectedForApproval = async () => {
    if (selectedTaskIds.length === 0) {
      toast.error("Please select at least one draft billing payload.");
      return;
    }

    setIsSubmitting(true);
    let successCount = 0;
    try {
      for (const taskId of selectedTaskIds) {
        await pmsStore.submitTaskBillingForApproval(taskId, "Submitted from Single Invoice drafts batch.");
        successCount++;
      }
      toast.success(`${successCount} billing payload(s) submitted for approval.`);
      setSelectedTaskIds([]);
    } catch (err: any) {
      toast.error(err.message || "Failed to submit billing payloads.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Screen Invoicing Navigation Switcher */}
      <InvoiceScreenNav />

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-[#E3E2F5] text-[#272769] uppercase tracking-wider">
              Billing Hub
            </span>
            <span className="text-xs text-slate-400 font-bold">•</span>
            <span className="text-xs font-bold text-slate-500">Single Deliverable Invoicing</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#111827] mt-1">
            Single Invoice
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5 font-medium">
            Generate and manage verified invoices derived exclusively from eligible completed tasks, deliverables, and saved drafts.
          </p>
        </div>
      </div>

      {/* Primary Tab Switcher */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("drafts")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all ${
              activeTab === "drafts"
                ? "bg-[#272769] text-white shadow-xs"
                : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Tab 1: Draft Invoices</span>
            <span
              className={`ml-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                activeTab === "drafts" ? "bg-white/20 text-white" : "bg-slate-200 text-slate-800"
              }`}
            >
              {totalDraftsCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("saved")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all ${
              activeTab === "saved"
                ? "bg-[#272769] text-white shadow-xs"
                : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Tab 2: Saved Invoices</span>
            <span
              className={`ml-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                activeTab === "saved" ? "bg-white/20 text-white" : "bg-slate-200 text-slate-800"
              }`}
            >
              {savedInvoices.length}
            </span>
          </button>
        </div>

        {activeTab === "drafts" && selectedTaskIds.length > 0 && (
          <Button
            size="sm"
            onClick={handleSubmitSelectedForApproval}
            disabled={isSubmitting}
            className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black gap-1.5 shadow-xs"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Submit Selected ({selectedTaskIds.length}) for Approval</span>
          </Button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <Card className="rounded-[20px] border border-slate-200 shadow-2xs">
        <CardContent className="p-3.5 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              type="search"
              placeholder={
                activeTab === "drafts"
                  ? "Search task title, code, client name..."
                  : "Search invoice #, client name, GSTIN..."
              }
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 h-9 rounded-xl border-slate-200 text-xs font-medium"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={clientFilter}
              onChange={(e) => setClientFilter(e.target.value)}
              className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 focus:outline-none"
            >
              <option value="ALL">All Clients</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.client_name || c.legal_name}
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {/* TAB 1: DRAFT INVOICES */}
      {activeTab === "drafts" && (
        <div className="space-y-6">
          {/* Section A: Direct Saved Invoice Drafts */}
          {filteredDraftInvoices.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <Receipt className="h-4 w-4 text-amber-600" />
                  Saved Invoice Drafts ({filteredDraftInvoices.length})
                </span>
                <span className="text-xs text-slate-500">
                  Invoices saved as draft pending final review
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredDraftInvoices.map((inv) => (
                  <Card
                    key={inv.id}
                    className="rounded-[22px] border border-amber-200/90 hover:border-amber-400 bg-amber-50/25 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between"
                  >
                    <CardContent className="p-4 sm:p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-black px-2 py-0.5 rounded bg-amber-600 text-white">
                          {inv.invoice_number}
                        </span>
                        <Badge
                          variant="outline"
                          className="text-[10px] font-extrabold bg-amber-100/80 text-amber-800 border-amber-300"
                        >
                          Draft Invoice
                        </Badge>
                      </div>

                      <div>
                        <h4 className="text-sm font-black text-slate-900 line-clamp-1">
                          {inv.client_legal_name || inv.client_name}
                        </h4>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Date: {formatDate(inv.invoice_date)} &bull; Due: {formatDate(inv.due_date)}
                        </p>
                      </div>

                      <div className="grid grid-cols-3 gap-2 bg-white rounded-xl p-2.5 text-center border border-amber-100">
                        <div>
                          <span className="text-[9px] uppercase font-bold text-slate-400 block">Taxable</span>
                          <span className="text-xs font-bold text-slate-800">
                            {formatCurrency(inv.taxable_amount)}
                          </span>
                        </div>
                        <div>
                          <span className="text-[9px] uppercase font-bold text-slate-400 block">GST</span>
                          <span className="text-xs font-bold text-slate-800">
                            {formatCurrency(inv.total_gst)}
                          </span>
                        </div>
                        <div>
                          <span className="text-[9px] uppercase font-bold text-emerald-700 block">Total</span>
                          <span className="text-xs font-black text-emerald-800">
                            {formatCurrency(inv.net_payable ?? inv.grand_total)}
                          </span>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-amber-100 flex items-center justify-between gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setViewingInvoice(inv)}
                          className="h-8 rounded-xl border-slate-300 text-xs font-bold flex-1 gap-1"
                        >
                          <Eye className="h-3.5 w-3.5 text-slate-600" />
                          <span>View Draft</span>
                        </Button>
                        <Button
                          size="sm"
                          onClick={async () => {
                            try {
                              await pmsStore.updateInvoice(inv.id, { status: "Finalized" });
                              toast.success(`Invoice ${inv.invoice_number} finalized successfully!`);
                            } catch (err: any) {
                              toast.error(err.message || "Failed to finalize invoice.");
                            }
                          }}
                          className="h-8 rounded-xl bg-[#272769] hover:bg-[#1E1E4F] text-white text-xs font-bold px-3 gap-1 shadow-2xs"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Finalize</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={async () => {
                            if (!window.confirm(`Delete draft invoice ${inv.invoice_number}?`)) return;
                            try {
                              await pmsStore.deleteInvoice(inv.id);
                              toast.success("Draft invoice deleted.");
                            } catch (err: any) {
                              toast.error(err.message || "Failed to delete draft.");
                            }
                          }}
                          className="h-8 w-8 p-0 rounded-xl text-rose-500 hover:bg-rose-50 hover:text-rose-700"
                          title="Delete Draft"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Section B: Deliverable Task Billing Drafts */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-3">
                <Checkbox
                  checked={
                    filteredDrafts.length > 0 && selectedTaskIds.length === filteredDrafts.length
                  }
                  onCheckedChange={handleSelectAllDrafts}
                  id="select-all-drafts"
                />
                <label
                  htmlFor="select-all-drafts"
                  className="text-xs font-bold text-slate-700 cursor-pointer select-none"
                >
                  Select All Task Drafts ({filteredDrafts.length})
                </label>
              </div>
              <span className="text-xs font-medium text-slate-500">
                Deliverable tasks with draft billing payloads
              </span>
            </div>

            {totalDraftsCount === 0 ? (
              <Card className="rounded-[24px] border border-slate-200">
                <CardContent className="py-16 text-center space-y-3">
                  <div className="h-12 w-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
                    <Receipt className="h-6 w-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-black text-slate-900">No Draft Invoices Available</p>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      Save an invoice draft directly from Generate Invoice or configure a task's <strong>Billing Overview</strong>.
                    </p>
                  </div>
                  <div className="flex items-center justify-center gap-2 pt-2">
                    <Link to="/invoices/new">
                      <Button size="sm" className="rounded-xl bg-[#272769] hover:bg-[#1E1E4F] text-white text-xs font-bold">
                        Create Invoice Draft
                      </Button>
                    </Link>
                    <Link to="/tasks">
                      <Button size="sm" variant="outline" className="rounded-xl border-slate-300 text-xs font-bold">
                        View Tasks Directory
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ) : filteredDrafts.length === 0 ? (
              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 text-center text-xs text-slate-500">
                No deliverable task billing payloads found for this filter.
              </div>
            ) : (
            <div className="space-y-3">
              {filteredDrafts.map(({ task, payload, client }) => {
                const isSelected = selectedTaskIds.includes(task.id);
                return (
                  <Card
                    key={task.id}
                    className={`rounded-[22px] border transition-all ${
                      isSelected
                        ? "border-[#272769] bg-indigo-50/20 shadow-xs"
                        : "border-slate-200 hover:border-slate-300 bg-white"
                    }`}
                  >
                    <CardContent className="p-4 sm:p-5">
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        {/* Left Info */}
                        <div className="flex items-start gap-3.5">
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => handleToggleSelect(task.id)}
                            className="mt-1"
                          />
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-black px-2 py-0.5 rounded-md bg-slate-900 text-white">
                                {task.task_code}
                              </span>
                              <h3 className="text-sm font-black text-slate-900">{task.title}</h3>
                              <Badge variant="outline" className="text-[10px] bg-slate-50 font-bold border-slate-200">
                                {task.category_name || "General"}
                              </Badge>
                              <Badge
                                variant="outline"
                                className="text-[10px] bg-amber-50 text-amber-800 font-extrabold border-amber-200"
                              >
                                Draft Payload
                              </Badge>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-medium">
                              <span className="inline-flex items-center gap-1 font-bold text-slate-800">
                                <Building2 className="h-3.5 w-3.5 text-slate-400" />
                                {client?.client_name || client?.legal_name || task.client_name || "Unknown Client"}
                              </span>
                              <span>•</span>
                              <span>Created: {formatDate(payload.updated_at || task.created_at)}</span>
                              <span>•</span>
                              <span>{payload.fee_items?.length || 0} Fee Item(s)</span>
                              {payload.reimbursements && payload.reimbursements.length > 0 && (
                                <>
                                  <span>•</span>
                                  <span>{payload.reimbursements.length} Reimbursement(s)</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Financial Breakdown & Actions */}
                        <div className="flex flex-wrap items-center gap-4 lg:self-center">
                          {/* Financial Summary Pill */}
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center bg-slate-50 border border-slate-200/80 rounded-xl p-2 px-3">
                            <div>
                              <span className="text-[9px] font-extrabold uppercase text-slate-400 block">Subtotal</span>
                              <span className="text-xs font-black text-slate-800">
                                {formatCurrency(payload.service_subtotal)}
                              </span>
                            </div>
                            <div>
                              <span className="text-[9px] font-extrabold uppercase text-slate-400 block">Advance Adj.</span>
                              <span className="text-xs font-black text-amber-700">
                                -{formatCurrency(payload.advance_adjustment || 0)}
                              </span>
                            </div>
                            <div>
                              <span className="text-[9px] font-extrabold uppercase text-slate-400 block">GST</span>
                              <span className="text-xs font-black text-slate-800">
                                +{formatCurrency(payload.total_gst || 0)}
                              </span>
                            </div>
                            <div>
                              <span className="text-[9px] font-extrabold uppercase text-emerald-700 block">Payable</span>
                              <span className="text-xs font-black text-emerald-800">
                                {formatCurrency(payload.final_payable_amount)}
                              </span>
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setViewingTask(task)}
                              className="h-8 rounded-xl border-slate-300 text-xs font-bold gap-1"
                            >
                              <Eye className="h-3.5 w-3.5 text-slate-600" />
                              <span>View / Edit Details</span>
                            </Button>
                            <Button
                              size="sm"
                              onClick={async () => {
                                try {
                                  await pmsStore.submitTaskBillingForApproval(task.id, "Single Invoice submission.");
                                  toast.success("Submitted for central invoice approval.");
                                } catch (err: any) {
                                  toast.error(err.message || "Failed to submit.");
                                }
                              }}
                              className="h-8 rounded-xl bg-[#272769] hover:bg-[#1E1E4F] text-white text-xs font-bold gap-1 shadow-2xs"
                            >
                              <Send className="h-3.5 w-3.5 text-amber-300" />
                              <span>Submit for Approval</span>
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    )}

      {/* TAB 2: SAVED INVOICES */}
      {activeTab === "saved" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-slate-700">
              Finalized Invoices Passed Approval ({filteredSavedInvoices.length})
            </span>
            <span className="text-xs text-slate-400">Official GST documents stored in the system</span>
          </div>

          {filteredSavedInvoices.length === 0 ? (
            <Card className="rounded-[24px] border border-slate-200">
              <CardContent className="py-16 text-center space-y-2">
                <Receipt className="h-8 w-8 mx-auto text-slate-400" />
                <p className="text-sm font-black text-slate-900">No Finalized Invoices Found</p>
                <p className="text-xs text-slate-500">
                  Approved invoices will appear here once processed through the Invoice Approval workflow.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredSavedInvoices.map((inv) => (
                <Card
                  key={inv.id}
                  className="rounded-[22px] border border-slate-200 hover:border-slate-300 shadow-2xs hover:shadow-xs transition-all bg-white flex flex-col justify-between"
                >
                  <CardContent className="p-4 sm:p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-black px-2 py-0.5 rounded bg-slate-900 text-white">
                        {inv.invoice_number}
                      </span>
                      <Badge
                        variant="outline"
                        className={`text-[10px] font-extrabold ${
                          inv.status === "Paid"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : inv.status === "Partially Paid"
                            ? "bg-blue-50 text-blue-700 border-blue-200"
                            : inv.status === "Overdue"
                            ? "bg-rose-50 text-rose-700 border-rose-200"
                            : "bg-slate-50 text-slate-700 border-slate-200"
                        }`}
                      >
                        {inv.status}
                      </Badge>
                    </div>

                    <div>
                      <h4 className="text-sm font-black text-slate-900 line-clamp-1">
                        {inv.client_legal_name || inv.client_name}
                      </h4>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Date: {formatDate(inv.invoice_date)} • Due: {formatDate(inv.due_date)}
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2 bg-slate-50 rounded-xl p-2.5 text-center border border-slate-100">
                      <div>
                        <span className="text-[9px] uppercase font-bold text-slate-400 block">Taxable</span>
                        <span className="text-xs font-bold text-slate-800">
                          {formatCurrency(inv.taxable_amount)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[9px] uppercase font-bold text-slate-400 block">GST</span>
                        <span className="text-xs font-bold text-slate-800">
                          {formatCurrency(inv.total_gst)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[9px] uppercase font-bold text-emerald-700 block">Total</span>
                        <span className="text-xs font-black text-emerald-800">
                          {formatCurrency(inv.net_payable ?? inv.grand_total)}
                        </span>
                      </div>
                    </div>

                    {inv.outstanding_balance > 0 && (
                      <div className="flex items-center justify-between text-xs px-1">
                        <span className="text-rose-600 font-bold">Outstanding:</span>
                        <span className="font-black text-rose-700">
                          {formatCurrency(inv.outstanding_balance)}
                        </span>
                      </div>
                    )}

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setViewingInvoice(inv)}
                        className="h-8 rounded-xl border-slate-200 text-xs font-bold flex-1 gap-1"
                      >
                        <Eye className="h-3.5 w-3.5 text-slate-600" />
                        <span>View Details</span>
                      </Button>
                      <Link to={`/invoices/${inv.id}`}>
                        <Button
                          size="sm"
                          className="h-8 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold px-3 gap-1 shadow-2xs"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          <span>PDF</span>
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Task Billing Overview Dialog for viewing & editing drafts */}
      {viewingTask && (
        <TaskBillingOverviewDialog
          task={viewingTask}
          open={Boolean(viewingTask)}
          onOpenChange={(open) => {
            if (!open) setViewingTask(null);
          }}
          onSaved={() => setTick((t) => t + 1)}
        />
      )}

      {/* Viewing Finalized Invoice Modal */}
      {viewingInvoice && (
        <Dialog open={Boolean(viewingInvoice)} onOpenChange={(open) => !open && setViewingInvoice(null)}>
          <DialogContent className="max-w-2xl rounded-[24px] border border-slate-200 p-6 space-y-4">
            <DialogHeader>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-black px-2.5 py-0.5 rounded bg-slate-900 text-white">
                  {viewingInvoice.invoice_number}
                </span>
                <Badge variant="outline" className="text-xs font-black">
                  {viewingInvoice.status}
                </Badge>
              </div>
              <DialogTitle className="text-lg font-black text-slate-900 mt-2">
                {viewingInvoice.client_legal_name}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                GSTIN: {viewingInvoice.client_gstin || "Unregistered"} • POS: {viewingInvoice.place_of_supply}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3">
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-extrabold border-b border-slate-200">
                    <tr>
                      <th className="p-2.5 text-left">Item Description</th>
                      <th className="p-2.5 text-center">Qty</th>
                      <th className="p-2.5 text-right">Rate</th>
                      <th className="p-2.5 text-right">Taxable</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {viewingInvoice.items?.map((item, idx) => (
                      <tr key={idx}>
                        <td className="p-2.5 font-medium">{item.description}</td>
                        <td className="p-2.5 text-center">{item.quantity}</td>
                        <td className="p-2.5 text-right">{formatCurrency(item.rate)}</td>
                        <td className="p-2.5 text-right font-bold">{formatCurrency(item.taxable_amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Taxable Value:</span>
                  <span className="font-bold">{formatCurrency(viewingInvoice.taxable_amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">CGST + SGST / IGST:</span>
                  <span className="font-bold">{formatCurrency(viewingInvoice.total_gst)}</span>
                </div>
                {viewingInvoice.advance_adjusted && viewingInvoice.advance_adjusted > 0 && (
                  <div className="flex justify-between text-amber-700">
                    <span>Advance Adjusted:</span>
                    <span className="font-bold">-{formatCurrency(viewingInvoice.advance_adjusted)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-black text-slate-900 border-t border-slate-200 pt-2">
                  <span>Net Payable:</span>
                  <span className="text-emerald-700">
                    {formatCurrency(viewingInvoice.net_payable ?? viewingInvoice.grand_total)}
                  </span>
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2">
              <Button
                variant="outline"
                onClick={() => setViewingInvoice(null)}
                className="rounded-xl text-xs font-bold"
              >
                Close
              </Button>
              <Link to={`/invoices/${viewingInvoice.id}`}>
                <Button className="rounded-xl bg-[#272769] hover:bg-[#1E1E4F] text-white text-xs font-bold gap-1.5">
                  <Printer className="h-3.5 w-3.5" />
                  <span>Open Full Invoice Print / PDF</span>
                </Button>
              </Link>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
