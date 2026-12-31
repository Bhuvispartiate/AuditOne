import React from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Users2,
  KeyRound,
  Building2,
  CheckSquare,
  Briefcase,
  GitBranch,
  Receipt,
  TrendingUp,
  ShieldCheck,
  UserCheck,
  MapPin,
  FileSpreadsheet,
  FileText,
  BarChart3,
  Lock,
} from "lucide-react";
import { pmsStore } from "@/lib/data/store";
import { TrialFeatureKey } from "@/types";

export interface HubTabItem {
  label: string;
  href: string;
  icon: React.ElementType;
  featureKey?: TrialFeatureKey;
  matchPrefixes?: string[];
}

function HubTabsBar({ tabs }: { tabs: HubTabItem[] }) {
  const { pathname } = useLocation();

  return (
    <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-white border border-[#E6E4F0] shadow-[0_2px_10px_rgba(30,30,79,0.04)] mb-3 w-fit max-w-full overflow-x-auto">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isLocked = tab.featureKey
          ? pmsStore.isFeatureLocked(tab.featureKey)
          : false;
        const isActive = tab.matchPrefixes
          ? tab.matchPrefixes.some(
              (p) => pathname === p || pathname.startsWith(`${p}/`)
            )
          : pathname === tab.href || pathname.startsWith(`${tab.href}/`);

        return (
          <Link key={tab.href} to={tab.href}>
            <button
              type="button"
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                isActive
                  ? "bg-indigo-950 text-white shadow-xs font-extrabold"
                  : "text-[#55557A] hover:text-[#1E1E4F] hover:bg-[#F6F5FB]"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{tab.label}</span>
              {isLocked && (
                <Lock
                  className={`h-3 w-3 shrink-0 ${
                    isActive ? "text-amber-300" : "text-amber-600"
                  }`}
                />
              )}
            </button>
          </Link>
        );
      })}
    </div>
  );
}

export function ClientHubNav() {
  return (
    <HubTabsBar
      tabs={[
        {
          label: "Client 360°",
          href: "/clients",
          icon: Users2,
          featureKey: "clients",
          matchPrefixes: ["/clients"],
        },
        {
          label: "Vault",
          href: "/vault",
          icon: KeyRound,
          featureKey: "vault",
        },
        {
          label: "Client Directory",
          href: "/admin/client-directory",
          icon: Building2,
          featureKey: "clients",
        },
      ]}
    />
  );
}

export function TaskHubNav() {
  return (
    <HubTabsBar
      tabs={[
        {
          label: "Tasks",
          href: "/tasks",
          icon: CheckSquare,
          featureKey: "tasks",
        },
        {
          label: "Services",
          href: "/services",
          icon: Briefcase,
          featureKey: "services",
        },
        {
          label: "Workflows",
          href: "/workflows",
          icon: GitBranch,
          featureKey: "workflows",
        },
      ]}
    />
  );
}

export function BillingHubNav() {
  return (
    <HubTabsBar
      tabs={[
        {
          label: "Invoices",
          href: "/invoices",
          icon: Receipt,
          featureKey: "billing",
          matchPrefixes: ["/invoices"],
        },
        {
          label: "Receipts",
          href: "/receipts",
          icon: Receipt,
          featureKey: "billing",
        },
        {
          label: "Accounts Receivable",
          href: "/accounts-receivable",
          icon: TrendingUp,
          featureKey: "billing",
        },
        {
          label: "Invoice Approval",
          href: "/invoices/approval",
          icon: ShieldCheck,
          featureKey: "billing",
        },
      ]}
    />
  );
}

export function AdminHubNav() {
  return (
    <HubTabsBar
      tabs={[
        {
          label: "Management",
          href: "/employees",
          icon: UserCheck,
          featureKey: "employees",
          matchPrefixes: ["/employees", "/management"],
        },
        {
          label: "Attendance",
          href: "/attendance",
          icon: MapPin,
          featureKey: "attendance",
        },
        {
          label: "Tracker",
          href: "/trackers",
          icon: FileSpreadsheet,
          featureKey: "trackers",
        },
        {
          label: "Documents",
          href: "/documents",
          icon: FileText,
          featureKey: "documents",
        },
        {
          label: "Reports",
          href: "/reports",
          icon: BarChart3,
          featureKey: "reports",
        },
      ]}
    />
  );
}
