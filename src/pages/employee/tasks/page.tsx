import React, { useEffect, useMemo, useState } from "react";
import {
  CheckSquare,
  Search,
  Calendar,
  Columns3,
  List,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Building2,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { CustomDropdown } from "@/components/ui/custom-dropdown";
import { TaskDetailDialog } from "@/components/tasks/task-detail-dialog";
import { pmsStore } from "@/lib/data/store";
import { isTaskAssignedToEmployee } from "@/lib/access";
import { getStyleForColor } from "@/lib/task-status-styles";
import { formatDate } from "@/lib/utils";
import { Task, TaskStatus } from "@/types";
import { toast } from "sonner";

export default function EmployeeTasksPage() {
  const [, setTick] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState<"board" | "list">("board");
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<string | null>(null);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);

  useEffect(() => {
    return pmsStore.subscribe(() => setTick((t) => t + 1));
  }, []);

  const currentUser = pmsStore.getCurrentUser();
  const empId = currentUser?.id || "";

  const allTasks = pmsStore.getTasks();
  const projects = pmsStore.getProjects();
  const taskStatuses = pmsStore.getTaskStatuses();
  const statusNames = pmsStore.getTaskStatusNames();

  const myTasks = useMemo(
    () => allTasks.filter((t) => isTaskAssignedToEmployee(t, empId)),
    [allTasks, empId]
  );

  const completedStatusLabels = useMemo(
    () => new Set(taskStatuses.filter((s) => s.isCompleted).map((s) => s.label)),
    [taskStatuses]
  );

  const isDone = (status: string) =>
    status === "Completed" || completedStatusLabels.has(status);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return myTasks.filter((t) => {
      const parentProj = projects.find((p) => p.id === t.project_id);
      const clientName = (t.client_name || parentProj?.client_name || "").toLowerCase();
      const matchesSearch =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.task_code.toLowerCase().includes(q) ||
        clientName.includes(q) ||
        (t.project_name || "").toLowerCase().includes(q);
      const matchesStatus = statusFilter === "ALL" || t.status === statusFilter;
      const matchesPriority = priorityFilter === "ALL" || t.priority === priorityFilter;
      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [myTasks, projects, search, statusFilter, priorityFilter]);

  const totalCount = myTasks.length;
  const inProgressCount = myTasks.filter((t) => t.status === "In Progress").length;
  const completedCount = myTasks.filter((t) => isDone(t.status)).length;
  const overdueCount = myTasks.filter((t) => {
    if (isDone(t.status) || !t.due_date) return false;
    const d = new Date(t.due_date);
    return !Number.isNaN(d.getTime()) && d < today;
  }).length;

  const handleStatusChange = async (task: Task, nextStatus: TaskStatus) => {
    if (task.status === nextStatus) return;
    try {
      await pmsStore.updateTaskStatus(task.id, nextStatus);
      toast.success(`Moved ${task.task_code} to ${nextStatus}`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to update task status.");
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1E1E4F]">
            My Assigned Tasks
          </h1>
          <p className="text-xs sm:text-sm text-[#55557A] mt-1">
            Execute assigned deliverables, update progress status, and collaborate via task comments.
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 p-1 bg-white rounded-2xl border border-[#E6E4F0] shadow-2xs self-start">
          <button
            type="button"
            onClick={() => setViewMode("board")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              viewMode === "board"
                ? "bg-[#1E1E56] text-white"
                : "text-[#55557A] hover:text-[#1E1E4F]"
            }`}
          >
            <Columns3 className="h-3.5 w-3.5" />
            <span>Status Board</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              viewMode === "list"
                ? "bg-[#1E1E56] text-white"
                : "text-[#55557A] hover:text-[#1E1E4F]"
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span>List View</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="rounded-[24px] border border-[#E6E4F0] bg-white shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#55557A]">
                Total Assigned
              </span>
              <div className="text-2xl font-black text-[#1E1E4F] mt-0.5">{totalCount}</div>
            </div>
            <div className="h-10 w-10 rounded-2xl bg-[#E5E9F6] text-[#1E1E56] flex items-center justify-center">
              <CheckSquare className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[24px] border border-[#E6E4F0] bg-white shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#55557A]">
                In Progress
              </span>
              <div className="text-2xl font-black text-[#0F766E] mt-0.5">{inProgressCount}</div>
            </div>
            <div className="h-10 w-10 rounded-2xl bg-[#E6F8F7] text-[#16A6A1] flex items-center justify-center">
              <Clock className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[24px] border border-[#E6E4F0] bg-white shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#55557A]">
                Overdue
              </span>
              <div className="text-2xl font-black text-rose-600 mt-0.5">{overdueCount}</div>
            </div>
            <div className="h-10 w-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[24px] border border-[#E6E4F0] bg-white shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#55557A]">
                Completed
              </span>
              <div className="text-2xl font-black text-[#1E1E4F] mt-0.5">{completedCount}</div>
            </div>
            <div className="h-10 w-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="rounded-[20px] border border-[#E6E4F0] bg-white shadow-2xs">
        <CardContent className="p-4 flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              type="search"
              placeholder="Search by task code, title, client, or project..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 h-10 rounded-xl border-slate-300 text-xs font-medium"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-44">
              <CustomDropdown
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: "ALL", label: "All Statuses" },
                  ...statusNames.map((st) => ({ value: st, label: st })),
                ]}
                triggerClassName="h-10 rounded-xl text-xs font-semibold"
              />
            </div>
            <div className="w-40">
              <CustomDropdown
                value={priorityFilter}
                onChange={setPriorityFilter}
                options={[
                  { value: "ALL", label: "All Priorities" },
                  { value: "Urgent", label: "Urgent" },
                  { value: "High", label: "High" },
                  { value: "Medium", label: "Medium" },
                  { value: "Low", label: "Low" },
                ]}
                triggerClassName="h-10 rounded-xl text-xs font-semibold"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Board or List View */}
      {filteredTasks.length === 0 ? (
        <Card className="rounded-[24px] border border-[#E6E4F0] bg-white">
          <CardContent className="py-16 text-center space-y-2">
            <CheckSquare className="h-9 w-9 mx-auto text-[#8E9FC8]" />
            <p className="text-sm font-bold text-[#1E1E4F]">No assigned tasks found</p>
            <p className="text-xs text-[#55557A]">
              {myTasks.length === 0
                ? "Tasks assigned to you by your manager or partner will appear here."
                : "No tasks match your current search or filter criteria."}
            </p>
          </CardContent>
        </Card>
      ) : viewMode === "board" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {taskStatuses.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.label);
            const style = getStyleForColor(col.color);
            const isOver = dragOverStatus === col.label;

            return (
              <div
                key={col.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverStatus(col.label);
                }}
                onDragLeave={() => setDragOverStatus(null)}
                onDrop={async (e) => {
                  e.preventDefault();
                  setDragOverStatus(null);
                  if (!draggingTaskId) return;
                  const dragged = myTasks.find((t) => t.id === draggingTaskId);
                  setDraggingTaskId(null);
                  if (dragged) {
                    await handleStatusChange(dragged, col.label as TaskStatus);
                  }
                }}
                className={`rounded-[22px] border p-3.5 space-y-3 transition-colors min-h-[240px] ${
                  isOver
                    ? "border-[#16A6A1] bg-[#E6F8F7]/40"
                    : "border-[#E6E4F0] bg-[#F6F5FB]/60"
                }`}
              >
                <div className="flex items-center justify-between px-1">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${style.pillClass}`}
                  >
                    <span className={`h-2 w-2 rounded-full ${style.dotClass}`} />
                    {col.label}
                  </span>
                  <span className="font-mono text-xs font-bold text-[#55557A] bg-white px-2 py-0.5 rounded-lg border border-[#E6E4F0]">
                    {colTasks.length}
                  </span>
                </div>

                {colTasks.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#CAD4ED] bg-white/60 py-8 px-3 text-center text-[11px] text-[#55557A]">
                    Drop tasks here
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {colTasks.map((task) => {
                      const parentProj = projects.find((p) => p.id === task.project_id);
                      const clientLabel = task.client_name || parentProj?.client_name;
                      const isOverdue =
                        !isDone(task.status) &&
                        task.due_date &&
                        !Number.isNaN(new Date(task.due_date).getTime()) &&
                        new Date(task.due_date) < today;

                      return (
                        <div
                          key={task.id}
                          draggable
                          onDragStart={() => setDraggingTaskId(task.id)}
                          onDragEnd={() => {
                            setDraggingTaskId(null);
                            setDragOverStatus(null);
                          }}
                          onClick={() => setActiveTaskId(task.id)}
                          className="rounded-2xl border border-[#E6E4F0] bg-white p-3.5 space-y-2.5 hover:border-[#1E1E56] hover:shadow-sm transition-all cursor-grab active:cursor-grabbing"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[10.5px] font-bold text-[#1E1E56] bg-[#E5E9F6] px-2 py-0.5 rounded-lg">
                              {task.task_code}
                            </span>
                            <Badge
                              variant={
                                task.priority === "Urgent"
                                  ? "destructive"
                                  : task.priority === "High"
                                  ? "warning"
                                  : "outline"
                              }
                              className="text-[9.5px] font-bold"
                            >
                              {task.priority}
                            </Badge>
                          </div>

                          <h4 className="text-xs sm:text-sm font-extrabold text-[#1E1E4F] leading-snug">
                            {task.title}
                          </h4>

                          {clientLabel && (
                            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#55557A]">
                              <Building2 className="h-3 w-3 text-[#16A6A1] shrink-0" />
                              <span className="truncate">{clientLabel}</span>
                            </div>
                          )}

                          <div
                            className="pt-2 border-t border-[#F6F5FB] flex items-center justify-between gap-2"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <span
                              className={`inline-flex items-center gap-1 text-[10.5px] font-semibold ${
                                isOverdue ? "text-rose-600 font-bold" : "text-[#55557A]"
                              }`}
                            >
                              <Calendar className="h-3 w-3" />
                              {formatDate(task.due_date)}
                            </span>
                            <div className="w-32">
                              <CustomDropdown
                                value={task.status}
                                onChange={(val) =>
                                  handleStatusChange(task, val as TaskStatus)
                                }
                                options={statusNames.map((st) => ({ value: st, label: st }))}
                                triggerClassName="h-7 rounded-lg border-[#CAD4ED] text-[10.5px] font-bold"
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTasks.map((task) => {
            const parentProj = projects.find((p) => p.id === task.project_id);
            const clientLabel = task.client_name || parentProj?.client_name;
            return (
              <Card
                key={task.id}
                onClick={() => setActiveTaskId(task.id)}
                className="rounded-[22px] border border-[#E6E4F0] bg-white hover:border-[#1E1E56] hover:shadow-md transition-all cursor-pointer"
              >
                <CardContent className="p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#1E1E56] bg-[#E5E9F6] px-2.5 py-0.5 rounded-lg">
                        {task.task_code}
                      </span>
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
                    </div>
                    <div className="w-36" onClick={(e) => e.stopPropagation()}>
                      <CustomDropdown
                        value={task.status}
                        onChange={(val) => handleStatusChange(task, val as TaskStatus)}
                        options={statusNames.map((st) => ({ value: st, label: st }))}
                        triggerClassName="h-8 rounded-xl border-[#CAD4ED] text-xs font-bold"
                      />
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-[#1E1E4F]">
                      {task.title}
                    </h3>
                    {task.description && (
                      <p className="text-xs text-[#55557A] mt-1 line-clamp-2">
                        {task.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#F6F5FB] text-xs text-[#55557A]">
                    <span className="truncate font-semibold">
                      {clientLabel || task.project_name || "General Practice"}
                    </span>
                    <span className="shrink-0 font-medium">
                      Due {formatDate(task.due_date)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <TaskDetailDialog
        taskId={activeTaskId}
        open={Boolean(activeTaskId)}
        onOpenChange={(open) => {
          if (!open) setActiveTaskId(null);
        }}
        onUpdated={() => setTick((t) => t + 1)}
        readOnly={true}
      />
    </div>
  );
}
