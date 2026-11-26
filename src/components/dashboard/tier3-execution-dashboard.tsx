import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Briefcase,
  CheckCircle2,
  Clock,
  AlertCircle,
  Calendar,
  ArrowRight,
  FileText,
  FileCheck2,
  UploadCloud,
  Send,
  Building2,
  Layers,
  ChevronRight,
  Plus,
  Phone,
  Mail,
  ExternalLink,
  ShieldCheck,
  CheckSquare,
} from "lucide-react";
import { Employee, Task, Project, Client, EmployeeDashboardConfig, WorkpaperItem } from "@/types";
import { pmsStore } from "@/lib/data/store";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { TaskDetailDialog } from "@/components/tasks/task-detail-dialog";

interface Tier3ExecutionDashboardProps {
  currentUser: Employee;
  config: EmployeeDashboardConfig;
  assignedTasks: Task[];
  allProjects: Project[];
  allClients: Client[];
}

export function Tier3ExecutionDashboard({
  currentUser,
  config,
  assignedTasks,
  allProjects,
  allClients,
}: Tier3ExecutionDashboardProps) {
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [isNewWorkpaperOpen, setIsNewWorkpaperOpen] = useState(false);
  const [workpaperTitle, setWorkpaperTitle] = useState("");
  const [workpaperRef, setWorkpaperRef] = useState(`WP-${Date.now().toString().slice(-4)}`);
  const [workpaperClientId, setWorkpaperClientId] = useState("");
  const [workpaperFilingForm, setWorkpaperFilingForm] = useState("");
  const [workpaperNotes, setWorkpaperNotes] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "TODO" | "IN_PROGRESS" | "REVIEW">("ALL");

  const empId = currentUser.id;
  const workpapers = pmsStore.getWorkpapers(empId);

  const activeTasks = assignedTasks.filter((t) => t.status !== "Completed" && t.status !== "Cancelled");
  const inProgressTasks = assignedTasks.filter((t) => t.status === "In Progress");
  const completedTasks = assignedTasks.filter((t) => t.status === "Completed");

  const handleUpdateTaskStatus = async (taskId: string, newStatus: any, title: string) => {
    try {
      await pmsStore.updateTaskStatus(taskId, newStatus);
      toast.success(`Updated "${title}" to ${newStatus}`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to update task status.");
    }
  };

  const handleCreateWorkpaper = async () => {
    if (!workpaperTitle.trim()) {
      toast.error("Please enter a workpaper title.");
      return;
    }
    const client = allClients.find((c) => c.id === workpaperClientId);
    try {
      await pmsStore.addWorkpaper({
        reference_no: workpaperRef,
        title: workpaperTitle.trim(),
        client_id: workpaperClientId || undefined,
        client_name: client?.client_name,
        prepared_by_id: empId,
        prepared_by_name: currentUser.full_name,
        status: "Drafting",
        filing_form: workpaperFilingForm || undefined,
        notes: workpaperNotes || undefined,
      });
      toast.success(`Workpaper "${workpaperTitle}" created.`);
      setIsNewWorkpaperOpen(false);
      setWorkpaperTitle("");
      setWorkpaperFilingForm("");
      setWorkpaperNotes("");
      setWorkpaperRef(`WP-${Date.now().toString().slice(-4)}`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to create workpaper.");
    }
  };

  const handleSubmitForReview = async (wpId: string, title: string) => {
    try {
      await pmsStore.updateWorkpaper(wpId, { status: "Ready for Review" });
      toast.success(`Workpaper "${title}" submitted to supervisor for review.`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to submit workpaper.");
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 rounded-[28px] p-6 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-radial from-blue-500/20 to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <Badge className="bg-blue-400/20 text-blue-200 border-blue-400/30 text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 gap-1.5">
                <FileCheck2 className="h-3.5 w-3.5" />
                <span>Tier 3: Execution</span>
              </Badge>
              <span className="text-xs text-blue-300/80 font-medium">Senior & Staff Employee Workspace</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Workpapers & Statutory Filings Hub
            </h1>
            <p className="text-xs sm:text-sm text-blue-200/90 font-medium max-w-2xl">
              Execute client deliverables, prepare working papers, verify audit checklists, and submit completed statutory filings for review.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              onClick={() => setIsNewWorkpaperOpen(true)}
              className="bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-md gap-1.5"
            >
              <Plus className="h-4 w-4" />
              <span>Prepare Workpaper</span>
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
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">My Active Deliverables</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-blue-700 mt-1">{activeTasks.length}</p>
                <p className="text-[11px] text-blue-600 font-medium mt-1">Assigned directly to you</p>
              </div>
              <div className="h-12 w-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Briefcase className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-slate-200 bg-white shadow-xs hover:shadow-md transition-shadow">
            <CardContent className="p-4 sm:p-5 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Workpapers in Progress</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-indigo-700 mt-1">
                  {workpapers.filter((w) => w.status !== "Verified & Signed-off").length}
                </p>
                <p className="text-[11px] text-indigo-600 font-medium mt-1">Drafting & reconciliation</p>
              </div>
              <div className="h-12 w-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <FileText className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-slate-200 bg-white shadow-xs hover:shadow-md transition-shadow">
            <CardContent className="p-4 sm:p-5 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">In Progress Tasks</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-amber-700 mt-1">{inProgressTasks.length}</p>
                <p className="text-[11px] text-amber-600 font-medium mt-1">Currently being executed</p>
              </div>
              <div className="h-12 w-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Clock className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-slate-200 bg-white shadow-xs hover:shadow-md transition-shadow">
            <CardContent className="p-4 sm:p-5 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Completed Filings</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-emerald-700 mt-1">{completedTasks.length}</p>
                <p className="text-[11px] text-emerald-600 font-medium mt-1">Verified deliverables</p>
              </div>
              <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Main Grid: My Deliverables Queue & Workpapers Preparation */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Actionable Deliverables Queue */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="rounded-2xl border-slate-200 bg-white shadow-xs overflow-hidden">
            <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <CheckSquare className="h-4 w-4 text-blue-600" />
                    <span>My Actionable Deliverables Queue</span>
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-500 mt-0.5">
                    Tasks automatically assigned to your employee account
                  </CardDescription>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant={statusFilter === "ALL" ? "default" : "outline"}
                    onClick={() => setStatusFilter("ALL")}
                    className={`h-7 text-xs px-2.5 rounded-lg ${statusFilter === "ALL" ? "bg-blue-700" : ""}`}
                  >
                    All ({activeTasks.length})
                  </Button>
                  <Button
                    size="sm"
                    variant={statusFilter === "IN_PROGRESS" ? "default" : "outline"}
                    onClick={() => setStatusFilter("IN_PROGRESS")}
                    className={`h-7 text-xs px-2.5 rounded-lg ${statusFilter === "IN_PROGRESS" ? "bg-indigo-700" : ""}`}
                  >
                    In Progress ({inProgressTasks.length})
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-0 divide-y divide-slate-100">
              {activeTasks.length === 0 ? (
                <div className="py-12 text-center text-slate-400">
                  <CheckCircle2 className="h-10 w-10 mx-auto text-emerald-500/60 mb-2" />
                  <p className="text-sm font-semibold text-slate-700">All deliverables completed!</p>
                  <p className="text-xs text-slate-400 mt-1">No pending tasks currently assigned to you.</p>
                </div>
              ) : (
                activeTasks
                  .filter((t) => {
                    if (statusFilter === "IN_PROGRESS") return t.status === "In Progress";
                    return true;
                  })
                  .slice(0, 10)
                  .map((task) => {
                    const isDone = task.status === "Completed";
                    const isReview = task.status === "Under Review" || task.status === "Review";

                    return (
                      <div
                        key={task.id}
                        className="p-4 hover:bg-slate-50/80 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-[11px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                              {task.task_code || "TSK"}
                            </span>
                            <span
                              onClick={() => setSelectedTaskId(task.id)}
                              className="font-bold text-sm text-slate-900 hover:text-blue-700 cursor-pointer truncate"
                            >
                              {task.title}
                            </span>
                            <Badge
                              className={`text-[10px] font-bold ${
                                task.status === "In Progress"
                                  ? "bg-amber-100 text-amber-700"
                                  : task.status === "Under Review"
                                  ? "bg-indigo-100 text-indigo-700"
                                  : "bg-slate-100 text-slate-700"
                              }`}
                            >
                              {task.status}
                            </Badge>
                          </div>

                          <div className="flex items-center gap-3 text-xs text-slate-500 flex-wrap">
                            <span className="flex items-center gap-1 text-slate-600 font-medium">
                              <Building2 className="h-3 w-3 text-slate-400" />
                              {task.client_name || "General Client"}
                            </span>
                            {task.due_date && (
                              <span className="flex items-center gap-1 text-slate-500">
                                <Calendar className="h-3 w-3 text-slate-400" />
                                Deadline: {new Date(task.due_date).toLocaleDateString()}
                              </span>
                            )}
                            {task.subtasks && task.subtasks.length > 0 && (
                              <span className="text-slate-500 font-semibold">
                                &bull; {task.subtasks.filter((s) => s.status === "Completed").length}/{task.subtasks.length} Subtasks
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Status Progression Selector */}
                        <div className="flex items-center gap-2 shrink-0">
                          <select
                            value={task.status}
                            onChange={(e) => handleUpdateTaskStatus(task.id, e.target.value, task.title)}
                            className="h-8 px-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
                          >
                            <option value="To Do">To Do</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Under Review">Submit for Review</option>
                            <option value="Completed">Completed</option>
                          </select>

                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setSelectedTaskId(task.id)}
                            className="h-8 w-8 p-0 text-slate-400 hover:text-slate-700"
                          >
                            <ArrowRight className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    );
                  })
              )}
            </CardContent>
          </Card>

          {/* Workpapers & Filings Preparation Hub */}
          {config.show_workpapers_hub !== false && (
            <Card className="rounded-2xl border-slate-200 bg-white shadow-xs overflow-hidden">
              <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <FileText className="h-4 w-4 text-indigo-600" />
                      <span>Working Papers & Statutory Filings Registry</span>
                    </CardTitle>
                    <CardDescription className="text-xs text-slate-500 mt-0.5">
                      Documentation, computational working papers, and filing drafts
                    </CardDescription>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => setIsNewWorkpaperOpen(true)}
                    className="h-7 text-xs font-bold rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white gap-1"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>New Working Paper</span>
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="p-0 divide-y divide-slate-100">
                {workpapers.length === 0 ? (
                  <div className="py-8 text-center text-slate-400">
                    <FileText className="h-8 w-8 mx-auto text-slate-300 mb-1.5" />
                    <p className="text-xs font-semibold text-slate-600">No working papers drafted yet.</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Click "+ New Working Paper" to record filing workpapers.</p>
                  </div>
                ) : (
                  workpapers.map((wp) => (
                    <div
                      key={wp.id}
                      className="p-3.5 hover:bg-slate-50/70 transition-colors flex items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 rounded">
                            {wp.reference_no}
                          </span>
                          <span className="text-xs font-bold text-slate-900">{wp.title}</span>
                          <Badge
                            className={`text-[10px] font-bold ${
                              wp.status === "Ready for Review"
                                ? "bg-amber-100 text-amber-700"
                                : wp.status === "Verified & Signed-off"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {wp.status}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500">
                          <span>{wp.client_name || "General Client"}</span>
                          {wp.filing_form && <span>&bull; Form: {wp.filing_form}</span>}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {wp.status === "Drafting" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleSubmitForReview(wp.id, wp.title)}
                            className="h-7 text-[11px] font-semibold text-indigo-700 border-indigo-200 hover:bg-indigo-50"
                          >
                            <Send className="h-3 w-3 mr-1" />
                            Submit
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Col: Statutory Filings Schedule & Client Info */}
        <div className="space-y-6">
          {config.show_filings_calendar !== false && (
            <Card className="rounded-2xl border-slate-200 bg-white shadow-xs">
              <CardHeader className="pb-3 border-b border-slate-100 bg-slate-50/50">
                <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-blue-600" />
                  <span>My Statutory Filing Timeline</span>
                </CardTitle>
                <CardDescription className="text-xs text-slate-500">
                  Upcoming deadlines on your assigned deliverables
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 space-y-3">
                {activeTasks
                  .filter((t) => t.due_date)
                  .slice(0, 5)
                  .map((task) => (
                    <div
                      key={task.id}
                      className="p-3 rounded-xl border border-slate-100 bg-slate-50/60 hover:bg-slate-50 transition-colors flex items-center justify-between"
                    >
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-slate-900 truncate max-w-[180px]">{task.title}</p>
                        <p className="text-[11px] text-slate-500">{task.client_name || "Client Deliverable"}</p>
                      </div>
                      <Badge variant="outline" className="text-[10px] font-mono font-bold text-blue-700 bg-blue-50 border-blue-200">
                        {new Date(task.due_date!).toLocaleDateString()}
                      </Badge>
                    </div>
                  ))}
              </CardContent>
            </Card>
          )}

          {/* Client Details (Filtered according to admin permission) */}
          {config.can_view_client_contact_details && (
            <Card className="rounded-2xl border-slate-200 bg-white shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-slate-600" />
                  <span>Assigned Client Contacts</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {allClients.slice(0, 4).map((c) => {
                  const contact = c.contacts?.[0] || c.contact;
                  return (
                    <div key={c.id} className="p-3 rounded-xl border border-slate-100 bg-slate-50/50 space-y-1">
                      <p className="text-xs font-bold text-slate-900">{c.client_name}</p>
                      {contact && (
                        <div className="flex flex-col gap-0.5 text-[11px] text-slate-500">
                          {contact.mobile_number && (
                            <span className="flex items-center gap-1.5">
                              <Phone className="h-3 w-3 text-slate-400" />
                              {contact.mobile_number}
                            </span>
                          )}
                          {contact.email && (
                            <span className="flex items-center gap-1.5">
                              <Mail className="h-3 w-3 text-slate-400" />
                              {contact.email}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Prepare Workpaper Modal */}
      <Dialog open={isNewWorkpaperOpen} onOpenChange={setIsNewWorkpaperOpen}>
        <DialogContent className="max-w-md rounded-2xl bg-white p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-900">
              Prepare Working Paper
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Document your computational checks, statutory working papers, and filing notes.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Ref Code</label>
                <Input
                  value={workpaperRef}
                  onChange={(e) => setWorkpaperRef(e.target.value)}
                  className="h-10 rounded-xl text-xs font-mono font-bold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Filing Form</label>
                <Input
                  placeholder="e.g. GSTR-3B / AOC-4 / ITR-6"
                  value={workpaperFilingForm}
                  onChange={(e) => setWorkpaperFilingForm(e.target.value)}
                  className="h-10 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Working Paper Title</label>
              <Input
                placeholder="e.g. ITC 2B vs Purchase Register Reconciliation WP"
                value={workpaperTitle}
                onChange={(e) => setWorkpaperTitle(e.target.value)}
                className="h-10 rounded-xl text-xs font-semibold"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Client</label>
              <select
                value={workpaperClientId}
                onChange={(e) => setWorkpaperClientId(e.target.value)}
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

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Working Paper Notes & Checks</label>
              <Textarea
                placeholder="Key computational findings, variances verified, turnover matched..."
                value={workpaperNotes}
                onChange={(e) => setWorkpaperNotes(e.target.value)}
                rows={3}
                className="rounded-xl text-xs"
              />
            </div>
          </div>

          <DialogFooter className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setIsNewWorkpaperOpen(false)}
              className="rounded-xl text-xs font-semibold"
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreateWorkpaper}
              className="rounded-xl text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white"
            >
              Save Working Paper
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
