import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FolderGit2,
  Search,
  Calendar,
  Building2,
  ArrowRight,
  Clock,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CustomDropdown } from "@/components/ui/custom-dropdown";
import { pmsStore } from "@/lib/data/store";
import {
  isProjectAssignedToEmployee,
  isClientAssignedToEmployee,
  isTaskAssignedToEmployee,
} from "@/lib/access";
import { formatDate } from "@/lib/utils";

export default function EmployeeProjectsPage() {
  const [, setTick] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [clientFilter, setClientFilter] = useState("ALL");

  useEffect(() => {
    return pmsStore.subscribe(() => setTick((t) => t + 1));
  }, []);

  const currentUser = pmsStore.getCurrentUser();
  const empId = currentUser?.id || "";

  const allProjects = pmsStore.getProjects();
  const allClients = pmsStore.getClients();
  const allTasks = pmsStore.getTasks();
  const allEngagements = pmsStore.getAllEngagements();

  const projects = useMemo(
    () => allProjects.filter((p) => isProjectAssignedToEmployee(p, empId, allTasks)),
    [allProjects, allTasks, empId]
  );

  const clients = useMemo(
    () =>
      allClients.filter((c) =>
        isClientAssignedToEmployee(c, empId, allProjects, allTasks, allEngagements)
      ),
    [allClients, allProjects, allTasks, allEngagements, empId]
  );

  const filteredProjects = projects.filter((p) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.project_name.toLowerCase().includes(q) ||
      p.project_code.toLowerCase().includes(q) ||
      (p.client_name && p.client_name.toLowerCase().includes(q));
    const matchesStatus = statusFilter === "ALL" || p.status === statusFilter;
    const matchesClient = clientFilter === "ALL" || p.client_id === clientFilter;
    return matchesSearch && matchesStatus && matchesClient;
  });

  const activeCount = projects.filter(
    (p) => p.status === "In Progress" || p.status === "Under Review"
  ).length;
  const completedCount = projects.filter((p) => p.status === "Completed").length;
  const overdueCount = projects.filter(
    (p) =>
      p.due_date &&
      new Date(p.due_date) < new Date() &&
      p.status !== "Completed" &&
      p.status !== "Cancelled"
  ).length;

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1E1E4F]">
            My Assigned Projects
          </h1>
          <p className="text-xs sm:text-sm text-[#55557A] mt-1">
            Client engagements and internal practice projects where you are a manager or task owner.
          </p>
        </div>
        <Badge
          variant="outline"
          className="h-9 px-3.5 rounded-2xl text-xs font-bold bg-[#E5E9F6] text-[#1E1E56] border-[#CAD4ED] self-start"
        >
          {projects.length} Assigned Projects
        </Badge>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="rounded-[24px] border border-[#E6E4F0] bg-white shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#55557A]">
                Total Assigned
              </span>
              <div className="text-2xl font-black text-[#1E1E4F] mt-0.5">{projects.length}</div>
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
                In Execution
              </span>
              <div className="text-2xl font-black text-[#0F766E] mt-0.5">{activeCount}</div>
            </div>
            <div className="h-10 w-10 rounded-2xl bg-[#E6F8F7] text-[#16A6A1] flex items-center justify-center">
              <Clock className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[24px] border border-[#E6E4F0] bg-white shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#55557A]">
                Completed
              </span>
              <div className="text-2xl font-black text-[#1E1E4F] mt-0.5">{completedCount}</div>
            </div>
            <div className="h-10 w-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[24px] border border-[#E6E4F0] bg-white shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#55557A]">
                Overdue
              </span>
              <div className="text-2xl font-black text-rose-600 mt-0.5">{overdueCount}</div>
            </div>
            <div className="h-10 w-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Bar */}
      <Card className="rounded-[20px] border border-[#E6E4F0] bg-white shadow-2xs">
        <CardContent className="p-4 flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              type="search"
              placeholder="Search by project name, code, or client..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 h-10 rounded-xl border-slate-300 text-xs font-medium"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-48">
              <CustomDropdown
                value={clientFilter}
                onChange={setClientFilter}
                options={[
                  { value: "ALL", label: `All Clients (${clients.length})` },
                  ...clients.map((c) => ({
                    value: c.id,
                    label: `${c.client_name} (${c.client_code})`,
                  })),
                ]}
                triggerClassName="h-10 rounded-xl text-xs font-semibold"
              />
            </div>
            <div className="w-44">
              <CustomDropdown
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: "ALL", label: "All Statuses" },
                  { value: "Not Started", label: "Not Started" },
                  { value: "In Progress", label: "In Progress" },
                  { value: "Under Review", label: "Under Review" },
                  { value: "On Hold", label: "On Hold" },
                  { value: "Completed", label: "Completed" },
                ]}
                triggerClassName="h-10 rounded-xl text-xs font-semibold"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Projects Grid */}
      {filteredProjects.length === 0 ? (
        <Card className="rounded-[24px] border border-[#E6E4F0] bg-white">
          <CardContent className="py-16 text-center space-y-2">
            <FolderGit2 className="h-9 w-9 mx-auto text-[#8E9FC8]" />
            <p className="text-sm font-bold text-[#1E1E4F]">No assigned projects found</p>
            <p className="text-xs text-[#55557A]">
              Try clearing your filters or check back when new projects are allotted to you.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredProjects.map((project) => {
            const myTaskCount = allTasks.filter(
              (t) => t.project_id === project.id && isTaskAssignedToEmployee(t, empId)
            ).length;

            return (
              <Card
                key={project.id}
                className="rounded-[24px] border border-[#E6E4F0] bg-white hover:border-[#1E1E56] hover:shadow-md transition-all flex flex-col justify-between"
              >
                <CardContent className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold text-[#1E1E56] bg-[#E5E9F6] border border-[#CAD4ED] px-2.5 py-0.5 rounded-lg">
                        {project.project_code}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Badge
                          variant={
                            project.priority === "Urgent"
                              ? "destructive"
                              : project.priority === "High"
                              ? "warning"
                              : "outline"
                          }
                          className="text-[10px] font-bold"
                        >
                          {project.priority}
                        </Badge>
                        <Badge
                          variant={project.status === "Completed" ? "success" : "secondary"}
                          className="text-[10px] font-bold"
                        >
                          {project.status}
                        </Badge>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-base font-extrabold text-[#1E1E4F] leading-snug">
                        {project.project_name}
                      </h3>
                      {project.client_name && (
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#55557A] mt-1">
                          <Building2 className="h-3.5 w-3.5 text-[#16A6A1] shrink-0" />
                          <span className="truncate">{project.client_name}</span>
                        </div>
                      )}
                      {(project.service_names?.length || project.service_name) && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {(project.service_names && project.service_names.length > 0
                            ? project.service_names
                            : project.service_name
                            ? [project.service_name]
                            : []
                          )
                            .slice(0, 3)
                            .map((s) => (
                              <span
                                key={s}
                                className="px-2 py-0.5 rounded-md bg-[#F6F5FB] border border-[#E6E4F0] text-[10px] font-semibold text-[#55557A]"
                              >
                                {s}
                              </span>
                            ))}
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#55557A] inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {formatDate(project.start_date)} &rarr; {formatDate(project.due_date)}
                        </span>
                        <span className="font-black text-[#1E1E56]">
                          {project.progress_percentage}%
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-[#E5E9F6] overflow-hidden">
                        <div
                          className="h-2 rounded-full bg-gradient-to-r from-[#1E1E56] to-[#16A6A1] transition-all"
                          style={{ width: `${project.progress_percentage}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#F6F5FB] flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#55557A]">
                      {myTaskCount} My Task{myTaskCount === 1 ? "" : "s"}
                    </span>
                    <Link to={`/projects/${project.id}`}>
                      <Button
                        size="sm"
                        className="h-8 rounded-xl bg-[#1E1E56] hover:bg-[#16A6A1] text-white text-xs font-bold gap-1 cursor-pointer"
                      >
                        <span>Open Workspace</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
