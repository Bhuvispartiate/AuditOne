import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Clock,
  FolderGit2,
  Users2,
  CheckSquare,
  Calendar,
  ArrowRight,
  AlertTriangle,
  KeyRound,
  AtSign,
  CheckCheck,
  Briefcase,
  ChevronRight,
} from "lucide-react";
import { pmsStore } from "@/lib/data/store";
import {
  isTaskAssignedToEmployee,
  isProjectAssignedToEmployee,
  isClientAssignedToEmployee,
} from "@/lib/access";
import { TaskDetailDialog } from "@/components/tasks/task-detail-dialog";
import { renderCommentWithMentions } from "@/components/tasks/task-comments-box";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CustomDropdown } from "@/components/ui/custom-dropdown";
import { formatDate, formatDateTime } from "@/lib/utils";
import { TaskStatus } from "@/types";
import { toast } from "sonner";

export default function EmployeeDashboardPage() {
  const [, setTick] = useState(0);
  const [taskFilter, setTaskFilter] = useState<"ALL_PENDING" | "OVERDUE" | "IN_PROGRESS" | "DUE_SOON">("ALL_PENDING");
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  useEffect(() => {
    return pmsStore.subscribe(() => setTick((t) => t + 1));
  }, []);

  const currentUser = pmsStore.getCurrentUser();
  const empId = currentUser?.id || "";
  const firstName = currentUser?.full_name?.split(" ")[0] || "Team Member";

  const allClients = pmsStore.getClients();
  const engagements = pmsStore.getAllEngagements();
  const allProjects = pmsStore.getProjects();
  const allTasks = pmsStore.getTasks();
  const employees = pmsStore.getEmployees();
  const taskStatuses = pmsStore.getTaskStatuses();
  const statusNames = pmsStore.getTaskStatusNames();

  const myTasks = useMemo(
    () => allTasks.filter((t) => isTaskAssignedToEmployee(t, empId)),
    [allTasks, empId]
  );

  const myProjects = useMemo(
    () => allProjects.filter((p) => isProjectAssignedToEmployee(p, empId, allTasks)),
    [allProjects, allTasks, empId]
  );

  const myClients = useMemo(
    () =>
      allClients.filter((c) =>
        isClientAssignedToEmployee(c, empId, allProjects, allTasks, engagements)
      ),
    [allClients, allProjects, allTasks, engagements, empId]
  );

  const completedStatuses = useMemo(
    () => new Set(taskStatuses.filter((s) => s.isCompleted).map((s) => s.label)),
    [taskStatuses]
  );

  const isTaskDone = (status: string) =>
    status === "Completed" || completedStatuses.has(status);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const weekFromNow = new Date(today.getTime() + 7 * 86400000);

  const pendingTasks = myTasks.filter((t) => !isTaskDone(t.status));
  const completedTasks = myTasks.filter((t) => isTaskDone(t.status));
  const inProgressTasks = myTasks.filter((t) => t.status === "In Progress");

  const overdueTasks = pendingTasks.filter((t) => {
    if (!t.due_date) return false;
    const d = new Date(t.due_date);
    return !Number.isNaN(d.getTime()) && d < today;
  });

  const dueSoonTasks = pendingTasks.filter((t) => {
    if (!t.due_date) return false;
    const d = new Date(t.due_date);
    return !Number.isNaN(d.getTime()) && d >= today && d <= weekFromNow;
  });

  const filteredFocusTasks = useMemo(() => {
    const base =
      taskFilter === "OVERDUE"
        ? overdueTasks
        : taskFilter === "IN_PROGRESS"
        ? inProgressTasks
        : taskFilter === "DUE_SOON"
        ? dueSoonTasks
        : pendingTasks;

    return [...base].sort((a, b) => {
      const da = a.due_date ? new Date(a.due_date).getTime() : Number.MAX_SAFE_INTEGER;
      const db = b.due_date ? new Date(b.due_date).getTime() : Number.MAX_SAFE_INTEGER;
      return da - db;
    });
  }, [taskFilter, overdueTasks, inProgressTasks, dueSoonTasks, pendingTasks]);

  const completionPercentage =
    myTasks.length > 0 ? Math.round((completedTasks.length / myTasks.length) * 100) : 0;

  const activeProjects = myProjects.filter(
    (p) => p.status !== "Completed" && p.status !== "Cancelled"
  );

  const unseenMentions = empId ? pmsStore.getUnseenMentionsForUser(empId) : [];

  // Task breakdown donut math
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const completedCount = completedTasks.length;
  const inProgressCount = inProgressTasks.length;
  const todoCount = Math.max(0, myTasks.length - completedCount - inProgressCount);

  const completedArc = myTasks.length > 0 ? (completedCount / myTasks.length) * circumference : 0;
  const inProgressArc = myTasks.length > 0 ? (inProgressCount / myTasks.length) * circumference : 0;
  const todoArc = myTasks.length > 0 ? (todoCount / myTasks.length) * circumference : 0;

  const handleStatusChange = async (taskId: string, nextStatus: TaskStatus) => {
    try {
      await pmsStore.updateTaskStatus(taskId, nextStatus);
      toast.success(`Updated status to ${nextStatus}`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to update task status.");
    }
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Greeting & Quick Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-[#1E1E4F]">
              Welcome back, {firstName}
            </h1>
            <Badge
              variant="outline"
              className="text-[11px] font-bold bg-[#E5E9F6] text-[#1E1E56] border-[#CAD4ED]"
            >
              {currentUser?.designation_name || currentUser?.role_code || "Team Member"}
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-[#55557A] mt-1 font-medium">
            Your assigned deliverables, active client engagements, and daily work queue.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to="/vault">
            <Button
              variant="secondary"
              size="sm"
              className="h-9 px-3.5 rounded-2xl bg-white hover:bg-[#E5E9F6] text-[#1E1E56] border border-[#CAD4ED] text-xs font-bold gap-1.5 cursor-pointer"
            >
              <KeyRound className="h-3.5 w-3.5 text-[#16A6A1]" />
              <span>Credential Vault</span>
            </Button>
          </Link>
          <Link to="/my-tasks">
            <Button
              size="sm"
              className="h-9 px-4 rounded-2xl bg-[#1E1E56] hover:bg-[#16A6A1] text-white text-xs font-bold gap-1.5 cursor-pointer"
            >
              <CheckSquare className="h-3.5 w-3.5" />
              <span>Open My Tasks ({pendingTasks.length})</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-[24px] bg-white border border-[#E6E4F0] p-5 flex items-center justify-between gap-3 hover:shadow-md transition-all">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E3E2F5] text-[#1E1E56]">
              <CheckSquare className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-semibold text-[#55557A] block truncate">
                Pending Tasks
              </span>
              <span className="text-2xl font-black text-[#1E1E4F] tracking-tight block mt-0.5">
                {pendingTasks.length}
              </span>
            </div>
          </div>
          <span className="text-[11px] font-bold text-[#0F766E] bg-[#2DD4BF]/15 border border-[#2DD4BF]/35 px-2.5 py-1 rounded-full shrink-0">
            {inProgressTasks.length} Active
          </span>
        </div>

        <div className="rounded-[24px] bg-white border border-[#E6E4F0] p-5 flex items-center justify-between gap-3 hover:shadow-md transition-all">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                overdueTasks.length > 0
                  ? "bg-rose-50 text-rose-600"
                  : "bg-[#E6F8F7] text-[#0F766E]"
              }`}
            >
              {overdueTasks.length > 0 ? (
                <AlertTriangle className="h-5 w-5" />
              ) : (
                <Clock className="h-5 w-5" />
              )}
            </div>
            <div className="min-w-0">
              <span className="text-xs font-semibold text-[#55557A] block truncate">
                {overdueTasks.length > 0 ? "Overdue Tasks" : "Due Within 7 Days"}
              </span>
              <span className="text-2xl font-black text-[#1E1E4F] tracking-tight block mt-0.5">
                {overdueTasks.length > 0 ? overdueTasks.length : dueSoonTasks.length}
              </span>
            </div>
          </div>
          <span
            className={`text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0 border ${
              overdueTasks.length > 0
                ? "bg-rose-50 text-rose-700 border-rose-200"
                : "bg-[#E5E9F6] text-[#1E1E56] border-[#CAD4ED]"
            }`}
          >
            {dueSoonTasks.length} Due Soon
          </span>
        </div>

        <div className="rounded-[24px] bg-white border border-[#E6E4F0] p-5 flex items-center justify-between gap-3 hover:shadow-md transition-all">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E3E2F5] text-[#1E1E56]">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-semibold text-[#55557A] block truncate">
                Completed Deliverables
              </span>
              <span className="text-2xl font-black text-[#1E1E4F] tracking-tight block mt-0.5">
                {completedTasks.length}
              </span>
            </div>
          </div>
          <span className="text-[11px] font-bold text-[#1E1E56] bg-[#E3E2F5] border border-[#E6E4F0] px-2.5 py-1 rounded-full shrink-0">
            {completionPercentage}% Done
          </span>
        </div>

        <div className="rounded-[24px] bg-white border border-[#E6E4F0] p-5 flex items-center justify-between gap-3 hover:shadow-md transition-all">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E3E2F5] text-[#1E1E56]">
              <Briefcase className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-semibold text-[#55557A] block truncate">
                Projects &amp; Clients
              </span>
              <span className="text-2xl font-black text-[#1E1E4F] tracking-tight block mt-0.5">
                {myProjects.length}P &bull; {myClients.length}C
              </span>
            </div>
          </div>
          <span className="text-[11px] font-bold text-[#1E1E56] bg-[#E3E2F5] border border-[#E6E4F0] px-2.5 py-1 rounded-full shrink-0">
            {activeProjects.length} Active
          </span>
        </div>
      </div>

      {/* Main Content Row: Priority Work Queue + Task Status Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: My Work Queue */}
        <div className="lg:col-span-8 rounded-[24px] bg-white border border-[#E6E4F0] p-6 shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-[#1E1E4F]">
                My Priority Deliverables
              </h2>
              <p className="text-[11px] text-[#55557A] mt-0.5">
                Update progress directly or open a deliverable to collaborate with your team.
              </p>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-[#F6F5FB] rounded-xl border border-[#E6E4F0] self-start">
              {(
                [
                  { id: "ALL_PENDING", label: `All (${pendingTasks.length})` },
                  { id: "OVERDUE", label: `Overdue (${overdueTasks.length})` },
                  { id: "DUE_SOON", label: `Due 7d (${dueSoonTasks.length})` },
                  { id: "IN_PROGRESS", label: `Active (${inProgressTasks.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTaskFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                    taskFilter === tab.id
                      ? "bg-[#1E1E56] text-white"
                      : "text-[#55557A] hover:text-[#1E1E4F]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredFocusTasks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E6E4F0] py-12 px-6 text-center space-y-2">
              <CheckCircle2 className="h-8 w-8 mx-auto text-[#16A6A1]" />
              <p className="text-xs font-bold text-[#1E1E4F]">No tasks in this queue</p>
              <p className="text-[11px] text-[#55557A]">
                {taskFilter === "ALL_PENDING"
                  ? "All assigned deliverable tasks are completed."
                  : "Switch filter or view all tasks in My Tasks."}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredFocusTasks.slice(0, 6).map((task) => {
                const isOverdue =
                  task.due_date && !Number.isNaN(new Date(task.due_date).getTime())
                    ? new Date(task.due_date) < today
                    : false;

                return (
                  <div
                    key={task.id}
                    className="rounded-2xl border border-[#E6E4F0] bg-white p-3.5 hover:border-[#1E1E56] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedTaskId(task.id)}
                      className="text-left flex items-start gap-3 min-w-0 flex-1 cursor-pointer group"
                    >
                      <span className="font-mono text-[10.5px] font-bold text-[#1E1E56] bg-[#E5E9F6] border border-[#CAD4ED] px-2 py-0.5 rounded-lg shrink-0 mt-0.5">
                        {task.task_code}
                      </span>
                      <div className="min-w-0 flex-1">
                        <span className="text-xs sm:text-sm font-bold text-[#1E1E4F] group-hover:text-[#16A6A1] transition-colors block truncate">
                          {task.title}
                        </span>
                        <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] text-[#55557A]">
                          <span className="truncate">{task.client_name || task.project_name || "General Practice"}</span>
                          <span>&bull;</span>
                          <span className={isOverdue ? "text-rose-600 font-bold" : ""}>
                            Due {formatDate(task.due_date)}
                          </span>
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      <Badge
                        variant={
                          task.priority === "Urgent"
                            ? "destructive"
                            : task.priority === "High"
                            ? "warning"
                            : "outline"
                        }
                        className="text-[10px] font-bold"
                      >
                        {task.priority}
                      </Badge>
                      <div className="w-36">
                        <CustomDropdown
                          value={task.status}
                          onChange={(val) => handleStatusChange(task.id, val as TaskStatus)}
                          options={statusNames.map((st) => ({ value: st, label: st }))}
                          triggerClassName="h-8 rounded-xl border-[#CAD4ED] text-[11px] font-bold"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}

              <div className="pt-1 flex justify-end">
                <Link
                  to="/my-tasks"
                  className="text-xs font-bold text-[#1E1E56] hover:text-[#16A6A1] inline-flex items-center gap-1"
                >
                  <span>View full My Tasks board</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Right: Workload Summary Donut */}
        <div className="lg:col-span-4 rounded-[24px] bg-white border border-[#E6E4F0] p-6 shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#1E1E4F]">My Workload Split</h2>
            <Link to="/my-tasks" className="text-xs font-bold text-[#1E1E56] hover:underline">
              Board &rarr;
            </Link>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-center gap-5 my-auto">
            <div className="relative h-36 w-36 shrink-0">
              <svg viewBox="0 0 132 132" className="h-full w-full -rotate-90">
                <circle
                  cx="66"
                  cy="66"
                  r={radius}
                  fill="none"
                  stroke="#E3E2F5"
                  strokeWidth="18"
                />
                {myTasks.length > 0 && (
                  <>
                    <circle
                      cx="66"
                      cy="66"
                      r={radius}
                      fill="none"
                      stroke="#1E1E56"
                      strokeWidth="18"
                      strokeDasharray={`${completedArc} ${circumference}`}
                      strokeDashoffset={0}
                    />
                    <circle
                      cx="66"
                      cy="66"
                      r={radius}
                      fill="none"
                      stroke="#2DD4BF"
                      strokeWidth="18"
                      strokeDasharray={`${inProgressArc} ${circumference}`}
                      strokeDashoffset={-completedArc}
                    />
                    <circle
                      cx="66"
                      cy="66"
                      r={radius}
                      fill="none"
                      stroke="#99F6E4"
                      strokeWidth="18"
                      strokeDasharray={`${todoArc} ${circumference}`}
                      strokeDashoffset={-(completedArc + inProgressArc)}
                    />
                  </>
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-black text-[#1E1E4F] leading-none">
                  {myTasks.length}
                </span>
                <span className="text-[10px] font-semibold text-[#55557A] mt-1">
                  Assigned
                </span>
              </div>
            </div>

            <div className="w-full space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-semibold text-[#1E1E4F]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#1E1E56]" />
                  Completed
                </span>
                <span className="font-mono font-bold text-[#55557A]">{completedCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-semibold text-[#1E1E4F]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#2DD4BF]" />
                  In Progress
                </span>
                <span className="font-mono font-bold text-[#55557A]">{inProgressCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-semibold text-[#1E1E4F]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#99F6E4]" />
                  Pending / Review
                </span>
                <span className="font-mono font-bold text-[#55557A]">{todoCount}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Assigned Projects & Assigned Clients */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-[24px] bg-white border border-[#E6E4F0] p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#1E1E4F]">My Assigned Projects</h2>
            <Link
              to="/my-projects"
              className="text-xs font-bold text-[#1E1E56] hover:underline flex items-center gap-1"
            >
              <span>View All ({myProjects.length})</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {myProjects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E6E4F0] p-8 text-center">
              <FolderGit2 className="h-8 w-8 mx-auto text-[#8E9FC8] mb-2" />
              <p className="text-xs font-bold text-[#1E1E4F]">No assigned projects yet</p>
              <p className="text-[11px] text-[#55557A] mt-0.5">
                Projects where you manage or hold tasks appear here automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {myProjects.slice(0, 4).map((p) => (
                <Link
                  key={p.id}
                  to={`/projects/${p.id}`}
                  className="rounded-2xl border border-[#E6E4F0] bg-white p-3.5 hover:border-[#1E1E56] transition-all flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E3E2F5] text-[#1E1E56]">
                      <FolderGit2 className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs sm:text-sm font-bold text-[#1E1E4F] truncate">
                        {p.project_name}
                      </h4>
                      <p className="text-[11px] text-[#55557A] truncate">
                        {p.client_name || "Internal Practice"} &bull; Due {formatDate(p.due_date)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10.5px] font-bold px-2.5 py-1 rounded-full bg-[#E5E9F6] text-[#1E1E56]">
                      {p.status}
                    </span>
                    <span className="font-mono text-[11px] font-bold text-[#0F766E] bg-[#E6F8F7] px-2 py-1 rounded-xl">
                      {p.progress_percentage}%
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-[24px] bg-white border border-[#E6E4F0] p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#1E1E4F]">My Assigned Clients</h2>
            <Link
              to="/my-clients"
              className="text-xs font-bold text-[#1E1E56] hover:underline flex items-center gap-1"
            >
              <span>View All ({myClients.length})</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {myClients.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E6E4F0] p-8 text-center">
              <Users2 className="h-8 w-8 mx-auto text-[#8E9FC8] mb-2" />
              <p className="text-xs font-bold text-[#1E1E4F]">No assigned clients yet</p>
              <p className="text-[11px] text-[#55557A] mt-0.5">
                Clients linked to your engagements or tasks will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {myClients.slice(0, 4).map((client) => (
                <Link
                  key={client.id}
                  to={`/clients/${client.id}`}
                  className="rounded-2xl border border-[#E6E4F0] bg-white p-3.5 hover:border-[#1E1E56] transition-all flex items-center justify-between gap-3 group"
                >
                  <div className="min-w-0">
                    <span className="text-xs sm:text-sm font-bold text-[#1E1E4F] group-hover:text-[#16A6A1] block truncate">
                      {client.client_name}
                    </span>
                    <span className="text-[11px] text-[#55557A] block truncate">
                      {client.client_code} &bull; {client.constitution}
                    </span>
                  </div>
                  <ChevronRight className="h-4 w-4 text-[#8E9FC8] group-hover:text-[#1E1E56] shrink-0" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Compulsory Mention Alert Popup */}
      <Dialog open={unseenMentions.length > 0} onOpenChange={() => {}}>
        <DialogContent
          hideCloseButton
          onEscapeKeyDown={(e) => e.preventDefault()}
          onPointerDownOutside={(e) => e.preventDefault()}
          className="max-w-lg rounded-[28px] border border-[#E6E4F0] bg-white p-6 shadow-2xl"
        >
          <DialogHeader className="space-y-1.5 pb-3 border-b border-[#E6E4F0]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="h-8 w-8 rounded-xl bg-[#E3E2F5] text-[#1E1E56] flex items-center justify-center shrink-0">
                  <AtSign className="h-4 w-4" />
                </span>
                <DialogTitle className="text-base font-extrabold text-[#1E1E4F]">
                  You Were Mentioned in a Comment
                </DialogTitle>
              </div>
              <Badge variant="default" className="rounded-full text-[10px]">
                {unseenMentions.length} Pending
              </Badge>
            </div>
            <DialogDescription className="text-xs text-[#55557A]">
              Please read the message below and click <strong>Seen Message</strong> to confirm receipt.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 max-h-[55vh] overflow-y-auto pr-1 py-1">
            {unseenMentions.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl border border-[#E6E4F0] bg-white p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-mono text-[10px] font-bold bg-[#1E1E56] text-white px-2 py-0.5 rounded-md">
                      {m.task_code || "TASK"}
                    </span>
                    <span className="text-xs font-extrabold text-[#1E1E4F]">
                      {m.task_title || "Task Comment"}
                    </span>
                  </div>
                  <span className="text-[10px] text-[#55557A]">
                    {formatDateTime(m.created_at)}
                  </span>
                </div>

                {m.project_name && (
                  <p className="text-[11px] font-semibold text-[#55557A]">
                    {m.project_name} &bull; Posted by{" "}
                    <strong className="text-[#1E1E4F]">{m.employee_name}</strong>
                  </p>
                )}

                <div className="rounded-xl border border-[#E6E4F0] bg-[#F6F5FB] px-3 py-2.5 text-xs text-[#1E1E4F] leading-relaxed whitespace-pre-wrap">
                  {renderCommentWithMentions(m.comment, employees)}
                </div>

                <div className="flex justify-end pt-1">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      pmsStore.markCommentSeenByUser(m.id);
                      toast.success("Message marked as Seen.");
                      setTick((t) => t + 1);
                    }}
                    className="h-9 px-4 rounded-xl bg-[#1E1E56] hover:bg-[#16A6A1] text-white text-xs font-bold gap-1.5 cursor-pointer"
                  >
                    <CheckCheck className="h-4 w-4" />
                    <span>Seen Message</span>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <TaskDetailDialog
        taskId={selectedTaskId}
        open={Boolean(selectedTaskId)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setSelectedTaskId(null);
        }}
        onUpdated={() => setTick((t) => t + 1)}
        readOnly={true}
      />
    </div>
  );
}
