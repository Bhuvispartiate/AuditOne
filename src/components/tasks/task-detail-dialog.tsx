import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  Trash2,
  Pencil,
  Building2,
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { CustomDropdown } from "@/components/ui/custom-dropdown";
import { CustomDatePicker } from "@/components/ui/custom-date-picker";
import { pmsStore } from "@/lib/data/store";
import { ProjectPriority, Task, TaskStatus } from "@/types";
import { toast } from "sonner";
import { TaskDocumentsBox } from "./task-documents-box";
import { TaskCommentsBox } from "./task-comments-box";
import { EmployeeMultiSelect } from "./employee-multi-select";
import { isEmployeeRestricted, isTaskAssignedToEmployee } from "@/lib/access";

interface TaskDetailDialogProps {
  taskId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated?: () => void;
  readOnly?: boolean;
}

export function TaskDetailDialog({
  taskId,
  open,
  onOpenChange,
  onUpdated,
  readOnly,
}: TaskDetailDialogProps) {
  const [, setTick] = useState(0);
  const [viewingTaskId, setViewingTaskId] = useState<string | null>(taskId);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

  useEffect(() => {
    const unsub = pmsStore.subscribe(() => setTick((t) => t + 1));
    return unsub;
  }, []);

  useEffect(() => {
    if (open) {
      setViewingTaskId(taskId);
      setIsConfirmingDelete(false);
    }
  }, [taskId, open]);

  useEffect(() => {
    setIsConfirmingDelete(false);
  }, [viewingTaskId]);

  const activeId = viewingTaskId || taskId;
  const task = activeId ? pmsStore.getTaskById(activeId) : undefined;
  const project = task ? pmsStore.getProjectById(task.project_id) : undefined;
  const clients = pmsStore.getClients();
  const employees = pmsStore.getEmployees();
  const statusNames = pmsStore.getTaskStatusNames();
  const currentUser = pmsStore.getCurrentUser();
  const isReadOnly = Boolean(readOnly ?? isEmployeeRestricted(currentUser));
  const isAssignedToCurrent = Boolean(
    task && currentUser?.id && isTaskAssignedToEmployee(task, currentUser.id)
  );
  const canExecuteTask = !isReadOnly || isAssignedToCurrent;

  // Resolve allotted client for this task
  const allottedClient = useMemo(() => {
    if (!task) return undefined;
    if (task.client_id) {
      const match = clients.find((c) => c.id === task.client_id);
      if (match) return match;
    }
    if (task.client_name) {
      const cleanName = task.client_name.trim().toLowerCase();
      const match = clients.find(
        (c) =>
          c.client_name.trim().toLowerCase() === cleanName ||
          c.nick_name?.trim().toLowerCase() === cleanName ||
          c.legal_name?.trim().toLowerCase() === cleanName
      );
      if (match) return match;
    }
    if (project?.client_id) {
      const match = clients.find((c) => c.id === project.client_id);
      if (match) return match;
    }
    if (project?.client_name) {
      const cleanName = project.client_name.trim().toLowerCase();
      const match = clients.find(
        (c) =>
          c.client_name.trim().toLowerCase() === cleanName ||
          c.nick_name?.trim().toLowerCase() === cleanName ||
          c.legal_name?.trim().toLowerCase() === cleanName
      );
      if (match) return match;
    }
    // Also match project_name prefix (e.g. "ROHTI — Client Delivery Project" or "ROHTI - Client Delivery Project")
    const pName = task.project_name || project?.project_name;
    if (pName) {
      const prefix = pName.split(/[-—–]/)[0].trim().toLowerCase();
      if (prefix) {
        const match = clients.find(
          (c) =>
            c.client_name?.trim().toLowerCase() === prefix ||
            c.nick_name?.trim().toLowerCase() === prefix ||
            c.legal_name?.trim().toLowerCase() === prefix ||
            prefix.includes(c.client_name?.trim().toLowerCase()) ||
            c.client_name?.trim().toLowerCase().includes(prefix)
        );
        if (match) return match;
      }
    }
    return undefined;
  }, [task?.client_id, task?.client_name, task?.project_name, project?.client_id, project?.client_name, project?.project_name, clients]);

  // Build ancestor chain for hierarchical drill-down navigation (Task -> Subtask -> Sub-subtask)
  const ancestors = useMemo(() => {
    const chain: Task[] = [];
    const seen = new Set<string>();
    let currParentId = task?.parent_task_id;
    while (currParentId && !seen.has(currParentId)) {
      seen.add(currParentId);
      const parentObj = pmsStore.getTaskById(currParentId);
      if (!parentObj) break;
      chain.unshift(parentObj);
      currParentId = parentObj.parent_task_id;
    }
    return chain;
  }, [task?.id, task?.parent_task_id]);

  if (!task) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg rounded-[24px] border-[1.5px] border-slate-300">
          <DialogHeader>
            <DialogTitle>Task Overview</DialogTitle>
            <DialogDescription>Select a task to view its details, dates &amp; notes.</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    );
  }

  const notifyChange = () => {
    setTick((t) => t + 1);
    onUpdated?.();
  };

  const handleTaskUpdate = async (updates: Partial<typeof task>, message?: string) => {
    try {
      await pmsStore.updateTask(task.id, updates);
      if (message) toast.success(message);
      notifyChange();
    } catch (err: any) {
      toast.error(`Database error: ${err.message || "Failed to update task."}`);
    }
  };

  const handleExecuteDelete = async () => {
    if (!task) return;
    try {
      await pmsStore.deleteTask(task.id);
      toast.success(`Deleted ${task.task_code}`);
      setIsConfirmingDelete(false);
      onOpenChange(false);
      notifyChange();
    } catch (err: any) {
      toast.error(`Database error: ${err.message || "Failed to delete task."}`);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto rounded-[24px] border-[1.5px] border-slate-300 bg-[#f8f9fc] p-6">
        <DialogHeader className="space-y-2 pb-4 border-b border-slate-300">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pr-10">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold rounded-full border border-neutral-900 bg-neutral-900 px-2.5 py-0.5 text-white">
                  {task.task_code}
                </span>
                <DialogTitle className="text-xl font-extrabold text-[#111827]">{task.title}</DialogTitle>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start shrink-0 mr-4">
              <Badge variant={task.status === "Completed" ? "success" : "secondary"} className="text-xs">
                {task.status}
              </Badge>
              {isReadOnly && (
                <Badge
                  variant="outline"
                  className={
                    isAssignedToCurrent
                      ? "text-[11px] bg-[#E5E9F6] text-[#1E1E56] border-[#CAD4ED]"
                      : "text-[11px] bg-slate-50 text-slate-600 border-slate-300"
                  }
                >
                  {isAssignedToCurrent ? "Assigned Execution" : "View Only"}
                </Badge>
              )}
              {!isReadOnly && (
                <>
                  {isConfirmingDelete ? (
                    <div className="flex items-center gap-1.5 bg-rose-50 border border-rose-200 p-0.5 rounded-xl animate-in fade-in">
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleExecuteDelete}
                        className="h-7 px-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold"
                      >
                        Confirm Delete?
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setIsConfirmingDelete(false)}
                        className="h-7 px-2 rounded-lg text-slate-600 hover:text-slate-900 text-[11px] font-bold"
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setIsConfirmingDelete(true)}
                      className="h-8 px-2.5 rounded-xl border-rose-300 text-rose-600 hover:bg-rose-50 hover:text-rose-700 text-xs font-bold gap-1"
                      title="Delete Task"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </Button>
                  )}
                </>
              )}
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-5 pt-2">
          {/* BOX 1: Overview, Schedule, Due Dates, Status, Priority & Assignee */}
          <div className="rounded-[20px] border-[1.5px] border-slate-300 bg-white p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-[#1E1E56]" />
                <span>Task Overview &amp; Schedule</span>
              </h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
              {/* 1. Allotted Client */}
              <div className="space-y-1">
                <CustomDropdown
                  label="Allotted Client"
                  value={allottedClient?.id || task.client_id || project?.client_id || ""}
                  disabled={isReadOnly}
                  options={[
                    { value: "", label: "-- Select Client --" },
                    ...clients.map((c) => ({ value: c.id, label: c.client_name })),
                  ]}
                  onChange={async (newCId) => {
                    if (!newCId) return;
                    try {
                      await pmsStore.allotClientToTask(task.id, newCId);
                      toast.success("Client allotted to task successfully");
                      notifyChange();
                    } catch (err: any) {
                      toast.error(err?.message || "Failed to allot client");
                    }
                  }}
                  searchable
                  placeholder="Select Client..."
                />
              </div>

              {/* Status */}
              <div className="space-y-1">
                <CustomDropdown
                  label="Status"
                  value={task.status}
                  disabled={!canExecuteTask}
                  options={statusNames.map((st) => ({ value: st, label: st }))}
                  onChange={(val) =>
                    handleTaskUpdate(
                      { status: val as TaskStatus },
                      `Status updated to ${val}`
                    )
                  }
                />
              </div>

              {/* Start Date */}
              <div className="space-y-1">
                <CustomDatePicker
                  label="Start Date"
                  value={task.start_date || task.created_at.slice(0, 10)}
                  disabled={isReadOnly}
                  onChange={(dateStr) =>
                    handleTaskUpdate({ start_date: dateStr }, "Start date updated")
                  }
                />
              </div>

              {/* Due Date */}
              <div className="space-y-1">
                <CustomDatePicker
                  label="Due Date"
                  value={task.due_date}
                  disabled={isReadOnly}
                  onChange={(dateStr) =>
                    handleTaskUpdate({ due_date: dateStr }, "Due date updated")
                  }
                />
              </div>

              {/* Priority */}
              <div className="space-y-1">
                <CustomDropdown
                  label="Priority"
                  value={task.priority}
                  disabled={isReadOnly}
                  options={[
                    { value: "Low", label: "Low" },
                    { value: "Medium", label: "Medium" },
                    { value: "High", label: "High" },
                    { value: "Urgent", label: "Urgent" },
                  ]}
                  onChange={(val) =>
                    handleTaskUpdate({ priority: val as ProjectPriority }, "Priority updated")
                  }
                />
              </div>

              {/* Assigned Team Members */}
              <div className="space-y-1 col-span-full">
                <EmployeeMultiSelect
                  employees={employees}
                  selectedEmployeeIds={
                    task.assigned_employee_ids && task.assigned_employee_ids.length > 0
                      ? task.assigned_employee_ids
                      : (task.assigned_employee_id ? [task.assigned_employee_id] : [])
                  }
                  readOnly={isReadOnly}
                  onChange={(ids, emps) => {
                    handleTaskUpdate(
                      {
                        assigned_employee_id: ids[0] || "",
                        assigned_employee_name: emps.map((e) => e.full_name).join(", ") || "Unassigned",
                        assigned_employee_ids: ids,
                        assigned_employees: emps.map((e) => ({
                          id: e.id,
                          full_name: e.full_name,
                          designation: e.designation_name || e.employee_code,
                          email: e.email,
                        })),
                      },
                      "Assignees updated"
                    );
                  }}
                  label="Assigned Team Members"
                  placeholder="Search and assign team members..."
                />
              </div>
            </div>
          </div>

          {/* Documents Box */}
          <TaskDocumentsBox task={task} onChanged={notifyChange} readOnly={isReadOnly} />

          {/* Collaboration & Comments Box */}
          <TaskCommentsBox
            taskId={task.id}
            assignedEmployeeId={task.assigned_employee_id}
            onUpdated={notifyChange}
            readOnly={!canExecuteTask}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
