import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users2,
  Search,
  Building2,
  ChevronRight,
  FolderGit2,
  CheckSquare,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { CustomDropdown } from "@/components/ui/custom-dropdown";
import { pmsStore } from "@/lib/data/store";
import {
  isClientAssignedToEmployee,
  isProjectAssignedToEmployee,
  isTaskAssignedToEmployee,
} from "@/lib/access";
import { cn } from "@/lib/utils";

function getClientInitials(name: string): string {
  if (!name) return "CL";
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export default function EmployeeClientsPage() {
  const [, setTick] = useState(0);
  const [search, setSearch] = useState("");
  const [constitutionFilter, setConstitutionFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("Active");

  useEffect(() => {
    return pmsStore.subscribe(() => setTick((t) => t + 1));
  }, []);

  const currentUser = pmsStore.getCurrentUser();
  const empId = currentUser?.id || "";

  const allClients = pmsStore.getClients();
  const allProjects = pmsStore.getProjects();
  const allTasks = pmsStore.getTasks();
  const allEngagements = pmsStore.getAllEngagements();

  const assignedClients = useMemo(
    () =>
      allClients.filter((c) =>
        isClientAssignedToEmployee(c, empId, allProjects, allTasks, allEngagements)
      ),
    [allClients, allProjects, allTasks, allEngagements, empId]
  );

  const filteredClients = assignedClients.filter((c) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      c.client_name.toLowerCase().includes(q) ||
      c.legal_name.toLowerCase().includes(q) ||
      c.client_code.toLowerCase().includes(q) ||
      (c.registration?.pan && c.registration.pan.toLowerCase().includes(q)) ||
      (c.registration?.gstin && c.registration.gstin.toLowerCase().includes(q));
    const matchesConst =
      constitutionFilter === "ALL" || c.constitution === constitutionFilter;
    const matchesStatus = statusFilter === "ALL" || c.status === statusFilter;
    return matchesSearch && matchesConst && matchesStatus;
  });

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1E1E4F]">
            My Assigned Clients
          </h1>
          <p className="text-xs sm:text-sm text-[#55557A] mt-1">
            Client portfolios, KYC records, and engagements assigned to your workspace.
          </p>
        </div>
        <Badge
          variant="outline"
          className="h-9 px-3.5 rounded-2xl text-xs font-bold bg-[#E5E9F6] text-[#1E1E56] border-[#CAD4ED] self-start"
        >
          {assignedClients.length} Assigned Client{assignedClients.length === 1 ? "" : "s"}
        </Badge>
      </div>

      {/* Filters */}
      <Card className="rounded-[20px] border border-[#E6E4F0] bg-white shadow-2xs">
        <CardContent className="p-4 flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              type="search"
              placeholder="Search by client name, code, PAN, or GSTIN..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 h-10 rounded-xl border-slate-300 text-xs font-medium"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-48">
              <CustomDropdown
                value={constitutionFilter}
                onChange={setConstitutionFilter}
                options={[
                  { value: "ALL", label: "All Constitutions" },
                  { value: "Private Limited", label: "Private Limited" },
                  { value: "Public Limited", label: "Public Limited" },
                  { value: "LLP", label: "LLP" },
                  { value: "Partnership", label: "Partnership" },
                  { value: "Proprietorship", label: "Proprietorship" },
                  { value: "Individual", label: "Individual" },
                ]}
                triggerClassName="h-10 rounded-xl text-xs font-semibold"
              />
            </div>
            <div className="w-40">
              <CustomDropdown
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: "ALL", label: "All Statuses" },
                  { value: "Active", label: "Active" },
                  { value: "Inactive", label: "Inactive" },
                  { value: "On Hold", label: "On Hold" },
                ]}
                triggerClassName="h-10 rounded-xl text-xs font-semibold"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Client Cards */}
      {filteredClients.length === 0 ? (
        <Card className="rounded-[24px] border border-[#E6E4F0] bg-white">
          <CardContent className="py-16 text-center space-y-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E5E9F6] text-[#1E1E56]">
              <Building2 className="h-6 w-6" />
            </div>
            <p className="text-sm font-bold text-[#1E1E4F]">No assigned clients found</p>
            <p className="text-xs text-[#55557A] max-w-sm mx-auto">
              Clients assigned via engagements, projects, or deliverable tasks appear here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
          {filteredClients.map((client) => {
            const isActive = client.status === "Active";
            const initials = getClientInitials(client.client_name);
            const myClientProjects = allProjects.filter(
              (p) => p.client_id === client.id && isProjectAssignedToEmployee(p, empId, allTasks)
            );
            const myClientTasks = allTasks.filter(
              (t) =>
                (t.client_id === client.id ||
                  myClientProjects.some((p) => p.id === t.project_id)) &&
                isTaskAssignedToEmployee(t, empId)
            );

            return (
              <Link key={client.id} to={`/clients/${client.id}`} className="block group">
                <Card className="rounded-[24px] border border-[#E6E4F0] bg-white shadow-2xs hover:border-[#1E1E56] hover:shadow-md transition-all cursor-pointer overflow-hidden">
                  <CardContent className="p-5 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="relative shrink-0">
                          <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-[#1E1E56] via-[#2A2A75] to-[#16A6A1] text-white flex items-center justify-center font-black text-sm shadow-xs">
                            {initials}
                          </div>
                          <span
                            className={cn(
                              "absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white",
                              isActive ? "bg-emerald-500" : "bg-slate-300"
                            )}
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <span className="text-sm font-black text-[#1E1E4F] group-hover:text-[#16A6A1] transition-colors block truncate">
                            {client.client_name}
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <span className="font-mono font-bold text-[#1E1E56] bg-[#E5E9F6] border border-[#CAD4ED] px-2 py-0.5 rounded-md text-[10px]">
                              {client.client_code}
                            </span>
                            {client.constitution && (
                              <span className="font-semibold text-[#55557A] bg-[#F6F5FB] border border-[#E6E4F0] px-1.5 py-0.5 rounded-md text-[10px] truncate max-w-[120px]">
                                {client.constitution}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <Badge
                        variant={isActive ? "success" : "secondary"}
                        className="text-[10px] rounded-full shrink-0"
                      >
                        {client.status}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="rounded-xl bg-[#F6F5FB] border border-[#E6E4F0] px-3 py-2 flex items-center gap-2">
                        <FolderGit2 className="h-3.5 w-3.5 text-[#1E1E56]" />
                        <span className="text-xs font-bold text-[#1E1E4F]">
                          {myClientProjects.length} Project{myClientProjects.length === 1 ? "" : "s"}
                        </span>
                      </div>
                      <div className="rounded-xl bg-[#E6F8F7] border border-[#2DD4BF]/30 px-3 py-2 flex items-center gap-2">
                        <CheckSquare className="h-3.5 w-3.5 text-[#0F766E]" />
                        <span className="text-xs font-bold text-[#0F766E]">
                          {myClientTasks.length} Task{myClientTasks.length === 1 ? "" : "s"}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-[#F6F5FB] flex items-center justify-between text-[11px] font-bold text-[#55557A] group-hover:text-[#1E1E56] transition-colors">
                      <span>Open Client 360°</span>
                      <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
