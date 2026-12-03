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

      {/* Assigned Client Contacts */}
      <div className="space-y-6">
        <div className="space-y-6">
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
