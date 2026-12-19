import React, { useState, useEffect, useMemo } from "react";
import {
  FolderGit2,
  Calendar,
  Users,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Check,
  Briefcase,
  Search,
  Layers,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { CustomDropdown } from "@/components/ui/custom-dropdown";
import { CustomDatePicker } from "@/components/ui/custom-date-picker";
import { CustomCheckbox } from "@/components/ui/custom-checkbox";
import { pmsStore } from "@/lib/data/store";
import { isSuperAdminEmail } from "@/lib/supabase/client";
import { Project, ProjectType, ProjectPriority, ProjectStatus } from "@/types";
import { toast } from "sonner";

export interface CreateProjectModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialClientId?: string;
  onSuccess?: (newProject: Project) => void;
}

const STEPS = [
  { step: 1, title: "Scope & Client", desc: "Title & Association" },
  { step: 2, title: "Services", desc: "Deliverable Services" },
  { step: 3, title: "Schedule & Lead", desc: "Dates & Priority" },
  { step: 4, title: "Team & Create", desc: "Staff & Review" },
];

const PROJECT_TYPE_OPTIONS = [
  { value: "Client Project", label: "Client Project", description: "Deliverables & compliance for external client" },
  { value: "Internal Project", label: "Internal Project", description: "Internal firm development & operational workflow" },
  { value: "General Project", label: "General Project", description: "General administrative or non-billable engagement" },
];

const PRIORITY_OPTIONS = [
  { value: "Low", label: "Low Priority", badge: "LOW" },
  { value: "Medium", label: "Medium Priority", badge: "MED" },
  { value: "High", label: "High Priority", badge: "HIGH" },
  { value: "Urgent", label: "Urgent Priority", badge: "URGENT" },
];

const STATUS_OPTIONS = [
  { value: "Not Started", label: "Not Started" },
  { value: "In Progress", label: "In Progress" },
  { value: "Under Review", label: "Under Review" },
  { value: "On Hold", label: "On Hold" },
];

