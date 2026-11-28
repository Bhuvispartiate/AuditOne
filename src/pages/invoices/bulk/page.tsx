import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Layers,
  Plus,
  Copy,
  Search,
  CheckCircle2,
  Clock,
  Send,
  Trash2,
  Edit,
  Building2,
  Users2,
  Receipt,
  Eye,
  Check,
  X,
  FileSpreadsheet,
  ArrowRight,
  ExternalLink,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import { InvoiceScreenNav } from "@/components/invoices/invoice-screen-nav";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  BulkInvoiceTemplate,
  BulkInvoiceClientDraft,
  TaskBillingFeeItem,
  TaskBillingReimbursement,
} from "@/types";
import { toast } from "sonner";

export default function BulkInvoicePage() {
  const [, setTick] = useState(0);

  // Batches
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);

  // Create Bulk Template Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [templateTitle, setTemplateTitle] = useState("");
  const [templateDescription, setTemplateDescription] = useState("");
  const [templateItems, setTemplateItems] = useState<TaskBillingFeeItem[]>([
    {
      id: "item-1",
      title: "",
      description: "",
      amount: 0,
      tax_rate: 18,
    },
  ]);
  const [templateReimbursements, setTemplateReimbursements] = useState<TaskBillingReimbursement[]>([]);

  // Clone Modal
  const [cloneBatchId, setCloneBatchId] = useState<string | null>(null);
  const [clientSearch, setClientSearch] = useState("");
  const [selectedClientIds, setSelectedClientIds] = useState<string[]>([]);

  // Draft Selection for submission
  const [selectedDraftIds, setSelectedDraftIds] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"Draft" | "Pending Approval" | "Approved" | "ALL">("Draft");

  // Edit Single Client Draft Modal
  const [editingDraft, setEditingDraft] = useState<BulkInvoiceClientDraft | null>(null);

  useEffect(() => {
    const unsub = pmsStore.subscribe(() => setTick((t) => t + 1));
    return unsub;
  }, []);

  const templates = pmsStore.getBulkInvoiceTemplates();
  const clients = pmsStore.getClients();

  const activeBatch = useMemo(() => {
    if (!templates.length) return null;
    return templates.find((t) => t.id === selectedBatchId) || templates[0];
  }, [templates, selectedBatchId]);

  const allClientDrafts = activeBatch?.client_drafts || [];
  const draftItems = useMemo(
    () => allClientDrafts.filter((d) => d.status === "Draft" || !d.status),
    [allClientDrafts]
  );
  const pendingApprovalItems = useMemo(
    () => allClientDrafts.filter((d) => d.status === "Pending Approval"),
    [allClientDrafts]
  );
  const approvedItems = useMemo(
    () => allClientDrafts.filter((d) => d.status === "Approved" || d.status === "Finalized"),
    [allClientDrafts]
  );

  const displayedDrafts = useMemo(() => {
    if (statusFilter === "Draft") return draftItems;
    if (statusFilter === "Pending Approval") return pendingApprovalItems;
    if (statusFilter === "Approved") return approvedItems;
    return allClientDrafts;
  }, [statusFilter, draftItems, pendingApprovalItems, approvedItems, allClientDrafts]);

  // Clients available for cloning (excluding already cloned in activeBatch if needed, or allow all)
  const filteredClients = useMemo(() => {
    return clients.filter((c) => {
      const name = (c.client_name || c.legal_name || "").toLowerCase();
      const code = (c.client_code || "").toLowerCase();
      const gstin = (c.registration?.gstin || (c as any).gstin || "").toLowerCase();
      const q = clientSearch.toLowerCase();
      return name.includes(q) || code.includes(q) || gstin.includes(q);
    });
  }, [clients, clientSearch]);

  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!templateTitle.trim()) {
      toast.error("Please enter a bulk invoice title.");
      return;
    }
    if (templateItems.length === 0 || templateItems.some((i) => !i.title || i.amount <= 0)) {
      toast.error("Please add at least one valid fee item with amount > 0.");
      return;
    }

    try {
      const newBatch = await pmsStore.createBulkInvoiceTemplate({
        title: templateTitle.trim(),
        fee_items: templateItems,
        reimbursements: templateReimbursements,
        gst_rate: 18,
        notes: templateDescription.trim(),
      });
      toast.success("Bulk invoice template batch created.");
      setSelectedBatchId(newBatch.id);
      setIsCreateModalOpen(false);
      // Reset form
      setTemplateTitle("");
      setTemplateDescription("");
      setTemplateItems([
        {
          id: "item-1",
          title: "",
          description: "",
          amount: 0,
          tax_rate: 18,
        },
      ]);
    } catch (err: any) {
      toast.error(err.message || "Failed to create bulk invoice template.");
    }
  };

  const handleOpenCloneModal = (batchId: string) => {
    setCloneBatchId(batchId);
    setSelectedClientIds([]);
    setClientSearch("");
  };

  const handleExecuteClone = async () => {
    if (!cloneBatchId) return;
    if (selectedClientIds.length === 0) {
      toast.error("Please select at least one client to clone invoice to.");
      return;
    }

    try {
      await pmsStore.cloneBulkInvoiceToClients(cloneBatchId, selectedClientIds);
      toast.success(`Successfully cloned invoice to ${selectedClientIds.length} client(s).`);
      setCloneBatchId(null);
      setSelectedClientIds([]);
    } catch (err: any) {
      toast.error(err.message || "Failed to clone invoices.");
    }
  };

  const handleToggleSelectDraft = (draftId: string) => {
    setSelectedDraftIds((prev) =>
      prev.includes(draftId) ? prev.filter((id) => id !== draftId) : [...prev, draftId]
    );
  };

  const handleSelectAllDrafts = () => {
    if (!activeBatch) return;
    const currentUnsubmitted = activeBatch.client_drafts.filter((d) => d.status === "Draft" || !d.status);
    if (selectedDraftIds.length === currentUnsubmitted.length) {
      setSelectedDraftIds([]);
    } else {
      setSelectedDraftIds(currentUnsubmitted.map((d) => d.id));
    }
  };

  const handleSubmitSelectedForApproval = async () => {
    if (!activeBatch || selectedDraftIds.length === 0) {
      toast.error("Please select client invoices to submit.");
      return;
    }

    setIsSubmitting(true);
    const count = selectedDraftIds.length;
    try {
      await pmsStore.submitBulkClientDraftsForApproval(
        activeBatch.id,
        selectedDraftIds
      );
      toast.success(`${count} client invoice(s) submitted for central approval and moved to Pending Approval.`);
      setSelectedDraftIds([]);
      // If no unsubmitted drafts remain in Drafts, auto switch tab to Pending Approval
      const remainingDrafts = (activeBatch.client_drafts || []).filter(
        (d) => (d.status === "Draft" || !d.status) && !selectedDraftIds.includes(d.id)
      );
      if (remainingDrafts.length === 0) {
        setStatusFilter("Pending Approval");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to submit drafts for approval.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Editing Client Draft methods
  const handleSaveDraftEdits = async () => {
    if (!activeBatch || !editingDraft) return;
    try {
      // Recalculate totals
      const subtotal = editingDraft.fee_items.reduce((s, i) => s + (Number(i.amount) || 0), 0);
      const taxableReimb = (editingDraft.reimbursements || [])
        .filter((r) => r.type === "taxable")
        .reduce((s, r) => s + (Number(r.amount) || 0), 0);
      const nonTaxableReimb = (editingDraft.reimbursements || [])
        .filter((r) => r.type === "non_taxable")
        .reduce((s, r) => s + (Number(r.amount) || 0), 0);

      const gst = editingDraft.fee_items.reduce((s, i) => {
        const amt = Number(i.amount) || 0;
        const rate = Number(i.tax_rate) || 0;
        return s + (amt * rate) / 100;
      }, (taxableReimb * 18) / 100);

      const finalPayable = Math.max(0, subtotal + taxableReimb + nonTaxableReimb + gst);

      await pmsStore.updateBulkInvoiceClientDraft(activeBatch.id, editingDraft.id, {
        fee_items: editingDraft.fee_items,
        reimbursements: editingDraft.reimbursements,
        service_subtotal: subtotal,
        total_gst: gst,
        grand_total: finalPayable,
      });

      toast.success(`Updated draft invoice for ${editingDraft.client_name}`);
      setEditingDraft(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to update client draft.");
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Screen Invoicing Navigation Switcher */}
      <InvoiceScreenNav />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-[#E3E2F5] text-[#272769] uppercase tracking-wider">
              Billing Hub
            </span>
            <span className="text-xs text-slate-400 font-bold">•</span>
            <span className="text-xs font-bold text-slate-500">Multi-Client Invoicing</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#111827] mt-1">
            Bulk Invoice
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5 font-medium">
            Independent batch invoicing system. Create master templates, clone across clients, customize line items, and batch-submit for approval.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link to="/invoices/single">
            <Button variant="outline" size="sm" className="rounded-xl border-slate-300 font-bold text-xs">
              Single Invoice
            </Button>
          </Link>
          <Button
            size="sm"
            onClick={() => setIsCreateModalOpen(true)}
            className="rounded-xl bg-[#272769] hover:bg-[#1E1E4F] text-white font-bold text-xs gap-1.5 shadow-xs"
          >
            <Plus className="h-4 w-4 text-amber-300" />
            <span>+ Create Bulk Invoice</span>
          </Button>
        </div>
      </div>

      {/* Main Grid: Batches on left/top, Client Drafts on right/bottom */}
      {templates.length === 0 ? (
        <Card className="rounded-[24px] border border-slate-200">
          <CardContent className="py-16 text-center space-y-3">
            <div className="h-12 w-12 rounded-2xl bg-indigo-50 border border-indigo-200 text-[#272769] flex items-center justify-center mx-auto">
              <Layers className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-black text-slate-900">No Bulk Invoice Batches Yet</p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Create your first bulk invoice batch to clone standard fee structures to multiple clients simultaneously.
              </p>
            </div>
            <Button
              size="sm"
              onClick={() => setIsCreateModalOpen(true)}
              className="rounded-xl bg-[#272769] hover:bg-[#1E1E4F] text-white text-xs font-bold gap-1.5 mt-2"
            >
              <Plus className="h-3.5 w-3.5 text-amber-300" />
              <span>Create First Bulk Invoice</span>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Batches Selector Sidebar */}
          <div className="lg:col-span-4 space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-black uppercase text-slate-600 tracking-wider">
                Invoice Batches ({templates.length})
              </span>
            </div>

            <div className="space-y-2">
              {templates.map((tpl) => {
                const isSelected = activeBatch?.id === tpl.id;
                const draftCount = (tpl.client_drafts || []).length;
                const pendingCount = (tpl.client_drafts || []).filter((d) => d.status === "Draft").length;

                return (
                  <div
                    key={tpl.id}
                    onClick={() => setSelectedBatchId(tpl.id)}
                    className={`p-4 rounded-[20px] border cursor-pointer transition-all ${
                      isSelected
                        ? "border-[#272769] bg-gradient-to-br from-[#272769]/5 via-white to-indigo-50/30 shadow-xs"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <h3 className="text-sm font-black text-slate-900">{tpl.title}</h3>
                        <p className="text-xs text-slate-500 line-clamp-1">{tpl.description || tpl.notes || "No description"}</p>
                      </div>
                      <Badge
                        variant="outline"
                        className={`text-[10px] font-bold ${
                          pendingCount > 0
                            ? "bg-amber-50 text-amber-800 border-amber-200"
                            : draftCount > 0
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                            : "bg-slate-50 text-slate-700 border-slate-200"
                        }`}
                      >
                        {pendingCount > 0
                          ? `${pendingCount} Draft${pendingCount !== 1 ? "s" : ""}`
                          : draftCount > 0
                          ? `${draftCount} Submitted`
                          : "Empty"}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between pt-3 mt-2 border-t border-slate-100 text-xs">
                      <span className="text-slate-400 font-medium">Created: {formatDate(tpl.created_at)}</span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenCloneModal(tpl.id);
                        }}
                        className="h-7 px-2 rounded-lg border-indigo-200 text-[#272769] hover:bg-indigo-50 text-[11px] font-bold gap-1"
                      >
                        <Copy className="h-3 w-3" />
                        <span>Clone to Clients</span>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Active Batch Cloned Drafts Overview */}
          <div className="lg:col-span-8 space-y-4">
            {activeBatch && (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-[22px] border border-slate-200 shadow-2xs">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-black text-slate-900">{activeBatch.title}</h2>
                      <Badge variant="outline" className="text-xs font-bold bg-slate-50">
                        {allClientDrafts.length} Client{allClientDrafts.length !== 1 ? "s" : ""}
                      </Badge>
                      {draftItems.length > 0 && (
                        <Badge className="text-[10px] font-bold bg-[#272769] text-white border-none">
                          {draftItems.length} to Submit
                        </Badge>
                      )}
                      {pendingApprovalItems.length > 0 && (
                        <Badge className="text-[10px] font-bold bg-amber-100 text-amber-800 border-amber-300">
                          {pendingApprovalItems.length} In Approval
                        </Badge>
                      )}
                      {approvedItems.length > 0 && (
                        <Badge className="text-[10px] font-bold bg-emerald-100 text-emerald-800 border-emerald-300">
                          {approvedItems.length} Invoiced
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {activeBatch.fee_items?.length || 0} Base Fee Items • Independent client customizations enabled
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleOpenCloneModal(activeBatch.id)}
                      className="rounded-xl border-slate-300 text-xs font-bold gap-1.5"
                    >
                      <Copy className="h-3.5 w-3.5 text-indigo-600" />
                      <span>Clone to More Clients</span>
                    </Button>

                    {selectedDraftIds.length > 0 && (
                      <Button
                        size="sm"
                        disabled={isSubmitting}
                        onClick={handleSubmitSelectedForApproval}
                        className="rounded-xl bg-[#272769] hover:bg-[#1E1E4F] text-white text-xs font-bold gap-1.5 shadow-xs"
                      >
                        <Send className="h-3.5 w-3.5 text-amber-300" />
                        <span>Submit Selected ({selectedDraftIds.length})</span>
                      </Button>
                    )}
                  </div>
                </div>

                {/* Filter Tabs for Batch Client Invoices */}
                <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100/90 rounded-2xl border border-slate-200">
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter("Draft");
                      setSelectedDraftIds([]);
                    }}
                    className={`flex-1 min-w-[130px] py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      statusFilter === "Draft"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <span>Drafts to Submit</span>
                    <Badge
                      variant="outline"
                      className={`text-[10px] px-1.5 py-0 border-none font-extrabold ${
                        statusFilter === "Draft" ? "bg-[#272769] text-white" : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {draftItems.length}
                    </Badge>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter("Pending Approval");
                      setSelectedDraftIds([]);
                    }}
                    className={`flex-1 min-w-[130px] py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      statusFilter === "Pending Approval"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <span>Submitted for Approval</span>
                    <Badge
                      variant="outline"
                      className={`text-[10px] px-1.5 py-0 border-none font-extrabold ${
                        statusFilter === "Pending Approval" ? "bg-amber-500 text-white" : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {pendingApprovalItems.length}
                    </Badge>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter("Approved");
                      setSelectedDraftIds([]);
                    }}
                    className={`flex-1 min-w-[130px] py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      statusFilter === "Approved"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <span>Approved &amp; Invoiced</span>
                    <Badge
                      variant="outline"
                      className={`text-[10px] px-1.5 py-0 border-none font-extrabold ${
                        statusFilter === "Approved" ? "bg-emerald-600 text-white" : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {approvedItems.length}
                    </Badge>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter("ALL");
                      setSelectedDraftIds([]);
                    }}
                    className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      statusFilter === "ALL"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <span>All ({allClientDrafts.length})</span>
                  </button>
                </div>

                {/* Drafts Content List */}
                {allClientDrafts.length === 0 ? (
                  <Card className="rounded-[22px] border border-slate-200">
                    <CardContent className="py-12 text-center space-y-3">
                      <Users2 className="h-8 w-8 mx-auto text-slate-400" />
                      <p className="text-sm font-bold text-slate-800">No Clients Cloned to this Batch Yet</p>
                      <p className="text-xs text-slate-500 max-w-sm mx-auto">
                        Click "Clone to Clients" to select clients from your database and generate independent editable draft invoices.
                      </p>
                      <Button
                        size="sm"
                        onClick={() => handleOpenCloneModal(activeBatch.id)}
                        className="rounded-xl bg-[#272769] hover:bg-[#1E1E4F] text-white text-xs font-bold gap-1.5"
                      >
                        <Copy className="h-3.5 w-3.5 text-amber-300" />
                        <span>Clone Invoice Structure</span>
                      </Button>
                    </CardContent>
                  </Card>
                ) : displayedDrafts.length === 0 ? (
                  <Card className="rounded-[22px] border border-dashed border-slate-300 bg-slate-50/50">
                    <CardContent className="py-12 text-center space-y-3">
                      {statusFilter === "Draft" ? (
                        <>
                          <div className="h-12 w-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto shadow-2xs">
                            <CheckCircle2 className="h-6 w-6" />
                          </div>
                          <div className="space-y-1">
                            <p className="text-sm font-black text-slate-900">
                              All client invoices in this batch have been submitted!
                            </p>
                            <p className="text-xs text-slate-500 max-w-sm mx-auto">
                              There are no unsubmitted drafts remaining. {pendingApprovalItems.length} invoice(s) are currently under review in the approval queue.
                            </p>
                          </div>
                          <div className="flex items-center justify-center gap-2 pt-2">
                            {pendingApprovalItems.length > 0 && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setStatusFilter("Pending Approval")}
                                className="rounded-xl border-slate-300 text-xs font-bold gap-1.5"
                              >
                                <Clock className="h-3.5 w-3.5 text-amber-600" />
                                <span>View Submitted ({pendingApprovalItems.length})</span>
                              </Button>
                            )}
                            <Link to="/invoices/approval">
                              <Button
                                size="sm"
                                className="rounded-xl bg-[#272769] hover:bg-[#1E1E4F] text-white text-xs font-bold gap-1.5"
                              >
                                <span>Open Central Approval Queue</span>
                                <ArrowRight className="h-3.5 w-3.5" />
                              </Button>
                            </Link>
                          </div>
                        </>
                      ) : (
                        <>
                          <p className="text-sm font-bold text-slate-700">
                            No invoices found in {statusFilter === "Pending Approval" ? "Approval" : statusFilter} status.
                          </p>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setStatusFilter("ALL")}
                            className="rounded-xl text-xs font-bold mt-1"
                          >
                            View All Batch Invoices ({allClientDrafts.length})
                          </Button>
                        </>
                      )}
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-3">
                    {statusFilter === "Draft" && (
                      <div className="flex items-center justify-between px-1">
                        <div className="flex items-center gap-3">
                          <Checkbox
                            checked={
                              draftItems.length > 0 &&
                              selectedDraftIds.length === draftItems.length
                            }
                            onCheckedChange={handleSelectAllDrafts}
                            id="select-all-bulk-drafts"
                          />
                          <label
                            htmlFor="select-all-bulk-drafts"
                            className="text-xs font-bold text-slate-700 cursor-pointer select-none"
                          >
                            Select All Drafts ({draftItems.length})
                          </label>
                        </div>
                        <span className="text-xs text-slate-400">
                          {pendingApprovalItems.length} already submitted for approval
                        </span>
                      </div>
                    )}

                    {displayedDrafts.map((draft) => {
                      const isSelected = selectedDraftIds.includes(draft.id);
                      const isDraft = draft.status === "Draft" || !draft.status;
                      const isPending = draft.status === "Pending Approval";
                      const isApproved = draft.status === "Approved" || draft.status === "Finalized";

                      return (
                        <Card
                          key={draft.id}
                          className={`rounded-[20px] border transition-all ${
                            isSelected
                              ? "border-[#272769] bg-indigo-50/20"
                              : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                        >
                          <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                              {isDraft ? (
                                <Checkbox
                                  checked={isSelected}
                                  onCheckedChange={() => handleToggleSelectDraft(draft.id)}
                                />
                              ) : isPending ? (
                                <div className="h-6 w-6 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-200">
                                  <Clock className="h-3.5 w-3.5" />
                                </div>
                              ) : (
                                <div className="h-6 w-6 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-200">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                </div>
                              )}

                              <div>
                                <div className="flex items-center gap-2">
                                  <h4 className="text-sm font-black text-slate-900">{draft.client_name}</h4>
                                  <Badge
                                    variant="outline"
                                    className={`text-[10px] font-bold ${
                                      isPending
                                        ? "bg-amber-50 text-amber-800 border-amber-200"
                                        : isApproved
                                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                        : "bg-slate-50 text-slate-700 border-slate-200"
                                    }`}
                                  >
                                    {isPending ? "Pending Approval" : isApproved ? "Approved" : "Draft"}
                                  </Badge>
                                </div>
                                <p className="text-xs text-slate-400 mt-0.5">
                                  {draft.fee_items?.length || 0} Items • GST: {formatCurrency(draft.total_gst)}
                                  {draft.generated_invoice_number && (
                                    <span className="font-mono text-emerald-700 font-bold ml-2">
                                      • Invoice #{draft.generated_invoice_number}
                                    </span>
                                  )}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-4 self-end sm:self-center">
                              <div className="text-right">
                                <span className="text-[10px] uppercase font-bold text-slate-400 block">Total</span>
                                <span className="text-sm font-black text-emerald-700">
                                  {formatCurrency(draft.grand_total)}
                                </span>
                              </div>

                              {isDraft && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setEditingDraft(JSON.parse(JSON.stringify(draft)))}
                                  className="h-8 rounded-xl border-slate-300 text-xs font-bold gap-1"
                                >
                                  <Edit className="h-3.5 w-3.5 text-slate-600" />
                                  <span>Edit Draft</span>
                                </Button>
                              )}

                              {isPending && (
                                <Link to="/invoices/approval">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-8 rounded-xl border-amber-300 bg-amber-50/50 hover:bg-amber-100 text-amber-900 text-xs font-bold gap-1"
                                  >
                                    <Clock className="h-3.5 w-3.5 text-amber-600" />
                                    <span>In Approval</span>
                                    <ArrowRight className="h-3 w-3 text-amber-600" />
                                  </Button>
                                </Link>
                              )}

                              {isApproved && (
                                <Link to={draft.generated_invoice_id ? `/invoices/${draft.generated_invoice_id}` : "/invoices"}>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-8 rounded-xl border-emerald-300 bg-emerald-50/50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold gap-1"
                                  >
                                    <FileText className="h-3.5 w-3.5 text-emerald-600" />
                                    <span>View Invoice</span>
                                    <ArrowRight className="h-3 w-3 text-emerald-600" />
                                  </Button>
                                </Link>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* MODAL 1: CREATE BULK INVOICE TEMPLATE */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-[24px] border border-slate-200 p-6 space-y-4">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-slate-900">Create Bulk Invoice Template</DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Configure line items and tax treatment. You can subsequently clone this template to multiple clients.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateTemplate} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Invoice Title *</label>
              <Input
                placeholder="e.g. Q4 Statutory Filing & Financial Review"
                value={templateTitle}
                onChange={(e) => setTemplateTitle(e.target.value)}
                required
                className="h-9 rounded-xl border-slate-200 text-xs font-medium"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Description (Optional)</label>
              <Textarea
                placeholder="Internal memo or default invoice note..."
                value={templateDescription}
                onChange={(e) => setTemplateDescription(e.target.value)}
                rows={2}
                className="rounded-xl border-slate-200 text-xs"
              />
            </div>

            {/* Fee Items List */}
            <div className="space-y-2 border-t border-slate-100 pt-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase text-slate-700 tracking-wider">Fee Line Items</span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setTemplateItems([
                      ...templateItems,
                      {
                        id: `item-${Date.now()}`,
                        title: "",
                        description: "",
                        amount: 5000,
                        tax_rate: 18,
                      },
                    ])
                  }
                  className="h-7 text-xs font-bold rounded-lg border-slate-300 gap-1"
                >
                  <Plus className="h-3 w-3" />
                  <span>Add Line Item</span>
                </Button>
              </div>

              {templateItems.map((item, idx) => (
                <div key={item.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
                  <div className="flex items-center gap-2">
                    <Input
                      placeholder="Fee title (e.g. Annual Filing)"
                      value={item.title}
                      onChange={(e) => {
                        const copy = [...templateItems];
                        copy[idx].title = e.target.value;
                        setTemplateItems(copy);
                      }}
                      className="h-8 rounded-lg text-xs font-bold bg-white"
                      required
                    />
                    <Input
                      type="number"
                      placeholder="Amount"
                      min={0}
                      value={item.amount}
                      onChange={(e) => {
                        const copy = [...templateItems];
                        copy[idx].amount = Number(e.target.value) || 0;
                        setTemplateItems(copy);
                      }}
                      className="h-8 w-28 rounded-lg text-xs font-bold bg-white"
                      required
                    />
                    <select
                      value={item.tax_rate}
                      onChange={(e) => {
                        const copy = [...templateItems];
                        copy[idx].tax_rate = Number(e.target.value);
                        setTemplateItems(copy);
                      }}
                      className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-bold"
                    >
                      <option value={0}>0% GST</option>
                      <option value={5}>5% GST</option>
                      <option value={12}>12% GST</option>
                      <option value={18}>18% GST</option>
                      <option value={28}>28% GST</option>
                    </select>
                    {templateItems.length > 1 && (
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => setTemplateItems(templateItems.filter((_, i) => i !== idx))}
                        className="h-8 w-8 text-rose-600 hover:bg-rose-50 rounded-lg"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                  <Input
                    placeholder="Line item description..."
                    value={item.description}
                    onChange={(e) => {
                      const copy = [...templateItems];
                      copy[idx].description = e.target.value;
                      setTemplateItems(copy);
                    }}
                    className="h-7 rounded-lg text-xs bg-white text-slate-600"
                  />
                </div>
              ))}
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateModalOpen(false)}
                className="rounded-xl text-xs font-bold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="rounded-xl bg-[#272769] hover:bg-[#1E1E4F] text-white text-xs font-bold"
              >
                Create Batch Template
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL 2: CLONE TO CLIENTS */}
      <Dialog open={Boolean(cloneBatchId)} onOpenChange={(open) => !open && setCloneBatchId(null)}>
        <DialogContent className="max-w-xl max-h-[85vh] flex flex-col rounded-[24px] border border-slate-200 p-6 space-y-4">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-slate-900">Clone to Clients</DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Select clients to generate independent draft invoices based on this template.
            </DialogDescription>
          </DialogHeader>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              type="search"
              placeholder="Search clients by name, code or GSTIN..."
              value={clientSearch}
              onChange={(e) => setClientSearch(e.target.value)}
              className="pl-9 h-9 rounded-xl border-slate-200 text-xs"
            />
          </div>

          <div className="flex-1 overflow-y-auto max-h-72 border border-slate-200 rounded-xl divide-y divide-slate-100">
            {filteredClients.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">No clients match your search.</div>
            ) : (
              filteredClients.map((client) => {
                const isSelected = selectedClientIds.includes(client.id);
                return (
                  <div
                    key={client.id}
                    onClick={() => {
                      setSelectedClientIds((prev) =>
                        prev.includes(client.id) ? prev.filter((id) => id !== client.id) : [...prev, client.id]
                      );
                    }}
                    className={`p-3 flex items-center justify-between cursor-pointer transition-colors ${
                      isSelected ? "bg-indigo-50/40" : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Checkbox checked={isSelected} onCheckedChange={() => {}} />
                      <div>
                        <h5 className="text-xs font-black text-slate-900">
                          {client.client_name || client.legal_name}
                        </h5>
                        <p className="text-[11px] text-slate-400">
                          {client.client_code} • GSTIN: {client.registration?.gstin || (client as any).gstin || "Unregistered"}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <span className="text-xs font-bold text-slate-600">
              {selectedClientIds.length} client(s) selected
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCloneBatchId(null)}
                className="rounded-xl text-xs font-bold"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleExecuteClone}
                disabled={selectedClientIds.length === 0}
                className="rounded-xl bg-[#272769] hover:bg-[#1E1E4F] text-white text-xs font-bold gap-1"
              >
                <Copy className="h-3.5 w-3.5 text-amber-300" />
                <span>Clone Invoices</span>
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* MODAL 3: EDIT INDEPENDENT CLIENT DRAFT */}
      {editingDraft && (
        <Dialog open={Boolean(editingDraft)} onOpenChange={(open) => !open && setEditingDraft(null)}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-[24px] border border-slate-200 p-6 space-y-4">
            <DialogHeader>
              <div className="flex items-center justify-between">
                <DialogTitle className="text-lg font-black text-slate-900">
                  Edit Invoice for {editingDraft.client_name}
                </DialogTitle>
                <Badge variant="outline" className="text-xs font-bold">
                  Independent Draft
                </Badge>
              </div>
              <DialogDescription className="text-xs text-slate-500">
                Changes made here only affect this client and will not alter other drafts or the master batch template.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase text-slate-700 tracking-wider">Fee Line Items</span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setEditingDraft({
                      ...editingDraft,
                      fee_items: [
                        ...editingDraft.fee_items,
                        {
                          id: `fee-${Date.now()}`,
                          title: "",
                          description: "",
                          amount: 0,
                          tax_rate: 18,
                        },
                      ],
                    });
                  }}
                  className="h-7 text-xs font-bold rounded-lg border-slate-300 gap-1"
                >
                  <Plus className="h-3 w-3" />
                  <span>Add Line Item</span>
                </Button>
              </div>

              {editingDraft.fee_items.map((item, idx) => (
                <div key={item.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
                  <div className="flex items-center gap-2">
                    <Input
                      placeholder="Title"
                      value={item.title}
                      onChange={(e) => {
                        const copy = [...editingDraft.fee_items];
                        copy[idx].title = e.target.value;
                        setEditingDraft({ ...editingDraft, fee_items: copy });
                      }}
                      className="h-8 rounded-lg text-xs font-bold bg-white"
                    />
                    <Input
                      type="number"
                      placeholder="Amount"
                      min={0}
                      value={item.amount}
                      onChange={(e) => {
                        const copy = [...editingDraft.fee_items];
                        copy[idx].amount = Number(e.target.value) || 0;
                        setEditingDraft({ ...editingDraft, fee_items: copy });
                      }}
                      className="h-8 w-28 rounded-lg text-xs font-bold bg-white"
                    />
                    <select
                      value={item.tax_rate}
                      onChange={(e) => {
                        const copy = [...editingDraft.fee_items];
                        copy[idx].tax_rate = Number(e.target.value);
                        setEditingDraft({ ...editingDraft, fee_items: copy });
                      }}
                      className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-bold"
                    >
                      <option value={0}>0%</option>
                      <option value={5}>5%</option>
                      <option value={12}>12%</option>
                      <option value={18}>18%</option>
                      <option value={28}>28%</option>
                    </select>
                    {editingDraft.fee_items.length > 1 && (
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setEditingDraft({
                            ...editingDraft,
                            fee_items: editingDraft.fee_items.filter((_, i) => i !== idx),
                          });
                        }}
                        className="h-8 w-8 text-rose-600 hover:bg-rose-50 rounded-lg"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                  <Input
                    placeholder="Description..."
                    value={item.description}
                    onChange={(e) => {
                      const copy = [...editingDraft.fee_items];
                      copy[idx].description = e.target.value;
                      setEditingDraft({ ...editingDraft, fee_items: copy });
                    }}
                    className="h-7 rounded-lg text-xs bg-white text-slate-600"
                  />
                </div>
              ))}
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingDraft(null)}
                className="rounded-xl text-xs font-bold"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleSaveDraftEdits}
                className="rounded-xl bg-[#272769] hover:bg-[#1E1E4F] text-white text-xs font-bold"
              >
                Save Draft Changes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
