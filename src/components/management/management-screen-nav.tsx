import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Users, ShieldCheck, Plus, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pmsStore } from "@/lib/data/store";
import { isSuperAdmin } from "@/lib/access";

export function ManagementScreenNav() {
  const location = useLocation();
  const pathname = location.pathname;
  const currentUser = pmsStore.getCurrentUser();
  const canManageAdmins = isSuperAdmin(currentUser);

  const tabs = canManageAdmins
    ? [
        { label: "Trial Manager", href: "/admin/trial", icon: Lock, exact: false },
        { label: "Administrators", href: "/admins", icon: ShieldCheck, exact: false },
      ]
    : [{ label: "Employees", href: "/employees", icon: Users, exact: true }];

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 mb-6">
      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-slate-100/90 border border-slate-200">
        {tabs.map((tab) => {
          const isActive = tab.exact
            ? pathname === tab.href || pathname === "/management"
            : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          const Icon = tab.icon;

          return (
            <Link key={tab.href} to={tab.href}>
              <button
                type="button"
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  isActive
                    ? "bg-[#272769] text-white shadow-xs font-extrabold"
                    : "text-slate-600 hover:text-slate-900 hover:bg-white/80"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            </Link>
          );
        })}
      </div>

      {!canManageAdmins && (
        <div className="flex items-center gap-2">
          <Link to="/employees/new">
            <Button
              size="sm"
              className="rounded-xl bg-[#272769] hover:bg-[#1E1E4F] text-white text-xs font-bold gap-1.5 shadow-xs"
            >
              <Plus className="h-3.5 w-3.5 text-amber-300" />
              <span>Onboard New Employee</span>
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}
