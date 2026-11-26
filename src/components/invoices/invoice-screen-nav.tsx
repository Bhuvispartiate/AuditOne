import React from "react";
import { Link, useLocation } from "react-router-dom";
import { FileText, Receipt, Layers, Clock, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export function InvoiceScreenNav() {
  const location = useLocation();
  const pathname = location.pathname;

  const tabs = [
    { label: "All Invoices", href: "/invoices", icon: FileText, exact: true },
    { label: "Single Invoice", href: "/invoices/single", icon: Receipt },
    { label: "Bulk Invoice", href: "/invoices/bulk", icon: Layers },
    { label: "Recurring Invoice", href: "/invoices/recurring", icon: Clock },
  ];

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 mb-6">
      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-slate-100/90 border border-slate-200">
        {tabs.map((tab) => {
          const isActive = tab.exact
            ? pathname === tab.href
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

      <div className="flex items-center gap-2">
        <Link to="/invoices/new">
          <Button
            size="sm"
            className="rounded-xl bg-[#272769] hover:bg-[#1E1E4F] text-white text-xs font-bold gap-1.5 shadow-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Generate Invoice</span>
          </Button>
        </Link>
      </div>
    </div>
  );
}