export function CreateProjectModal({
  open,
  onOpenChange,
  initialClientId,
  onSuccess,
}: CreateProjectModalProps) {
  const [, setVersion] = useState(0);
  useEffect(() => {
    return pmsStore.subscribe(() => setVersion((v) => v + 1));
  }, []);

  const clients = pmsStore.getClients();
  const services = pmsStore.getServices().filter((s) => s.status !== "Inactive");
  const allEmployees = pmsStore.getEmployees();
  const employees = allEmployees.filter(
    (emp) => emp.role_code !== "SUPER_ADMIN" && !isSuperAdminEmail(emp.email)
  );

  const [currentStep, setCurrentStep] = useState<number>(1);
  const [projectName, setProjectName] = useState("");
  const [projectType, setProjectType] = useState<ProjectType>("Client Project");
  const [clientId, setClientId] = useState(initialClientId || clients[0]?.id || "");

  // Step 2: Services Selection & Fees
  const [serviceSearch, setServiceSearch] = useState("");
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [customServiceFees, setCustomServiceFees] = useState<Record<string, number>>({});

  // Step 3: Schedule & Lead
  const [projectManagerId, setProjectManagerId] = useState(employees[0]?.id || "");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<ProjectPriority>("Medium");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState(
    new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().slice(0, 10)
  );
  const [status, setStatus] = useState<ProjectStatus>("Not Started");

  // Step 4: Team Allocation
  const [assignedEmpIds, setAssignedEmpIds] = useState<string[]>(
    employees[0]?.id ? [employees[0].id] : []
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset modal cleanly when opened
  useEffect(() => {
    if (!open) return;
    setCurrentStep(1);
    setProjectName("");
    setProjectType("Client Project");
    setClientId(initialClientId || pmsStore.getClients()[0]?.id || "");
    setServiceSearch("");
    setSelectedServiceIds([]);
    setCustomServiceFees({});
    setProjectManagerId(employees[0]?.id || "");
    setDescription("");
    setPriority("Medium");
    setStartDate(new Date().toISOString().slice(0, 10));
    setDueDate(new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().slice(0, 10));
    setStatus("Not Started");
    setAssignedEmpIds(employees[0]?.id ? [employees[0].id] : []);
    setIsSubmitting(false);
  }, [open, initialClientId]);

  const effectiveClientId = initialClientId || clientId;
  const selectedClientObj = clients.find((c) => c.id === effectiveClientId);
  const existingClientEngagements = useMemo(
    () => (effectiveClientId ? pmsStore.getEngagementsByClientId(effectiveClientId) : []),
    [effectiveClientId, open]
  );

  const handleToggleService = (svcId: string, defaultFee: number) => {
    setSelectedServiceIds((prev) => {
      const exists = prev.includes(svcId);
      if (exists) {
        return prev.filter((id) => id !== svcId);
      }
      setCustomServiceFees((fees) => ({
        ...fees,
        [svcId]: fees[svcId] ?? defaultFee,
      }));
      return [...prev, svcId];
    });
  };

  const handleToggleEmployee = (empId: string) => {
    setAssignedEmpIds((prev) =>
      prev.includes(empId) ? prev.filter((id) => id !== empId) : [...prev, empId]
    );
  };

  const validateStep1 = () => {
    if (!projectName.trim()) {
      toast.error("Please enter a project heading / title.");
      return false;
    }
    if (projectType === "Client Project" && !effectiveClientId) {
      toast.error("Please select an associated client.");
      return false;
    }
    return true;
  };

  const validateStep3 = () => {
    if (!startDate || !dueDate) {
      toast.error("Please choose both start date and due date.");
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (currentStep === 1) {
      if (!validateStep1()) return;
      setCurrentStep(2);
    } else if (currentStep === 2) {
      setCurrentStep(3);
    } else if (currentStep === 3) {
      if (!validateStep3()) return;
      setCurrentStep(4);
    }
  };

  const handleStepClick = (targetStep: number) => {
    if (targetStep === currentStep) return;
    if (targetStep < currentStep) {
      setCurrentStep(targetStep);
      return;
    }
    if (currentStep === 1 && !validateStep1()) return;
    if (targetStep >= 4 && !validateStep3()) return;
    setCurrentStep(targetStep);
  };

  const selectedServices = services.filter((s) => selectedServiceIds.includes(s.id));

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (currentStep < 4) {
      handleNext();
      return;
    }
    if (!validateStep1() || !validateStep3()) return;

    const selectedClient = projectType === "Client Project" ? selectedClientObj : undefined;
    const selectedPM = employees.find((e) => e.id === projectManagerId);

    const assigned = assignedEmpIds.map((id) => {
      const emp = employees.find((e) => e.id === id);
      return {
        id,
        full_name: emp?.full_name || "Employee",
        role_in_project: "Contributor",
      };
    });

    setIsSubmitting(true);
    try {
      let primaryEngagementId: string | undefined;

      // Ensure each selected service is linked as an active client service engagement so it appears when raising bills
      if (selectedClient && selectedServices.length > 0) {
        const currentEngs = pmsStore.getEngagementsByClientId(selectedClient.id);
        for (const svc of selectedServices) {
          const existingEng = currentEngs.find((eng) => eng.service_id === svc.id);
          if (existingEng) {
            if (!primaryEngagementId) primaryEngagementId = existingEng.id;
          } else {
            const agreedFee = customServiceFees[svc.id] ?? svc.default_fee;
            const createdEng = await pmsStore.addServiceEngagement({
              client_id: selectedClient.id,
              client_name: selectedClient.client_name,
              service_id: svc.id,
              service_name: svc.service_name,
              service_code: svc.service_code,
              agreed_fee: Number(agreedFee) || 0,
              gst_rate: svc.default_gst_rate ?? 18,
              billing_frequency: svc.billing_type === "Recurring" ? "Monthly" : "One-time",
              payment_terms: "Immediate",
              relationship_manager_id: selectedPM?.id,
              relationship_manager_name: selectedPM?.full_name,
              start_date: startDate,
              status: "Active",
              remarks: `Linked from project: ${projectName.trim()}`,
            });
            if (!primaryEngagementId) primaryEngagementId = createdEng.id;
          }
        }
      }

      const serviceNamesList = selectedServices.map((s) => s.service_name);

      const newProject = await pmsStore.addProject({
        project_name: projectName.trim(),
        project_type: projectType,
        client_id: selectedClient?.id,
        client_name: selectedClient?.client_name,
        service_engagement_id: primaryEngagementId,
        service_name: serviceNamesList.length > 0 ? serviceNamesList.join(", ") : undefined,
        service_ids: selectedServices.map((s) => s.id),
        service_names: serviceNamesList,
        project_manager_id: selectedPM?.id,
        project_manager_name: selectedPM?.full_name,
        description: description.trim(),
        priority,
        start_date: startDate,
        due_date: dueDate,
        status,
        assigned_employees: assigned,
      });

      toast.success(`Project ${newProject.project_code} created successfully.`);
      onOpenChange(false);
      onSuccess?.(newProject);
    } catch (err: any) {
      toast.error(`Database error: ${err.message || "Failed to create project."}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const pmDropdownOptions = employees.map((emp) => ({
    value: emp.id,
    label: emp.full_name,
    description: emp.designation_name || emp.role_code,
  }));

  const clientDropdownOptions = clients.map((c) => ({
    value: c.id,
    label: `${c.client_name} (${c.client_code})`,
    description: c.constitution,
  }));

  const filteredServices = services.filter((s) => {
    const q = serviceSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      s.service_name.toLowerCase().includes(q) ||
      s.service_code.toLowerCase().includes(q) ||
      (s.description && s.description.toLowerCase().includes(q))
    );
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl w-[95vw] h-[88vh] max-h-[88vh] flex flex-col p-0 overflow-hidden rounded-[24px] border border-[#CAD4ED] bg-white shadow-2xl z-50 no-scrollbar">
        {/* Brand Top Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-white shrink-0">
          <div className="flex items-center gap-3 pr-6">
            <div className="h-10 w-10 rounded-xl bg-[#1E1E56] text-white flex items-center justify-center shadow-xs shrink-0">
              <FolderGit2 className="h-5 w-5 text-[#2DD4BF]" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <DialogTitle className="text-lg font-black text-slate-900 tracking-tight">
                  Create New Project
                </DialogTitle>
                <Badge
                  variant="outline"
                  className="font-mono text-xs px-2.5 py-0.5 rounded-md bg-[#E5E9F6] border-[#CAD4ED] text-[#1E1E56] font-bold"
                >
                  {projectType}
                </Badge>
                {initialClientId && selectedClientObj && (
                  <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-md border border-blue-200">
                    {selectedClientObj.client_code}
                  </span>
                )}
              </div>
              <DialogDescription className="text-xs text-slate-500 font-medium truncate max-w-lg">
                {initialClientId && selectedClientObj
                  ? `For ${selectedClientObj.client_name} (${selectedClientObj.legal_name || selectedClientObj.client_name})`
                  : "Set up project scope, deliverable services, schedule, and team allocation"}
              </DialogDescription>
            </div>
          </div>
        </div>

        {/* Step Indicator Stepper */}
        <div className="bg-slate-50/80 border-b border-slate-200 px-6 py-3 shrink-0">
          <div className="flex items-center justify-between max-w-3xl mx-auto">
            {STEPS.map((s, idx) => {
              const isCurrent = currentStep === s.step;
              const isPast = currentStep > s.step;
              const isClickable = isPast || s.step === currentStep + 1;

              return (
                <React.Fragment key={s.step}>
                  {idx > 0 && (
                    <div
                      className={`flex-1 h-0.5 mx-2 rounded transition-colors ${
                        currentStep >= s.step ? "bg-[#1E1E56]" : "bg-slate-200"
                      }`}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => isClickable && handleStepClick(s.step)}
                    disabled={!isClickable && !isCurrent}
                    className={`flex items-center gap-2 text-left transition-all ${
                      isClickable ? "cursor-pointer" : isCurrent ? "cursor-default" : "cursor-default opacity-60"
                    }`}
                  >
                    <div
                      className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold transition-all shrink-0 ${
                        isCurrent
                          ? "bg-[#1E1E56] text-white ring-4 ring-[#1E1E56]/15"
                          : isPast
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-200 text-slate-500"
                      }`}
                    >
                      {isPast ? <CheckCircle2 className="h-4 w-4" /> : s.step}
                    </div>
                    <div className="hidden sm:block">
                      <div
                        className={`text-xs font-bold leading-tight ${
                          isCurrent
                            ? "text-[#1E1E56]"
                            : isPast
                            ? "text-slate-800"
                            : "text-slate-400"
                        }`}
                      >
                        {s.title}
                      </div>
                      <div className="text-[10px] text-slate-400 leading-tight">{s.desc}</div>
                    </div>
                  </button>
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Scrollable Step Body */}
        <div className="flex-1 overflow-y-auto p-6 no-scrollbar min-h-0 bg-[#F8F9FD]">
          <form
            id="create-project-form"
            onSubmit={handleSubmit}
            className="max-w-3xl mx-auto w-full"
          >
            {/* STEP 1: PROJECT SCOPE & CLIENT */}
            {currentStep === 1 && (
              <div className="rounded-[20px] border border-slate-300 bg-white p-5 space-y-5 shadow-none">
                <div className="flex items-center gap-2.5 pb-3 border-b border-slate-200">
                  <div className="h-7 w-7 rounded-lg bg-indigo-50 text-[#1E1E56] flex items-center justify-center">
                    <FolderGit2 className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Step 1 &bull; Project Scope &amp; Association
                    </h3>
                    <p className="text-xs text-slate-500">
                      Define project title, type, and client mapping
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1.5 md:col-span-2">
                    <Label className="text-xs font-bold text-slate-900">
                      Project Heading / Title <span className="text-rose-500">*</span>
                    </Label>
                    <Input
                      placeholder="e.g. Apex Infotech — Corporate Tax & Statutory Audit"
                      value={projectName}
                      onChange={(e) => setProjectName(e.target.value)}
                      className="h-10 rounded-xl border-slate-300 text-xs font-bold text-slate-900"
                      required
                    />
                  </div>

                  <div>
                    <CustomDropdown
                      label="Project Type"
                      value={projectType}
                      onChange={(val) => setProjectType(val as ProjectType)}
                      options={PROJECT_TYPE_OPTIONS}
                    />
                  </div>
                </div>

                {projectType === "Client Project" && !initialClientId && (
                  <div>
                    <CustomDropdown
                      label="Associated Client"
                      value={clientId}
                      onChange={setClientId}
                      options={clientDropdownOptions}
                      searchable={true}
                      placeholder="Select client from master directory..."
                      required={true}
                    />
                  </div>
                )}

                {projectType === "Client Project" && selectedClientObj && (
                  <div className="rounded-2xl border border-[#CAD4ED] bg-[#F7F6FC] p-4 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-500 block">
                        Selected Client
                      </span>
                      <span className="font-extrabold text-sm text-[#1E1E56]">
                        {selectedClientObj.legal_name || selectedClientObj.client_name}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] font-bold bg-white border border-[#CAD4ED] text-[#1E1E56] px-2.5 py-1 rounded-lg">
                      {selectedClientObj.client_code}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* STEP 2: SELECT SERVICES */}
            {currentStep === 2 && (
              <div className="rounded-[20px] border border-slate-300 bg-white p-5 space-y-4 shadow-none">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-200">
                  <div className="flex items-center gap-2.5">
                    <div className="h-7 w-7 rounded-lg bg-indigo-50 text-[#1E1E56] flex items-center justify-center">
                      <Layers className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Step 2 &bull; Select Deliverable Services ({selectedServiceIds.length} Selected)
                      </h3>
                      <p className="text-xs text-slate-500">
                        Selected services are linked to this client and auto-shown when raising an invoice
                      </p>
                    </div>
                  </div>

                  <div className="relative w-full sm:w-56">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <Input
                      type="search"
                      placeholder="Search services..."
                      value={serviceSearch}
                      onChange={(e) => setServiceSearch(e.target.value)}
                      className="pl-8 h-9 rounded-xl border-slate-300 text-xs"
                    />
                  </div>
                </div>

                {filteredServices.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 py-10 text-center space-y-1">
                    <Briefcase className="h-7 w-7 text-slate-400 mx-auto" />
                    <p className="text-xs font-bold text-slate-700">No services found</p>
                    <p className="text-[11px] text-slate-500">
                      Add services under Services or adjust your search.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[44vh] overflow-y-auto pr-1">
                    {filteredServices.map((svc) => {
                      const isSelected = selectedServiceIds.includes(svc.id);
                      const isAlreadyEngaged = existingClientEngagements.some(
                        (e) => e.service_id === svc.id
                      );
                      const feeVal = customServiceFees[svc.id] ?? svc.default_fee;

                      return (
                        <div
                          key={svc.id}
                          onClick={() => handleToggleService(svc.id, svc.default_fee)}
                          className={`rounded-2xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all cursor-pointer ${
                            isSelected
                              ? "border-[#1E1E56] bg-[#F7F6FC] shadow-2xs"
                              : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <CustomCheckbox
                              checked={isSelected}
                              onChange={() => handleToggleService(svc.id, svc.default_fee)}
                              className="mt-0.5"
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold text-xs text-slate-900">
                                  {svc.service_name}
                                </span>
                                <span className="font-mono text-[10px] font-bold bg-[#E5E9F6] text-[#1E1E56] px-2 py-0.5 rounded-md">
                                  {svc.service_code}
                                </span>
                                <Badge variant="outline" className="text-[10px] font-semibold">
                                  {svc.billing_type} &bull; GST {svc.default_gst_rate}%
                                </Badge>
                                {isAlreadyEngaged && (
                                  <Badge variant="success" className="text-[10px] font-bold">
                                    Client Active
                                  </Badge>
                                )}
                              </div>
                              {svc.description && (
                                <p className="text-[11px] text-slate-500 mt-1 line-clamp-1">
                                  {svc.description}
                                </p>
                              )}
                            </div>
                          </div>

                          <div
                            className="flex items-center gap-2 shrink-0 pl-7 sm:pl-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <span className="text-[10px] font-bold uppercase text-slate-400">
                              Fee (₹)
                            </span>
                            {isSelected ? (
                              <Input
                                type="number"
                                min={0}
                                value={feeVal}
                                onChange={(e) =>
                                  setCustomServiceFees((prev) => ({
                                    ...prev,
                                    [svc.id]: Number(e.target.value) || 0,
                                  }))
                                }
                                className="h-8 w-28 text-right font-mono font-bold text-xs rounded-xl border-[#1E1E56]"
                              />
                            ) : (
                              <span className="font-mono text-xs font-extrabold text-slate-800 w-24 text-right">
                                ₹{svc.default_fee.toLocaleString("en-IN")}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* STEP 3: SCHEDULE, STATUS & PRIORITY */}
            {currentStep === 3 && (
              <div className="rounded-[20px] border border-slate-300 bg-white p-5 space-y-4 shadow-none">
                <div className="flex items-center gap-2.5 pb-3 border-b border-slate-200">
                  <div className="h-7 w-7 rounded-lg bg-indigo-50 text-[#1E1E56] flex items-center justify-center">
                    <Calendar className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Step 3 &bull; Schedule, Status &amp; Priority
                    </h3>
                    <p className="text-xs text-slate-500">
                      Assign project lead, timelines, priority, and deliverables description
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <CustomDropdown
                      label="Project Manager"
                      value={projectManagerId}
                      onChange={setProjectManagerId}
                      options={pmDropdownOptions}
                      searchable={true}
                      placeholder="Select project lead..."
                    />
                  </div>

                  <div>
                    <CustomDropdown
                      label="Priority"
                      value={priority}
                      onChange={(val) => setPriority(val as ProjectPriority)}
                      options={PRIORITY_OPTIONS}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <CustomDatePicker
                      label="Start Date"
                      value={startDate}
                      onChange={setStartDate}
                      required={true}
                    />
                  </div>

                  <div>
                    <CustomDatePicker
                      label="Due Date"
                      value={dueDate}
                      onChange={setDueDate}
                      required={true}
                    />
                  </div>

                  <div>
                    <CustomDropdown
                      label="Initial Status"
                      value={status}
                      onChange={(val) => setStatus(val as ProjectStatus)}
                      options={STATUS_OPTIONS}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-900">
                    Detailed Objectives &amp; Description
                  </Label>
                  <Textarea
                    placeholder="Key deliverables, statutory compliance clauses, workpaper requirements..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="min-h-[85px] rounded-xl border-slate-300 text-xs text-slate-800"
                  />
                </div>
              </div>
            )}

            {/* STEP 4: TEAM ALLOCATION & REVIEW */}
            {currentStep === 4 && (
              <div className="space-y-4">
                <div className="rounded-[20px] border border-slate-300 bg-white p-5 space-y-3 shadow-none">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-slate-200">
                    <div className="h-7 w-7 rounded-lg bg-indigo-50 text-[#1E1E56] flex items-center justify-center">
                      <Users className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Step 4 &bull; Assigned Team Members &amp; Staff ({assignedEmpIds.length})
                      </h3>
                      <p className="text-xs text-slate-500">
                        Select team members executing this project
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                    {employees.map((emp) => {
                      const isChecked = assignedEmpIds.includes(emp.id);
                      return (
                        <div
                          key={emp.id}
                          onClick={() => handleToggleEmployee(emp.id)}
                          className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs text-left transition-all cursor-pointer ${
                            isChecked
                              ? "bg-[#F7F6FC] border-[#1E1E56] shadow-2xs"
                              : "bg-white border-slate-200 hover:border-slate-300"
                          }`}
                        >
                          <CustomCheckbox
                            checked={isChecked}
                            onChange={() => handleToggleEmployee(emp.id)}
                            className="mt-0.5"
                          />
                          <div className="min-w-0 flex-1 truncate">
                            <span className="block truncate font-bold text-slate-900">
                              {emp.full_name}
                            </span>
                            <span className="text-[10px] block truncate text-slate-500 font-medium">
                              {emp.designation_name || emp.role_code}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Project Summary Strip */}
                <div className="rounded-[20px] border border-[#CAD4ED] bg-white p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#1E1E56]">
                      Project Summary
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {startDate} &rarr; {dueDate}
                    </span>
                  </div>
                  <div className="font-bold text-slate-900 text-sm">{projectName}</div>
                  {selectedClientObj && projectType === "Client Project" && (
                    <div className="text-slate-600">
                      Client: <strong className="text-slate-900">{selectedClientObj.client_name}</strong>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {selectedServices.length === 0 ? (
                      <span className="text-[11px] text-slate-400 italic">No services selected</span>
                    ) : (
                      selectedServices.map((svc) => (
                        <Badge
                          key={svc.id}
                          variant="outline"
                          className="bg-[#E5E9F6] text-[#1E1E56] border-[#CAD4ED] text-[10px] font-bold"
                        >
                          {svc.service_name} (₹
                          {(customServiceFees[svc.id] ?? svc.default_fee).toLocaleString("en-IN")})
                        </Badge>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}
          </form>
        </div>

        {/* Bottom Action Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-white shrink-0 flex items-center justify-between">
          <div>
            {currentStep === 1 ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
                className="rounded-xl border-slate-300 font-bold text-xs cursor-pointer"
              >
                Cancel
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                onClick={() => setCurrentStep((s) => Math.max(1, s - 1))}
                disabled={isSubmitting}
                className="rounded-xl border-slate-300 font-bold text-xs gap-1.5 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Back: {STEPS[currentStep - 2]?.title}</span>
              </Button>
            )}
          </div>

          <div className="flex items-center gap-3">
            {currentStep < 4 ? (
              <Button
                key="project-next-step-btn"
                type="button"
                onClick={handleNext}
                className="bg-[#1E1E56] hover:bg-[#16A6A1] text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-xs gap-1.5 cursor-pointer transition-colors"
              >
                <span>Next: {STEPS[currentStep]?.title}</span>
                <ChevronRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                key="project-create-submit-btn"
                type="button"
                onClick={() => void handleSubmit()}
                disabled={isSubmitting}
                className="bg-[#1E1E56] hover:bg-[#16A6A1] text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-xs gap-2 cursor-pointer transition-colors"
              >
                <Check className="h-4 w-4" />
                <span>{isSubmitting ? "Creating Project..." : "Create Project"}</span>
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
