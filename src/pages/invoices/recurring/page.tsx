import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Clock,
  Plus,
  RefreshCw,
  Play,
  Pause,
  Trash2,
  Calendar,
  Building2,
  CheckCircle2,
  AlertCircle,
  FileText,
  DollarSign,
  GitBranch,
  Layers,
  Search,
  ChevronDown,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { formatCurrency, formatDate } from "@/lib/utils";
import { RecurringFrequency, RecurringInvoice } from "@/types";
import { InvoiceScreenNav } from "@/components/invoices/invoice-screen-nav";
import { toast } from "sonner";

export default function RecurringInvoicePage() {
  const [, setTick] = useState(0);

  // Recurring Schedule Creation Modal
  const [isRecurringModalOpen, setIsRecurringModalOpen] = useState(false);
  const [recClientId, setRecClientId] = useState("");
  const [clientSearch, setClientSearch] = useState("");
  const [isClientDropdownOpen, setIsClientDropdownOpen] = useState(false);
  const [recWorkflowId, setRecWorkflowId] = useState("");
  const [recTitle, setRecTitle] = useState("");
  const [recFrequency, setRecFrequency] = useState<RecurringFrequency>("Monthly");
  const [recBaseAmount, setRecBaseAmount] = useState<number | "">("");
  const [recGstRate, setRecGstRate] = useState(18);
  const [recStartDate, setRecStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [recEndDate, setRecEndDate] = useState("");
  const [recNotes, setRecNotes] = useState("");

  useEffect(() => {
    const unsub = pmsStore.subscribe(() => setTick((t) => t + 1));
    return unsub;
  }, []);

  const clients = pmsStore.getClients();
  const workflows = pmsStore.getWorkflows();
  const allTasks = pmsStore.getTasks();
  const allEngagements = pmsStore.getAllEngagements();
  const recurringInvoices = pmsStore.getRecurringInvoices();

  const selectedWorkflow = workflows.find((w) => w.id === recWorkflowId);
  const workflowClients = React.useMemo(() => {
    if (!selectedWorkflow) return clients;
    const allowedIds = new Set<string>();
    (selectedWorkflow.milestones || []).forEach((m) => {
      (m.allocated_client_ids || []).forEach((cid) => allowedIds.add(cid));
    });
    allTasks.forEach((t) => {
      if (t.workflow_id === selectedWorkflow.id && t.client_id) {
        allowedIds.add(t.client_id);
      }
    });
    if (selectedWorkflow.service_id) {
      allEngagements.forEach((e) => {
        if (e.service_id === selectedWorkflow.service_id && e.client_id) {
          allowedIds.add(e.client_id);
        }
      });
    }
    return clients.filter((c) => allowedIds.has(c.id));
  }, [clients, selectedWorkflow, allTasks, allEngagements]);

  useEffect(() => {
    if (workflowClients.length > 0) {
      if (!recClientId || !workflowClients.some((c) => c.id === recClientId)) {
        setRecClientId(workflowClients[0].id);
      }
    } else if (recClientId) {
      setRecClientId("");
    }
  }, [workflowClients, recClientId]);

  useEffect(() => {
    if (!recWorkflowId && workflows.length > 0) {
      setRecWorkflowId(workflows[0].id);
      if (!recTitle) {
        setRecTitle(`${workflows[0].workflow_name} Retainer`);
      }
    }
  }, [workflows, recWorkflowId]);

  const activeRetainers = recurringInvoices.filter((r) => r.status === "Active");
  const activeRetainersMonthlyValue = activeRetainers.reduce((sum, r) => {
    const mult =
      r.frequency === "Weekly"
        ? 4
        : r.frequency === "Quarterly"
        ? 1 / 3
        : r.frequency === "Half-Yearly"
        ? 1 / 6
        : r.frequency === "Yearly"
        ? 1 / 12
        : 1;
    return sum + r.total_amount * mult;
  }, 0);

  const handleCreateRecurring = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recClientId) {
      toast.error("Please select a client.");
      return;
    }
    if (!recWorkflowId) {
      toast.error("Every recurring invoice schedule must be linked to a Workflow concept. Please select a Workflow.");
      return;
    }
    if (!recTitle || !recBaseAmount) {
      toast.error("Please fill in retainer title and base amount.");
      return;
    }

    try {
      await pmsStore.createRecurringInvoice({
        client_id: recClientId,
        workflow_id: recWorkflowId,
        title: recTitle,
        frequency: recFrequency,
        base_amount: Number(recBaseAmount),
        gst_rate: Number(recGstRate),
        start_date: recStartDate,
        end_date: recEndDate || undefined,
        notes: recNotes,
      });

      setIsRecurringModalOpen(false);
      setRecTitle("");
      setRecBaseAmount("");
      setRecNotes("");
      toast.success("Recurring retainer schedule created and synchronized with Workflow Task Billing!");
    } catch (err: any) {
      toast.error(err.message || "Failed to create retainer schedule.");
    }
  };

  const handleRunScheduler = async () => {
    try {
      const generated = await pmsStore.triggerRecurringScheduler();
      if (generated && generated.length > 0) {
        toast.success(`Generated ${generated.length} recurring invoices ready for Maker-Checker approval.`);
      } else {
        toast.info("Scheduler checked: No pending or unbilled retainer cycles due today.");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to process recurring scheduler.");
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
            <span className="text-xs font-bold text-slate-500">Scheduled Billing Cycles</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#111827] mt-1">
            Recurring Invoice
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5 font-medium">
            Automated recurring retainer billing cycles seamlessly synchronized with Client Workflows and Task Billing Overviews.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            onClick={handleRunScheduler}
            variant="outline"
            size="sm"
            className="rounded-xl border-slate-300 font-bold text-xs gap-1.5 shadow-xs"
          >
            <RefreshCw className="h-3.5 w-3.5 text-slate-600" />
            <span>Run Scheduler Check</span>
          </Button>

          <Button
            size="sm"
            onClick={() => setIsRecurringModalOpen(true)}
            className="rounded-xl bg-[#272769] hover:bg-[#1E1E4F] text-white font-bold text-xs gap-1.5 shadow-xs"
          >
            <Plus className="h-4 w-4 text-amber-300" />
            <span>New Retainer Schedule</span>
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="rounded-[20px] border border-slate-200 shadow-2xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-500">Active Retainers</span>
              <div className="text-2xl font-black text-slate-900 mt-1">{activeRetainers.length}</div>
            </div>
            <div className="h-10 w-10 rounded-xl bg-indigo-50 border border-indigo-200 text-[#272769] flex items-center justify-center">
              <Clock className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[20px] border border-slate-200 shadow-2xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-500">Monthly Run Rate</span>
              <div className="text-2xl font-black text-emerald-700 mt-1">
                {formatCurrency(activeRetainersMonthlyValue)}
              </div>
            </div>
            <div className="h-10 w-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center">
              <DollarSign className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[20px] border border-slate-200 shadow-2xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-500">Total Schedules</span>
              <div className="text-2xl font-black text-slate-900 mt-1">{recurringInvoices.length}</div>
            </div>
            <div className="h-10 w-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center">
              <Calendar className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Retainer Table */}
      <div className="rounded-[24px] border border-slate-200 bg-white overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold text-[10px] uppercase">
              <tr>
                <th className="py-3 px-4">Schedule Code</th>
                <th className="py-3 px-4">Client</th>
                <th className="py-3 px-4">Linked Workflow &amp; Deliverable</th>
                <th className="py-3 px-4">Retainer Title</th>
                <th className="py-3 px-4 text-center">Frequency</th>
                <th className="py-3 px-4 text-right">Base Amount (₹)</th>
                <th className="py-3 px-4 text-right">Total with GST (₹)</th>
                <th className="py-3 px-4">Next Billing Date</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recurringInvoices.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400">
                    No recurring retainer schedules set up yet. Click "New Retainer Schedule" above.
                  </td>
                </tr>
              ) : (
                recurringInvoices.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">{rec.schedule_code}</td>
                    <td className="py-3 px-4 font-bold text-slate-800">{rec.client_name}</td>
                    <td className="py-3 px-4">
                      <div className="flex flex-col gap-0.5">
                        <div className="flex items-center gap-1.5 font-bold text-slate-900">
                          <GitBranch className="h-3 w-3 text-indigo-600 shrink-0" />
                          <span>{rec.workflow_name || "Workflow Deliverable"}</span>
                        </div>
                        {rec.task_code && (
                          <span className="text-[10px] font-mono text-slate-500">
                            Task: {rec.task_code}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-medium">{rec.title}</td>
                    <td className="py-3 px-4 text-center">
                      <Badge variant="outline" className="text-[10px] font-bold">
                        {rec.frequency}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-700">
                      ₹{rec.base_amount.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-extrabold text-emerald-800">
                      ₹{rec.total_amount.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                      {formatDate(rec.next_billing_date)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <Badge
                        variant={rec.status === "Active" ? "success" : "secondary"}
                        className="text-[10px] font-bold"
                      >
                        {rec.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            pmsStore.updateRecurringInvoice(rec.id, {
                              status: rec.status === "Active" ? "Paused" : "Active",
                            })
                          }
                          className="h-7 px-2 text-[10px] font-bold text-slate-700 hover:bg-slate-100 rounded-lg"
                          title={rec.status === "Active" ? "Pause Schedule" : "Resume Schedule"}
                        >
                          {rec.status === "Active" ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => pmsStore.deleteRecurringInvoice(rec.id)}
                          className="h-7 px-2 text-[10px] font-bold text-rose-600 hover:bg-rose-50 rounded-lg"
                          title="Delete Schedule"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Creation Modal */}
      <Dialog
        open={isRecurringModalOpen}
        onOpenChange={(open) => {
          setIsRecurringModalOpen(open);
          if (!open) {
            setIsClientDropdownOpen(false);
            setClientSearch("");
          }
        }}
      >
        <DialogContent className="max-w-lg rounded-[24px] border border-slate-200 p-6 space-y-4">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-slate-900">New Retainer Schedule</DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Create an automated periodic retainer invoice cycle exclusively linked to a Client Workflow.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateRecurring} className="space-y-3.5">
            <div className="space-y-1 relative">
              <label className="text-xs font-bold text-slate-700">Client *</label>
              <button
                type="button"
                onClick={() => setIsClientDropdownOpen((prev) => !prev)}
                className="w-full h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800 flex items-center justify-between gap-2 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              >
                <span className="truncate">
                  {(() => {
                    const selected = workflowClients.find((c) => c.id === recClientId);
                    return selected
                      ? `${selected.client_name || selected.legal_name}${selected.client_code ? ` (${selected.client_code})` : ""}`
                      : workflowClients.length === 0
                        ? "No clients linked to this workflow"
                        : "Select a client...";
                  })()}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              </button>

              {isClientDropdownOpen && (
                <div className="absolute z-50 left-0 right-0 mt-1 rounded-xl border border-slate-200 bg-white shadow-lg p-2 space-y-1.5">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <Input
                      type="text"
                      value={clientSearch}
                      onChange={(e) => setClientSearch(e.target.value)}
                      placeholder="Search client name or code..."
                      autoFocus
                      className="pl-8 h-8 rounded-lg border-slate-200 text-xs"
                    />
                  </div>
                  {clientSearch.trim().length > 0 && (
                  <div className="max-h-48 overflow-y-auto space-y-0.5">
                    {workflowClients
                      .filter((c) => {
                        const q = clientSearch.trim().toLowerCase();
                        if (!q) return true;
                        return (
                          (c.client_name || "").toLowerCase().includes(q) ||
                          (c.legal_name || "").toLowerCase().includes(q) ||
                          (c.client_code || "").toLowerCase().includes(q)
                        );
                      })
                      .map((c) => {
                        const isSelected = c.id === recClientId;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              setRecClientId(c.id);
                              setIsClientDropdownOpen(false);
                              setClientSearch("");
                            }}
                            className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors ${
                              isSelected
                                ? "bg-slate-900 text-white font-bold"
                                : "hover:bg-slate-100 text-slate-800 font-medium"
                            }`}
                          >
                            <span className="truncate">
                              {c.client_name || c.legal_name}
                              {c.client_code ? ` (${c.client_code})` : ""}
                            </span>
                            {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                          </button>
                        );
                      })}
                    {workflowClients.filter((c) => {
                      const q = clientSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        (c.client_name || "").toLowerCase().includes(q) ||
                        (c.legal_name || "").toLowerCase().includes(q) ||
                        (c.client_code || "").toLowerCase().includes(q)
                      );
                    }).length === 0 && (
                      <p className="text-[11px] text-slate-400 text-center py-3">
                        No clients linked to this workflow.
                      </p>
                    )}
                  </div>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                <span>Linked Client Workflow Concept *</span>
                <span className="text-[10px] font-semibold text-indigo-600">Required</span>
              </label>
              <select
                value={recWorkflowId}
                onChange={(e) => {
                  setRecWorkflowId(e.target.value);
                  const wf = workflows.find((w) => w.id === e.target.value);
                  if (wf && (!recTitle || recTitle.endsWith("Retainer"))) {
                    setRecTitle(`${wf.workflow_name} Retainer`);
                  }
                }}
                required
                className="w-full h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800"
              >
                {workflows.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.workflow_name} ({w.service_name || "Workflow"})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Retainer Title *</label>
              <Input
                placeholder="e.g. Monthly Corporate Compliance Retainer"
                value={recTitle}
                onChange={(e) => setRecTitle(e.target.value)}
                required
                className="h-9 rounded-xl border-slate-200 text-xs font-medium"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Billing Frequency</label>
                <select
                  value={recFrequency}
                  onChange={(e) => setRecFrequency(e.target.value as RecurringFrequency)}
                  className="w-full h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800"
                >
                  <option value="Monthly">Monthly</option>
                  <option value="Quarterly">Quarterly</option>
                  <option value="Half-Yearly">Half-Yearly</option>
                  <option value="Yearly">Yearly</option>
                  <option value="Weekly">Weekly</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Base Amount (₹) *</label>
                <Input
                  type="number"
                  min={1}
                  value={recBaseAmount}
                  onChange={(e) => setRecBaseAmount(Number(e.target.value) || "")}
                  required
                  className="h-9 rounded-xl border-slate-200 text-xs font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">GST Rate (%)</label>
                <select
                  value={recGstRate}
                  onChange={(e) => setRecGstRate(Number(e.target.value))}
                  className="w-full h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800"
                >
                  <option value={0}>0% GST</option>
                  <option value={5}>5% GST</option>
                  <option value={12}>12% GST</option>
                  <option value={18}>18% GST (Standard)</option>
                  <option value={28}>28% GST</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">First Billing Date</label>
                <Input
                  type="date"
                  value={recStartDate}
                  onChange={(e) => setRecStartDate(e.target.value)}
                  required
                  className="h-9 rounded-xl border-slate-200 text-xs font-medium"
                />
              </div>
            </div>

            <DialogFooter className="pt-2">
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
                className="rounded-xl bg-[#272769] hover:bg-[#1E1E4F] text-white text-xs font-bold"
              >
                Save Schedule
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
