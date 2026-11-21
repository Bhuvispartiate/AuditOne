import React, { useState, useMemo } from "react";
import {
  CheckSquare,
  Search,
  Calendar,
  History,
  AlertCircle,
  Send,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { pmsStore } from "@/lib/data/store";
import { Task } from "@/types";
import { toast } from "sonner";

export function ClientTasksPage() {
  const currentUser = pmsStore.getCurrentUser();
  const clientId = currentUser?.client_id;
  const client = clientId ? pmsStore.getClientById(clientId) : null;

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>("ALL");
  const [selectedTaskForUpdate, setSelectedTaskForUpdate] = useState<Task | null>(null);
  const [selectedTaskForHistory, setSelectedTaskForHistory] = useState<Task | null>(null);

  // Update dialog state
  const [newStatus, setNewStatus] = useState<string>("");
  const [statusComment, setStatusComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Client's projects & tasks
  const projects = useMemo(() => {
    if (!clientId) return [];
    return pmsStore.getProjects().filter((p) => p.client_id === clientId);
  }, [clientId]);

  const projectMap = useMemo(() => {
    const map = new Map<string, string>();
    projects.forEach((p) => map.set(p.id, p.project_name));
    return map;
  }, [projects]);

  const projectIds = useMemo(() => new Set(projects.map((p) => p.id)), [projects]);

  const clientTasks = useMemo(() => {
    if (!clientId) return [];
    return pmsStore.getTasks().filter((t) => projectIds.has(t.project_id));
  }, [projectIds, clientId]);

  const activities = useMemo(() => {
    if (!clientId) return [];
    return pmsStore.getClientTaskActivities(clientId);
  }, [clientId, selectedTaskForUpdate, selectedTaskForHistory]);

  // Filter tasks
  const filteredTasks = useMemo(() => {
    return clientTasks.filter((task) => {
      const matchesSearch =
        task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        task.task_code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (task.description && task.description.toLowerCase().includes(searchQuery.toLowerCase()));

      let matchesStatus = true;
      if (selectedStatusFilter === "PENDING") {
        matchesStatus = task.status !== "DONE" && task.status !== "Completed";
      } else if (selectedStatusFilter === "DONE") {
        matchesStatus = task.status === "DONE" || task.status === "Completed";
      } else if (selectedStatusFilter !== "ALL") {
        matchesStatus = task.status === selectedStatusFilter;
      }

      return matchesSearch && matchesStatus;
    });
  }, [clientTasks, searchQuery, selectedStatusFilter]);

  // Open Update Dialog
  const handleOpenUpdateModal = (task: Task) => {
    setSelectedTaskForUpdate(task);
    setNewStatus(task.status);
    setStatusComment("");
  };

  // Submit client status update
  const handleSaveStatusUpdate = async () => {
    if (!selectedTaskForUpdate || !clientId) return;
    if (newStatus === selectedTaskForUpdate.status && !statusComment.trim()) {
      toast.info("No status change or comment provided.");
      setSelectedTaskForUpdate(null);
      return;
    }

    try {
      setIsSubmitting(true);
      const prevStatus = selectedTaskForUpdate.status;

      // Update task in PMS store
      await pmsStore.updateTask(selectedTaskForUpdate.id, {
        status: newStatus,
      });

      // Record audit activity log in DB & store
      await pmsStore.addClientTaskActivity({
        taskId: selectedTaskForUpdate.id,
        clientId: clientId,
        oldStatus: prevStatus,
        newStatus: newStatus,
        remarks: statusComment.trim() || undefined,
      });

      toast.success(`Task ${selectedTaskForUpdate.task_code} status updated to ${newStatus}`);
      setSelectedTaskForUpdate(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to update task status");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Get activities for a specific task
  const getTaskActivities = (taskId: string) => {
    return activities.filter((a) => a.task_id === taskId);
  };

  if (!client) {
    return (
      <div className="p-8 text-center max-w-lg mx-auto">
        <AlertCircle className="h-10 w-10 text-amber-500 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-slate-800">No Client Association</h2>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Project Tasks & Milestones</h1>
            <Badge className="bg-[#19196F] text-white text-xs">{clientTasks.length} Assigned</Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Review live deliverables, monitor execution progress, and update status on client-assigned tasks.
          </p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search by task title, code, or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9 text-xs rounded-xl border-slate-200"
          />
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto">
          {[
            { id: "ALL", label: "All Tasks" },
            { id: "PENDING", label: "Pending" },
            { id: "In Progress", label: "In Progress" },
            { id: "Under Review", label: "Review" },
            { id: "DONE", label: "Completed" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedStatusFilter(tab.id)}
              className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors shrink-0 ${
                selectedStatusFilter === tab.id
                  ? "bg-[#19196F] text-white font-bold"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Task List Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                <th className="py-3 px-4">Task Particulars</th>
                <th className="py-3 px-4">Project</th>
                <th className="py-3 px-4">Assigned Member</th>
                <th className="py-3 px-4">Timeline</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTasks.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <CheckSquare className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                    No tasks match the active search or status criteria.
                  </td>
                </tr>
              ) : (
                filteredTasks.map((task) => {
                  const taskLogs = getTaskActivities(task.id);
                  const isDone = task.status === "DONE" || task.status === "Completed";

                  return (
                    <tr key={task.id} className="hover:bg-slate-50/80 transition-colors">
                      {/* Task Particulars */}
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[10px] text-blue-700 font-bold bg-blue-50 px-1.5 py-0.5 rounded">
                            {task.task_code || "TASK"}
                          </span>
                        </div>
                        <h4 className="font-bold text-slate-800 text-xs mt-1 leading-snug">{task.title}</h4>
                        {task.description && (
                          <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{task.description}</p>
                        )}
                      </td>

                      {/* Project */}
                      <td className="py-3.5 px-4 text-slate-700">
                        <span className="font-semibold block truncate max-w-[150px]">
                          {projectMap.get(task.project_id) || task.project_name || "General Engagement"}
                        </span>
                      </td>

                      {/* Assigned Member */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2 text-slate-700">
                          <div className="h-6 w-6 rounded-full bg-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-600">
                            {task.assigned_employee_name?.slice(0, 1) || "E"}
                          </div>
                          <span className="truncate max-w-[120px]">
                            {task.assigned_employee_name || "Practice Team"}
                          </span>
                        </div>
                      </td>

                      {/* Timeline */}
                      <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                        <div className="flex items-center gap-1 text-[11px]">
                          <Calendar className="h-3 w-3 text-slate-400" />
                          <span>Due: {task.due_date ? task.due_date.slice(0, 10) : "Open"}</span>
                        </div>
                      </td>

                      {/* Priority */}
                      <td className="py-3.5 px-4">
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-semibold ${
                            task.priority === "Urgent" || task.priority === "High"
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : task.priority === "Medium"
                              ? "bg-amber-50 text-amber-700 border-amber-200"
                              : "bg-slate-100 text-slate-700 border-slate-200"
                          }`}
                        >
                          {task.priority || "Low"}
                        </Badge>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        <Badge
                          className={`text-[10px] font-bold ${
                            isDone
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : task.status === "Under Review" || task.status === "Review"
                              ? "bg-purple-50 text-purple-700 border border-purple-200"
                              : task.status === "In Progress"
                              ? "bg-blue-50 text-blue-700 border border-blue-200"
                              : "bg-slate-100 text-slate-700 border border-slate-200"
                          }`}
                        >
                          {task.status}
                        </Badge>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleOpenUpdateModal(task)}
                          className="h-7 text-xs px-2.5 rounded-lg border-blue-300 text-blue-700 hover:bg-blue-50"
                        >
                          Update Status
                        </Button>
                        {taskLogs.length > 0 && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setSelectedTaskForHistory(task)}
                            className="h-7 w-7 p-0 rounded-lg text-slate-500 hover:text-slate-800"
                            title="View Audit Activity Logs"
                          >
                            <History className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* STATUS UPDATE MODAL                                                       */}
      {/* ========================================================================= */}
      <Dialog open={!!selectedTaskForUpdate} onOpenChange={(open) => !open && setSelectedTaskForUpdate(null)}>
        <DialogContent className="max-w-md rounded-2xl p-5 bg-white border-slate-200">
          <DialogHeader className="border-b border-slate-100 pb-3">
            <DialogTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <CheckSquare className="h-4 w-4 text-[#19196F]" />
              Update Task Status
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              {selectedTaskForUpdate?.task_code} &bull; {selectedTaskForUpdate?.title}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-xs">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Current Status: <span className="text-[#19196F]">{selectedTaskForUpdate?.status}</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { value: "In Progress", label: "In Progress" },
                  { value: "Under Review", label: "Under Review" },
                  { value: "Completed", label: "Completed" },
                  { value: "DONE", label: "Mark Done" },
                ].map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => setNewStatus(s.value)}
                    className={`p-2.5 rounded-xl border text-left font-medium transition-all ${
                      newStatus === s.value
                        ? "border-[#19196F] bg-blue-50 text-[#19196F] font-bold shadow-xs"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Remarks / Handover Notes (Optional)
              </label>
              <Textarea
                rows={3}
                placeholder="Add any comments or notes regarding deliverable review..."
                value={statusComment}
                onChange={(e) => setStatusComment(e.target.value)}
                className="text-xs rounded-xl border-slate-200"
              />
            </div>
          </div>

          <DialogFooter className="pt-2 border-t border-slate-100">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedTaskForUpdate(null)}
              className="text-xs rounded-xl border-slate-200"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleSaveStatusUpdate}
              disabled={isSubmitting}
              className="text-xs rounded-xl bg-[#19196F] hover:bg-[#24248E] text-white"
            >
              <Send className="h-3.5 w-3.5 mr-1" />
              {isSubmitting ? "Updating..." : "Save Status"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ========================================================================= */}
      {/* AUDIT LOG MODAL                                                           */}
      {/* ========================================================================= */}
      <Dialog open={!!selectedTaskForHistory} onOpenChange={(open) => !open && setSelectedTaskForHistory(null)}>
        <DialogContent className="max-w-md rounded-2xl p-5 bg-white border-slate-200">
          <DialogHeader className="border-b border-slate-100 pb-3">
            <DialogTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <History className="h-4 w-4 text-[#19196F]" />
              Task Activity Audit Trail
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              {selectedTaskForHistory?.task_code} &bull; Historical status updates
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-3 max-h-80 overflow-y-auto text-xs">
            {selectedTaskForHistory &&
              getTaskActivities(selectedTaskForHistory.id).map((act) => (
                <div key={act.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-slate-800">{act.user_name || "Client User"}</span>
                    <span className="text-[10px] text-slate-400">
                      {act.changed_at ? new Date(act.changed_at).toLocaleString("en-IN") : "Recent"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
                    <span className="font-mono bg-slate-200 px-1 rounded">{act.old_status || "—"}</span>
                    <span>&rarr;</span>
                    <span className="font-mono bg-blue-100 text-blue-800 px-1 rounded font-bold">
                      {act.new_status}
                    </span>
                  </div>
                  {act.remarks && <p className="text-[11px] text-slate-500 italic mt-1">"{act.remarks}"</p>}
                </div>
              ))}
          </div>

          <DialogFooter className="pt-2 border-t border-slate-100">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setSelectedTaskForHistory(null)}
              className="text-xs rounded-xl border-slate-200 w-full"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
