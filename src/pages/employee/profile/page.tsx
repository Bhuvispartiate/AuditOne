import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  User,
  Mail,
  Phone,
  Calendar,
  ShieldCheck,
  Briefcase,
  FolderGit2,
  CheckSquare,
  CheckCircle2,
  Users2,
  Pencil,
  Save,
  X,
  ArrowRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pmsStore } from "@/lib/data/store";
import {
  isTaskAssignedToEmployee,
  isProjectAssignedToEmployee,
  isClientAssignedToEmployee,
} from "@/lib/access";
import { formatDate } from "@/lib/utils";
import { toast } from "sonner";

export default function EmployeeSelfProfilePage() {
  const [, setTick] = useState(0);
  const currentUser = pmsStore.getCurrentUser();
  const [isEditingMobile, setIsEditingMobile] = useState(false);
  const [mobileDraft, setMobileDraft] = useState(currentUser?.mobile_number || "");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    return pmsStore.subscribe(() => setTick((t) => t + 1));
  }, []);

  useEffect(() => {
    setMobileDraft(currentUser?.mobile_number || "");
  }, [currentUser?.mobile_number]);

  const empId = currentUser?.id || "";
  const allProjects = pmsStore.getProjects();
  const allTasks = pmsStore.getTasks();
  const allClients = pmsStore.getClients();
  const engagements = pmsStore.getAllEngagements();
  const taskStatuses = pmsStore.getTaskStatuses();

  const completedStatusLabels = useMemo(
    () => new Set(taskStatuses.filter((s) => s.isCompleted).map((s) => s.label)),
    [taskStatuses]
  );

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

  const completedTasks = myTasks.filter(
    (t) => t.status === "Completed" || completedStatusLabels.has(t.status)
  );

  const completionRate =
    myTasks.length > 0 ? Math.round((completedTasks.length / myTasks.length) * 100) : 0;

  if (!currentUser) {
    return null;
  }

  const initials =
    currentUser.full_name
      ?.split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((n) => n[0])
      .join("")
      .toUpperCase() || "EM";

  const handleSaveMobile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mobileDraft.trim()) {
      toast.error("Please enter a valid mobile number.");
      return;
    }
    setIsSaving(true);
    try {
      const res = await pmsStore.updateEmployee(currentUser.id, {
        mobile_number: mobileDraft.trim(),
      });
      if (res.ok) {
        toast.success("Contact number updated.");
        setIsEditingMobile(false);
      } else {
        toast.error(res.error || "Failed to update contact number.");
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 pb-12 max-w-5xl mx-auto">
      {/* Brand Profile Hero Banner */}
      <Card className="rounded-[24px] border border-[#CAD4ED] bg-white overflow-hidden shadow-xs">
        <div className="h-24 bg-gradient-to-r from-[#0C1433] via-[#1E1E56] to-[#16A6A1]" />
        <CardContent className="px-6 pb-6 pt-0">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-10">
            <div className="flex items-end gap-4">
              <div className="h-20 w-20 rounded-2xl bg-white p-1 shadow-md border border-[#CAD4ED] shrink-0">
                <div className="h-full w-full rounded-xl bg-gradient-to-br from-[#1E1E56] to-[#16A6A1] text-white flex items-center justify-center text-2xl font-black">
                  {initials}
                </div>
              </div>
              <div className="pt-11 sm:pt-0 pb-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-xl sm:text-2xl font-black text-[#1E1E4F]">
                    {currentUser.full_name}
                  </h1>
                  <span className="font-mono text-xs font-bold text-[#1E1E56] bg-[#E5E9F6] border border-[#CAD4ED] px-2.5 py-0.5 rounded-lg">
                    {currentUser.employee_code}
                  </span>
                </div>
                <p className="text-xs sm:text-sm font-semibold text-[#55557A] mt-0.5">
                  {currentUser.designation_name || "Practice Team Member"}
                  {currentUser.team_name ? ` \u2022 ${currentUser.team_name}` : ""}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Badge
                variant={currentUser.is_active ? "success" : "secondary"}
                className="rounded-full text-xs font-bold px-3 py-1"
              >
                {currentUser.employment_status || (currentUser.is_active ? "Active" : "Inactive")}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Workload KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="rounded-[24px] border border-[#E6E4F0] bg-white shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#55557A]">
                Assigned Clients
              </span>
              <div className="text-2xl font-black text-[#1E1E4F] mt-0.5">{myClients.length}</div>
            </div>
            <div className="h-10 w-10 rounded-2xl bg-[#E5E9F6] text-[#1E1E56] flex items-center justify-center">
              <Users2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[24px] border border-[#E6E4F0] bg-white shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#55557A]">
                Assigned Projects
              </span>
              <div className="text-2xl font-black text-[#1E1E4F] mt-0.5">{myProjects.length}</div>
            </div>
            <div className="h-10 w-10 rounded-2xl bg-[#E5E9F6] text-[#1E1E56] flex items-center justify-center">
              <FolderGit2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[24px] border border-[#E6E4F0] bg-white shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#55557A]">
                Deliverable Tasks
              </span>
              <div className="text-2xl font-black text-[#0F766E] mt-0.5">{myTasks.length}</div>
            </div>
            <div className="h-10 w-10 rounded-2xl bg-[#E6F8F7] text-[#16A6A1] flex items-center justify-center">
              <CheckSquare className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[24px] border border-[#E6E4F0] bg-white shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#55557A]">
                Completion Rate
              </span>
              <div className="text-2xl font-black text-[#1E1E4F] mt-0.5">{completionRate}%</div>
            </div>
            <div className="h-10 w-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Contact & Access Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card className="rounded-[24px] border border-[#E6E4F0] bg-white shadow-xs">
          <CardHeader className="pb-3 border-b border-[#E6E4F0]">
            <CardTitle className="text-base font-extrabold text-[#1E1E4F] flex items-center gap-2">
              <User className="h-4 w-4 text-[#1E1E56]" />
              <span>Personal &amp; Practice Details</span>
            </CardTitle>
            <CardDescription className="text-xs text-[#55557A]">
              Verified organization profile and self-service contact number.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-5 space-y-4 text-xs">
            <div className="flex items-start gap-3">
              <Mail className="h-4 w-4 text-[#16A6A1] shrink-0 mt-0.5" />
              <div>
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#55557A] block">
                  Official Email
                </span>
                <span className="font-mono text-sm font-semibold text-[#1E1E4F]">
                  {currentUser.email}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone className="h-4 w-4 text-[#16A6A1] shrink-0 mt-0.5" />
              <div className="flex-1">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#55557A] block">
                  Mobile Number
                </span>
                {isEditingMobile ? (
                  <form onSubmit={handleSaveMobile} className="flex items-center gap-2 mt-1">
                    <Input
                      value={mobileDraft}
                      onChange={(e) => setMobileDraft(e.target.value)}
                      placeholder="Enter mobile number"
                      className="h-8 text-xs rounded-xl border-[#CAD4ED]"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      disabled={isSaving}
                      className="h-8 px-3 rounded-xl bg-[#1E1E56] hover:bg-[#16A6A1] text-white text-xs font-bold gap-1 cursor-pointer"
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>Save</span>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setMobileDraft(currentUser.mobile_number || "");
                        setIsEditingMobile(false);
                      }}
                      className="h-8 px-2 rounded-xl text-xs"
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </form>
                ) : (
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-sm font-semibold text-[#1E1E4F]">
                      {currentUser.mobile_number || "Not provided"}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsEditingMobile(true)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1E1E56] hover:text-[#16A6A1] cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" />
                      <span>Update</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Briefcase className="h-4 w-4 text-[#16A6A1] shrink-0 mt-0.5" />
              <div>
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#55557A] block">
                  Designation &amp; Team
                </span>
                <span className="text-sm font-semibold text-[#1E1E4F]">
                  {currentUser.designation_name || "Staff Member"}
                  {currentUser.team_name ? ` (${currentUser.team_name})` : ""}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Calendar className="h-4 w-4 text-[#16A6A1] shrink-0 mt-0.5" />
              <div>
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#55557A] block">
                  Date of Joining
                </span>
                <span className="text-sm font-semibold text-[#1E1E4F]">
                  {currentUser.joining_date ? formatDate(currentUser.joining_date) : "—"}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[24px] border border-[#E6E4F0] bg-white shadow-xs">
          <CardHeader className="pb-3 border-b border-[#E6E4F0]">
            <CardTitle className="text-base font-extrabold text-[#1E1E4F] flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#16A6A1]" />
              <span>Workspace Permissions</span>
            </CardTitle>
            <CardDescription className="text-xs text-[#55557A]">
              Actions authorized for your role across client deliverables and vault access.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-5 space-y-2.5 text-xs">
            {[
              "View assigned clients, KYC records & non-financial compliance tabs",
              "Open assigned projects & execute your assigned tasks and subtasks",
              "Update task progress status and post @mention collaboration comments",
              "Access & copy client credentials explicitly authorized for you in Vault",
            ].map((item) => (
              <div
                key={item}
                className="flex items-start gap-2.5 rounded-xl bg-[#F6F5FB] border border-[#E6E4F0] px-3 py-2.5 text-[#1E1E4F] font-medium"
              >
                <CheckCircle2 className="h-4 w-4 text-[#16A6A1] shrink-0 mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Assigned Deliverables Snapshot */}
      <Card className="rounded-[24px] border border-[#E6E4F0] bg-white shadow-xs">
        <CardHeader className="p-5 border-b border-[#E6E4F0] flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base font-extrabold text-[#1E1E4F]">
              Recent Assigned Tasks ({myTasks.length})
            </CardTitle>
          </div>
          <Link
            to="/my-tasks"
            className="text-xs font-bold text-[#1E1E56] hover:text-[#16A6A1] inline-flex items-center gap-1"
          >
            <span>Open My Tasks</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </CardHeader>
        <CardContent className="p-5">
          {myTasks.length === 0 ? (
            <p className="text-center py-8 text-xs text-[#55557A]">No tasks assigned yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {myTasks.slice(0, 6).map((t) => (
                <div
                  key={t.id}
                  className="rounded-2xl border border-[#E6E4F0] bg-white p-4 space-y-2 hover:border-[#1E1E56] transition-all"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#1E1E56] bg-[#E5E9F6] px-2 py-0.5 rounded-lg">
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
                  <p className="font-bold text-sm text-[#1E1E4F] truncate">{t.title}</p>
                  <div className="flex items-center justify-between text-xs text-[#55557A] pt-2 border-t border-[#F6F5FB]">
                    <span className="truncate">{t.client_name || t.project_name || "General"}</span>
                    <span className="shrink-0">Due {formatDate(t.due_date)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
