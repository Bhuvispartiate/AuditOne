import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckSquare,
  Columns3,
  ExternalLink,
  Layers,
  ListChecks,
  Mail,
  Pencil,
  Phone,
  Plus,
  Trash2,
  User,
  Users2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { pmsStore } from "@/lib/data/store";
import {
  Client,
  Employee,
  Project,
  ProjectPriority,
  ServiceEngagement,
  Task,
  TaskStatus,
  TaskStatusConfig,
  WorkflowMilestoneTemplate,
  WorkflowProjectTaskTemplate,
  WorkflowStageTemplate,
  WorkflowSubtaskTemplate,
  WorkflowTemplate,
} from "@/types";
import { toast } from "sonner";
import { StageTasksDialog } from "./stage-tasks-dialog";

interface StageKanbanBoardProps {
  workflow: WorkflowTemplate;
  milestones: WorkflowMilestoneTemplate[];
  employees: Employee[];
  clients: Client[];
  engagements: ServiceEngagement[];
  projects: Project[];
  tasks: Task[];
  taskStatuses: TaskStatusConfig[];
  isEmployee: boolean;
  onSelectTask?: (taskId: string) => void;
}

export function StageKanbanBoard({
  workflow,
  milestones,
  employees,
  clients,
  engagements,
  projects,
  tasks,
  taskStatuses,
  isEmployee,
  onSelectTask,
}: StageKanbanBoardProps) {
  // Selected Milestone (null = Milestones Box View, set = Stages Kanban View)
  const [selectedMilestoneId, setSelectedMilestoneId] = useState<string | null>(null);

  // Add Milestone modal/inline
  const [showAddMilestone, setShowAddMilestone] = useState(false);
  const [newMilestoneTitle, setNewMilestoneTitle] = useState("");
  const [newMilestoneStart, setNewMilestoneStart] = useState("");
  const [newMilestoneEnd, setNewMilestoneEnd] = useState("");

  // Edit Milestone inline
  const [editingMilestoneId, setEditingMilestoneId] = useState<string | null>(null);
  const [editMsTitle, setEditMsTitle] = useState("");
  const [editMsStart, setEditMsStart] = useState("");
  const [editMsEnd, setEditMsEnd] = useState("");

  // Add Stage modal
  const [showAddStage, setShowAddStage] = useState(false);
  const [targetMilestoneId, setTargetMilestoneId] = useState(milestones[0]?.id || "");
  const [newStageName, setNewStageName] = useState("");

  // Edit Stage inline
  const [editingStageId, setEditingStageId] = useState<string | null>(null);
  const [editStageName, setEditStageName] = useState("");

  // Add Task modal (for a specific Stage)
  const [taskModalTarget, setTaskModalTarget] = useState<{
    milestone: WorkflowMilestoneTemplate;
    stage: WorkflowStageTemplate;
  } | null>(null);
  const [taskName, setTaskName] = useState("");
  const [taskDesc, setTaskDesc] = useState("");
  const [taskClientId, setTaskClientId] = useState("");
  const [taskClientSearch, setTaskClientSearch] = useState("");
  const [isTaskClientDropdownOpen, setIsTaskClientDropdownOpen] = useState(false);
  const [taskPriority, setTaskPriority] = useState<ProjectPriority>("Medium");
  const [taskStatus, setTaskStatus] = useState<TaskStatus>(
    taskStatuses[0]?.label || "To Do"
  );
  const [taskAssigneeId, setTaskAssigneeId] = useState("");
  const [taskStartDay, setTaskStartDay] = useState(1);
  const [taskDurationDays, setTaskDurationDays] = useState(3);
  const [taskStartDate, setTaskStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [taskDueDate, setTaskDueDate] = useState(() => new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10));
  const [assignedEmployeeIds, setAssignedEmployeeIds] = useState<string[]>([]);
  const [empSearch, setEmpSearch] = useState("");
  const [checklistSteps, setChecklistSteps] = useState<string[]>([]);
  const [stepInput, setStepInput] = useState("");
  const [whatsappEnabled, setWhatsappEnabled] = useState(true);
  const [isBillable, setIsBillable] = useState(false);
  const [billingAmount, setBillingAmount] = useState("");
  const [billingDescription, setBillingDescription] = useState("");

  // Clicked Stage -> Stage Tasks Overview Modal
  const [activeStageId, setActiveStageId] = useState<string | null>(null);

  // Clicked Task -> Subtasks Kanban View Modal
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [newSubTitle, setNewSubTitle] = useState("");
  const [newSubAssigneeId, setNewSubAssigneeId] = useState("");
  const [newSubPriority, setNewSubPriority] = useState<ProjectPriority>("Medium");
  const [newSubStatus, setNewSubStatus] = useState<TaskStatus>(
    taskStatuses[0]?.label || "To Do"
  );
  const [draggingSubtaskId, setDraggingSubtaskId] = useState<string | null>(null);

  // Stage Client Details Modal
  const [selectedStageClientsModal, setSelectedStageClientsModal] = useState<{
    milestone: WorkflowMilestoneTemplate;
    stage: WorkflowStageTemplate;
  } | null>(null);

  const serviceSubscribedClientIds = useMemo(() => {
    const ids = new Set<string>();
    const wfServiceLower = (workflow.service_name || "").trim().toLowerCase();
    engagements.forEach((e) => {
      if (e.status !== "Active") return;
      const matches =
        (workflow.service_id && e.service_id === workflow.service_id) ||
        (wfServiceLower && (e.service_name || "").trim().toLowerCase() === wfServiceLower);
      if (matches && e.client_id) ids.add(e.client_id);
    });
    projects.forEach((p) => {
      if (
        wfServiceLower &&
        (p.service_name || "").trim().toLowerCase() === wfServiceLower &&
        p.client_id
      ) {
        ids.add(p.client_id);
      }
    });
    return ids;
  }, [engagements, projects, workflow.service_id, workflow.service_name]);

  const getMilestoneClients = (ms: WorkflowMilestoneTemplate): Client[] => {
    const idSet =
      ms.allocated_client_ids !== undefined
        ? new Set(ms.allocated_client_ids)
        : serviceSubscribedClientIds;
    return clients.filter((c) => idSet.has(c.id));
  };

  // One Kanban column per Milestone (each Milestone holds its Stages & Tasks vertically)
  const visibleMilestones = useMemo(() => {
    return milestones.map((ms, mIdx) => ({ milestone: ms, milestoneIndex: mIdx }));
  }, [milestones]);

  const selectedMilestoneContext = useMemo(() => {
    if (!selectedMilestoneId) return null;
    return visibleMilestones.find((item) => item.milestone.id === selectedMilestoneId) || null;
  }, [visibleMilestones, selectedMilestoneId]);

  // Resolve currently clicked Stage for Stage Tasks Modal
  const activeStageContext = useMemo(() => {
    if (!activeStageId) return null;
    for (let mIdx = 0; mIdx < milestones.length; mIdx++) {
      const ms = milestones[mIdx];
      const stages = ms.stages || [];
      for (let sIdx = 0; sIdx < stages.length; sIdx++) {
        const stg = stages[sIdx];
        if (stg.id === activeStageId) {
          const stageTasks: WorkflowProjectTaskTemplate[] = [];
          (stg.sub_stages || []).forEach((ss) => {
            (ss.tasks || []).forEach((t) => stageTasks.push(t));
          });
          return {
            milestone: ms,
            milestoneIndex: mIdx,
            stage: stg,
            stageIndex: sIdx,
            tasks: stageTasks,
          };
        }
      }
    }
    return null;
  }, [activeStageId, milestones]);

  // Resolve currently clicked Task for Subtasks Kanban modal
  const activeTaskContext = useMemo(() => {
    if (!activeTaskId) return null;
    for (const ms of milestones) {
      for (const stg of ms.stages || []) {
        for (const ss of stg.sub_stages || []) {
          const found = (ss.tasks || []).find((t) => t.id === activeTaskId);
          if (found) {
            return { milestone: ms, stage: stg, subStage: ss, task: found };
          }
        }
      }
    }
    return null;
  }, [activeTaskId, milestones]);

  const handleCreateMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMilestoneTitle.trim()) {
      toast.error("Enter a Milestone title.");
      return;
    }
    const created = pmsStore.addWorkflowMilestone(workflow.id, {
      title: newMilestoneTitle,
      start_date: newMilestoneStart || undefined,
      end_date: newMilestoneEnd || undefined,
    });
    if (created) {
      setTargetMilestoneId(created.id);
    }
    setNewMilestoneTitle("");
    setNewMilestoneStart("");
    setNewMilestoneEnd("");
    setShowAddMilestone(false);
    toast.success("Milestone added.");
  };

  const handleSaveMilestoneEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMilestoneId || !editMsTitle.trim()) {
      toast.error("Milestone title cannot be empty.");
      return;
    }
    pmsStore.updateWorkflowMilestone(workflow.id, editingMilestoneId, {
      title: editMsTitle.trim(),
      start_date: editMsStart || undefined,
      end_date: editMsEnd || undefined,
    });
    setEditingMilestoneId(null);
    toast.success("Milestone updated.");
  };

  const handleSaveStageEdit = (milestoneId: string, stageId: string) => {
    if (!editStageName.trim()) {
      toast.error("Stage name cannot be empty.");
      return;
    }
    pmsStore.updateWorkflowStage(workflow.id, milestoneId, stageId, {
      stage_name: editStageName.trim(),
    });
    setEditingStageId(null);
    toast.success("Stage renamed.");
  };

  const handleCreateStage = (e: React.FormEvent) => {
    e.preventDefault();
    const msId = targetMilestoneId || milestones[0]?.id;
    if (!msId || !newStageName.trim()) {
      toast.error("Select a Milestone and enter a Stage name.");
      return;
    }
    pmsStore.addWorkflowStage(workflow.id, msId, { stage_name: newStageName });
    setNewStageName("");
    setShowAddStage(false);
    toast.success("Stage added to Kanban.");
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskModalTarget || !taskName.trim()) {
      toast.error("Enter a Task Name.");
      return;
    }
    const { milestone, stage } = taskModalTarget;
    let subStageId: string | undefined = stage.sub_stages?.[0]?.id;
    if (!subStageId) {
      const createdSubStage = pmsStore.addWorkflowSubStage(
        workflow.id,
        milestone.id,
        stage.id,
        { sub_stage_name: "General" }
      );
      subStageId = createdSubStage?.id;
    }
    if (!subStageId) return;

    const assignee = employees.find((emp) => emp.id === taskAssigneeId);
    const chosenClient = clients.find((c) => c.id === taskClientId);
    if (chosenClient) {
      const existingAllocated = milestone.allocated_client_ids ?? [];
      if (!existingAllocated.includes(chosenClient.id)) {
        pmsStore.setWorkflowMilestoneClients(workflow.id, milestone.id, [
          ...existingAllocated,
          chosenClient.id,
        ]);
      }
    }

    const selectedEmps = employees.filter((emp) => assignedEmployeeIds.includes(emp.id));
    const primaryEmp = selectedEmps[0] || assignee;
    const diffDays = Math.max(
      1,
      Math.round((new Date(taskDueDate).getTime() - new Date(taskStartDate).getTime()) / 86400000) || 1
    );
    pmsStore.addWorkflowTaskInSubStage(
      workflow.id,
      milestone.id,
      stage.id,
      subStageId,
      {
        task_name: taskName.trim(),
        description:
          taskDesc.trim() ||
          (chosenClient
            ? `Deliverable for ${chosenClient.client_name} under ${stage.stage_name}`
            : `Deliverable under ${stage.stage_name}`),
        start_day_offset: taskStartDay,
        duration_days: diffDays,
        priority: taskPriority,
        status: taskStatus,
        assigned_employee_id: primaryEmp?.id,
        assigned_employee_name: primaryEmp?.full_name,
        subtasks: checklistSteps.map((s, idx) => ({
          id: `ws-${Date.now()}-${idx}`,
          title: s,
          status: "Open" as TaskStatus,
          priority: taskPriority,
          start_day_offset: taskStartDay,
          duration_days: 1,
        })),
        default_comments: [],
      }
    );
    await pmsStore.addTask({
      workflow_id: workflow.id,
      category_id: "cat-workflow",
      title: taskName.trim(),
      client_id: chosenClient?.id,
      client_name: chosenClient?.client_name,
      description:
        taskDesc.trim() ||
        (chosenClient
          ? `Deliverable for ${chosenClient.client_name} under ${stage.stage_name}`
          : `Deliverable under ${stage.stage_name}`),
      priority: taskPriority,
      status: taskStatus,
      start_date: taskStartDate,
      due_date: taskDueDate,
      assigned_employee_id: primaryEmp?.id,
      assigned_employee_name: selectedEmps.map((e) => e.full_name).join(", ") || primaryEmp?.full_name,
      assigned_employee_ids: selectedEmps.length > 0 ? selectedEmps.map((e) => e.id) : primaryEmp ? [primaryEmp.id] : [],
      assigned_employees: (selectedEmps.length > 0 ? selectedEmps : primaryEmp ? [primaryEmp] : []).map((e) => ({
        id: e.id,
        full_name: e.full_name,
        designation: e.designation_name || e.employee_code,
        email: e.email,
      })),
      whatsapp_enabled: whatsappEnabled,
      is_billable: isBillable,
      billing_amount: isBillable ? Number(billingAmount) || 0 : 0,
      billing_description: isBillable ? billingDescription.trim() || undefined : undefined,
      created_by: pmsStore.getCurrentUser().id,
      created_by_name: pmsStore.getCurrentUser().full_name,
    });
    toast.success(`Deliverable task "${taskName.trim()}" created.`);
    setTaskName("");
    setTaskDesc("");
    setChecklistSteps([]);
    setStepInput("");
    setAssignedEmployeeIds([]);
    setEmpSearch("");
    setIsBillable(false);
    setBillingAmount("");
    setBillingDescription("");
    setTaskClientId("");
    setTaskClientSearch("");
    setIsTaskClientDropdownOpen(false);
    setTaskModalTarget(null);
  };

  const handleAddSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTaskContext || !newSubTitle.trim()) {
      toast.error("Enter a Subtask title.");
      return;
    }
    const assignee = employees.find((emp) => emp.id === newSubAssigneeId);
    pmsStore.addWorkflowSubtaskInHierarchy(workflow.id, activeTaskContext.task.id, {
      title: newSubTitle.trim(),
      start_day_offset: activeTaskContext.task.start_day_offset || 1,
      duration_days: 2,
      priority: newSubPriority,
      status: newSubStatus,
      assigned_employee_id: assignee?.id,
      assigned_employee_name: assignee?.full_name,
    });
    setNewSubTitle("");
    toast.success("Subtask added.");
  };

  const updateSubtaskStatus = (taskId: string, subtaskId: string, nextStatus: TaskStatus) => {
    const nextMilestones = milestones.map((m) => ({
      ...m,
      stages: m.stages.map((s) => ({
        ...s,
        sub_stages: s.sub_stages.map((ss) => ({
          ...ss,
          tasks: ss.tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  subtasks: (t.subtasks || []).map((sub) =>
                    sub.id === subtaskId ? { ...sub, status: nextStatus } : sub
                  ),
                }
              : t
          ),
        })),
      })),
    }));
    pmsStore.updateWorkflow(workflow.id, { milestones: nextMilestones });
  };

  const getSubtaskStatus = (sub: WorkflowSubtaskTemplate): TaskStatus => {
    const validLabels = new Set(taskStatuses.map((s) => s.label));
    if (sub.status && validLabels.has(sub.status)) return sub.status;
    return taskStatuses[0]?.label || "To Do";
  };

  return (
    <div className="space-y-4">
      {/* Add Milestone Toolbar (Admin Only, shown in Milestones Box View) */}
      {!isEmployee && !selectedMilestoneContext && (
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button
            type="button"
            size="sm"
            onClick={() => setShowAddMilestone((v) => !v)}
            className="h-9 rounded-xl bg-neutral-900 hover:bg-black text-white text-xs font-bold gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Milestone</span>
          </Button>
        </div>
      )}

      {/* Inline Add Milestone Form */}
      {!isEmployee && showAddMilestone && (
        <div className="rounded-[24px] border border-[#E2DACD] bg-[#FAF8F5] p-4">
          <form
            onSubmit={handleCreateMilestone}
            className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
          >
            <div className="sm:col-span-5 space-y-1">
              <label className="text-[11px] font-bold uppercase text-slate-600">
                Milestone Title *
              </label>
              <Input
                placeholder="e.g. GSTR-1, GSTR-2, GSTR-3"
                value={newMilestoneTitle}
                onChange={(e) => setNewMilestoneTitle(e.target.value)}
                className="h-9 rounded-xl bg-white border-slate-300 text-xs"
                autoFocus
              />
            </div>
            <div className="sm:col-span-3 space-y-1">
              <label className="text-[11px] font-bold uppercase text-slate-600">
                Start Date
              </label>
              <Input
                type="date"
                value={newMilestoneStart}
                onChange={(e) => setNewMilestoneStart(e.target.value)}
                className="h-9 rounded-xl bg-white border-slate-300 text-xs"
              />
            </div>
            <div className="sm:col-span-3 space-y-1">
              <label className="text-[11px] font-bold uppercase text-slate-600">
                End Date
              </label>
              <Input
                type="date"
                value={newMilestoneEnd}
                onChange={(e) => setNewMilestoneEnd(e.target.value)}
                className="h-9 rounded-xl bg-white border-slate-300 text-xs"
              />
            </div>
            <div className="sm:col-span-1">
              <Button
                type="submit"
                size="sm"
                className="w-full h-9 rounded-xl bg-neutral-900 text-white text-xs font-bold"
              >
                Add
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Inline Add Stage Form */}
      {!isEmployee && showAddStage && (
        <div className="rounded-[24px] border-[1.5px] border-indigo-300 bg-indigo-50/40 p-4">
          <form
            onSubmit={handleCreateStage}
            className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
          >
            <div className="sm:col-span-10 space-y-1">
              <label className="text-[11px] font-bold uppercase text-slate-600">
                Stage Name *
              </label>
              <Input
                placeholder="e.g. Data Collection, Data Verification, Data Filing"
                value={newStageName}
                onChange={(e) => setNewStageName(e.target.value)}
                className="h-9 rounded-xl bg-white border-slate-300 text-xs"
                autoFocus
              />
            </div>
            <div className="sm:col-span-2">
              <Button
                type="submit"
                size="sm"
                className="w-full h-9 rounded-xl bg-neutral-900 text-white text-xs font-bold"
              >
                Add Stage
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Inline Edit Milestone Form */}
      {!isEmployee && editingMilestoneId && (
        <div className="rounded-[24px] border-[1.5px] border-indigo-300 bg-indigo-50/40 p-4">
          <form
            onSubmit={handleSaveMilestoneEdit}
            className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
          >
            <div className="sm:col-span-5 space-y-1">
              <label className="text-[11px] font-bold uppercase text-slate-600">
                Rename Milestone *
              </label>
              <Input
                value={editMsTitle}
                onChange={(e) => setEditMsTitle(e.target.value)}
                className="h-9 rounded-xl bg-white border-slate-300 text-xs"
                autoFocus
              />
            </div>
            <div className="sm:col-span-3 space-y-1">
              <label className="text-[11px] font-bold uppercase text-slate-600">
                Start Date
              </label>
              <Input
                type="date"
                value={editMsStart}
                onChange={(e) => setEditMsStart(e.target.value)}
                className="h-9 rounded-xl bg-white border-slate-300 text-xs"
              />
            </div>
            <div className="sm:col-span-3 space-y-1">
              <label className="text-[11px] font-bold uppercase text-slate-600">
                End Date
              </label>
              <Input
                type="date"
                value={editMsEnd}
                onChange={(e) => setEditMsEnd(e.target.value)}
                className="h-9 rounded-xl bg-white border-slate-300 text-xs"
              />
            </div>
            <div className="sm:col-span-1 flex items-center gap-1">
              <Button
                type="submit"
                size="icon"
                className="h-9 w-9 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white"
                title="Save Milestone"
              >
                <Check className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="outline"
                onClick={() => setEditingMilestoneId(null)}
                className="h-9 w-9 rounded-xl border-slate-300"
                title="Cancel"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* MILESTONES BOX VIEW OR SELECTED MILESTONE STAGES KANBAN VIEW */}
      {visibleMilestones.length === 0 ? (
        <div className="rounded-[24px] border-[1.5px] border-dashed border-slate-300 bg-white p-10 text-center space-y-2">
          <Columns3 className="h-8 w-8 mx-auto text-slate-400" />
          <p className="text-sm font-extrabold text-[#111827]">No Milestones Created Yet</p>
          <p className="text-xs text-[#6b7280]">
            Click &quot;Add Milestone&quot; above to create your first Milestone box, then click it to manage Stages in Kanban view.
          </p>
        </div>
      ) : !selectedMilestoneContext ? (
        /* BOX VIEW OF ALL MILESTONES */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleMilestones.map(({ milestone: ms, milestoneIndex }) => {
            const msClients = getMilestoneClients(ms);
            const stages = ms.stages || [];
            const totalMsTasks = stages.reduce(
              (acc, stg) =>
                acc +
                (stg.sub_stages || []).reduce(
                  (sAcc, ss) => sAcc + (ss.tasks || []).length,
                  0
                ),
              0
            );

            return (
              <div
                key={ms.id}
                onClick={() => setSelectedMilestoneId(ms.id)}
                className="rounded-[24px] border-[1.5px] border-[#E6E4F0] bg-white p-5 space-y-4 cursor-pointer transition-all hover:border-[#272769] hover:shadow-md group flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#EFE8DC] border border-[#E2DACD] px-2.5 py-0.5 text-[10px] font-extrabold text-[#201815]">
                        Milestone {milestoneIndex + 1}
                      </span>
                      <h3 className="text-base font-extrabold text-[#1E1E4F] mt-1.5 group-hover:text-[#272769] transition-colors truncate">
                        {ms.title}
                      </h3>
                    </div>

                    {!isEmployee && (
                      <div
                        className="flex items-center gap-1 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setEditingMilestoneId(ms.id);
                            setEditMsTitle(ms.title);
                            setEditMsStart(ms.start_date || "");
                            setEditMsEnd(ms.end_date || "");
                          }}
                          className="h-7 w-7 rounded-lg text-slate-500 hover:bg-slate-100"
                          title="Edit Milestone"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            pmsStore.deleteWorkflowMilestone(workflow.id, ms.id);
                            toast.success("Milestone deleted.");
                          }}
                          className="h-7 w-7 rounded-lg text-rose-500 hover:bg-rose-50"
                          title="Delete Milestone"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Metrics 3-Col Bar */}
                  <div className="grid grid-cols-3 gap-2 py-2.5 px-3 bg-slate-50 rounded-xl border border-slate-200 text-center text-xs">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Stages</span>
                      <span className="font-extrabold text-slate-800">{stages.length}</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Tasks</span>
                      <span className="font-extrabold text-slate-800">{totalMsTasks}</span>
                    </div>
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedStageClientsModal({
                          milestone: ms,
                          stage: stages[0] || {
                            id: `ms-clients-${ms.id}`,
                            stage_name: ms.title,
                            sequence_number: 1,
                            sub_stages: [],
                          },
                        });
                      }}
                      className="cursor-pointer hover:bg-indigo-50 rounded-lg transition-colors"
                      title="Manage Allocated Clients"
                    >
                      <span className="text-[10px] uppercase font-bold text-indigo-500 block">Clients</span>
                      <span className="font-extrabold text-indigo-700">{msClients.length}</span>
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  {(ms.start_date || ms.end_date) ? (
                    <span className="text-[11px] text-slate-500 font-medium flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {ms.start_date || "—"} → {ms.end_date || "—"}
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-400">No dates set</span>
                  )}
                  <span className="inline-flex items-center gap-1 font-bold text-[#272769] group-hover:translate-x-0.5 transition-all">
                    <span>Open Stages</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* KANBAN VIEW OF ALL STAGES INSIDE THE SELECTED MILESTONE */
        (() => {
          const { milestone: ms, milestoneIndex } = selectedMilestoneContext;
          const stages = ms.stages || [];

          return (
            <div className="space-y-4">
              {/* Selected Milestone Top Bar */}
              <div className="rounded-2xl border-[1.5px] border-slate-300 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedMilestoneId(null)}
                    className="h-8 rounded-xl border-slate-300 text-xs font-bold gap-1.5"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back to Milestones</span>
                  </Button>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center rounded-full bg-[#EFE8DC] border border-[#E2DACD] px-2.5 py-0.5 text-[11px] font-extrabold text-[#201815]">
                      M{milestoneIndex + 1}
                    </span>
                    <h3 className="text-sm sm:text-base font-extrabold text-[#111827]">
                      {ms.title}
                    </h3>
                  </div>
                </div>

                {!isEmployee && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setTargetMilestoneId(ms.id);
                      setNewStageName("");
                      setShowAddStage(true);
                    }}
                    className="h-8 rounded-xl bg-neutral-900 hover:bg-black text-white text-xs font-bold gap-1.5"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Stage</span>
                  </Button>
                )}
              </div>

              {stages.length === 0 ? (
                <div className="rounded-[24px] border-[1.5px] border-dashed border-slate-300 bg-white p-10 text-center space-y-2">
                  <Layers className="h-8 w-8 mx-auto text-slate-400" />
                  <p className="text-sm font-extrabold text-[#111827]">No Stages in this Milestone</p>
                  <p className="text-xs text-[#6b7280]">
                    Click &quot;Add Stage&quot; above to create Kanban stage columns inside {ms.title}.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto pb-4">
                  <div className="grid grid-flow-col auto-cols-[minmax(330px,380px)] gap-4 items-start">
                    {stages.map((stage, sIdx) => {
                      const stageTasks: WorkflowProjectTaskTemplate[] = [];
                      (stage.sub_stages || []).forEach((ss) => {
                        (ss.tasks || []).forEach((t) => stageTasks.push(t));
                      });

                      const isNavyCol = sIdx % 2 === 0;

                      return (
                        <div
                          key={stage.id}
                          className={`rounded-[24px] border-[1.5px] flex flex-col max-h-[75vh] ${
                            isNavyCol
                              ? "border-[#D9D6F5] bg-[#EEEDFB]/35"
                              : "border-[#F3DFA6] bg-[#FDF1D6]/35"
                          }`}
                        >
                          {/* Stage Kanban Column Header */}
                          <div
                            className={`p-4 border-b rounded-t-[22px] space-y-2 ${
                              isNavyCol
                                ? "bg-gradient-to-br from-[#14104A] to-[#27177A] text-white border-[#14104A]/20"
                                : "bg-[#FDF1D6] text-[#7A3B00] border-[#F3DFA6]"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              {!isEmployee && editingStageId === stage.id ? (
                                <div className="flex items-center gap-1.5 w-full">
                                  <Input
                                    value={editStageName}
                                    onChange={(e) => setEditStageName(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        handleSaveStageEdit(ms.id, stage.id);
                                      } else if (e.key === "Escape") {
                                        setEditingStageId(null);
                                      }
                                    }}
                                    className="h-7 rounded-lg text-xs bg-white border-slate-300"
                                    autoFocus
                                  />
                                  <Button
                                    type="button"
                                    size="icon"
                                    onClick={() => handleSaveStageEdit(ms.id, stage.id)}
                                    className="h-7 w-7 rounded-lg bg-neutral-900 text-white shrink-0"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    type="button"
                                    size="icon"
                                    variant="outline"
                                    onClick={() => setEditingStageId(null)}
                                    className="h-7 w-7 rounded-lg border-slate-300 shrink-0"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              ) : (
                                <>
                                  <h4 className="text-xs font-extrabold text-[#111827] truncate flex items-center gap-1.5">
                                    <Layers className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                                    <span>
                                      Stage {sIdx + 1}: {stage.stage_name}
                                    </span>
                                  </h4>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <Badge variant="secondary" className="rounded-full text-[10px] font-bold">
                                      {stageTasks.length}
                                    </Badge>
                                    {!isEmployee && (
                                      <>
                                        <Button
                                          type="button"
                                          variant="outline"
                                          size="icon"
                                          onClick={() => setTaskModalTarget({ milestone: ms, stage })}
                                          className="h-6 w-6 rounded-lg border-slate-300 bg-white hover:bg-slate-100 text-slate-800"
                                          title={`Add Task to ${stage.stage_name}`}
                                        >
                                          <Plus className="h-3.5 w-3.5" />
                                        </Button>
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="icon"
                                          onClick={() => {
                                            setEditingStageId(stage.id);
                                            setEditStageName(stage.stage_name);
                                          }}
                                          className="h-6 w-6 rounded-lg text-slate-500 hover:bg-slate-100"
                                          title="Rename Stage"
                                        >
                                          <Pencil className="h-3 w-3" />
                                        </Button>
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="icon"
                                          onClick={() =>
                                            pmsStore.deleteWorkflowStage(workflow.id, ms.id, stage.id)
                                          }
                                          className="h-6 w-6 rounded-lg text-rose-500 hover:bg-rose-50"
                                          title="Delete Stage"
                                        >
                                          <Trash2 className="h-3 w-3" />
                                        </Button>
                                      </>
                                    )}
                                  </div>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Tasks inside THIS Stage Column */}
                          <div className="p-3 space-y-2.5 overflow-y-auto flex-1">
                            {stageTasks.length === 0 ? (
                              <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-5 text-center text-[11px] text-slate-400">
                                No tasks in this stage yet.
                              </div>
                            ) : (
                              stageTasks.map((t) => {
                                const matchedTask = tasks.find(
                                  (task) =>
                                    task.id === t.id ||
                                    (task.title === t.task_name && task.workflow_id === workflow.id)
                                );
                                const displayId = matchedTask?.task_code || t.id.slice(0, 7).toUpperCase();
                                const displayPriority = matchedTask?.priority || t.priority || "Medium";
                                const displayClient = matchedTask?.client_name;
                                const displayAssignee =
                                  matchedTask?.assigned_employee_name ||
                                  t.assigned_employee_name ||
                                  "Unassigned";
                                const displayStatus = matchedTask?.status || t.status || "Open";
                                const subCount =
                                  matchedTask?.subtasks?.length ?? t.subtasks?.length ?? 0;
                                const commentCount = t.default_comments?.length ?? 0;
                                const dateLabel =
                                  matchedTask?.start_date || matchedTask?.due_date
                                    ? `${matchedTask.start_date || "—"} → ${matchedTask.due_date || "—"}`
                                    : `${t.duration_days || 1}d`;

                                return (
                                  <div
                                    key={t.id}
                                    className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-2.5 shadow-2xs hover:border-slate-300 transition-all"
                                  >
                                    {/* Header: ID + Priority + Delete */}
                                    <div className="flex items-center justify-between gap-2">
                                      <div className="flex items-center gap-1.5">
                                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[10px] font-bold text-slate-600">
                                          {displayId}
                                        </span>
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[10px] font-bold">
                                          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                                          {displayPriority}
                                        </span>
                                      </div>
                                      {!isEmployee && (
                                        <button
                                          type="button"
                                          onClick={async (e) => {
                                            e.stopPropagation();
                                            if (matchedTask) {
                                              await pmsStore.deleteTask(matchedTask.id);
                                            }
                                            toast.success(`Removed "${t.task_name}".`);
                                          }}
                                          className="p-1 text-rose-500 hover:text-rose-700 rounded-md hover:bg-rose-50"
                                          title="Delete task"
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                      )}
                                    </div>

                                    {/* Title */}
                                    <div className="text-sm font-extrabold text-slate-900 leading-snug">
                                      {t.task_name}
                                    </div>

                                    {/* Client Pill */}
                                    {displayClient && (
                                      <div>
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-emerald-200 bg-emerald-50/60 text-emerald-700 text-[11px] font-semibold">
                                          {displayClient}
                                        </span>
                                      </div>
                                    )}

                                    {/* Info Panel */}
                                    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 space-y-1.5 text-[11px] text-slate-600">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="truncate font-medium">{displayAssignee}</span>
                                        <span className="font-semibold text-indigo-600 shrink-0">
                                          💬 {commentCount}
                                        </span>
                                      </div>
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="truncate text-slate-500">{dateLabel}</span>
                                        <span className="font-bold text-slate-700 shrink-0">
                                          {subCount} sub
                                        </span>
                                      </div>
                                    </div>

                                    {/* Footer: Status dropdown + Overview button */}
                                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                                      <select
                                        value={displayStatus}
                                        onChange={async (e) => {
                                          const nextStatus = e.target.value as TaskStatus;
                                          if (matchedTask) {
                                            await pmsStore.updateTask(matchedTask.id, {
                                              status: nextStatus,
                                            });
                                          }
                                        }}
                                        className="h-9 rounded-full border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800"
                                      >
                                        {taskStatuses.map((st) => (
                                          <option key={st.id} value={st.label}>
                                            {st.label}
                                          </option>
                                        ))}
                                      </select>
                                      <Button
                                        type="button"
                                        size="sm"
                                        onClick={async () => {
                                          if (matchedTask && onSelectTask) {
                                            onSelectTask(matchedTask.id);
                                            return;
                                          }
                                          const created = await pmsStore.addTask({
                                            workflow_id: workflow.id,
                                            category_id: "cat-workflow",
                                            title: t.task_name,
                                            description: t.description || "",
                                            priority: t.priority || "Medium",
                                            status: t.status || "Open",
                                            start_date: new Date().toISOString().slice(0, 10),
                                            due_date: new Date(
                                              Date.now() + (t.duration_days || 3) * 86400000
                                            )
                                              .toISOString()
                                              .slice(0, 10),
                                            assigned_employee_id: t.assigned_employee_id,
                                            assigned_employee_name: t.assigned_employee_name,
                                            created_by: pmsStore.getCurrentUser().id,
                                            created_by_name: pmsStore.getCurrentUser().full_name,
                                          });
                                          onSelectTask?.(created.id);
                                        }}
                                        className="h-9 px-4 rounded-full bg-neutral-900 hover:bg-black text-white text-xs font-bold"
                                      >
                                        Overview
                                      </Button>
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })()
      )}

      {/* Add Task Modal */}
      <Dialog
        open={Boolean(taskModalTarget)}
        onOpenChange={(open) => !open && setTaskModalTarget(null)}
      >
        <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto rounded-[24px]">
          <DialogHeader>
            <div className="flex items-center justify-between gap-3 pr-6">
              <div>
                <DialogTitle className="text-lg font-extrabold text-[#111827]">
                  Create deliverable task
                </DialogTitle>
                <DialogDescription className="text-xs">
                  {taskModalTarget?.milestone.title} • {taskModalTarget?.stage.stage_name}
                </DialogDescription>
              </div>
              <Badge variant="outline" className="text-xs font-bold">
                {taskModalTarget?.stage.stage_name}
              </Badge>
            </div>
          </DialogHeader>
          <form onSubmit={handleCreateTask} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* LEFT COLUMN */}
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-slate-50/40 p-4 space-y-3">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Task Details
                  </div>
                  <div className="space-y-1 relative">
                    <label className="text-xs font-bold text-slate-700">Allotted Client *</label>
              <Input
                type="text"
                value={
                  isTaskClientDropdownOpen
                    ? taskClientSearch
                    : (() => {
                        const selected = clients.find((c) => c.id === taskClientId);
                        return selected
                          ? `${selected.client_name} (${selected.client_code})`
                          : taskClientSearch;
                      })()
                }
                onFocus={() => {
                  setIsTaskClientDropdownOpen(true);
                  setTaskClientSearch("");
                }}
                onChange={(e) => {
                  setTaskClientSearch(e.target.value);
                  setIsTaskClientDropdownOpen(true);
                  if (!e.target.value.trim()) setTaskClientId("");
                }}
                placeholder="Search client by name or code..."
                className="h-9 rounded-xl border-slate-300 text-xs font-semibold"
              />
              {isTaskClientDropdownOpen && taskClientSearch.trim().length > 0 && (
                <div className="absolute z-50 left-0 right-0 mt-1 rounded-xl border border-slate-200 bg-white shadow-lg p-1.5 max-h-44 overflow-y-auto space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setTaskClientId("");
                      setTaskClientSearch("");
                      setIsTaskClientDropdownOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between ${
                      !taskClientId
                        ? "bg-slate-900 text-white font-bold"
                        : "hover:bg-slate-100 text-slate-700 font-medium"
                    }`}
                  >
                    <span>All Subscribed Clients (Template)</span>
                    {!taskClientId && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                  {clients
                    .filter((c) => {
                      const q = taskClientSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        (c.client_name || "").toLowerCase().includes(q) ||
                        (c.client_code || "").toLowerCase().includes(q)
                      );
                    })
                    .map((c) => {
                      const isSelected = c.id === taskClientId;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setTaskClientId(c.id);
                            setTaskClientSearch(`${c.client_name} (${c.client_code})`);
                            setIsTaskClientDropdownOpen(false);
                          }}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between gap-2 ${
                            isSelected
                              ? "bg-slate-900 text-white font-bold"
                              : "hover:bg-slate-100 text-slate-800 font-medium"
                          }`}
                        >
                          <span className="truncate">
                            {c.client_name} ({c.client_code})
                          </span>
                          {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                        </button>
                      );
                    })}
                </div>
              )}
            </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Task Title *</label>
                    <Input
                      placeholder="e.g. Scrutinize 26AS TDS credits against General Ledger"
                      value={taskName}
                      onChange={(e) => setTaskName(e.target.value)}
                      className="h-9 rounded-xl border-slate-300 text-xs bg-white"
                      autoFocus
                      required
                    />
                  </div>
                </div>

                {/* Subtasks & Step Checklist */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/40 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">
                      Subtasks &amp; Step Checklist ({checklistSteps.length})
                    </span>
                    <span className="text-[10px] text-slate-400">Break deliverable into steps</span>
                  </div>
                  <div className="flex gap-2">
                    <Input
                      placeholder="e.g. Request 26AS portal download from client"
                      value={stepInput}
                      onChange={(e) => setStepInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          if (stepInput.trim()) {
                            setChecklistSteps((prev) => [...prev, stepInput.trim()]);
                            setStepInput("");
                          }
                        }
                      }}
                      className="h-9 rounded-xl border-slate-300 text-xs bg-white"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (stepInput.trim()) {
                          setChecklistSteps((prev) => [...prev, stepInput.trim()]);
                          setStepInput("");
                        }
                      }}
                      className="h-9 rounded-xl text-xs font-bold shrink-0"
                    >
                      Add Step
                    </Button>
                  </div>
                  {checklistSteps.length === 0 ? (
                    <p className="text-[11px] italic text-slate-400">No checklist steps added yet.</p>
                  ) : (
                    <div className="space-y-1.5 max-h-32 overflow-y-auto">
                      {checklistSteps.map((step, i) => (
                        <div
                          key={`${step}-${i}`}
                          className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                        >
                          <span className="truncate">{step}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setChecklistSteps((prev) => prev.filter((_, idx) => idx !== i))
                            }
                            className="text-rose-500 hover:text-rose-700 text-[11px] font-bold ml-2"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT COLUMN */}
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-slate-50/40 p-4 space-y-3">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Execution &amp; Assignment
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-700">Assigned Team Members</label>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-[10px] bg-indigo-50 text-indigo-700 border-indigo-200">
                          {assignedEmployeeIds.length} Selected
                        </Badge>
                        {assignedEmployeeIds.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setAssignedEmployeeIds([])}
                            className="text-[11px] text-slate-500 hover:text-slate-900"
                          >
                            Clear all
                          </button>
                        )}
                      </div>
                    </div>
                    {assignedEmployeeIds.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-2">
                        {assignedEmployeeIds.map((empId) => {
                          const emp = employees.find((e) => e.id === empId);
                          if (!emp) return null;
                          return (
                            <span
                              key={emp.id}
                              className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-800"
                            >
                              {emp.full_name}
                              <button
                                type="button"
                                onClick={() =>
                                  setAssignedEmployeeIds((prev) => prev.filter((id) => id !== emp.id))
                                }
                                className="text-slate-400 hover:text-slate-800 ml-0.5"
                              >
                                ×
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    )}
                    <Input
                      placeholder="Search employees by name, role, or code..."
                      value={empSearch}
                      onChange={(e) => setEmpSearch(e.target.value)}
                      className="h-9 rounded-xl border-slate-300 text-xs bg-white"
                    />
                    {empSearch.trim().length > 0 && (
                      <div className="max-h-32 overflow-y-auto rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                        {employees
                          .filter(
                            (emp) =>
                              emp.is_active &&
                              `${emp.full_name} ${emp.employee_code} ${emp.designation_name || ""}`
                                .toLowerCase()
                                .includes(empSearch.trim().toLowerCase())
                          )
                          .slice(0, 8)
                          .map((emp) => {
                            const selected = assignedEmployeeIds.includes(emp.id);
                            return (
                              <button
                                key={emp.id}
                                type="button"
                                onClick={() => {
                                  setAssignedEmployeeIds((prev) =>
                                    selected ? prev.filter((id) => id !== emp.id) : [...prev, emp.id]
                                  );
                                  setEmpSearch("");
                                }}
                                className="w-full px-3 py-1.5 text-left text-xs hover:bg-slate-50 flex items-center justify-between"
                              >
                                <span>{emp.full_name}</span>
                                {selected && <Check className="h-3.5 w-3.5 text-indigo-600" />}
                              </button>
                            );
                          })}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">Priority</label>
                      <select
                        value={taskPriority}
                        onChange={(e) => setTaskPriority(e.target.value as ProjectPriority)}
                        className="w-full h-9 rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-semibold"
                      >
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                        <option value="Urgent">Urgent</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">Initial Status</label>
                      <select
                        value={taskStatus}
                        onChange={(e) => setTaskStatus(e.target.value as TaskStatus)}
                        className="w-full h-9 rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-semibold"
                      >
                        {taskStatuses.map((st) => (
                          <option key={st.id} value={st.label}>
                            {st.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">Start Date</label>
                      <Input
                        type="date"
                        value={taskStartDate}
                        onChange={(e) => setTaskStartDate(e.target.value)}
                        className="h-9 rounded-xl border-slate-300 text-xs bg-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">Due Date</label>
                      <Input
                        type="date"
                        value={taskDueDate}
                        onChange={(e) => setTaskDueDate(e.target.value)}
                        className="h-9 rounded-xl border-slate-300 text-xs bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* WhatsApp communication */}
                <label className="flex items-start justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3.5 cursor-pointer">
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-slate-900">Whatsapp communication</div>
                    <div className="text-[11px] text-emerald-700">
                      One-click client WhatsApp updates
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={whatsappEnabled}
                    onChange={(e) => setWhatsappEnabled(e.target.checked)}
                    className="h-4 w-4 rounded border-emerald-400 text-emerald-600 mt-0.5"
                  />
                </label>
              </div>
            </div>

            {/* Task billing & finance integration */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    Task billing &amp; finance integration
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {isBillable
                      ? "Billable deliverable included in client invoice generation."
                      : "Operational task excluded from client invoice generation and billing cycles."}
                  </div>
                </div>
                <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsBillable(false)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                      !isBillable ? "bg-neutral-900 text-white" : "text-slate-600"
                    }`}
                  >
                    Non-Billable
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsBillable(true)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                      isBillable ? "bg-neutral-900 text-white" : "text-slate-600"
                    }`}
                  >
                    Billable
                  </button>
                </div>
              </div>
              {isBillable && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <Input
                    type="number"
                    placeholder="Billing Amount (₹)"
                    value={billingAmount}
                    onChange={(e) => setBillingAmount(e.target.value)}
                    className="h-9 rounded-xl border-slate-300 text-xs bg-white"
                  />
                  <Input
                    placeholder="Billing Description"
                    value={billingDescription}
                    onChange={(e) => setBillingDescription(e.target.value)}
                    className="h-9 rounded-xl border-slate-300 text-xs bg-white"
                  />
                </div>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setTaskModalTarget(null)}
                className="rounded-xl text-xs font-bold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="rounded-xl bg-neutral-900 hover:bg-black text-white text-xs font-bold"
              >
                Create Task
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Stage Clients Modal */}
      {selectedStageClientsModal && (
        <Dialog
          open={Boolean(selectedStageClientsModal)}
          onOpenChange={(open) => !open && setSelectedStageClientsModal(null)}
        >
          <DialogContent className="sm:max-w-3xl rounded-[24px] max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-lg font-extrabold text-[#111827]">
                {selectedStageClientsModal.stage.stage_name} — Allocated Clients
              </DialogTitle>
              <DialogDescription className="text-xs">
                Milestone: {selectedStageClientsModal.milestone.title}
              </DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {getMilestoneClients(selectedStageClientsModal.milestone).length === 0 ? (
                <p className="text-xs text-slate-500 col-span-full py-6 text-center">
                  No clients allocated to this milestone yet.
                </p>
              ) : (
                getMilestoneClients(selectedStageClientsModal.milestone).map((client) => (
                  <div
                    key={client.id}
                    className="rounded-2xl border border-slate-300 bg-white p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-sm text-[#111827] truncate">
                        {client.client_name}
                      </span>
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {client.client_code}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {client.nick_name ? `Nick: ${client.nick_name} • ` : ""}
                      {client.folder_name || client.constitution}
                    </p>
                    <div className="text-[11px] text-slate-600 space-y-0.5">
                      {client.contact?.mobile_number && (
                        <div className="flex items-center gap-1.5 font-mono">
                          <Phone className="h-3 w-3 text-slate-400" />
                          <span>{client.contact.mobile_number}</span>
                        </div>
                      )}
                      {client.contact?.email && (
                        <div className="flex items-center gap-1.5">
                          <Mail className="h-3 w-3 text-slate-400" />
                          <span className="truncate">{client.contact.email}</span>
                        </div>
                      )}
                    </div>
                    <div className="pt-1 flex justify-end">
                      <Link to={`/clients/${client.id}`}>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-7 rounded-xl text-[11px] font-bold gap-1"
                        >
                          <span>Client 360°</span>
                          <ExternalLink className="h-3 w-3" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
