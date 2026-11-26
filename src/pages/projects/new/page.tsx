import React, { useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  FolderGit2,
  Calendar,
  Users,
  Shield,
  Save,
  CheckCircle2,
  Check,
  X,
  Sparkles
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { pmsStore } from "@/lib/data/store";
import { ProjectType, ProjectPriority, ProjectStatus } from "@/types";
import { toast } from "sonner";

const projectStepTitles = [
  { number: 1, title: "Scope & Ownership", desc: "Name, Client & Manager", icon: FolderGit2 },
  { number: 2, title: "Schedule & Scope", desc: "Timeline & Objectives", icon: Calendar },
  { number: 3, title: "Team Staffing", desc: "Staff Allocation & Launch", icon: Users },
];

function NewProjectContent() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const prefillClientId = searchParams.get("clientId") || "";

  const clients = pmsStore.getClients();
  const employees = pmsStore.getEmployees();

  // Wizard step state
  const [currentStep, setCurrentStep] = useState<number>(1);
  const totalSteps = 3;
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Step 1: Scope
  const [projectName, setProjectName] = useState("");
  const [projectType, setProjectType] = useState<ProjectType>(
    prefillClientId ? "Client Project" : "Client Project"
  );
  const [clientId, setClientId] = useState(prefillClientId || clients[0]?.id || "");
  const [projectManagerId, setProjectManagerId] = useState(employees[0]?.id || "");
  const [priority, setPriority] = useState<ProjectPriority>("Medium");

  // Step 2: Schedule & Notes
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState(
    new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().slice(0, 10)
  );
  const [status, setStatus] = useState<ProjectStatus>("Not Started");
  const [description, setDescription] = useState("");

  // Step 3: Team Staffing
  const [assignedEmpIds, setAssignedEmpIds] = useState<string[]>([employees[0]?.id || ""]);

  const handleToggleEmployee = (empId: string) => {
    if (assignedEmpIds.includes(empId)) {
      setAssignedEmpIds(assignedEmpIds.filter((id) => id !== empId));
    } else {
      setAssignedEmpIds([...assignedEmpIds, empId]);
    }
  };

  const validateStep = (step: number): boolean => {
    if (step === 1) {
      if (!projectName.trim()) {
        toast.error("Please enter a valid project name.");
        return false;
      }
      return true;
    }
    return true;
  };

  const handleNext = () => {
    if (!validateStep(currentStep)) return;
    if (currentStep < totalSteps) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!validateStep(1)) {
      setCurrentStep(1);
      return;
    }

    if (isSubmitting) return;
    setIsSubmitting(true);

    const selectedClient = projectType === "Client Project" ? clients.find((c) => c.id === clientId) : undefined;
    const selectedPM = employees.find((e) => e.id === projectManagerId);

    const assigned = assignedEmpIds.map((id) => {
      const emp = employees.find((e) => e.id === id);
      return {
        id,
        full_name: emp?.full_name || "Employee",
        role_in_project: "Contributor",
      };
    });

    try {
      const newProject = await pmsStore.addProject({
        project_name: projectName,
        project_type: projectType,
        client_id: selectedClient?.id,
        client_name: selectedClient?.client_name,
        project_manager_id: selectedPM?.id,
        project_manager_name: selectedPM?.full_name,
        description,
        priority,
        start_date: startDate,
        due_date: dueDate,
        status,
        assigned_employees: assigned,
      });

      toast.success(`Project ${newProject.project_code} created successfully.`);
      navigate("/projects");
    } catch (err: any) {
      toast.error(`Database error: ${err.message || "Failed to create project."}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <Card className="w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto flex flex-col max-h-[92vh]">
        {/* Top Header */}
        <div className="relative bg-gradient-to-r from-[#1E1E4F] via-[#272769] to-[#1E1E4F] text-white p-5 sm:p-6 border-b border-white/10 shrink-0">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-white/10 flex items-center justify-center text-white backdrop-blur-xs border border-white/10 shrink-0">
                <FolderGit2 className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold">New Project Setup Wizard</h2>
                  <Badge variant="outline" className="text-white border-white/20 bg-white/10 text-[10px]">
                    Step {currentStep} of {totalSteps}
                  </Badge>
                </div>
                <p className="text-xs text-white/70">
                  {projectStepTitles[currentStep - 1]?.title} — {projectStepTitles[currentStep - 1]?.desc}
                </p>
              </div>
            </div>

            <Link
              to="/projects"
              className="h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-all"
              title="Close Wizard"
            >
              <X className="h-4 w-4" />
            </Link>
          </div>

          {/* Stepper Tabs Bar */}
          <div className="grid grid-cols-3 gap-2 mt-4">
            {projectStepTitles.map((st) => {
              const Icon = st.icon;
              const isActive = currentStep === st.number;
              const isPast = currentStep > st.number;

              return (
                <button
                  type="button"
                  key={st.number}
                  data-wizard-active={isActive ? "true" : "false"}
                  onClick={() => {
                    if (st.number < currentStep) {
                      setCurrentStep(st.number);
                    } else if (validateStep(currentStep)) {
                      setCurrentStep(st.number);
                    }
                  }}
                  style={{
                    backgroundColor: isActive ? "#ffffff" : isPast ? "rgba(255, 255, 255, 0.1)" : "rgba(255, 255, 255, 0.05)",
                  }}
                  className={`flex items-center gap-2 p-2 rounded-xl text-left transition-all cursor-pointer ${isActive
                    ? "bg-white wizard-active-tab shadow-md font-bold"
                    : isPast
                      ? "text-white hover:bg-white/15"
                      : "text-white/50"
                    }`}
                >
                  <div
                    style={{
                      backgroundColor: isActive ? "#1E1E4F" : isPast ? "#10b981" : "rgba(255, 255, 255, 0.15)",
                      color: "#ffffff",
                    }}
                    className={`h-6 w-6 rounded-lg flex items-center justify-center text-xs shrink-0 font-bold wizard-tab-num`}
                  >
                    {isPast ? <Check className="h-3.5 w-3.5" /> : st.number}
                  </div>
                  <div className="min-w-0">
                    <p
                      style={{ color: isActive ? "#0f172a" : "#ffffff" }}
                      className={`text-xs truncate leading-tight font-bold ${isActive ? "wizard-active-tab" : ""}`}
                    >
                      {st.title}
                    </p>
                    <p
                      style={{ color: isActive ? "#475569" : "rgba(255, 255, 255, 0.7)" }}
                      className={`text-[10px] truncate wizard-tab-desc ${isActive ? "font-semibold" : "font-normal"}`}
                    >
                      {st.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Wizard Scrollable Body */}
        <CardContent className="p-6 overflow-y-auto flex-1">
          {/* STEP 1: Project Scope & Ownership */}
          {currentStep === 1 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <FolderGit2 className="h-4 w-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Section 1: Project Scope &amp; Classification
                </h3>
              </div>

              <div className="space-y-4 pt-1">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">
                    Project Name <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    placeholder="e.g. Apex Infotech — FY 2023-24 Corporate Tax & Statutory Audit"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Project Type</Label>
                    <select
                      value={projectType}
                      onChange={(e) => setProjectType(e.target.value as ProjectType)}
                      className="w-full h-9 rounded-md border border-slate-300 bg-white px-3 text-xs focus:ring-1 focus:ring-blue-600 focus:outline-none"
                    >
                      <option value="Client Project">Client Project</option>
                      <option value="Internal Project">Internal Project</option>
                      <option value="General Project">General Project</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Priority</Label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as ProjectPriority)}
                      className="w-full h-9 rounded-md border border-slate-300 bg-white px-3 text-xs focus:ring-1 focus:ring-blue-600 focus:outline-none"
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                      <option value="Urgent">Urgent</option>
                    </select>
                  </div>
                </div>

                {projectType === "Client Project" && (
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Associated Client</Label>
                    <select
                      value={clientId}
                      onChange={(e) => setClientId(e.target.value)}
                      className="w-full h-9 rounded-md border border-slate-300 bg-white px-3 text-xs focus:ring-1 focus:ring-blue-600 focus:outline-none"
                    >
                      {clients.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.client_name} ({c.client_code}) — {c.constitution}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Project Manager</Label>
                  <select
                    value={projectManagerId}
                    onChange={(e) => setProjectManagerId(e.target.value)}
                    className="w-full h-9 rounded-md border border-slate-300 bg-white px-3 text-xs focus:ring-1 focus:ring-blue-600 focus:outline-none"
                  >
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.full_name} ({emp.designation_name})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Timeline & Objectives */}
          {currentStep === 2 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <Calendar className="h-4 w-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Section 2: Timeline &amp; Objective Scope
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Start Date</Label>
                  <Input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Due Date</Label>
                  <Input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Initial Status</Label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                    className="w-full h-9 rounded-md border border-slate-300 bg-white px-3 text-xs focus:ring-1 focus:ring-blue-600 focus:outline-none"
                  >
                    <option value="Not Started">Not Started</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Under Review">Under Review</option>
                    <option value="On Hold">On Hold</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5 pt-2">
                <Label className="text-xs font-semibold">Detailed Description &amp; Deliverable Scope</Label>
                <Textarea
                  placeholder="Detailed objectives, compliance covenants, workpapers or filing scopes..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="min-h-[120px]"
                />
              </div>
            </div>
          )}

          {/* STEP 3: Staff Allocation & Review */}
          {currentStep === 3 && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <Users className="h-4 w-4 text-purple-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Section 3: Assigned Team Members &amp; Launch
                </h3>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-semibold text-slate-700 block">
                  Assign Team Members &amp; Staff ({assignedEmpIds.length} selected):
                </Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-[220px] overflow-y-auto p-1">
                  {employees.map((emp) => {
                    const isChecked = assignedEmpIds.includes(emp.id);
                    return (
                      <label
                        key={emp.id}
                        className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${isChecked
                          ? "bg-blue-50/90 border-blue-400 text-blue-900 font-semibold shadow-2xs"
                          : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                          }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleEmployee(emp.id)}
                          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 h-4 w-4"
                        />
                        <div className="truncate">
                          <span className="block truncate">{emp.full_name}</span>
                          <span className="text-[10px] text-slate-500 block truncate">{emp.designation_name}</span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Review card */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                  <Sparkles className="h-4 w-4 text-indigo-600" />
                  <span>Project Launch Summary</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                    <span className="text-slate-500 block text-[10px]">Project</span>
                    <span className="font-bold text-slate-900 block truncate">{projectName || "—"}</span>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                    <span className="text-slate-500 block text-[10px]">Client</span>
                    <span className="font-bold text-slate-900 block truncate">
                      {projectType === "Client Project" ? clients.find((c) => c.id === clientId)?.client_name || "—" : "Internal"}
                    </span>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                    <span className="text-slate-500 block text-[10px]">Manager</span>
                    <span className="font-bold text-slate-900 block truncate">
                      {employees.find((e) => e.id === projectManagerId)?.full_name || "—"}
                    </span>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                    <span className="text-slate-500 block text-[10px]">Timeline</span>
                    <span className="font-bold text-slate-900 block text-[11px] truncate">
                      {startDate} → {dueDate}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </CardContent>

        {/* Wizard Footer Navigation */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div>
            {currentStep > 1 ? (
              <Button
                type="button"
                variant="outline"
                onClick={handlePrev}
                className="gap-2 text-slate-700 hover:bg-slate-100"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Previous Section</span>
              </Button>
            ) : (
              <Link to="/projects">
                <Button type="button" variant="outline" className="text-slate-500 hover:text-slate-700">
                  Cancel
                </Button>
              </Link>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 hidden sm:inline">
              Step {currentStep} of {totalSteps}
            </span>

            {currentStep < totalSteps ? (
              <Button
                type="button"
                onClick={handleNext}
                className="bg-[#1E1E4F] hover:bg-[#272769] text-white gap-2 shadow-xs px-5"
              >
                <span>Next: {projectStepTitles[currentStep]?.title}</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                type="button"
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="bg-blue-600 hover:bg-blue-700 text-white gap-2 shadow-md px-6 font-semibold"
              >
                <Save className="h-4 w-4" />
                <span>{isSubmitting ? "Creating Project..." : "Launch Project"}</span>
              </Button>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}

export default function NewProjectPage() {
  return (
    <React.Suspense fallback={<div className="p-8 text-center text-slate-500">Loading project creator...</div>}>
      <NewProjectContent />
    </React.Suspense>
  );
}
