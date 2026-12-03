import React, { useState } from "react";
import {
  SlidersHorizontal,
  CheckCircle2,
  Shield,
  Layers,
  FileText,
  GraduationCap,
  Eye,
  EyeOff,
  Sparkles,
  Lock,
  Unlock,
  Check,
  KeyRound,
  Users2,
  CheckSquare,
  Briefcase,
  Receipt,
  FolderOpen,
  UserCheck,
} from "lucide-react";
import { Employee, DashboardTier, EmployeeDashboardConfig } from "@/types";
import { pmsStore } from "@/lib/data/store";
import {
  getDefaultConfigForTier,
  getEffectiveDashboardConfig,
  getEffectiveEmployeeTier,
} from "@/lib/access";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

interface EmployeeTierConfigCardProps {
  employee: Employee;
  canManage?: boolean;
  onSaved?: () => void;
}

export function EmployeeTierConfigCard({ employee, canManage = true, onSaved }: EmployeeTierConfigCardProps) {
  const currentTier = getEffectiveEmployeeTier(employee);
  const currentConfig = getEffectiveDashboardConfig(employee);

  const [selectedTier, setSelectedTier] = useState<DashboardTier>(currentTier);
  const [config, setConfig] = useState<EmployeeDashboardConfig>(currentConfig);
  const [isSaving, setIsSaving] = useState(false);

  const handleTierSelect = (tier: DashboardTier) => {
    setSelectedTier(tier);
    // When switching tier, merge with recommended defaults for that tier
    const defaults = getDefaultConfigForTier(tier);
    setConfig({
      ...defaults,
      tier,
    });
  };

  const handleApplyDefaults = () => {
    const defaults = getDefaultConfigForTier(selectedTier);
    setConfig(defaults);
    toast.info(`Applied recommended defaults for ${selectedTier}`);
  };

  const handleToggle = (key: keyof EmployeeDashboardConfig, value: boolean) => {
    setConfig((prev) => ({
      ...prev,
      [key]: value,
      ...(key === "can_view_tasks" && !value ? { can_edit_tasks: false } : {}),
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await pmsStore.updateEmployeeDashboardTier(employee.id, selectedTier, config);
      if (res.ok) {
        toast.success(`Dashboard access & visibility configured for ${employee.full_name}!`);
        if (onSaved) onSaved();
      } else {
        toast.error(res.error || "Failed to update configuration.");
      }
    } catch (err: any) {
      toast.error(err?.message || "An error occurred.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card className="rounded-[24px] border-slate-300 bg-white shadow-md overflow-hidden">
      <CardHeader className="border-b border-slate-100 bg-slate-50/70 p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Badge className="bg-violet-100 text-violet-800 border-violet-200 text-xs font-bold gap-1 px-2.5 py-0.5">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Admin Access Control</span>
              </Badge>
              <span className="text-xs text-slate-500 font-semibold">&bull; Custom Employee Permissions</span>
            </div>
            <CardTitle className="text-lg font-extrabold text-slate-900 mt-1">
              Three-Tier Dashboard & Granular Visibility Control
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 mt-0.5">
              Select the employee's role tag and individually configure what small information is shown or hidden for this employee.
            </CardDescription>
          </div>

          <Button
            size="sm"
            variant="outline"
            onClick={handleApplyDefaults}
            className="rounded-xl text-xs font-bold text-slate-700 border-slate-300 hover:border-violet-300 hover:bg-violet-50 gap-1.5"
          >
            <Sparkles className="h-3.5 w-3.5 text-violet-600" />
            <span>Apply Tier Defaults</span>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="p-6 space-y-6">
        {/* Tier Selector Buttons */}
        <div className="space-y-2">
          <label className="text-xs font-extrabold uppercase tracking-wider text-slate-700 block">
            Select Employee Dashboard Tier Tag
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Tier 2: Management */}
            <div
              onClick={() => handleTierSelect("TIER_2_MANAGEMENT")}
              className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                selectedTier === "TIER_2_MANAGEMENT"
                  ? "border-violet-600 bg-violet-50/50 shadow-sm"
                  : "border-slate-200 hover:border-slate-300 bg-white"
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-extrabold text-violet-800 uppercase tracking-wider flex items-center gap-1.5">
                  <SlidersHorizontal className="h-4 w-4 text-violet-600" />
                  <span>Tier 2: Management</span>
                </span>
                {selectedTier === "TIER_2_MANAGEMENT" && (
                  <CheckCircle2 className="h-4 w-4 text-violet-600" />
                )}
              </div>
              <p className="text-xs font-bold text-slate-900">Supervisors & Managers</p>
              <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                Assigns deliverable tasks, reviews workpapers, oversees team capacity & deadlines.
              </p>
            </div>

            {/* Tier 3: Execution */}
            <div
              onClick={() => handleTierSelect("TIER_3_EXECUTION")}
              className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                selectedTier === "TIER_3_EXECUTION"
                  ? "border-blue-600 bg-blue-50/50 shadow-sm"
                  : "border-slate-200 hover:border-slate-300 bg-white"
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-extrabold text-blue-800 uppercase tracking-wider flex items-center gap-1.5">
                  <FileText className="h-4 w-4 text-blue-600" />
                  <span>Tier 3: Execution</span>
                </span>
                {selectedTier === "TIER_3_EXECUTION" && (
                  <CheckCircle2 className="h-4 w-4 text-blue-600" />
                )}
              </div>
              <p className="text-xs font-bold text-slate-900">Senior & Staff Employees</p>
              <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                Prepares workpapers & filings, personal execution queue, checklists & submissions.
              </p>
            </div>

            {/* Tier 4: Training */}
            <div
              onClick={() => handleTierSelect("TIER_4_TRAINING")}
              className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                selectedTier === "TIER_4_TRAINING"
                  ? "border-amber-600 bg-amber-50/50 shadow-sm"
                  : "border-slate-200 hover:border-slate-300 bg-white"
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-extrabold text-amber-800 uppercase tracking-wider flex items-center gap-1.5">
                  <GraduationCap className="h-4 w-4 text-amber-600" />
                  <span>Tier 4: Training</span>
                </span>
                {selectedTier === "TIER_4_TRAINING" && (
                  <CheckCircle2 className="h-4 w-4 text-amber-600" />
                )}
              </div>
              <p className="text-xs font-bold text-slate-900">Articled Trainees</p>
              <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                Assists in bank & ledger reconciliations, training checklists, supervisor guidance.
              </p>
            </div>
          </div>
        </div>

        {/* Small Information & Confidential Data Decided by Admin */}
        <div className="space-y-5 pt-3 border-t border-slate-100">
          <div>
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <Shield className="h-4 w-4 text-violet-700" />
                <span>Small Information & Confidential Data Decided by Admin</span>
              </h4>
              <Badge variant="outline" className="text-[10px] font-bold text-violet-700 bg-violet-50 border-violet-200">
                Granular Admin Access
              </Badge>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Strictly controls category editing access, password vault visibility, confidential contact/fee data, and delegation scope for this employee.
            </p>
          </div>

          {/* Group 1: Credential Vault Access & Management */}
          <div className="rounded-2xl border border-amber-200/80 bg-amber-50/40 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
                  <KeyRound className="h-3.5 w-3.5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-amber-950 block">Credential Vault Permissions</span>
                  <span className="text-[11px] text-amber-800/80">Manage portal logins (GST, IT, MCA, Banking) visibility & edits</span>
                </div>
              </div>
              <Badge className="bg-amber-200/70 text-amber-900 border-none text-[10px] font-bold">
                Security & Passwords
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
              <div className="flex items-center justify-between p-3 rounded-xl border border-amber-200/70 bg-white">
                <div className="space-y-0.5 pr-2">
                  <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5 text-amber-700" />
                    <span>See Credential Vault (Viewing Access)</span>
                  </span>
                  <p className="text-[11px] text-slate-500">
                    {config.can_view_vault !== false ? "Vault tab is visible; employee can view portal logins" : "Vault tab is completely hidden from employee"}
                  </p>
                </div>
                <Switch
                  checked={Boolean(config.can_view_vault ?? config.can_access_vault)}
                  onCheckedChange={(checked: boolean) => {
                    handleToggle("can_view_vault", checked);
                    handleToggle("can_access_vault", checked);
                  }}
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl border border-amber-200/70 bg-white">
                <div className="space-y-0.5 pr-2">
                  <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Unlock className="h-3.5 w-3.5 text-amber-700" />
                    <span>Allow Editing Vault Passwords</span>
                  </span>
                  <p className="text-[11px] text-slate-500">
                    {config.can_edit_vault ? "Can add, edit, or update client passwords" : "View-only; cannot add or modify stored passwords"}
                  </p>
                </div>
                <Switch
                  checked={Boolean(config.can_edit_vault)}
                  onCheckedChange={(checked: boolean) => handleToggle("can_edit_vault", checked)}
                />
              </div>
            </div>
          </div>

          {/* Group 2: Category & Module Editing Access */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-900 block">Category & Module Editing Access</span>
                  <span className="text-[11px] text-slate-500">Set editing permissions vs view-only for each category</span>
                </div>
              </div>
              <Badge variant="outline" className="text-[10px] font-bold text-slate-700 bg-white">
                Category Editing
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
              <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200/80 bg-white">
                <div className="space-y-0.5 pr-2">
                  <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Users2 className="h-3.5 w-3.5 text-indigo-600" />
                    <span>Allow Editing Client Profiles</span>
                  </span>
                  <p className="text-[11px] text-slate-500">Can create, update, or edit client master KYC data</p>
                </div>
                <Switch
                  checked={Boolean(config.can_edit_clients)}
                  onCheckedChange={(checked: boolean) => handleToggle("can_edit_clients", checked)}
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200/80 bg-white">
                <div className="space-y-0.5 pr-2">
                  <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <CheckSquare className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Task View Access</span>
                  </span>
                  <p className="text-[11px] text-slate-500">
                    {config.can_view_tasks !== false
                      ? "Tasks tab is visible; employee can view assigned tasks"
                      : "Tasks tab is hidden and task editing is disabled"}
                  </p>
                </div>
                <Switch
                  checked={config.can_view_tasks !== false}
                  onCheckedChange={(checked: boolean) => handleToggle("can_view_tasks", checked)}
                />
              </div>

              <div className={`flex items-center justify-between p-3 rounded-xl border border-slate-200/80 bg-white ${config.can_view_tasks === false ? "opacity-50" : ""}`}>
                <div className="space-y-0.5 pr-2">
                  <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <CheckSquare className="h-3.5 w-3.5 text-blue-600" />
                    <span>Allow Editing Tasks & Deliverables</span>
                  </span>
                  <p className="text-[11px] text-slate-500">
                    {config.can_view_tasks === false
                      ? "Enable Task View Access first"
                      : "Can create new tasks, update titles, dates & details"}
                  </p>
                </div>
                <Switch
                  checked={Boolean(config.can_view_tasks !== false && config.can_edit_tasks)}
                  disabled={config.can_view_tasks === false}
                  onCheckedChange={(checked: boolean) => handleToggle("can_edit_tasks", checked)}
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200/80 bg-white">
                <div className="space-y-0.5 pr-2">
                  <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Briefcase className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Allow Editing Services & Workflows</span>
                  </span>
                  <p className="text-[11px] text-slate-500">Can create or edit catalog services & workflow cascades</p>
                </div>
                <Switch
                  checked={Boolean(config.can_edit_services)}
                  onCheckedChange={(checked: boolean) => handleToggle("can_edit_services", checked)}
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200/80 bg-white">
                <div className="space-y-0.5 pr-2">
                  <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Receipt className="h-3.5 w-3.5 text-amber-600" />
                    <span>Allow Creating & Editing Invoices</span>
                  </span>
                  <p className="text-[11px] text-slate-500">Can draft, edit, and issue invoices or receipts</p>
                </div>
                <Switch
                  checked={Boolean(config.can_edit_invoices)}
                  onCheckedChange={(checked: boolean) => handleToggle("can_edit_invoices", checked)}
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200/80 bg-white col-span-1 md:col-span-2">
                <div className="space-y-0.5 pr-2">
                  <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <FolderOpen className="h-3.5 w-3.5 text-cyan-600" />
                    <span>Allow Uploading & Managing Documents</span>
                  </span>
                  <p className="text-[11px] text-slate-500">Can upload, replace, or delete files in the document center</p>
                </div>
                <Switch
                  checked={Boolean(config.can_edit_documents)}
                  onCheckedChange={(checked: boolean) => handleToggle("can_edit_documents", checked)}
                />
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
                <div className="space-y-0.5 pr-2">
                  <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <span>Show Attendance Under Administration</span>
                  </span>
                  <p className="text-[11px] text-slate-500">
                    {config.can_access_attendance !== false
                      ? "Employee can see and mark Attendance under Administration"
                      : "Attendance tab is hidden from this employee"}
                  </p>
                </div>
                <Switch
                  checked={config.can_access_attendance !== false}
                  onCheckedChange={(checked: boolean) => handleToggle("can_access_attendance", checked)}
                />
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
                <div className="space-y-0.5 pr-2">
                  <span className="text-xs font-bold text-slate-900">Sidebar: Administration</span>
                  <p className="text-[11px] text-slate-500">Show Administration section in sidebar</p>
                </div>
                <Switch
                  checked={config.can_access_administration !== false}
                  onCheckedChange={(checked: boolean) => handleToggle("can_access_administration", checked)}
                />
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
                <div className="space-y-0.5 pr-2">
                  <span className="text-xs font-bold text-slate-900">Sidebar: Trackers</span>
                  <p className="text-[11px] text-slate-500">Show Trackers section in sidebar</p>
                </div>
                <Switch
                  checked={config.can_access_trackers !== false}
                  onCheckedChange={(checked: boolean) => handleToggle("can_access_trackers", checked)}
                />
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
                <div className="space-y-0.5 pr-2">
                  <span className="text-xs font-bold text-slate-900">Sidebar: Documents</span>
                  <p className="text-[11px] text-slate-500">Show Documents section in sidebar</p>
                </div>
                <Switch
                  checked={config.can_access_documents !== false}
                  onCheckedChange={(checked: boolean) => handleToggle("can_access_documents", checked)}
                />
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
                <div className="space-y-0.5 pr-2">
                  <span className="text-xs font-bold text-slate-900">Sidebar: Workflow</span>
                  <p className="text-[11px] text-slate-500">Show Workflow section in sidebar</p>
                </div>
                <Switch
                  checked={config.can_access_workflows !== false}
                  onCheckedChange={(checked: boolean) => handleToggle("can_access_workflows", checked)}
                />
              </div>
            </div>
          </div>

          {/* Group 3: Confidential Information & Data Privacy */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-100 text-rose-700">
                  <EyeOff className="h-3.5 w-3.5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-900 block">Confidential Data & Privacy Protection</span>
                  <span className="text-[11px] text-slate-500">Decide whether to expose or hide sensitive client numbers and fee totals</span>
                </div>
              </div>
              <Badge variant="outline" className="text-[10px] font-bold text-rose-700 bg-rose-50 border-rose-200">
                Confidentiality
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
              <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200/80 bg-white">
                <div className="space-y-0.5 pr-2">
                  <span className="text-xs font-bold text-slate-900">Show Client Contact Numbers & Emails</span>
                  <p className="text-[11px] text-slate-500">Allow seeing phone numbers and emails</p>
                </div>
                <Switch
                  checked={Boolean(config.can_view_client_contact_details)}
                  onCheckedChange={(checked: boolean) => handleToggle("can_view_client_contact_details", checked)}
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200/80 bg-white">
                <div className="space-y-0.5 pr-2">
                  <span className="text-xs font-bold text-slate-900">Show Client Invoices & Fee Amounts</span>
                  <p className="text-[11px] text-slate-500">Allow seeing confidential billing figures</p>
                </div>
                <Switch
                  checked={Boolean(config.can_view_client_fees_billing)}
                  onCheckedChange={(checked: boolean) => handleToggle("can_view_client_fees_billing", checked)}
                />
              </div>
            </div>
          </div>

          {/* Group 4: Operational Delegation & Work Scope */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-100 text-teal-700">
                  <UserCheck className="h-3.5 w-3.5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-900 block">Operational Authority & Automatic Work Scope</span>
                  <span className="text-[11px] text-slate-500">Control delegation, approvals, and team vs assigned-only filtering</span>
                </div>
              </div>
              <Badge variant="outline" className="text-[10px] font-bold text-teal-700 bg-teal-50 border-teal-200">
                Work Scope
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
              <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200/80 bg-white">
                <div className="space-y-0.5 pr-2">
                  <span className="text-xs font-bold text-slate-900">Allow Assigning Tasks to Others</span>
                  <p className="text-[11px] text-slate-500">Can delegate deliverables to team members</p>
                </div>
                <Switch
                  checked={Boolean(config.can_assign_deliverables)}
                  onCheckedChange={(checked: boolean) => handleToggle("can_assign_deliverables", checked)}
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200/80 bg-white">
                <div className="space-y-0.5 pr-2">
                  <span className="text-xs font-bold text-slate-900">Allow Approving & Closing Deliverables</span>
                  <p className="text-[11px] text-slate-500">Can sign-off tasks as Completed</p>
                </div>
                <Switch
                  checked={Boolean(config.can_approve_deliverables)}
                  onCheckedChange={(checked: boolean) => handleToggle("can_approve_deliverables", checked)}
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200/80 bg-white col-span-1 md:col-span-2">
                <div className="space-y-0.5 pr-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">Scope: Show Supervised Staff Work</span>
                    <Badge variant="outline" className="text-[10px] font-bold text-violet-700 bg-violet-50">
                      Automatic Work Filtering
                    </Badge>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    When enabled, shows deliverables across supervised staff. When disabled, strictly shows works assigned to this employee.
                  </p>
                </div>
                <Switch
                  checked={Boolean(config.scope_all_team_work)}
                  onCheckedChange={(checked: boolean) => handleToggle("scope_all_team_work", checked)}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Save Action Button */}
        <div className="flex justify-end pt-3">
          <Button
            onClick={handleSave}
            disabled={isSaving}
            className="rounded-xl text-xs font-bold bg-violet-700 hover:bg-violet-800 text-white shadow-md px-6 py-2.5 gap-2"
          >
            <Check className="h-4 w-4" />
            <span>{isSaving ? "Saving Configuration..." : "Save Dashboard & Access Configuration"}</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
