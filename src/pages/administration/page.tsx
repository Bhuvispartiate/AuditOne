import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { UserCheck, Users, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { pmsStore } from "@/lib/data/store";
import { isSuperAdmin, isAdminUser } from "@/lib/access";
import EmployeesListPage from "@/pages/employees/page";
import AdminsPage from "@/pages/admins/page";

export type AdministrationTab = "employees" | "admins";

export default function AdministrationPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = (searchParams.get("tab") || "employees").toLowerCase();

  const currentUser = pmsStore.getCurrentUser();
  const canAccessAdmins = isSuperAdmin(currentUser) || isAdminUser(currentUser);

  const activeTab: AdministrationTab =
    rawTab === "admins" && canAccessAdmins ? "admins" : "employees";

  const [, setTick] = useState(0);
  useEffect(() => {
    return pmsStore.subscribe(() => setTick((t) => t + 1));
  }, []);

  const employeesCount = pmsStore.getEmployees().length;

  const handleTabChange = (tab: AdministrationTab) => {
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
    id: AdministrationTab;
    label: string;
    icon: React.ElementType;
    count?: number;
    description: string;
  }[] = [
    {
      id: "employees",
      label: "Employees",
      icon: UserCheck,
      count: employeesCount,
      description: "Staff directory & payroll credentials",
    },
    ...(canAccessAdmins
      ? [
          {
            id: "admins" as AdministrationTab,
            label: "Admins & Owners",
            icon: ShieldCheck,
            count: undefined,
            description: "SuperAdmin & elevated access governance",
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Sleek Top Header & Navigation Bar */}
      <div className="bg-white rounded-[24px] border border-[#E6E4F0] p-4 sm:p-5 shadow-[0_2px_12px_rgba(30,30,86,0.04)]">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          {/* Brand & Context */}
          <div className="flex items-center gap-3.5">
            <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-[#1E1E56] to-[#1E1E4F] text-white flex items-center justify-center shadow-[0_4px_14px_rgba(30,30,86,0.25)] shrink-0">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#111827]">
                  Administration
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-[#E5E9F6] text-[#1E1E56] border border-[#CAD4ED]">
                  Practice Governance
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Workforce directory and administrative role permissions.
              </p>
            </div>
          </div>

          {/* Sleek Navbar Segment Controls */}
          <div className="w-full lg:w-auto overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
            <nav
              role="tablist"
              aria-label="Administration Navigation"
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
                    {tab.count !== undefined && (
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
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      </div>

      {/* Subpage Content */}
      <div className="mt-2">
        {activeTab === "employees" && <EmployeesListPage />}
        {activeTab === "admins" && canAccessAdmins && <AdminsPage />}
      </div>
    </div>
  );
}
