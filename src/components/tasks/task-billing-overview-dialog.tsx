import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Receipt,
  Plus,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Save,
  FileText,
  DollarSign,
  Layers,
  ArrowRight,
  Info,
  ShieldAlert,
  Percent,
  Sparkles,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { pmsStore } from "@/lib/data/store";
import {
  Task,
  TaskBillingPayload,
  TaskBillingFeeItem,
  TaskBillingReimbursement,
} from "@/types";
import { ensureUuid } from "@/lib/supabase/db";
import { formatCurrency } from "@/lib/utils";
import { toast } from "sonner";

interface TaskBillingOverviewDialogProps {
  task: Task;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: () => void;
  readOnly?: boolean;
}

export function TaskBillingOverviewDialog({
  task,
  open,
  onOpenChange,
  onSaved,
  readOnly = false,
}: TaskBillingOverviewDialogProps) {
  const [, setTick] = useState(0);

  // Load existing billing payload or initialize
  const existingPayload = useMemo(() => {
    return pmsStore.getTaskBillingPayload(task.id) || task.billing_payload;
  }, [task.id, task.billing_payload]);

  // Client info
  const client = useMemo(() => {
    return task.client_id ? pmsStore.getClientById(task.client_id) : undefined;
  }, [task.client_id]);

  // Form State
  const [isBillable, setIsBillable] = useState<boolean>(true);
  const [feeItems, setFeeItems] = useState<TaskBillingFeeItem[]>([]);
  const [gstRate, setGstRate] = useState<number>(18);

  // Temporary row state for adding new fee item
  const [newFeeTitle, setNewFeeTitle] = useState("");
  const [newFeeDesc, setNewFeeDesc] = useState("");
  const [newFeeAmount, setNewFeeAmount] = useState<number | "">("");
  const [newFeeTaxRate, setNewFeeTaxRate] = useState<number>(18);

  // Initialize form state when opening or when task changes
  useEffect(() => {
    if (open) {
      if (existingPayload) {
        setIsBillable(existingPayload.is_billable ?? true);
        setFeeItems(existingPayload.fee_items || []);
        setGstRate(existingPayload.gst_rate || 18);
      } else {
        setIsBillable(task.is_billable ?? true);
        if (task.billing_amount && task.billing_amount > 0) {
          setFeeItems([
            {
              id: ensureUuid(),
              title: task.title || "Professional Services",
              description: task.billing_description || "",
              amount: task.billing_amount,
              tax_rate: 18,
            },
          ]);
        } else {
          setFeeItems([]);
        }
        setGstRate(18);
      }
    }
  }, [open, task, existingPayload]);

  // Calculations
  const serviceSubtotal = useMemo(() => {
    if (!isBillable) return 0;
    return feeItems.reduce((sum, f) => sum + (Number(f.amount) || 0), 0);
  }, [isBillable, feeItems]);

  const taxableAmount = serviceSubtotal;

  const isInterstate = useMemo(() => {
    return Boolean(
      client?.addresses?.[0]?.state &&
      client.addresses[0].state.toLowerCase() !== "tamil nadu"
    );
  }, [client]);

  const totalGst = useMemo(() => {
    if (!isBillable) return 0;
    return (taxableAmount * gstRate) / 100;
  }, [isBillable, taxableAmount, gstRate]);

  const cgstAmount = isInterstate ? 0 : totalGst / 2;
  const sgstAmount = isInterstate ? 0 : totalGst / 2;
  const igstAmount = isInterstate ? totalGst : 0;

  const finalPayableAmount = useMemo(() => {
    if (!isBillable) return 0;
    return taxableAmount + totalGst;
  }, [isBillable, taxableAmount, totalGst]);

  // Fee items handlers
  const handleAddFeeItem = () => {
    if (!newFeeTitle.trim()) {
      toast.error("Please enter a fee title.");
      return;
    }
    const amt = Number(newFeeAmount);
    if (!amt || amt <= 0) {
      toast.error("Please enter a valid fee amount.");
      return;
    }

    setFeeItems((prev) => [
      ...prev,
      {
        id: ensureUuid(),
        title: newFeeTitle.trim(),
        description: newFeeDesc.trim() || undefined,
        amount: amt,
        tax_rate: newFeeTaxRate,
      },
    ]);

    setNewFeeTitle("");
    setNewFeeDesc("");
    setNewFeeAmount("");
    toast.success("Fee item added.");
  };

  const handleRemoveFeeItem = (id: string) => {
    setFeeItems((prev) => prev.filter((item) => item.id !== id));
  };

  // Save Handlers: Draft vs Finalized Billing
  const handleSave = async (status: "draft" | "saved_billing") => {
    if (isBillable && feeItems.length === 0) {
      toast.error("Please add at least one fee item for billable deliverable.");
      return;
    }

    const payload: TaskBillingPayload = {
      id: existingPayload?.id || ensureUuid(),
      task_id: task.id,
      task_title: task.title,
      task_code: task.task_code,
      client_id: task.client_id || "",
      client_name: client?.client_name || task.client_name,
      category_name: task.category_name,
      is_billable: isBillable,
      fee_items: feeItems,
      advance_adjustment: 0,
      reimbursements: [],
      service_subtotal: serviceSubtotal,
      taxable_reimbursement_subtotal: 0,
      non_taxable_reimbursement_subtotal: 0,
      taxable_amount: taxableAmount,
      gst_rate: gstRate,
      cgst_amount: cgstAmount,
      sgst_amount: sgstAmount,
      igst_amount: igstAmount,
      total_gst: totalGst,
      final_payable_amount: finalPayableAmount,
      status,
      created_at: existingPayload?.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    try {
      await pmsStore.saveTaskBillingPayload(payload);
      toast.success(
        status === "draft"
          ? "Billing details saved as draft."
          : "Billing details marked ready for invoice processing upon task completion!"
      );
      onSaved?.();
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to save billing overview.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto rounded-[28px] border-[1.5px] border-slate-300 p-6 sm:p-7">
        <DialogHeader className="space-y-2 border-b border-slate-200 pb-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-10 w-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center border border-amber-200">
                <Receipt className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                  <span>Task Billing Overview</span>
                  <Badge
                    variant="outline"
                    className="border-slate-300 bg-slate-100 text-slate-700 text-[11px] font-mono font-bold"
                  >
                    {task.task_code}
                  </Badge>
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500 mt-0.5">
                  Task: <strong className="text-slate-800">{task.title}</strong> • Client:{" "}
                  <strong className="text-slate-800">{client?.client_name || task.client_name || "Unassigned"}</strong>
                </DialogDescription>
              </div>
            </div>

            {existingPayload?.status && (
              <Badge
                className={`text-xs font-bold px-3 py-1 rounded-xl capitalize ${
                  existingPayload.status === "saved_billing"
                    ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                    : existingPayload.status === "invoiced"
                    ? "bg-indigo-100 text-indigo-800 border-indigo-300"
                    : "bg-amber-100 text-amber-800 border-amber-300"
                }`}
              >
                {existingPayload.status === "saved_billing" ? "Ready for Invoice" : existingPayload.status}
              </Badge>
            )}
          </div>
        </DialogHeader>

        <div className="space-y-6 pt-2">
          {/* Linked Recurring Schedule Banner */}
          {existingPayload?.recurring_schedule_code && (
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 flex items-center justify-between gap-3 text-indigo-950">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <RefreshCw className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-black uppercase tracking-wider text-indigo-900">
                    Synchronized with Recurring Schedule
                  </div>
                  <div className="text-xs text-indigo-700 font-medium">
                    Linked to schedule{" "}
                    <span className="font-mono font-bold text-indigo-900">
                      {existingPayload.recurring_schedule_code}
                    </span>{" "}
                    ({existingPayload.recurring_frequency || "Monthly"} Cycle). Billing amounts are automatically maintained.
                  </div>
                </div>
              </div>
              <Badge className="bg-indigo-600 text-white font-mono text-[10px] font-bold border-none shrink-0">
                Workflow Linked
              </Badge>
            </div>
          )}

          {/* A. BILLING TYPE */}
          <div className="rounded-2xl border-[1.5px] border-slate-200 bg-slate-50/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
                A. Deliverable Billing Type
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Determine if this task is billable to the client or non-billable operational work.
              </p>
            </div>

            <div className="flex items-center gap-1.5 p-1 bg-white rounded-xl border border-slate-300 self-start sm:self-auto shadow-xs">
              <button
                type="button"
                disabled={readOnly}
                onClick={() => setIsBillable(true)}
                className={`px-3 py-1.5 text-xs font-extrabold rounded-lg transition-all ${
                  isBillable ? "bg-amber-600 text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Billable Task
              </button>
              <button
                type="button"
                disabled={readOnly}
                onClick={() => setIsBillable(false)}
                className={`px-3 py-1.5 text-xs font-extrabold rounded-lg transition-all ${
                  !isBillable ? "bg-slate-800 text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Non-billable
              </button>
            </div>
          </div>

          {isBillable ? (
            <>
              {/* B. FEE ITEMS */}
              <div className="rounded-2xl border-[1.5px] border-slate-200 p-4 space-y-3.5 bg-white">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <span>B. Service Fee Line Items</span>
                      <span className="text-rose-600">*</span>
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Itemized breakdown of services performed for this deliverable.
                    </p>
                  </div>
                  <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-900 font-mono font-bold text-xs">
                    Subtotal: ₹{serviceSubtotal.toLocaleString("en-IN")}
                  </Badge>
                </div>

                {/* Table of fee items */}
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100/80 text-slate-700 font-bold border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3">Fee Title</th>
                        <th className="py-2.5 px-3">Description</th>
                        <th className="py-2.5 px-3 text-right">Amount (₹)</th>
                        <th className="py-2.5 px-3 text-center">GST %</th>
                        {!readOnly && <th className="py-2.5 px-2 text-center w-12">Action</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {feeItems.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-6 text-center text-slate-400 italic">
                            No fee items added yet. Enter fee details below to add.
                          </td>
                        </tr>
                      ) : (
                        feeItems.map((fee) => (
                          <tr key={fee.id} className="hover:bg-slate-50/50">
                            <td className="py-2.5 px-3 font-bold text-slate-900">{fee.title}</td>
                            <td className="py-2.5 px-3 text-slate-500">{fee.description || "—"}</td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                              ₹{fee.amount.toLocaleString("en-IN")}
                            </td>
                            <td className="py-2.5 px-3 text-center font-mono text-slate-700">
                              {fee.tax_rate}%
                            </td>
                            {!readOnly && (
                              <td className="py-2.5 px-2 text-center">
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => handleRemoveFeeItem(fee.id)}
                                  className="h-7 w-7 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </td>
                            )}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Add fee item form */}
                {!readOnly && (
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2 border-t border-slate-100 items-end">
                    <div className="sm:col-span-4 space-y-1">
                      <label className="text-[11px] font-bold text-slate-700">Fee Title</label>
                      <Input
                        placeholder="e.g. GSC Decision / Audit Review"
                        value={newFeeTitle}
                        onChange={(e) => setNewFeeTitle(e.target.value)}
                        className="h-8 rounded-lg text-xs"
                      />
                    </div>
                    <div className="sm:col-span-4 space-y-1">
                      <label className="text-[11px] font-bold text-slate-700">Description (Optional)</label>
                      <Input
                        placeholder="e.g. Annual filing & compliance"
                        value={newFeeDesc}
                        onChange={(e) => setNewFeeDesc(e.target.value)}
                        className="h-8 rounded-lg text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-[11px] font-bold text-slate-700">Amount (₹)</label>
                      <Input
                        type="number"
                        placeholder="5000"
                        value={newFeeAmount}
                        onChange={(e) => setNewFeeAmount(e.target.value === "" ? "" : Number(e.target.value))}
                        className="h-8 rounded-lg text-xs font-mono font-bold"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <Button
                        type="button"
                        onClick={handleAddFeeItem}
                        size="sm"
                        className="w-full h-8 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold gap-1"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add Item</span>
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              {/* C. BILLING SUMMARY */}
              <div className="rounded-2xl border-[1.5px] border-[#272769]/30 bg-gradient-to-br from-[#272769]/5 via-white to-indigo-50/30 p-5 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <h4 className="text-xs font-extrabold text-[#272769] uppercase tracking-wider flex items-center gap-2">
                    <Sparkles className="h-4 w-4" />
                    <span>C. Billing Summary</span>
                  </h4>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500 font-medium">Configured GST:</span>
                    <select
                      disabled={readOnly}
                      value={gstRate}
                      onChange={(e) => setGstRate(Number(e.target.value))}
                      className="h-7 rounded-lg border border-slate-300 bg-white px-2 text-xs font-bold font-mono"
                    >
                      <option value="18">18% (Standard Services)</option>
                      <option value="12">12%</option>
                      <option value="5">5%</option>
                      <option value="0">0% (Nil / Exempt)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                    <span className="text-[11px] text-slate-500 font-semibold block">Service Subtotal</span>
                    <span className="text-base font-extrabold text-slate-900 font-mono mt-0.5 block">
                      ₹{serviceSubtotal.toLocaleString("en-IN")}
                    </span>
                  </div>

                  <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                    <span className="text-[11px] text-slate-500 font-semibold block">Taxable Base</span>
                    <span className="text-base font-extrabold text-indigo-700 font-mono mt-0.5 block">
                      ₹{taxableAmount.toLocaleString("en-IN")}
                    </span>
                  </div>

                  <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                    <span className="text-[11px] text-slate-500 font-semibold block">
                      GST ({gstRate}%)
                      {isInterstate ? " (IGST)" : " (CGST+SGST)"}
                    </span>
                    <span className="text-base font-extrabold text-slate-900 font-mono mt-0.5 block">
                      +₹{totalGst.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 rounded-xl bg-[#272769] text-white">
                  <div>
                    <span className="text-xs uppercase tracking-wider text-indigo-200 font-bold block">
                      Total Payable Amount
                    </span>
                    <span className="text-[11px] text-indigo-300">
                      Service Subtotal + GST
                    </span>
                  </div>
                  <div className="text-xl sm:text-2xl font-black font-mono">
                    ₹{finalPayableAmount.toLocaleString("en-IN")}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="p-8 text-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/50 space-y-2">
              <Info className="h-8 w-8 text-slate-400 mx-auto" />
              <h4 className="text-sm font-bold text-slate-800">Non-Billable Deliverable</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                This task is marked non-billable and will not generate any invoices or enter the Single/Bulk invoice billing pipeline.
              </p>
            </div>
          )}
        </div>

        {/* F. ACTIONS */}
        <DialogFooter className="pt-4 border-t border-slate-200 gap-2 sm:justify-between items-center">
          <p className="text-[11px] text-slate-500 hidden sm:block">
            * Task completion will make saved billing payloads available in <strong>Single Invoice</strong>.
          </p>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="h-9 rounded-xl text-xs font-semibold"
            >
              Close
            </Button>

            {!readOnly && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleSave("draft")}
                  className="h-9 rounded-xl text-xs font-bold border-slate-300 text-slate-700 hover:bg-slate-50"
                >
                  <Save className="h-3.5 w-3.5 mr-1 text-slate-500" />
                  <span>Save Draft</span>
                </Button>

                <Button
                  type="button"
                  onClick={() => handleSave("saved_billing")}
                  className="h-9 rounded-xl bg-[#272769] hover:bg-[#1e1e54] text-white text-xs font-bold shadow-md shadow-indigo-950/10"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                  <span>Save Billing</span>
                </Button>
              </>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
