import React, { useEffect, useState } from "react";
import {
  Mail,
  Phone,
  Calendar,
  Briefcase,
  CreditCard,
  CheckSquare,
  FolderGit2,
  CheckCircle2,
  Lock,
  Eye,
  EyeOff,
  User,
  Users,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { pmsStore } from "@/lib/data/store";
import { formatDate } from "@/lib/utils";
import { Employee } from "@/types";

export interface EmployeeProfileModalProps {
  employee: Employee | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type ProfileTab = "overview" | "tasks" | "payroll";

export function EmployeeProfileModal({
  employee,
  open,
  onOpenChange,
}: EmployeeProfileModalProps) {
  const [activeTab, setActiveTab] = useState<ProfileTab>("overview");
  const [showBankDetails, setShowBankDetails] = useState(false);

  useEffect(() => {
    if (open) {
      setActiveTab("overview");
      setShowBankDetails(false);
    }
  }, [open, employee?.id]);

  if (!employee) return null;

  const allProjects = pmsStore.getProjects();
  const allTasks = pmsStore.getTasks();

  const assignedProjects = allProjects.filter(
    (p) =>
      p.project_manager_id === employee.id ||
      p.assigned_employees?.some((e) => e.id === employee.id)
  );
  const assignedTasks = allTasks.filter((t) => t.assigned_employee_id === employee.id);
  const completedTasks = assignedTasks.filter((t) => t.status === "Completed");

  const initials =
    (employee.first_name?.[0] || "E").toUpperCase() +
    (employee.last_name?.[0] || "").toUpperCase();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl w-[96vw] max-h-[90vh] flex flex-col p-0 overflow-hidden rounded-[24px] border border-[#CAD4ED] bg-white shadow-2xl z-50">
        {/* Brand Top Profile Header */}
        <div className="bg-gradient-to-br from-[#1E1E56] via-[#1E1E56] to-[#171746] text-white px-6 pt-6 pb-5 shrink-0">
          <DialogHeader className="pr-8">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <Avatar className="h-14 w-14 border-2 border-[#2DD4BF] shadow-md shrink-0">
                <AvatarFallback className="bg-white/15 text-[#2DD4BF] font-black text-lg">
                  {initials}
                </AvatarFallback>
              </Avatar>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <DialogTitle className="text-xl font-black tracking-tight text-white">
                    {employee.full_name}
                  </DialogTitle>
                  <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/15 text-[#2DD4BF] border border-white/20">
                    {employee.employee_code}
                  </span>
                </div>
                <DialogDescription className="text-xs text-slate-200/90 font-medium flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5">
                    <Briefcase className="h-3.5 w-3.5 text-[#2DD4BF]" />
                    {employee.designation_name || "Staff Member"}
                  </span>
                  {employee.joining_date && (
                    <>
                      <span className="text-white/30">&bull;</span>
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-[#2DD4BF]" />
                        Joined {formatDate(employee.joining_date)}
                      </span>
                    </>
                  )}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {/* Brand Segmented Popup Tabs */}
          <div className="mt-5 flex items-center gap-1.5 bg-white/10 p-1 rounded-xl border border-white/10 w-fit">
            {[
              { id: "overview" as ProfileTab, label: "Profile & Contact", icon: User },
              {
                id: "tasks" as ProfileTab,
                label: `Tasks (${assignedTasks.length})`,
                icon: CheckSquare,
              },
              { id: "payroll" as ProfileTab, label: "Bank Details", icon: CreditCard },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    isActive
                      ? "bg-white text-[#1E1E56] shadow-xs"
                      : "text-slate-200 hover:text-white hover:bg-white/10"
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${isActive ? "text-[#16A6A1]" : "text-[#2DD4BF]"}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-[#F8F9FD] min-h-0">
          {/* TAB 1: PROFILE & CONTACT */}
          {activeTab === "overview" && (
            <div className="space-y-5">
              {/* Workload Metrics Strip */}
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-2xl border border-[#E2E6F3] bg-white p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                      Projects
                    </span>
                    <FolderGit2 className="h-4 w-4 text-[#1E1E56]" />
                  </div>
                  <div className="text-2xl font-black text-[#1E1E56] mt-1">
                    {assignedProjects.length}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#E2E6F3] bg-white p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                      Assigned Tasks
                    </span>
                    <CheckSquare className="h-4 w-4 text-[#16A6A1]" />
                  </div>
                  <div className="text-2xl font-black text-[#1E1E56] mt-1">
                    {assignedTasks.length}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#E2E6F3] bg-white p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                      Completed
                    </span>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  </div>
                  <div className="text-2xl font-black text-emerald-700 mt-1">
                    {completedTasks.length}
                  </div>
                </div>
              </div>

              {/* Contact & Personal Details Card */}
              <div className="rounded-2xl border border-[#E2E6F3] bg-white p-5 space-y-4">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#1E1E56] border-b border-slate-100 pb-2.5">
                  Employee Information
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50/80 border border-slate-200/70">
                    <div className="h-8 w-8 rounded-lg bg-[#E5E9F6] text-[#1E1E56] flex items-center justify-center shrink-0">
                      <Mail className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">
                        Official Email
                      </span>
                      <span className="font-bold text-slate-900 break-all">
                        {employee.email || "—"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50/80 border border-slate-200/70">
                    <div className="h-8 w-8 rounded-lg bg-[#E5E9F6] text-[#1E1E56] flex items-center justify-center shrink-0">
                      <Phone className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">
                        Mobile Number
                      </span>
                      <span className="font-bold text-slate-900">
                        {employee.mobile_number || "—"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50/80 border border-slate-200/70">
                    <div className="h-8 w-8 rounded-lg bg-[#E5E9F6] text-[#1E1E56] flex items-center justify-center shrink-0">
                      <Briefcase className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">
                        Designation
                      </span>
                      <span className="font-bold text-slate-900">
                        {employee.designation_name || "Staff Member"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50/80 border border-slate-200/70">
                    <div className="h-8 w-8 rounded-lg bg-[#E5E9F6] text-[#1E1E56] flex items-center justify-center shrink-0">
                      <Calendar className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">
                        Joining Date
                      </span>
                      <span className="font-bold text-slate-900">
                        {employee.joining_date ? formatDate(employee.joining_date) : "—"}
                      </span>
                    </div>
                  </div>

                  {employee.father_name && (
                    <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50/80 border border-slate-200/70">
                      <div className="h-8 w-8 rounded-lg bg-[#E5E9F6] text-[#1E1E56] flex items-center justify-center shrink-0">
                        <User className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">
                          Father&apos;s Name
                        </span>
                        <span className="font-bold text-slate-900">{employee.father_name}</span>
                      </div>
                    </div>
                  )}

                  {employee.date_of_birth && (
                    <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50/80 border border-slate-200/70">
                      <div className="h-8 w-8 rounded-lg bg-[#E5E9F6] text-[#1E1E56] flex items-center justify-center shrink-0">
                        <Calendar className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">
                          Date of Birth
                        </span>
                        <span className="font-bold text-slate-900">
                          {formatDate(employee.date_of_birth)}
                        </span>
                      </div>
                    </div>
                  )}

                  {employee.team_name && (
                    <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50/80 border border-slate-200/70">
                      <div className="h-8 w-8 rounded-lg bg-[#E5E9F6] text-[#1E1E56] flex items-center justify-center shrink-0">
                        <Users className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">
                          Assigned Team
                        </span>
                        <span className="font-bold text-slate-900">{employee.team_name}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ASSIGNED TASKS */}
          {activeTab === "tasks" && (
            <div className="space-y-3">
              {assignedTasks.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center space-y-2">
                  <CheckSquare className="h-8 w-8 text-slate-300 mx-auto" />
                  <p className="text-sm font-bold text-slate-800">No Tasks Assigned Yet</p>
                  <p className="text-xs text-slate-500">
                    Deliverables assigned to {employee.full_name} will appear here.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {assignedTasks.map((t) => (
                    <div
                      key={t.id}
                      className="rounded-2xl border border-[#E2E6F3] bg-white p-4 space-y-2.5 hover:border-[#1E1E56] transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-[#1E1E56] bg-[#E5E9F6] border border-[#CAD4ED] px-2 py-0.5 rounded-md">
                          {t.task_code}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <Badge variant="outline" className="text-[10px]">
                            {t.priority}
                          </Badge>
                          <Badge
                            variant={t.status === "Completed" ? "success" : "secondary"}
                            className="text-[10px]"
                          >
                            {t.status}
                          </Badge>
                        </div>
                      </div>
                      <p className="font-bold text-sm text-slate-900 line-clamp-2">{t.title}</p>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                        <span className="truncate">{t.project_name || "General"}</span>
                        <span className="shrink-0 font-medium">Due {formatDate(t.due_date)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PAYROLL BANK DETAILS */}
          {activeTab === "payroll" && (
            <div className="rounded-2xl border border-[#CAD4ED] bg-white overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-[#F7F6FC]">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-lg bg-[#1E1E56] text-[#2DD4BF] flex items-center justify-center">
                    <Lock className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-extrabold text-[#1E1E56]">
                      Protected Payroll Bank Details
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Restricted to authorized administrators
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowBankDetails((v) => !v)}
                  className="h-8 rounded-xl border-slate-300 text-xs font-bold gap-1.5 cursor-pointer"
                >
                  {showBankDetails ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                  <span>{showBankDetails ? "Hide" : "Reveal"}</span>
                </Button>
              </div>

              <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    Bank Name
                  </span>
                  <span className="text-sm font-bold text-slate-900 mt-0.5 block">
                    HDFC Bank Ltd
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    Account Holder
                  </span>
                  <span className="text-sm font-bold text-slate-900 mt-0.5 block">
                    {employee.full_name}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    Account Number
                  </span>
                  <span className="font-mono text-sm font-extrabold text-[#1E1E56] mt-0.5 block">
                    {showBankDetails ? "5010049281734" : "•••• •••• •••• 1734"}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    IFSC Code
                  </span>
                  <span className="font-mono text-sm font-bold text-slate-900 mt-0.5 block">
                    {showBankDetails ? "HDFC0000043" : "HDFC•••••••"}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-white flex items-center justify-end shrink-0">
          <Button
            type="button"
            onClick={() => onOpenChange(false)}
            className="bg-[#1E1E56] hover:bg-[#16A6A1] text-white font-bold text-xs px-5 rounded-xl cursor-pointer transition-colors"
          >
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
