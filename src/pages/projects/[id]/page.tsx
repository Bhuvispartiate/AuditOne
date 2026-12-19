import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckSquare,
  MessageSquare,
  Plus,
  User,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import { CustomDropdown } from "@/components/ui/custom-dropdown";
import { CustomDatePicker } from "@/components/ui/custom-date-picker";
import { pmsStore } from "@/lib/data/store";
import { isEmployeeRestricted, isProjectAssignedToEmployee, isTaskAssignedToEmployee } from "@/lib/access";
import { ProjectPriority, ProjectStatus, TaskStatus } from "@/types";
import { formatDate } from "@/lib/utils";
import { toast } from "sonner";
import { TaskDetailDialog } from "@/components/tasks/task-detail-dialog";

const PROJECT_STATUSES: ProjectStatus[] = [
  "Not Started",
  "In Progress",
  "Under Review",
  "On Hold",
  "Completed",
  "Cancelled",
];

export default function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const projectId = id || "";
  const [, setTick] = useState(0);

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeletingProject, setIsDeletingProject] = useState(false);

  // Add Task modal popup state
  const [isCreateTaskModalOpen, setIsCreateTaskModalOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDescription, setNewTaskDescription] = useState("");
  const [newTaskStartDate, setNewTaskStartDate] = useState("");
  const [newTaskDueDate, setNewTaskDueDate] = useState("");
  const [newTaskPriority, setNewTaskPriority] = useState<ProjectPriority>("Medium");
  const [newTaskAssigneeId, setNewTaskAssigneeId] = useState("");

  useEffect(() => {
    const unsub = pmsStore.subscribe(() => setTick((t) => t + 1));
    return unsub;
  }, []);

  const currentUser = pmsStore.getCurrentUser();
  const isEmployee = isEmployeeRestricted(currentUser);
  const empId = currentUser?.id || "";

  const project = pmsStore.getProjectById(projectId);
  const allStoreTasks = pmsStore.getTasks();
  const allProjectTasks = project ? pmsStore.getTasksByProjectId(project.id) : [];
  const tasks = isEmployee && project
    ? project.project_manager_id === empId
      ? allProjectTasks
      : allProjectTasks.filter((t) => isTaskAssignedToEmployee(t, empId))
    : allProjectTasks;
  const employees = pmsStore.getEmployees();
  const taskStatusNames = pmsStore.getTaskStatusNames();

  useEffect(() => {
    if (project) {
      setNewTaskStartDate(project.start_date || new Date().toISOString().slice(0, 10));
      setNewTaskDueDate(project.due_date || new Date().toISOString().slice(0, 10));
      setNewTaskAssigneeId(project.project_manager_id || employees[0]?.id || "");
    }
  }, [project?.id]);

  if (!project) {
    return (
      <div className="py-24 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Project Not Found</h2>
        <p className="text-xs text-slate-500">The requested project workspace does not exist.</p>
        <Link to={isEmployee ? "/my-projects" : "/projects"}>
          <Button variant="outline">Back to Projects</Button>
        </Link>
      </div>
    );
  }

  if (isEmployee && !isProjectAssignedToEmployee(project, empId, allStoreTasks)) {
    return (
      <div className="py-24 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Access Restricted</h2>
        <p className="text-xs text-slate-500">
          Employees can only view projects and tasks assigned to them.
        </p>
        <Link to="/projects">
          <Button variant="outline">Back to Assigned Projects</Button>
        </Link>
      </div>
    );
  }


  const handleOpenTask = (taskId: string) => {
    setSelectedTaskId(taskId);
    setIsTaskModalOpen(true);
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) {
      toast.error("Please enter a task title.");
      return;
    }
    const emp = employees.find((item) => item.id === newTaskAssigneeId);
    try {
      await pmsStore.addTask({
        title: newTaskTitle.trim(),
        project_id: project.id,
        project_name: project.project_name,
        assigned_employee_id: emp?.id || project.project_manager_id,
        assigned_employee_name: emp?.full_name || project.project_manager_name,
        priority: newTaskPriority,
        start_date: newTaskStartDate || project.start_date,
        due_date: newTaskDueDate || project.due_date,
        status: "To Do",
        description: newTaskDescription.trim() || `Deliverable task under ${project.project_name}.`,
        created_by: pmsStore.getCurrentUser().id,
        created_by_name: pmsStore.getCurrentUser().full_name,
      });
      setNewTaskTitle("");
      setNewTaskDescription("");
      setIsCreateTaskModalOpen(false);
      toast.success("Task created.");
      setTick((t) => t + 1);
    } catch (err: any) {
      toast.error(err?.message || "Failed to create task in database.");
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header Box */}
      <div className="rounded-[24px] border-[1.5px] border-slate-300 bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Link to={isEmployee ? "/my-projects" : "/projects"}>
              <Button variant="outline" size="icon" className="h-10 w-10 rounded-xl border-slate-300 shrink-0">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono text-[11px] font-bold text-[#111827] bg-slate-100 border border-slate-300 px-2.5 py-0.5 rounded-xl">
                  {project.project_code}
                </span>
                {project.client_id && (
                  <Link
                    to={`/clients/${project.client_id}`}
                    className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-slate-50 px-2.5 py-0.5 font-bold text-slate-700 hover:border-neutral-900"
                  >
                    <Building2 className="h-3 w-3 text-violet-600" />
                    <span>{project.client_name}</span>
                  </Link>
                )}
                <Badge variant={project.priority === "Urgent" ? "destructive" : "outline"} className="text-[10px]">
                  {project.priority} Priority
                </Badge>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827] mt-1">
                {project.project_name}
              </h1>
              <p className="text-xs text-[#6b7280] mt-1">
                {project.description || "Client -> Project -> Tasks -> Subtasks delivery workspace."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isEmployee ? (
              <>
                <Badge variant="outline" className="h-9 px-3.5 rounded-2xl text-xs font-bold bg-[#E5E9F6] text-[#1E1E56] border-[#CAD4ED]">
                  Assigned Project
                </Badge>
                <Badge variant={project.status === "Completed" ? "success" : "secondary"} className="h-9 px-3.5 rounded-2xl text-xs font-bold">
                  {project.status}
                </Badge>
              </>
            ) : (
              <>
                <div className="w-44">
                  <CustomDropdown
                    value={project.status}
                    onChange={async (val) => {
                      const nextStatus = val as ProjectStatus;
                      try {
                        await pmsStore.updateProject(project.id, { status: nextStatus });
                        toast.success(`Project status changed to ${nextStatus}`);
                      } catch (err: any) {
                        toast.error(err?.message || "Failed to update project status in database.");
                      }
                    }}
                    options={PROJECT_STATUSES.map((st) => ({ value: st, label: st }))}
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsDeleteModalOpen(true)}
                  className="h-9 rounded-xl border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700 text-xs font-bold gap-1.5 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete</span>
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Summary KPI Strip - 4 Clean Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-200">
          <div className="rounded-2xl border border-slate-300 bg-slate-50/70 p-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
              Start Date → Due Date
            </span>
            <span className="text-xs font-extrabold text-[#111827] mt-1 block">
              {formatDate(project.start_date)} → {formatDate(project.due_date)}
            </span>
          </div>
          <div className="rounded-2xl border border-slate-300 bg-slate-50/70 p-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
              Project Lead
            </span>
            <span className="text-xs font-extrabold text-[#111827] mt-1 block truncate">
              {project.project_manager_name || "Unassigned"}
            </span>
          </div>
          <div className="rounded-2xl border border-slate-300 bg-slate-50/70 p-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
              Completed Tasks
            </span>
            <span className="text-sm font-extrabold text-[#111827] mt-1 block">
              {tasks.filter((t) => t.status === "Completed").length}/{tasks.length} Done
            </span>
          </div>
          <div className="rounded-2xl border border-slate-300 bg-slate-50/70 p-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
              Completion Progress
            </span>
            <span className="text-sm font-extrabold text-[#111827] mt-1 block">
              {project.progress_percentage}% Complete
            </span>
          </div>
        </div>
      </div>

      {/* Project Tasks Header & Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
              <CheckSquare className="h-5 w-5 text-[#1E1E56]" />
              <span>Project Tasks ({tasks.length})</span>
            </h2>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Deliverables and operational tasks under this project workspace.
            </p>
          </div>
          {!isEmployee && (
            <Button
              type="button"
              onClick={() => {
                setNewTaskStartDate(project.start_date || new Date().toISOString().slice(0, 10));
                setNewTaskDueDate(project.due_date || new Date().toISOString().slice(0, 10));
                setNewTaskAssigneeId(project.project_manager_id || employees[0]?.id || "");
                setIsCreateTaskModalOpen(true);
              }}
              className="h-9 px-4 rounded-xl bg-[#1E1E56] hover:bg-[#16A6A1] text-white text-xs font-bold gap-1.5 shadow-xs cursor-pointer"
            >
              <Plus className="h-4 w-4 text-[#2DD4BF]" />
              <span>New Task</span>
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {tasks.map((task) => {
            return (
              <Card
                key={task.id}
                className="rounded-[24px] border border-slate-300 bg-white shadow-2xs hover:border-[#1E1E56] hover:shadow-md transition-all"
              >
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-lg">
                        {task.task_code}
                      </span>
                      <Badge variant={task.priority === "Urgent" ? "destructive" : "outline"} className="text-[10px]">
                        {task.priority}
                      </Badge>
                    </div>
                    {isEmployee && !isTaskAssignedToEmployee(task, empId) ? (
                      <Badge variant={task.status === "Completed" ? "success" : "secondary"} className="text-xs font-bold">
                        {task.status}
                      </Badge>
                    ) : (
                      <div className="w-36">
                        <CustomDropdown
                          value={task.status}
                          onChange={async (val) => {
                            const nextStatus = val as TaskStatus;
                            try {
                              await pmsStore.updateTaskStatus(task.id, nextStatus);
                              toast.success(`Task status updated to ${nextStatus}`);
                              setTick((t) => t + 1);
                            } catch (err: any) {
                              toast.error(err?.message || "Failed to update task status in database.");
                            }
                          }}
                          options={taskStatusNames.map((st) => ({ value: st, label: st }))}
                          triggerClassName="h-8 rounded-xl text-xs font-bold"
                        />
                      </div>
                    )}
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => handleOpenTask(task.id)}
                      className="text-left group block w-full"
                    >
                      <h3 className="text-base font-extrabold text-slate-900 group-hover:text-blue-700 transition-colors">
                        {task.title}
                      </h3>
                    </button>
                    {task.description && (
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">{task.description}</p>
                    )}
                  </div>

                  {/* Start Date -> Due Date & Assignee Box */}
                  <div className="grid grid-cols-3 gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-3 text-xs">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Start Date</span>
                      <span className="font-bold text-slate-800">
                        {formatDate(task.start_date || project.start_date)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Due Date</span>
                      <span className="font-bold text-slate-800">{formatDate(task.due_date)}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Assignee</span>
                      <span className="font-bold text-slate-800 truncate flex items-center gap-1">
                        <User className="h-3 w-3 text-slate-400 shrink-0" />
                        <span className="truncate">{task.assigned_employee_name || "Unassigned"}</span>
                      </span>
                    </div>
                  </div>

                  {/* Footer Actions */}
                  <div className="flex items-center justify-end pt-2 border-t border-slate-200 gap-2">
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleOpenTask(task.id)}
                        className="h-8 rounded-xl bg-[#1E1E56] hover:bg-[#16A6A1] text-white text-xs font-bold gap-1.5 shadow-xs cursor-pointer"
                      >
                        <Calendar className="h-3.5 w-3.5" />
                        <span>Task Overview</span>
                      </Button>
                      {!isEmployee && (
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          onClick={async () => {
                            try {
                              await pmsStore.deleteTask(task.id);
                              toast.success(`Deleted task ${task.task_code}`);
                              setTick((t) => t + 1);
                            } catch (err: any) {
                              toast.error(err?.message || "Failed to delete task from database.");
                            }
                          }}
                          className="h-8 w-8 rounded-xl border-rose-300 text-rose-600 hover:bg-rose-50 hover:text-rose-700 shrink-0 cursor-pointer"
                          title="Delete Task"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Task Overview Detail Modal */}
      <TaskDetailDialog
        taskId={selectedTaskId}
        open={isTaskModalOpen}
        onOpenChange={setIsTaskModalOpen}
        onUpdated={() => setTick((t) => t + 1)}
        readOnly={isEmployee}
      />

      {/* Create New Task Popup Modal */}
      <Dialog open={isCreateTaskModalOpen} onOpenChange={setIsCreateTaskModalOpen}>
        <DialogContent className="max-w-lg w-[94vw] rounded-[24px] border border-slate-300 bg-white p-6 shadow-2xl z-50">
          <DialogHeader className="pb-3 border-b border-slate-200">
            <DialogTitle className="text-lg font-black text-slate-900 tracking-tight">
              Create New Task
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Add a deliverable task under {project.project_name}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateTask} className="space-y-4 pt-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-900">
                Task Title <span className="text-rose-500">*</span>
              </label>
              <Input
                placeholder="e.g. GSTR-3B Liability Verification & Chalan Prep"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                className="h-10 rounded-xl border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:border-[#1E1E56]"
                required
                autoFocus
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <CustomDatePicker
                  label="Start Date"
                  value={newTaskStartDate}
                  onChange={(date) => setNewTaskStartDate(date)}
                />
              </div>
              <div className="space-y-1">
                <CustomDatePicker
                  label="Due Date"
                  value={newTaskDueDate}
                  onChange={(date) => setNewTaskDueDate(date)}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <CustomDropdown
                  label="Priority"
                  value={newTaskPriority}
                  onChange={(val) => setNewTaskPriority(val as ProjectPriority)}
                  options={[
                    { value: "Low", label: "Low Priority" },
                    { value: "Medium", label: "Medium Priority" },
                    { value: "High", label: "High Priority" },
                    { value: "Urgent", label: "Urgent Priority", badge: "Urgent" },
                  ]}
                />
              </div>
              <div className="space-y-1">
                <CustomDropdown
                  label="Assignee"
                  value={newTaskAssigneeId}
                  onChange={(val) => setNewTaskAssigneeId(val)}
                  options={employees.map((emp) => ({
                    value: emp.id,
                    label: emp.full_name,
                    badge: emp.designation_name || emp.employee_code,
                  }))}
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-900">Description (Optional)</label>
              <Textarea
                placeholder="Specific instructions or notes for this deliverable..."
                value={newTaskDescription}
                onChange={(e) => setNewTaskDescription(e.target.value)}
                className="rounded-xl border-slate-300 text-xs min-h-[70px] resize-none"
              />
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateTaskModalOpen(false)}
                className="h-9 px-4 rounded-xl border-slate-300 text-xs font-bold cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="h-9 px-5 rounded-xl bg-[#1E1E56] hover:bg-[#16A6A1] text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                Create Task
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Project Confirmation Modal */}
      <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
        <DialogContent className="max-w-md rounded-[20px]">
          <DialogHeader>
            <DialogTitle className="text-base font-extrabold text-slate-900">
              Delete Project
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Are you sure you want to delete{" "}
              <strong className="text-slate-900">{project.project_name}</strong> (
              {project.project_code})? Associated tasks will also be removed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsDeleteModalOpen(false)}
              disabled={isDeletingProject}
              className="rounded-xl text-xs font-bold"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={async () => {
                setIsDeletingProject(true);
                try {
                  await pmsStore.deleteProject(project.id);
                  toast.success(`Project "${project.project_name}" deleted.`);
                  navigate("/projects");
                } catch (err: any) {
                  toast.error(err?.message || "Failed to delete project.");
                  setIsDeletingProject(false);
                }
              }}
              disabled={isDeletingProject}
              className="rounded-xl text-xs font-bold gap-1.5"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{isDeletingProject ? "Deleting..." : "Delete Project"}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

