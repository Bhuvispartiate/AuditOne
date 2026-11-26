import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  GraduationCap,
  CheckCircle2,
  Clock,
  AlertCircle,
  Calendar,
  ArrowRight,
  FileSpreadsheet,
  Layers,
  BookOpen,
  CheckSquare,
  HelpCircle,
  Plus,
  MessageSquare,
  AlertTriangle,
  Building2,
  Percent,
} from "lucide-react";
import { Employee, Task, Project, Client, EmployeeDashboardConfig, ReconciliationItem } from "@/types";
import { pmsStore } from "@/lib/data/store";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { TaskDetailDialog } from "@/components/tasks/task-detail-dialog";

interface Tier4TrainingDashboardProps {
  currentUser: Employee;
  config: EmployeeDashboardConfig;
  assignedTasks: Task[];
  allProjects: Project[];
  allClients: Client[];
  employees: Employee[];
}

export function Tier4TrainingDashboard({
  currentUser,
  config,
  assignedTasks,
  allProjects,
  allClients,
  employees,
}: Tier4TrainingDashboardProps) {
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [isNewReconOpen, setIsNewReconOpen] = useState(false);
  const [reconTitle, setReconTitle] = useState("");
  const [reconType, setReconType] = useState<ReconciliationItem["reconciliation_type"]>("Bank & Cash");
  const [reconClientId, setReconClientId] = useState("");
  const [reconPeriod, setReconPeriod] = useState("");
  const [reconTotalRecords, setReconTotalRecords] = useState("100");
  const [reconNotes, setReconNotes] = useState("");

  const empId = currentUser.id;
  const reconciliations = pmsStore.getReconciliations(empId);

  const activeTasks = assignedTasks.filter((t) => t.status !== "Completed" && t.status !== "Cancelled");
  const completedTasks = assignedTasks.filter((t) => t.status === "Completed");

  const supervisor = employees.find((e) => e.id === currentUser.supervisor_id);

  const handleCreateReconciliation = async () => {
    if (!reconTitle.trim()) {
      toast.error("Please enter a reconciliation title.");
      return;
    }
    const client = allClients.find((c) => c.id === reconClientId);
    try {
      await pmsStore.addReconciliation({
        reference_no: `REC-${Date.now().toString().slice(-4)}`,
        client_id: reconClientId || undefined,
        client_name: client?.client_name || "General Client",
        reconciliation_type: reconType,
        assigned_to_id: empId,
        assigned_to_name: currentUser.full_name,
        supervisor_id: currentUser.supervisor_id,
        supervisor_name: supervisor?.full_name,
        total_records: parseInt(reconTotalRecords) || 0,
        matched_count: 0,
        discrepancy_count: 0,
        status: "In Progress",
        period: reconPeriod || undefined,
        notes: reconNotes || undefined,
      });
      toast.success(`Reconciliation "${reconTitle}" registered.`);
      setIsNewReconOpen(false);
      setReconTitle("");
      setReconNotes("");
    } catch (err: any) {
      toast.error(err?.message || "Failed to create reconciliation.");
    }
  };

  const handleUpdateReconStatus = async (
    recId: string,
    newStatus: ReconciliationItem["status"],
    title: string
  ) => {
    try {
      await pmsStore.updateReconciliation(recId, { status: newStatus });
      toast.success(`Reconciliation "${title}" status: ${newStatus}`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to update reconciliation.");
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-amber-900 via-orange-950 to-slate-900 rounded-[28px] p-6 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-radial from-amber-500/20 to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <Badge className="bg-amber-400/20 text-amber-200 border-amber-400/30 text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 gap-1.5">
                <GraduationCap className="h-3.5 w-3.5" />
                <span>Tier 4: Training</span>
              </Badge>
              <span className="text-xs text-amber-300/80 font-medium">Articled Trainee Learning Workspace</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Assisted Reconciliations & Training Checklists
            </h1>
            <p className="text-xs sm:text-sm text-amber-200/90 font-medium max-w-2xl">
              Conduct voucher verifications, assist senior staff in bank and ledger reconciliations, learn practice standards, and submit draft work for senior review.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              onClick={() => setIsNewReconOpen(true)}
              className="bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold shadow-md gap-1.5"
            >
              <Plus className="h-4 w-4" />
              <span>Record Reconciliation</span>
            </Button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      {config.show_kpi_cards !== false && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="rounded-2xl border-slate-200 bg-white shadow-xs hover:shadow-md transition-shadow">
            <CardContent className="p-4 sm:p-5 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Assisted Reconciliations</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-amber-700 mt-1">{reconciliations.length}</p>
                <p className="text-[11px] text-amber-600 font-medium mt-1">Bank, 2B & ledger checking</p>
              </div>
              <div className="h-12 w-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <FileSpreadsheet className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-slate-200 bg-white shadow-xs hover:shadow-md transition-shadow">
            <CardContent className="p-4 sm:p-5 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Assigned Training Tasks</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-blue-700 mt-1">{activeTasks.length}</p>
                <p className="text-[11px] text-blue-600 font-medium mt-1">Directly assigned deliverables</p>
              </div>
              <div className="h-12 w-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <BookOpen className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-slate-200 bg-white shadow-xs hover:shadow-md transition-shadow">
            <CardContent className="p-4 sm:p-5 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Completed Deliverables</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-emerald-700 mt-1">{completedTasks.length}</p>
                <p className="text-[11px] text-emerald-600 font-medium mt-1">Successfully signed-off</p>
              </div>
              <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-slate-200 bg-white shadow-xs hover:shadow-md transition-shadow">
            <CardContent className="p-4 sm:p-5 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Supervisor Contact</p>
                <p className="text-sm font-extrabold text-slate-900 mt-1 truncate">
                  {supervisor?.full_name || "Assigned Manager"}
                </p>
                <p className="text-[11px] text-indigo-600 font-medium mt-1">{supervisor?.email || "Mentor"}</p>
              </div>
              <div className="h-12 w-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <MessageSquare className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Main Grid: Assisted Reconciliations & Training Deliverables */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Reconciliations & Vouching Registry */}
        <div className="lg:col-span-2 space-y-6">
          {config.show_reconciliation_hub !== false && (
            <Card className="rounded-2xl border-slate-200 bg-white shadow-xs overflow-hidden">
              <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <FileSpreadsheet className="h-4 w-4 text-amber-600" />
                      <span>Assisted Reconciliation & Vouching Registry</span>
                    </CardTitle>
                    <CardDescription className="text-xs text-slate-500 mt-0.5">
                      Bank statements, 2B vs purchase register, and ledger verification worksheets
                    </CardDescription>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => setIsNewReconOpen(true)}
                    className="h-7 text-xs font-bold rounded-lg bg-amber-700 hover:bg-amber-800 text-white gap-1"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>New Worksheet</span>
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="p-0 divide-y divide-slate-100">
                {reconciliations.length === 0 ? (
                  <div className="py-8 text-center text-slate-400">
                    <FileSpreadsheet className="h-8 w-8 mx-auto text-slate-300 mb-1.5" />
                    <p className="text-xs font-semibold text-slate-600">No reconciliation worksheets yet.</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Click "+ New Worksheet" to record your bank or ledger checks.</p>
                  </div>
                ) : (
                  reconciliations.map((rec) => {
                    const matchedPct =
                      rec.total_records && rec.total_records > 0
                        ? Math.round(((rec.matched_count || 0) / rec.total_records) * 100)
                        : 0;

                    return (
                      <div
                        key={rec.id}
                        className="p-4 hover:bg-slate-50/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                              {rec.reference_no}
                            </span>
                            <span className="text-xs font-bold text-slate-900">{rec.reconciliation_type}</span>
                            <Badge
                              className={`text-[10px] font-bold ${
                                rec.status === "Reconciled"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : rec.status === "Under Review"
                                  ? "bg-indigo-100 text-indigo-700"
                                  : "bg-amber-100 text-amber-700"
                              }`}
                            >
                              {rec.status}
                            </Badge>
                          </div>

                          <div className="flex items-center gap-3 text-xs text-slate-500">
                            <span>Client: {rec.client_name || "General Client"}</span>
                            {rec.period && <span>&bull; Period: {rec.period}</span>}
                            <span>&bull; Total Entries: {rec.total_records || 0}</span>
                          </div>
                        </div>

                        {/* Status Progression */}
                        <div className="flex items-center gap-2 shrink-0">
                          <select
                            value={rec.status}
                            onChange={(e) => handleUpdateReconStatus(rec.id, e.target.value as any, rec.reference_no)}
                            className="h-8 px-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 focus:outline-none"
                          >
                            <option value="In Progress">In Progress</option>
                            <option value="Vouching Done">Vouching Done</option>
                            <option value="Under Review">Submit for Review</option>
                            <option value="Reconciled">Reconciled</option>
                          </select>
                        </div>
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>
          )}

          {/* Assigned Training Tasks */}
          <Card className="rounded-2xl border-slate-200 bg-white shadow-xs overflow-hidden">
            <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <CheckSquare className="h-4 w-4 text-blue-600" />
                    <span>Assigned Deliverables Checklist</span>
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-500 mt-0.5">
                    Tasks and compliance steps assigned to you by senior staff
                  </CardDescription>
                </div>
                <Badge variant="outline" className="bg-blue-50 text-blue-700 font-mono text-xs font-bold">
                  {activeTasks.length} Active
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="p-0 divide-y divide-slate-100">
              {activeTasks.length === 0 ? (
                <div className="py-8 text-center text-slate-400">
                  <CheckCircle2 className="h-8 w-8 mx-auto text-emerald-500/60 mb-1.5" />
                  <p className="text-xs font-semibold text-slate-700">All training assignments completed!</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Check with your supervisor for new tasks.</p>
                </div>
              ) : (
                activeTasks.map((task) => (
                  <div
                    key={task.id}
                    className="p-3.5 hover:bg-slate-50/70 transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                          {task.task_code || "TSK"}
                        </span>
                        <span
                          onClick={() => setSelectedTaskId(task.id)}
                          className="font-bold text-xs text-slate-900 hover:text-amber-700 cursor-pointer"
                        >
                          {task.title}
                        </span>
                        <Badge className="text-[10px] bg-slate-100 text-slate-700">{task.status}</Badge>
                      </div>
                      <p className="text-[11px] text-slate-500">{task.client_name || "Client Work"}</p>
                    </div>

                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setSelectedTaskId(task.id)}
                      className="h-8 w-8 p-0 text-slate-400 hover:text-slate-700"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Col: Practical Training Guidelines & Supervisor Info */}
        <div className="space-y-6">
          <Card className="rounded-2xl border-slate-200 bg-white shadow-xs p-5 space-y-3">
            <div className="flex items-center gap-2 text-amber-700 font-bold text-sm">
              <BookOpen className="h-4 w-4" />
              <span>Articleship Training Guide</span>
            </div>
            <ul className="text-xs text-slate-600 space-y-2 list-disc list-inside">
              <li>Always obtain official bank statements in PDF / Excel before starting reconciliation.</li>
              <li>Flag any single discrepancy above ₹10,000 directly to your supervisor.</li>
              <li>Ensure all purchase vouchers match GSTR-2B portal downloads.</li>
            </ul>
          </Card>
        </div>
      </div>

      {/* New Reconciliation Modal */}
      <Dialog open={isNewReconOpen} onOpenChange={setIsNewReconOpen}>
        <DialogContent className="max-w-md rounded-2xl bg-white p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-900">
              Record Reconciliation Worksheet
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Document your bank, ledger, 2B, or TDS reconciliation checks.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Reconciliation Type</label>
              <select
                value={reconType}
                onChange={(e) => setReconType(e.target.value as any)}
                className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none"
              >
                <option value="Bank & Cash">Bank & Cash Reconciliation</option>
                <option value="GST 2B vs Books">GST 2B vs Books / Purchase Register</option>
                <option value="TDS 26AS vs Books">TDS 26AS / AIS vs Books</option>
                <option value="Ledger vs Statement">Debtor / Creditor Ledger vs Statement</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Client</label>
              <select
                value={reconClientId}
                onChange={(e) => setReconClientId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none"
              >
                <option value="">Select Client...</option>
                {allClients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.client_name} ({c.client_code})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Period / Month</label>
                <Input
                  placeholder="e.g. Oct 2026 / Q2 FY26"
                  value={reconPeriod}
                  onChange={(e) => setReconPeriod(e.target.value)}
                  className="h-10 rounded-xl text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Approx Entries Count</label>
                <Input
                  type="number"
                  placeholder="e.g. 150"
                  value={reconTotalRecords}
                  onChange={(e) => setReconTotalRecords(e.target.value)}
                  className="h-10 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Notes & Discrepancies</label>
              <Textarea
                placeholder="Unreconciled cheques, missing invoices in 2B, round-off differences..."
                value={reconNotes}
                onChange={(e) => setReconNotes(e.target.value)}
                rows={3}
                className="rounded-xl text-xs"
              />
            </div>
          </div>

          <DialogFooter className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setIsNewReconOpen(false)}
              className="rounded-xl text-xs font-semibold"
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreateReconciliation}
              className="rounded-xl text-xs font-bold bg-amber-700 hover:bg-amber-800 text-white"
            >
              Save Worksheet
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Task Details Dialog */}
      {selectedTaskId && (
        <TaskDetailDialog
          taskId={selectedTaskId}
          open={Boolean(selectedTaskId)}
          onOpenChange={(open) => {
            if (!open) setSelectedTaskId(null);
          }}
        />
      )}
    </div>
  );
}
