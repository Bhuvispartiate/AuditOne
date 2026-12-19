import React, { useEffect, useState, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutGrid,
  Users,
  CreditCard,
  FileText,
  BarChart3,
  Settings,
  MapPin,
  ShieldCheck,
  ChevronRight,
  ChevronsLeft,
  Zap,
  ChevronDown,
  KeyRound,
  X,
  User,
  LogOut,
  Layers,
  MessageSquare,
  Lock,
  Bell,
  CheckSquare,
  FolderGit2,
  Users2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { pmsStore } from "@/lib/data/store";
import {
  isEmployeeRestricted,
  isSuperAdmin,
  isTaskAssignedToEmployee,
} from "@/lib/access";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { createClient } from "@/lib/supabase/client";

export interface NavItem {
  title: string;
  href: string;
  icon: React.ElementType;
  badge?: "tasks" | "notifications";
  isPro?: boolean;
  adminOnly?: boolean;
  matchPrefixes?: string[];
}

const employeeNavItems: NavItem[] = [
  {
    title: "My Dashboard",
    href: "/dashboard",
    icon: LayoutGrid,
  },
  {
    title: "My Tasks",
    href: "/my-tasks",
    icon: CheckSquare,
    badge: "tasks",
    matchPrefixes: ["/my-tasks", "/tasks"],
  },
  {
    title: "My Projects",
    href: "/my-projects",
    icon: FolderGit2,
    matchPrefixes: ["/my-projects", "/projects"],
  },
  {
    title: "My Clients",
    href: "/my-clients",
    icon: Users2,
    matchPrefixes: ["/my-clients", "/clients"],
  },
  {
    title: "Credential Vault",
    href: "/vault",
    icon: KeyRound,
    matchPrefixes: ["/vault"],
  },
  {
    title: "Notifications",
    href: "/notifications",
    icon: Bell,
    badge: "notifications",
    matchPrefixes: ["/notifications"],
  },
  {
    title: "My Profile",
    href: "/my-profile",
    icon: User,
    matchPrefixes: ["/my-profile", "/employees"],
  },
];

const mainNavItems: NavItem[] = [
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: LayoutGrid,
  },
  {
    title: "Audit 360°",
    href: "/audit360",
    icon: Layers,
    badge: "tasks",
    matchPrefixes: ["/audit360", "/clients", "/tasks", "/services", "/projects"],
  },
  {
    title: "Administration",
    href: "/administration",
    icon: Users,
    adminOnly: true,
    matchPrefixes: ["/administration", "/employees", "/teams", "/admins"],
  },
  {
    title: "Finance",
    href: "/finance",
    icon: CreditCard,
    adminOnly: true,
    matchPrefixes: ["/finance", "/invoices"],
  },
  {
    title: "Vault",
    href: "/vault",
    icon: KeyRound,
  },
  {
    title: "Attendance",
    href: "/attendance",
    icon: MapPin,
    isPro: true,
  },
  {
    title: "Documents",
    href: "/documents",
    icon: FileText,
    isPro: true,
    matchPrefixes: ["/documents", "/recycle-bin"],
  },
  {
    title: "WhatsApp Automation",
    href: "/whatsapp",
    icon: MessageSquare,
    isPro: true,
  },
  {
    title: "Reports",
    href: "/reports",
    icon: BarChart3,
    isPro: true,
  },
];

export interface AppSidebarProps {
  isMobile?: boolean;
  onClose?: () => void;
}

function formatRoleName(role?: string, isSuper = false): string {
  if (isSuper || role === "SUPER_ADMIN") return "Super Admin";
  if (role === "OWNER") return "Firm Owner";
  if (role === "ADMIN") return "Administrator";
  if (role === "DIRECTOR") return "Director";
  if (role === "HEAD") return "Department Head";
  if (role === "SUPERVISOR") return "Supervisor";
  if (role === "TRAINEE") return "Trainee";
  return "Staff Member";
}

