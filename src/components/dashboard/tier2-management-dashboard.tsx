import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Users2,
  CheckCircle2,
  Clock,
  AlertCircle,
  Calendar,
  ArrowRight,
  UserCheck,
  ClipboardList,
  ShieldAlert,
  Send,
  Eye,
  Plus,
  FileCheck2,
  SlidersHorizontal,
  Building2,
  Layers,
  ChevronRight,
  Phone,
  Mail,
  Search,
} from "lucide-react";
import { Employee, Task, Project, Client, EmployeeDashboardConfig, ProjectPriority } from "@/types";
import { pmsStore } from "@/lib/data/store";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { TaskDetailDialog } from "@/components/tasks/task-detail-dialog";

interface Tier2ManagementDashboardProps {
  currentUser: Employee;
  config: EmployeeDashboardConfig;
  allTasks: Task[];
  allProjects: Project[];
  allClients: Client[];
  employees: Employee[];
}

export function Tier2ManagementDashboard({
  currentUser,
  config,
  allTasks,
  allProjects,
  allClients,
  employees,
}: Tier2ManagementDashboardProps) {
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);
  const [taskToAssign, setTaskToAssign] = useState<Task | null>(null);
  const [targetEmployeeId, setTargetEmployeeId] = useState("");
  const [assignPriority, setAssignPriority] = useState<ProjectPriority>("Medium");
  const [assignDueDate, setAssignDueDate] = useState("");
  const [reviewFilter, setReviewFilter] = useState<"ALL" | "REVIEW" | "OVERDUE">("ALL");

  const empId = currentUser.id;

  // Management Scope: If scope_all_team_work is true, see all tasks of supervised staff; otherwise assigned
  const supervisedMemberIds = new Set(
    employees
      .filter((e) => e.supervisor_id === empId)
      .map((e) => e.id)
  );
  supervisedMemberIds.add(empId);

  const managedTasks = allTasks.filter((t) => {
    if (config.scope_all_team_work) {
      if (t.assigned_employee_id && supervisedMemberIds.has(t.assigned_employee_id)) return true;
      if (t.assigned_employee_ids?.some((id) => supervisedMemberIds.has(id))) return true;
      if (t.assigned_employee_id === empId) return true;
      // Also tasks with no assignee that need allocation
      if (!t.assigned_employee_id && (!t.assigned_employee_ids || t.assigned_employee_ids.length === 0)) return true;
      return false;
    }
    return (
      t.assigned_employee_id === empId ||
      t.assigned_employee_ids?.includes(empId)
    );
  });

  const activeDeliverables = managedTasks.filter((t) => t.status !== "Completed" && t.status !== "Cancelled");
  const reviewPendingTasks = managedTasks.filter((t) => t.status === "Under Review" || t.status === "Review");
  const completedTasks = managedTasks.filter((t) => t.status === "Completed");
  const unassignedTasks = managedTasks.filter((t) => !t.assigned_employee_id && (!t.assigned_employee_ids || t.assigned_employee_ids.length === 0));

  const supervisedEmployees = employees.filter((e) => supervisedMemberIds.has(e.id) && e.id !== empId);

  const handleOpenAssignModal = (task: Task) => {
    setTaskToAssign(task);
    setTargetEmployeeId(task.assigned_employee_id || supervisedEmployees[0]?.id || "");
    setAssignPriority(task.priority || "Medium");
    setAssignDueDate(task.due_date ? task.due_date.slice(0, 10) : "");
    setIsAssignDialogOpen(true);
  };

  const handleConfirmAssignment = async () => {
    if (!taskToAssign || !targetEmployeeId) {
      toast.error("Please select an employee to assign this deliverable to.");
      return;
    }
    const assignee = employees.find((e) => e.id === targetEmployeeId);
    try {
      await pmsStore.updateTask(taskToAssign.id, {
        assigned_employee_id: targetEmployeeId,
        assigned_employee_name: assignee?.full_name,
        priority: assignPriority,
        due_date: assignDueDate || undefined,
        status: taskToAssign.status === "Open" ? "To Do" : taskToAssign.status,
      });
      toast.success(`Deliverable "${taskToAssign.title}" assigned to ${assignee?.full_name || "Employee"}.`);
      setIsAssignDialogOpen(false);
      setTaskToAssign(null);
    } catch (err: any) {
      toast.error(err?.message || "Failed to assign deliverable.");
    }
  };

  const handleApproveDeliverable = async (taskId: string, title: string) => {
    try {
      await pmsStore.updateTaskStatus(taskId, "Completed");
      toast.success(`Deliverable "${title}" approved & completed!`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to approve deliverable.");
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner / Role Identification */}
      <div className="bg-gradient-to-r from-violet-900 via-indigo-900 to-slate-900 rounded-[28px] p-6 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-radial from-violet-500/20 to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <Badge className="bg-violet-400/20 text-violet-200 border-violet-400/30 text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 gap-1.5">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Tier 2: Management</span>
              </Badge>
              <span className="text-xs text-violet-300/80 font-medium">Supervisor & Manager Workspace</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Deliverable Assignment & Team Oversight
            </h1>
            <p className="text-xs sm:text-sm text-violet-200/90 font-medium max-w-2xl">
              Allocate statutory tasks, supervise working paper preparations, conduct reviews, and track deliverables across your supervised teams.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link to="/tasks">
              <Button className="bg-violet-600 hover:bg-violet-500 text-white rounded-xl text-xs font-bold shadow-md gap-1.5">
                <Plus className="h-4 w-4" />
                <span>Create New Deliverable</span>
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Overview Cards */}
      {config.show_kpi_cards !== false && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="rounded-2xl border-slate-200 bg-white shadow-xs hover:shadow-md transition-shadow">
            <CardContent className="p-4 sm:p-5 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Active Deliverables</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">{activeDeliverables.length}</p>
                <p className="text-[11px] text-amber-600 font-medium mt-1">In progress across team</p>
              </div>
              <div className="h-12 w-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Clock className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-slate-200 bg-white shadow-xs hover:shadow-md transition-shadow">
            <CardContent className="p-4 sm:p-5 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Pending Approvals</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-indigo-700 mt-1">{reviewPendingTasks.length}</p>
                <p className="text-[11px] text-indigo-600 font-medium mt-1">Ready for sign-off</p>
              </div>
              <div className="h-12 w-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <FileCheck2 className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-slate-200 bg-white shadow-xs hover:shadow-md transition-shadow">
            <CardContent className="p-4 sm:p-5 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Unassigned Queue</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-rose-700 mt-1">{unassignedTasks.length}</p>
                <p className="text-[11px] text-rose-600 font-medium mt-1">Requires allocation</p>
              </div>
              <div className="h-12 w-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <AlertCircle className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-slate-200 bg-white shadow-xs hover:shadow-md transition-shadow">
            <CardContent className="p-4 sm:p-5 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Completed Works</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-emerald-700 mt-1">{completedTasks.length}</p>
                <p className="text-[11px] text-emerald-600 font-medium mt-1">Signed-off deliverables</p>
              </div>
              <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Main Grid: Assignment Queue & Team Workload */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Task Assignment & Deliverables Queue */}
        <div className="lg:col-span-2 space-y-6">
          {/* Deliverables to Assign / Supervise */}
          <Card className="rounded-2xl border-slate-200 bg-white shadow-xs overflow-hidden">
            <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <ClipboardList className="h-4 w-4 text-violet-600" />
                    <span>Deliverable Allocation & Review Board</span>
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-500 mt-0.5">
                    Tasks automatically assigned or under your management scope
                  </CardDescription>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant={reviewFilter === "ALL" ? "default" : "outline"}
                    onClick={() => setReviewFilter("ALL")}
                    className={`h-7 text-xs px-2.5 rounded-lg ${reviewFilter === "ALL" ? "bg-violet-700" : ""}`}
                  >
                    All ({activeDeliverables.length})
                  </Button>
                  <Button
                    size="sm"
                    variant={reviewFilter === "REVIEW" ? "default" : "outline"}
                    onClick={() => setReviewFilter("REVIEW")}
                    className={`h-7 text-xs px-2.5 rounded-lg ${reviewFilter === "REVIEW" ? "bg-indigo-700" : ""}`}
                  >
                    Reviews ({reviewPendingTasks.length})
                  </Button>
                  <Button
                    size="sm"
                    variant={reviewFilter === "OVERDUE" ? "default" : "outline"}
                    onClick={() => setReviewFilter("OVERDUE")}
                    className={`h-7 text-xs px-2.5 rounded-lg ${reviewFilter === "OVERDUE" ? "bg-rose-700" : ""}`}
                  >
                    Unassigned ({unassignedTasks.length})
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-0 divide-y divide-slate-100">
              {activeDeliverables.length === 0 ? (
                <div className="py-12 text-center text-slate-400">
                  <CheckCircle2 className="h-10 w-10 mx-auto text-emerald-500/60 mb-2" />
                  <p className="text-sm font-semibold text-slate-700">All deliverables up to date!</p>
                  <p className="text-xs text-slate-400 mt-1">No pending deliverables in your management queue.</p>
                </div>
              ) : (
                activeDeliverables
                  .filter((t) => {
                    if (reviewFilter === "REVIEW") return t.status === "Under Review" || t.status === "Review";
                    if (reviewFilter === "OVERDUE") return !t.assigned_employee_id && (!t.assigned_employee_ids || t.assigned_employee_ids.length === 0);
                    return true;
                  })
                  .slice(0, 10)
                  .map((task) => {
                    const isReview = task.status === "Under Review" || task.status === "Review";
                    const isUnassigned = !task.assigned_employee_id && (!task.assigned_employee_ids || task.assigned_employee_ids.length === 0);
                    const assignedEmp = employees.find((e) => e.id === task.assigned_employee_id);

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
                              className="font-bold text-sm text-slate-900 hover:text-violet-700 cursor-pointer truncate"
                            >
                              {task.title}
                            </span>
                            {isReview && (
                              <Badge className="bg-indigo-100 text-indigo-700 border-indigo-200 text-[10px] font-bold">
                                Under Review
                              </Badge>
                            )}
                            {isUnassigned && (
                              <Badge className="bg-rose-100 text-rose-700 border-rose-200 text-[10px] font-bold">
                                Needs Assignee
                              </Badge>
                            )}
                          </div>

                          <div className="flex items-center gap-3 text-xs text-slate-500 flex-wrap">
                            <span className="flex items-center gap-1 text-slate-600 font-medium">
                              <Building2 className="h-3 w-3 text-slate-400" />
                              {task.client_name || "General Client"}
                            </span>
                            {task.due_date && (
                              <span className="flex items-center gap-1 text-slate-500">
                                <Calendar className="h-3 w-3 text-slate-400" />
                                Due {new Date(task.due_date).toLocaleDateString()}
                              </span>
                            )}
                            <span className="text-slate-400">&bull;</span>
                            <span className="font-semibold text-slate-600">
                              Assignee: {assignedEmp?.full_name || (isUnassigned ? "Unassigned" : "Assigned")}
                            </span>
                          </div>
                        </div>

                        {/* Management Actions */}
                        <div className="flex items-center gap-2 shrink-0">
                          {config.can_assign_deliverables !== false && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleOpenAssignModal(task)}
                              className="h-8 text-xs font-semibold rounded-xl border-slate-300 hover:border-violet-400 hover:text-violet-700"
                            >
                              <UserCheck className="h-3.5 w-3.5 mr-1 text-violet-600" />
                              <span>{isUnassigned ? "Assign" : "Reallocate"}</span>
                            </Button>
                          )}

                          {isReview && config.can_approve_deliverables !== false && (
                            <Button
                              size="sm"
                              onClick={() => handleApproveDeliverable(task.id, task.title)}
                              className="h-8 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                              <span>Approve</span>
                            </Button>
                          )}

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

          {/* Quick Filing & Statutory Calendar */}
          {config.show_filings_calendar !== false && (
            <Card className="rounded-2xl border-slate-200 bg-white shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-indigo-600" />
                  <span>Upcoming Statutory Filings Schedule</span>
                </CardTitle>
                <CardDescription className="text-xs text-slate-500">
                  Deliverables with deadlines approaching within 14 days
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {activeDeliverables
                  .filter((t) => t.due_date)
                  .slice(0, 5)
                  .map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50"
                    >
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-slate-900">{t.title}</p>
                        <p className="text-[11px] text-slate-500">{t.client_name || "Statutory Work"}</p>
                      </div>
                      <div className="text-right">
                        <Badge variant="outline" className="text-[11px] font-mono font-bold text-indigo-700 bg-indigo-50 border-indigo-200">
                          {t.due_date ? new Date(t.due_date).toLocaleDateString() : "No Date"}
                        </Badge>
                      </div>
                    </div>
                  ))}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Col: Team Capacity & Workload Overview */}
        <div className="space-y-6">
          {config.show_team_overview !== false && (
            <Card className="rounded-2xl border-slate-200 bg-white shadow-xs">
              <CardHeader className="pb-3 border-b border-slate-100 bg-slate-50/50">
                <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Users2 className="h-4 w-4 text-violet-600" />
                  <span>Supervised Staff Capacity</span>
                </CardTitle>
                <CardDescription className="text-xs text-slate-500">
                  Staff & Trainee active task distribution
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 space-y-3">
                {supervisedEmployees.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-4">No staff members currently assigned under your direct supervision.</p>
                ) : (
                  supervisedEmployees.map((emp) => {
                    const empTasks = allTasks.filter((t) => t.assigned_employee_id === emp.id && t.status !== "Completed");
                    const empCompleted = allTasks.filter((t) => t.assigned_employee_id === emp.id && t.status === "Completed");
                    const tierLabel = emp.role_code === "TRAINEE" ? "Tier 4: Trainee" : "Tier 3: Execution";

                    return (
                      <div
                        key={emp.id}
                        className="p-3 rounded-xl border border-slate-100 bg-slate-50/60 hover:bg-slate-50 transition-colors space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-xs font-bold text-slate-900">{emp.full_name}</p>
                            <p className="text-[10px] text-slate-500 font-semibold">{tierLabel} &bull; {emp.designation_name || "Staff"}</p>
                          </div>
                          <Badge
                            className={`text-[10px] font-bold ${
                              empTasks.length > 5 ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"
                            }`}
                          >
                            {empTasks.length} Active Tasks
                          </Badge>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="bg-violet-600 h-full rounded-full transition-all"
                            style={{
                              width: `${Math.min(100, Math.max(15, (empCompleted.length / (empTasks.length + empCompleted.length || 1)) * 100))}%`,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>
          )}

          {/* Quick Client Summary */}
          {config.can_view_client_contact_details !== false && (
            <Card className="rounded-2xl border-slate-200 bg-white shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-slate-600" />
                  <span>Managed Client Contacts</span>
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

      {/* Task Assignment Modal */}
      <Dialog open={isAssignDialogOpen} onOpenChange={setIsAssignDialogOpen}>
        <DialogContent className="max-w-md rounded-2xl bg-white p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-900">
              Assign Deliverable
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Allocate this statutory task to a Senior/Staff member or Articled Trainee.
            </DialogDescription>
          </DialogHeader>

          {taskToAssign && (
            <div className="space-y-4 py-2">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80">
                <p className="text-[11px] font-bold text-slate-500 uppercase">Task</p>
                <p className="text-sm font-extrabold text-slate-900 mt-0.5">{taskToAssign.title}</p>
                <p className="text-xs text-slate-500 mt-0.5">{taskToAssign.client_name || "General Client"}</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Assign To Staff Member</label>
                <select
                  value={targetEmployeeId}
                  onChange={(e) => setTargetEmployeeId(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-500"
                >
                  <option value="">Select Assignee...</option>
                  {employees
                    .filter((e) => e.is_active !== false)
                    .map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.full_name} ({emp.role_code || "Staff"} - {emp.designation_name || "Employee"})
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Priority</label>
                  <select
                    value={assignPriority}
                    onChange={(e) => setAssignPriority(e.target.value as ProjectPriority)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none"
                  >
                    <option value="Urgent">Urgent</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Due Date</label>
                  <Input
                    type="date"
                    value={assignDueDate}
                    onChange={(e) => setAssignDueDate(e.target.value)}
                    className="h-10 rounded-xl text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setIsAssignDialogOpen(false)}
              className="rounded-xl text-xs font-semibold"
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmAssignment}
              className="rounded-xl text-xs font-bold bg-violet-700 hover:bg-violet-800 text-white"
            >
              Confirm Assignment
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
