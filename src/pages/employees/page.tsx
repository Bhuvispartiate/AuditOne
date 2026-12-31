import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    UserCheck,
    Plus,
    Search,
    Filter,
    Phone,
    Mail,
    Shield,
    Building,
    Eye,
    CheckCircle2,
    Lock,
    MoreVertical
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { pmsStore } from "@/lib/data/store";
import { FeatureLockdown } from "@/components/subscription/feature-lockdown";
import { formatDate } from "@/lib/utils";
import { getEffectiveEmployeeTier } from "@/lib/access";
import { ManagementScreenNav } from "@/components/management/management-screen-nav";

export default function EmployeesListPage() {
  const [, setTick] = useState(0);
  useEffect(() => pmsStore.subscribe(() => setTick((t) => t + 1)), []);
  if (pmsStore.isFeatureLocked("employees")) {
    return <FeatureLockdown feature="employees" />;
  }
  return <EmployeesListPageInner />;
}

function EmployeesListPageInner() {
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [, setTick] = useState(0);

    useEffect(() => {
        return pmsStore.subscribe(() => setTick((t) => t + 1));
    }, []);

    const employees = pmsStore.getEmployees();

    const filteredEmployees = employees.filter((emp) => {
        const fullName = (emp.full_name || `${emp.first_name || ""} ${emp.last_name || ""}`).toLowerCase();
        const code = (emp.employee_code || "").toLowerCase();
        const email = (emp.email || "").toLowerCase();
        const designation = (emp.designation_name || "").toLowerCase();
        const q = search.toLowerCase();

        const matchesSearch =
            fullName.includes(q) ||
            code.includes(q) ||
            email.includes(q) ||
            designation.includes(q);

        const matchesStatus = statusFilter === "ALL" || emp.employment_status === statusFilter;

        return matchesSearch && matchesStatus;
    });

    return (
        <div className="space-y-6 pb-12">
            {/* Screen Management Navigation Switcher */}
            <ManagementScreenNav />

            {/* Top Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
                        Employee Management
                    </h1>
                    <p className="text-xs sm:text-sm text-[#6b7280] mt-0.5">
                        View, onboard, and manage employee profiles, role tiers, and access credentials.
                    </p>
                </div>
            </div>

            {/* Filter and Search Bar */}
            <Card className="shadow-[0_2px_12px_rgba(0,0,0,0.02)] rounded-[24px]">
                <CardContent className="p-4 flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9ca3af]" />
                        <Input
                            type="search"
                            placeholder="Search by name, code, email, designation..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-10 h-10 rounded-2xl border-[#e5e7eb] text-xs font-medium"
                        />
                    </div>

                    <div className="flex items-center gap-2">
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="h-10 rounded-2xl border border-[#e5e7eb] bg-white px-3.5 text-xs font-semibold text-[#111827] focus:outline-none"
                        >
                            <option value="ALL">All Statuses</option>
                            <option value="Active">Active</option>
                            <option value="Probation">Probation</option>
                            <option value="Inactive">Inactive</option>
                        </select>
                    </div>
                </CardContent>
            </Card>

            {/* Employees Box View */}
            {filteredEmployees.length === 0 ? (
                <Card className="rounded-[24px] border-[1.5px] border-slate-300">
                    <CardContent className="py-16 text-center space-y-2">
                        <UserCheck className="h-8 w-8 mx-auto text-slate-400" />
                        <p className="text-sm font-bold text-[#111827]">No employees found</p>
                        <p className="text-xs text-[#6b7280]">
                            Adjust filters or onboard a new team member.
                        </p>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {filteredEmployees.map((emp) => {
                        const desig = (emp.designation_name || emp.role_code || "").toLowerCase();
                        const tier = getEffectiveEmployeeTier(emp);
                        const isLevel2 = desig.includes("practice head");
                        const isLevel3 = !isLevel2 && (desig.includes("senior manager") || desig.includes("supervisor"));
                        const isLevel4 = !isLevel2 && !isLevel3 && desig.includes("senior consultant");
                        const isLevel5 = !isLevel2 && !isLevel3 && !isLevel4 && desig.includes("associate");
                        const isLevel6 = !isLevel2 && !isLevel3 && !isLevel4 && !isLevel5 && (desig.includes("articled") || desig.includes("trainee"));
                        const isDark =
                            !isLevel2 &&
                            !isLevel3 &&
                            !isLevel4 &&
                            !isLevel5 &&
                            !isLevel6 &&
                            (tier === "TIER_1_ADMIN" ||
                                desig.includes("admin") ||
                                desig.includes("managing partner") ||
                                desig.includes("director"));

                        const cardClass = isDark
                            ? "bento-card-navy"
                            : isLevel2
                            ? "rounded-[20px] bg-gradient-to-br from-[#064E3B] to-[#047857] p-6 text-white shadow-md"
                            : isLevel3
                            ? "bento-card-lavender"
                            : isLevel4
                            ? "bento-card-amber"
                            : isLevel5
                            ? "rounded-[20px] border border-[#BAE6FD] bg-[#E0F2FE] p-6 text-[#0C4A6E] shadow-[0_4px_16px_rgba(30,30,79,0.04)]"
                            : "bento-card";

                        const darkBg = isDark || isLevel2;

                        return (
                        <div
                            key={emp.id}
                            className={`${cardClass} rounded-[24px] p-6 space-y-5 flex flex-col justify-between transition-all hover:-translate-y-0.5`}
                        >
                            <div className="space-y-4">
                                {/* Employee Avatar & Name */}
                                <div className="flex items-center gap-3.5">
                                    <div
                                        className={`h-12 w-12 rounded-full text-sm font-extrabold flex items-center justify-center shrink-0 ${
                                            darkBg
                                                ? "bg-[#F5C13A] text-[#14104A]"
                                                : isLevel4
                                                ? "bg-[#7A3B00] text-white"
                                                : isLevel5
                                                ? "bg-[#0369A1] text-white"
                                                : "bg-[#14104A] text-[#F5C13A]"
                                        }`}
                                    >
                                        {(emp.first_name?.[0] || "E") + (emp.last_name?.[0] || "")}
                                    </div>
                                    <div className="min-w-0">
                                        <Link
                                            to={`/employees/${emp.id}`}
                                            className={`text-lg font-extrabold transition-colors block truncate ${
                                                darkBg
                                                    ? "text-white hover:text-[#F5C13A]"
                                                    : isLevel4
                                                    ? "text-[#7A3B00] hover:opacity-80"
                                                    : isLevel5
                                                    ? "text-[#0C4A6E] hover:opacity-80"
                                                    : "text-[#14104A] hover:text-[#4F46E5]"
                                            }`}
                                        >
                                            {emp.full_name}
                                        </Link>
                                        <p
                                            className={`text-xs font-bold uppercase tracking-wider truncate ${
                                                darkBg
                                                    ? "text-white/75"
                                                    : isLevel4
                                                    ? "text-[#7A3B00]/80"
                                                    : isLevel5
                                                    ? "text-[#0369A1]"
                                                    : "text-[#2B2A8F]"
                                            }`}
                                        >
                                            {emp.designation_name || emp.role_code || "Staff Member"}
                                        </p>
                                    </div>
                                </div>

                                {/* Contact Box */}
                                <div
                                    className={`grid grid-cols-1 gap-2 rounded-2xl px-4 py-3.5 text-xs ${
                                        darkBg
                                            ? "bg-white/10 border border-white/15 text-white/90"
                                            : "bg-white/70 border border-black/5 text-slate-800"
                                    }`}
                                >
                                    <div className="flex items-center gap-2 truncate">
                                        <Mail className={`h-3.5 w-3.5 shrink-0 ${darkBg ? "text-white/70" : "text-slate-500"}`} />
                                        <span className="truncate font-medium">{emp.email}</span>
                                    </div>
                                    <div className={`flex items-center justify-between gap-2 ${darkBg ? "text-white/80" : "text-slate-600"}`}>
                                        <span className="flex items-center gap-1.5 font-medium">
                                            <Phone className={`h-3.5 w-3.5 shrink-0 ${darkBg ? "text-white/70" : "text-slate-500"}`} />
                                            {emp.mobile_number || "—"}
                                        </span>
                                        <span className={`text-[11px] ${darkBg ? "text-white/70" : "text-slate-500"}`}>
                                            Joined {formatDate(emp.joining_date)}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Footer Action */}
                            <div className="flex items-center justify-between pt-2">
                                <span className={`text-xs truncate ${darkBg ? "text-white/75" : "text-slate-600"}`}>
                                    Reports to:{" "}
                                    <strong className={darkBg ? "text-white" : "text-slate-950"}>
                                        {emp.supervisor_name || "Managing Partner"}
                                    </strong>
                                </span>
                                <Link to={`/employees/${emp.id}`}>
                                    <Button
                                        size="sm"
                                        style={{ color: darkBg ? "#14104A" : "#FFFFFF" }}
                                        className={`h-9 px-5 rounded-full text-xs font-bold transition-colors shadow-xs ${
                                            darkBg
                                                ? "bg-white hover:bg-indigo-50 !text-[#14104A]"
                                                : isLevel4
                                                ? "bg-[#7A3B00] hover:bg-[#5E2D00] !text-white"
                                                : isLevel5
                                                ? "bg-[#0369A1] hover:bg-[#075985] !text-white"
                                                : "bg-[#4F46E5] hover:bg-[#4338CA] !text-white"
                                        }`}
                                    >
                                        <span style={{ color: darkBg ? "#14104A" : "#FFFFFF" }}>Profile</span>
                                    </Button>
                                </Link>
                            </div>
                        </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