export function AppSidebar({ isMobile = false, onClose }: AppSidebarProps = {}) {
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const effectiveCollapsed = isMobile ? false : collapsed;
  const [, setTick] = useState(0);

  useEffect(() => {
    const unsub = pmsStore.subscribe(() => setTick((t) => t + 1));
    return unsub;
  }, []);

  const currentUser = pmsStore.getCurrentUser();
  const isEmployee = isEmployeeRestricted(currentUser);
  const isSuperAdminUser = isSuperAdmin(currentUser);
  const employeeId = currentUser?.id || "";
  const tasks = pmsStore.getTasks();

  const visibleTasks = isEmployee
    ? tasks.filter((t) => isTaskAssignedToEmployee(t, employeeId))
    : tasks;

  const notifications = pmsStore.getNotifications();
  const visibleNotifications = isEmployee
    ? notifications.filter(
        (n) => n.type !== "payment_received" && n.type !== "invoice_generated"
      )
    : notifications;
  const pendingTasksCount = visibleTasks.filter((t) => t.status !== "Completed").length;
  const unreadCount = visibleNotifications.filter((n) => !n.is_read).length;

  const getBadgeValue = (badge?: "tasks" | "notifications") => {
    if (badge === "tasks" && pendingTasksCount > 0) return pendingTasksCount;
    if (badge === "notifications" && unreadCount > 0) return unreadCount;
    return undefined;
  };

  const initials = useMemo(() => {
    return (
      currentUser?.full_name
        ?.split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((n) => n[0])
        .join("")
        .toUpperCase() || "AO"
    );
  }, [currentUser?.full_name]);

  return (
    <aside
      className={cn(
        "relative flex flex-col bg-[#0C1433] text-white select-none overflow-hidden shrink-0 border border-[#18244D] shadow-[0_0_0_1.5px_rgba(85,117,217,0.35),0_0_20px_rgba(45,212,191,0.08),0_35px_80px_-15px_rgba(5,10,30,0.7),0_15px_35px_-5px_rgba(5,10,30,0.5)] animate-in fade-in slide-in-from-left-3 duration-300 ease-out",
        isMobile
          ? "w-full h-full rounded-r-[24px]"
          : cn(
            "rounded-[24px] transition-all duration-300 ease-in-out z-30",
            effectiveCollapsed ? "w-[84px]" : "w-[312px]"
          )
      )}
    >
      {/* Brand Header */}
      <div className="flex h-[70px] items-center justify-between px-4 border-b border-[#18244D]">
        <Link
          to="/dashboard"
          onClick={() => {
            if (isMobile) onClose?.();
          }}
          className="flex items-center gap-3 overflow-hidden group"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2DD4BF] via-[#16A6A1] to-[#0F766E] text-white shadow-[0_0_18px_rgba(45,212,191,0.45)] group-hover:scale-105 transition-transform">
            <Zap className="h-5 w-5 fill-white text-white drop-shadow-xs" />
          </div>
          {!effectiveCollapsed && (
            <div className="flex flex-col truncate">
              <span className="font-extrabold text-white tracking-tight text-[15px] leading-tight group-hover:text-[#E3E2F5] transition-colors">
                AuditOne
              </span>
              <span className="text-[9.5px] font-bold text-[#8E9FC8] uppercase tracking-widest mt-0.5">
                Practice OS • Free Trial
              </span>
            </div>
          )}
        </Link>

        {isMobile ? (
          <button
            type="button"
            onClick={onClose}
            title="Close menu"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#18244D] bg-[#141E44] text-[#B4C2E4] hover:text-white hover:bg-[#1C295A] transition-colors"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        ) : !effectiveCollapsed ? (
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            title="Collapse sidebar"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#18244D] bg-[#141E44] text-[#B4C2E4] hover:text-white hover:bg-[#1C295A] transition-colors"
          >
            <ChevronsLeft className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>

      {/* Expand trigger when collapsed on desktop */}
      {!isMobile && effectiveCollapsed && (
        <div className="flex justify-center py-2 border-b border-[#18244D]">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            title="Expand sidebar"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#18244D] bg-[#141E44] text-[#B4C2E4] hover:text-white hover:bg-[#1C295A] transition-colors"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Primary Navigation List */}
      <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1.5 scrollbar-none flex flex-col">
        {/* SuperAdmin Console: Dedicated link for SuperAdmin to manage firm owners & monitor trial */}
        {isSuperAdminUser && (
          <div className="mb-2 pb-2 border-b border-[#18244D]">
            <div className="px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#2DD4BF] flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#2DD4BF]" />
              {!effectiveCollapsed && <span>SuperAdmin Console</span>}
            </div>
            <Link
              to="/administration?tab=admins"
              onClick={() => {
                if (isMobile) onClose?.();
              }}
              title={effectiveCollapsed ? "SuperAdmin: Firm Owner Management" : undefined}
              className={cn(
                "group flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-bold transition-all duration-150 border",
                pathname.startsWith("/admins") || pathname.startsWith("/administration")
                  ? "bg-[#192A62] text-white border-[#2DD4BF]/60 shadow-[0_0_12px_rgba(45,212,191,0.25)]"
                  : "text-[#B4C2E4] hover:bg-[#15224A] hover:text-white border-transparent",
                effectiveCollapsed && "justify-center px-0 h-10 w-10 mx-auto"
              )}
            >
              <ShieldCheck className="h-4 w-4 text-[#2DD4BF] shrink-0" />
              {!effectiveCollapsed && (
                <>
                  <span className="truncate flex-1">Firm Owner Management</span>
                  <span className="px-1.5 py-0.5 rounded text-[8.5px] font-extrabold bg-[#2DD4BF]/20 text-[#2DD4BF] border border-[#2DD4BF]/40">
                    SUPERADMIN
                  </span>
                </>
              )}
            </Link>
          </div>
        )}

        {/* Unified Sidebar Navigation Items */}
        {(isEmployee ? employeeNavItems : mainNavItems)
          .map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.matchPrefixes
                ? item.matchPrefixes.some(
                    (p) => pathname === p || pathname.startsWith(p + "/") || pathname.startsWith(p + "?")
                  )
                : item.href !== "/dashboard" && pathname.startsWith(item.href));
            const badgeVal = getBadgeValue(item.badge);

            return (
              <Link
                key={item.href}
                to={item.href}
                onClick={() => {
                  if (isMobile) onClose?.();
                }}
                title={effectiveCollapsed ? `${item.title}${item.isPro ? " (Pro)" : ""}` : undefined}
                className={cn(
                  "group relative flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-all duration-150",
                  isActive
                    ? "bg-[#192A62] text-white font-bold shadow-xs border border-[#2B438D]"
                    : "text-[#B4C2E4] hover:bg-[#15224A] hover:text-white border border-transparent",
                  effectiveCollapsed && "justify-center px-0 h-10 w-10 mx-auto"
                )}
              >
                <Icon
                  className={cn(
                    "h-[17px] w-[17px] shrink-0 transition-colors",
                    isActive ? "text-white" : "text-[#8E9FC8] group-hover:text-white"
                  )}
                />
                {!effectiveCollapsed && (
                  <>
                    <span className="truncate flex-1">{item.title}</span>
                    {badgeVal !== undefined && (
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-full text-[10px] font-bold font-mono",
                          isActive
                            ? "bg-white text-[#0C1433]"
                            : "bg-[#182552] text-[#2DD4BF] border border-[#2DD4BF]/30"
                        )}
                      >
                        {badgeVal}
                      </span>
                    )}
                    {item.isPro && (
                      <span className="shrink-0 px-1.5 py-0.5 rounded text-[8.5px] font-extrabold uppercase tracking-wider bg-[#16A6A1]/20 text-[#2dd4bf] border border-[#16A6A1]/40 flex items-center gap-0.5">
                        <Lock className="h-2.5 w-2.5" />
                        PRO
                      </span>
                    )}
                  </>
                )}
                {effectiveCollapsed && item.isPro && (
                  <span
                    className="absolute top-1.5 right-1.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#16A6A1] text-white ring-2 ring-[#0C1433]"
                    title={`${item.title} (Locked - AuditOne Pro)`}
                  >
                    <Lock className="h-2 w-2 text-white" />
                  </span>
                )}
                {effectiveCollapsed && !item.isPro && badgeVal !== undefined && (
                  <span className="absolute top-1.5 right-1.5 flex h-2 w-2 rounded-full bg-[#2DD4BF] ring-2 ring-[#0C1433]" />
                )}
              </Link>
            );
          })}
      </div>

      {/* 3. Fixed Bottom Section: Settings & User Profile Card */}
      <div className="p-2.5 border-t border-[#18244D] bg-[#0A112C]/95 shrink-0 space-y-2">
        <Link
          to="/settings"
          onClick={() => {
            if (isMobile) onClose?.();
          }}
          title={effectiveCollapsed ? "Settings" : undefined}
          className={cn(
            "group flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-all duration-150 border",
            pathname.startsWith("/settings")
              ? "bg-[#192A62] text-white font-bold shadow-xs border-[#2B438D]"
              : "text-[#B4C2E4] bg-[#121B3E]/60 hover:bg-[#182452] hover:text-white border-[#18244D]/70",
            effectiveCollapsed && "justify-center px-0 h-10 w-10 mx-auto"
          )}
        >
          <Settings
            className={cn(
              "h-[17px] w-[17px] shrink-0 transition-colors",
              pathname.startsWith("/settings") ? "text-white" : "text-[#8E9FC8] group-hover:text-white"
            )}
          />
          {!effectiveCollapsed && (
            <span className="truncate flex-1">{isEmployee ? "Preferences" : "Settings"}</span>
          )}
        </Link>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className={cn(
                "w-full flex items-center gap-2.5 rounded-xl p-2 bg-[#121B3E] hover:bg-[#182452] border border-[#18244D] transition-all shadow-2xs text-left group cursor-pointer focus:outline-none focus:ring-2 focus:ring-white/20",
                effectiveCollapsed && "justify-center p-1.5"
              )}
              title={effectiveCollapsed ? currentUser?.full_name || "User Profile" : undefined}
            >
              <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-[#0C1433] text-xs font-bold shadow-xs select-none">
                <span>{initials}</span>
                <span
                  className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#2DD4BF] ring-2 ring-[#121B3E] shadow-[0_0_8px_rgba(45,212,191,0.7)]"
                  title="Active Session"
                />
              </div>

              {!effectiveCollapsed && (
                <>
                  <div className="min-w-0 flex-1 text-left">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-bold text-white truncate leading-tight group-hover:text-[#E3E2F5] transition-colors">
                        {currentUser?.full_name || (isSuperAdminUser ? "Super Admin" : "Firm Owner")}
                      </p>
                      {isSuperAdminUser && (
                        <span className="shrink-0 px-1.5 py-0.5 rounded text-[8px] font-extrabold uppercase tracking-wider bg-[#2DD4BF]/20 text-[#2DD4BF] border border-[#2DD4BF]/40">
                          Super Admin
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-[#8E9FC8] truncate mt-0.5 leading-tight font-medium">
                      {isSuperAdminUser
                        ? "Platform Super Administrator"
                        : currentUser?.designation_name || formatRoleName(currentUser?.role_code, isSuperAdminUser)}
                    </p>
                  </div>
                  <ChevronDown className="h-3.5 w-3.5 text-[#8E9FC8] group-hover:text-white shrink-0 transition-transform duration-150" />
                </>
              )}
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            side={effectiveCollapsed ? "right" : "top"}
            align={effectiveCollapsed ? "end" : "start"}
            sideOffset={8}
            className="w-60 p-1.5 rounded-2xl border border-[#E6E4F0] bg-white text-[#1E1E4F] shadow-xl z-50"
          >
            <DropdownMenuLabel className="px-3 py-2 text-xs font-normal text-[#55557A]">
              <div className="font-bold text-sm text-[#1E1E4F] truncate">
                {currentUser?.full_name || (isSuperAdminUser ? "Super Admin" : "Firm Owner")}
              </div>
              <div className="text-[11px] text-[#55557A] truncate mt-0.5 font-medium">
                {currentUser?.email || (isSuperAdminUser ? "bhuvispartiate@gmail.com" : "owner@auditone.com")}
              </div>
              <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E3E2F5] border border-[#c7c5ec] text-[#0C1433]">
                <ShieldCheck className="h-3 w-3 text-[#0C1433]" />
                {formatRoleName(currentUser?.role_code, isSuperAdminUser)}
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-[#E6E4F0]" />

            {isSuperAdminUser && (
              <DropdownMenuItem
                asChild
                className="rounded-xl cursor-pointer text-xs font-medium text-[#1E1E4F] hover:bg-[#F6F5FB] hover:text-[#0C1433] focus:bg-[#F6F5FB] focus:text-[#0C1433]"
              >
                <Link
                  to="/administration?tab=admins"
                  onClick={() => {
                    if (isMobile) onClose?.();
                  }}
                >
                  <ShieldCheck className="mr-2 h-4 w-4 text-[#2DD4BF]" />
                  <span>SuperAdmin Console</span>
                </Link>
              </DropdownMenuItem>
            )}

            {currentUser?.id && (
              <DropdownMenuItem
                asChild
                className="rounded-xl cursor-pointer text-xs font-medium text-[#1E1E4F] hover:bg-[#F6F5FB] hover:text-[#0C1433] focus:bg-[#F6F5FB] focus:text-[#0C1433]"
              >
                <Link
                  to={isEmployee ? "/my-profile" : `/employees/${currentUser.id}`}
                  onClick={() => {
                    if (isMobile) onClose?.();
                  }}
                >
                  <User className="mr-2 h-4 w-4 text-[#55557A]" />
                  <span>{isEmployee ? "My Profile" : "My Directory Profile"}</span>
                </Link>
              </DropdownMenuItem>
            )}

            <DropdownMenuItem
              asChild
              className="rounded-xl cursor-pointer text-xs font-medium text-[#1E1E4F] hover:bg-[#F6F5FB] hover:text-[#0C1433] focus:bg-[#F6F5FB] focus:text-[#0C1433]"
            >
              <Link
                to="/settings"
                onClick={() => {
                  if (isMobile) onClose?.();
                }}
              >
                <Settings className="mr-2 h-4 w-4 text-[#55557A]" />
                <span>{isEmployee ? "Preferences & Alerts" : "System Settings"}</span>
              </Link>
            </DropdownMenuItem>

            <DropdownMenuSeparator className="bg-[#E6E4F0]" />

            <DropdownMenuItem
              asChild
              className="rounded-xl cursor-pointer text-xs font-medium text-rose-600 hover:bg-rose-50 hover:text-rose-700 focus:bg-rose-50 focus:text-rose-700"
            >
              <Link
                to="/login"
                onClick={() => {
                  pmsStore.signOut();
                  createClient().auth.signOut().catch(() => { });
                  if (isMobile) onClose?.();
                }}
              >
                <LogOut className="mr-2 h-4 w-4" />
                <span>Sign Out</span>
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
  );
}
