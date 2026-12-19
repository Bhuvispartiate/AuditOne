import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Users2, CheckSquare, Briefcase, Layers } from "lucide-react";
import { cn } from "@/lib/utils";
import { pmsStore } from "@/lib/data/store";
import {
  isEmployeeRestricted,
  isClientAssignedToEmployee,
  isTaskAssignedToEmployee,
} from "@/lib/access";
import ClientsListPage from "@/pages/clients/page";
import TasksPage from "@/pages/tasks/page";
import ServicesPage from "@/pages/services/page";

export type Audit360Tab = "clients" | "tasks" | "services";

export default function Audit360Page() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get("tab");
  const activeTab: Audit360Tab =
    rawTab === "tasks" || rawTab === "services" ? rawTab : "clients";

  const [, setTick] = useState(0);
  useEffect(() => {
    return pmsStore.subscribe(() => setTick((t) => t + 1));
  }, []);

  const currentUser = pmsStore.getCurrentUser();
  const isEmployee = isEmployeeRestricted(currentUser);
  const empId = currentUser?.id || "";

  const allClients = pmsStore.getClients();
  const allProjects = pmsStore.getProjects();
  const allTasks = pmsStore.getTasks();
  const allEngagements = pmsStore.getAllEngagements();

  const clientsCount = isEmployee
    ? allClients.filter((c) =>
        isClientAssignedToEmployee(c, empId, allProjects, allTasks, allEngagements)
      ).length
    : allClients.length;
  const tasksCount = isEmployee
    ? allTasks.filter((t) => isTaskAssignedToEmployee(t, empId)).length
    : allTasks.length;
  const servicesCount = pmsStore.getServices().length;

  const handleTabChange = (tab: Audit360Tab) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("tab", tab);
        return next;
      },
      { replace: true }
    );
  };

  const tabs: {
    id: Audit360Tab;
    label: string;
    icon: React.ElementType;
    count: number;
    description: string;
  }[] = [
    {
      id: "clients",
      label: "Clients",
      icon: Users2,
      count: clientsCount,
      description: "Master client portfolio & KYC",
    },
    {
      id: "tasks",
      label: "Tasks",
      icon: CheckSquare,
      count: tasksCount,
      description: "Kanban board & deliverable pipelines",
    },
    {
      id: "services",
      label: "Services",
      icon: Briefcase,
      count: servicesCount,
      description: "Practice catalog & fee structures",
    },
  ];

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Sleek Top Header & Navigation Bar */}
      <div className="bg-white rounded-[24px] border border-[#E6E4F0] p-4 sm:p-5 shadow-[0_2px_12px_rgba(30,30,86,0.04)]">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          {/* Brand & Context */}
          <div className="flex items-center gap-3.5">
            <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-[#1E1E56] to-[#2B438D] text-white flex items-center justify-center shadow-[0_4px_14px_rgba(30,30,86,0.25)] shrink-0">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#111827]">
                  Audit 360°
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-[#E5E9F6] text-[#1E1E56] border border-[#CAD4ED]">
                  {isEmployee ? "Assigned Workspace" : "Unified Operations"}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                {isEmployee
                  ? "Scoped view of your assigned clients, deliverable tasks, and service scopes."
                  : "Centralized management for Client Directory, Task Deliverables, and Practice Services."}
              </p>
            </div>
          </div>

          {/* Sleek Navbar Segment Controls */}
          <div className="w-full lg:w-auto overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
            <nav
              role="tablist"
              aria-label="Audit 360 Navigation"
              className="inline-flex items-center gap-1.5 p-1.5 bg-[#F4F3FA] rounded-2xl border border-[#E6E4F0] shadow-2xs"
            >
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    aria-selected={isActive}
                    type="button"
                    onClick={() => handleTabChange(tab.id)}
                    className={cn(
                      "relative flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all duration-200 select-none cursor-pointer whitespace-nowrap",
                      isActive
                        ? "bg-[#1E1E56] text-white shadow-md shadow-[#1E1E56]/20 font-extrabold"
                        : "text-[#55557A] hover:text-[#1E1E4F] hover:bg-white/80"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 transition-colors",
                        isActive ? "text-[#2DD4BF]" : "text-slate-400"
                      )}
                    />
                    <span>{tab.label}</span>
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded-full text-[10px] font-mono font-bold transition-colors",
                        isActive
                          ? "bg-white/15 text-white border border-white/20"
                          : "bg-[#E3E2F5] text-[#1E1E56]"
                      )}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      </div>

      {/* Subpage Content */}
      <div className="mt-2">
        {activeTab === "clients" && <ClientsListPage />}
        {activeTab === "tasks" && <TasksPage />}
        {activeTab === "services" && <ServicesPage />}
      </div>
    </div>
  );
}
