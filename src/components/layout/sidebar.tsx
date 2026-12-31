import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutGrid,
  Users2,
  Briefcase,
  FolderGit2,
  CheckSquare,
  GitBranch,
  CreditCard,
  Receipt,
  UserCheck,
  Users,
  FileText,
  Bell,
  BarChart3,
  Settings,
  MapPin,
  ShieldCheck,
  ChevronRight,
  ChevronsLeft,
  Zap,
  ChevronDown,
  Trash2,
  KeyRound,
  X,
  User,
  LogOut,
  Building2,
  FileSpreadsheet,
  Layers,
  Clock,
  TrendingUp,
  Lock,
} from "lucide-react";
import { TrialFeatureKey } from "@/types";
import { cn } from "@/lib/utils";
import { pmsStore } from "@/lib/data/store";
import {
  isEmployeeRestricted,
  isSuperAdmin,
  isTaskAssignedToEmployee,
  canEmployeeAccessVault,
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
import { canAccessAttendance, canEmployeeAccessSidebarSection } from "@/lib/access";

export interface NavItem {
  title: string;
  href: string;
  icon: React.ElementType;
  superAdminOnly?: boolean;
  matchPrefixes?: string[];
  subItems?: NavItem[];
}

export type NavSection =
  | {
    type: "single";
    item: NavItem;
  }
  | {
    type: "group";
    id: string;
    title: string;
    icon: React.ElementType;
    items: NavItem[];
  };

const EMPLOYEE_ALLOWED_HREFS = new Set([
  "/dashboard",
  "/tasks",
  "/workflows",
  "/attendance",
  "/trackers",
  "/documents",
]);

const navSections: NavSection[] = [
  {
    type: "single",
    item: { title: "Dashboard", href: "/dashboard", icon: LayoutGrid },
  },
  {
    type: "single",
    item: {
      title: "Client",
      href: "/clients",
      icon: Users2,
      matchPrefixes: ["/clients", "/vault", "/admin/client-directory"],
    },
  },
  {
    type: "single",
    item: {
      title: "Task",
      href: "/tasks",
      icon: CheckSquare,
      matchPrefixes: ["/tasks", "/services", "/workflows"],
    },
  },
  {
    type: "single",
    item: {
      title: "Billing Hub",
      href: "/invoices",
      icon: CreditCard,
      matchPrefixes: ["/invoices", "/receipts", "/accounts-receivable", "/finance"],
    },
  },
  {
    type: "single",
    item: {
      title: "Administration",
      href: "/employees",
      icon: ShieldCheck,
      matchPrefixes: [
        "/employees",
        "/management",
        "/attendance",
        "/trackers",
        "/documents",
        "/reports",
      ],
    },
  },
  {
    type: "single",
    item: { title: "Recycle Bin", href: "/recycle-bin", icon: Trash2 },
  },
];

const footerNavItems: NavItem[] = [
  { title: "Settings", href: "/settings", icon: Settings },
];

export interface AppSidebarProps {
  isMobile?: boolean;
  onClose?: () => void;
}

function getTrialFeatureForHref(href: string): TrialFeatureKey | null {
  if (href === "/dashboard") return "dashboard";
  if (href === "/clients" || href === "/admin/client-directory") return "clients";
  if (href === "/vault") return "vault";
  if (href === "/tasks") return "tasks";
  if (href === "/services") return "services";
  if (href === "/workflows") return "workflows";
  if (
    href === "/invoices" ||
    href === "/receipts" ||
    href === "/accounts-receivable" ||
    href === "/invoices/approval" ||
    href === "/finance"
  ) {
    return "billing";
  }
  if (href === "/employees" || href === "/management") return "employees";
  if (href === "/attendance") return "attendance";
  if (href === "/trackers") return "trackers";
  if (href === "/documents") return "documents";
  if (href === "/reports") return "reports";
  if (href === "/recycle-bin") return "recycle_bin";
  if (href === "/settings") return "settings";
  return null;
}

function formatRoleName(role?: string, isSuper = false): string {
  if (isSuper || role === "SUPER_ADMIN") return "Super Admin";
  if (role === "ADMIN") return "Administrator";
  if (role === "DIRECTOR") return "Director";
  if (role === "HEAD") return "Department Head";
  if (role === "SUPERVISOR") return "Supervisor";
  if (role === "TRAINEE") return "Trainee";
  return "Staff Member";
}

export function AppSidebar({ isMobile = false, onClose }: AppSidebarProps = {}) {
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(true);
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
  const tasks = pmsStore
    .getTasks()
    .filter((t) => !t.workflow_id && t.category_id !== "cat-workflow");

  const visibleTasks = isEmployee
    ? tasks.filter((t) => isTaskAssignedToEmployee(t, employeeId))
    : tasks;

  const notifications = pmsStore.getNotifications();
  const pendingTasksCount = visibleTasks.filter((t) => t.status !== "Completed").length;
  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const pendingUpgradeRequestsCount = isSuperAdminUser
    ? pmsStore.getUpgradeRequests().filter((r) => r.status === "pending").length
    : 0;

  const visibleSections: NavSection[] = isSuperAdminUser
    ? [
        {
          type: "single",
          item: { title: "Trial Manager", href: "/admin/trial", icon: ShieldCheck },
        },
        {
          type: "single",
          item: { title: "Administrators", href: "/admins", icon: Users },
        },
      ]
    : (navSections
        .map((section) => {
          if (section.type === "single") {
            if (isEmployee && !EMPLOYEE_ALLOWED_HREFS.has(section.item.href)) {
              return null;
            }
            if (section.item.superAdminOnly && !isSuperAdminUser) {
              return null;
            }
            return section;
          } else {
            if (isEmployee && section.id === "client") {
              // Exclude Client Directory and Client section completely for employees
              return null;
            }
            const filteredItems = section.items.filter((item) => {
              if (isEmployee && !EMPLOYEE_ALLOWED_HREFS.has(item.href)) {
                return false;
              }
              if (isEmployee && !canEmployeeAccessSidebarSection(currentUser, item.href)) {
                return false;
              }
              if (item.href === "/attendance" && !canAccessAttendance(currentUser)) {
                return false;
              }
              if (item.superAdminOnly && !isSuperAdminUser) {
                return false;
              }
              return true;
            });
            if (filteredItems.length === 0) return null;
            return {
              ...section,
              items: filteredItems,
            };
          }
        })
        .filter(Boolean) as NavSection[]);

  if (isEmployee && canEmployeeAccessVault(currentUser)) {
    const hasVault = visibleSections.some(
      (s) => s.type === "single" && s.item.href === "/vault"
    );
    if (!hasVault) {
      visibleSections.push({
        type: "single",
        item: { title: "Vault", href: "/vault", icon: KeyRound },
      });
    }
  }

  // Track open state for dropdown groups
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const section of navSections) {
      if (section.type === "group") {
        const isMatch = section.items.some((item) => {
          if (item.subItems) {
            return item.subItems.some((ch) => pathname === ch.href || (ch.href !== "/dashboard" && pathname.startsWith(ch.href)));
          }
          return (
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href)) ||
            (item.href === "/employees" && (pathname === "/management" || pathname.startsWith("/admins")))
          );
        });
        if (isMatch) initial[section.id] = true;
      }
    }
    return initial;
  });

  const [openSubMenus, setOpenSubMenus] = useState<Record<string, boolean>>({
    "/invoices": true,
    "/invoices/single": true,
  });

  // Keep group open when navigating to one of its sub-items
  useEffect(() => {
    for (const section of navSections) {
      if (section.type === "group") {
        const isMatch = section.items.some((item) => {
          if (item.subItems) {
            return item.subItems.some((ch) => pathname === ch.href || (ch.href !== "/dashboard" && pathname.startsWith(ch.href)));
          }
          return (
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href)) ||
            (item.href === "/employees" && (pathname === "/management" || pathname.startsWith("/admins")))
          );
        });
        if (isMatch) {
          setOpenGroups((prev) => (prev[section.id] ? prev : { ...prev, [section.id]: true }));
        }
      }
    }
  }, [pathname]);

  const toggleGroup = (groupId: string) => {
    if (effectiveCollapsed) {
      setCollapsed(false);
      setOpenGroups({ [groupId]: true });
    } else {
      setOpenGroups((prev) => (prev[groupId] ? {} : { [groupId]: true }));
    }
  };

  const initials =
    currentUser?.full_name
      ?.split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((n) => n[0])
      .join("")
      .toUpperCase() || "AD";

  return (
    <aside
      style={{
        zoom: 1.1,
        background:
          "radial-gradient(circle at 0% 0%, rgba(99,102,241,0.22), transparent 45%), radial-gradient(circle at 100% 100%, rgba(45,212,191,0.14), transparent 45%), linear-gradient(180deg, rgba(15,23,58,0.94) 0%, rgba(11,17,46,0.96) 52%, rgba(7,11,32,0.98) 100%)",
        boxShadow:
          "inset 0 1px 0 rgba(255,255,255,0.20), 0 24px 48px -12px rgba(23,21,74,0.45)",
      }}
      className={cn(
        "relative flex flex-col text-white select-none overflow-hidden shrink-0 border border-white/15 transform-gpu",
        isMobile
          ? "w-full h-full rounded-r-[28px] shadow-2xl"
          : cn(
            "rounded-[28px] transition-[width] duration-300 ease-out will-change-[width] z-30",
            effectiveCollapsed ? "w-[80px]" : "w-[264px]"
          )
      )}
    >
      {/* Brand Header with Navy and Blue accents */}
      <div
        className={cn(
          "flex h-[74px] items-center pt-1",
          effectiveCollapsed && !isMobile ? "justify-center px-0" : "justify-between px-4"
        )}
      >
        <Link
          to="/dashboard"
          onClick={() => { if (isMobile) onClose?.(); }}
          className="flex items-center gap-3 overflow-hidden"
        >
          <div
            data-splash-logo-target="true"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md text-white shadow-xs"
          >
            <Layers className="h-5 w-5 text-white" />
          </div>
          {!effectiveCollapsed && (
            <div className="flex flex-col truncate">
              <span
                className="font-extrabold !text-white tracking-tight text-[15px] leading-tight"
                style={{ color: "#FFFFFF" }}
              >
                Audit One
              </span>
              <span
                className="text-[10px] font-bold text-[#C7D2FE] uppercase tracking-widest mt-0.5"
                style={{ color: "#C7D2FE" }}
              >
                Practice OS
              </span>
            </div>
          )}
        </Link>

        {isMobile ? (
          <button
            type="button"
            onClick={onClose}
            title="Close menu"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#3B3B88] bg-[#32327D] !text-white hover:bg-[#3B3B88] hover:text-white transition-colors"
            style={{ color: "#FFFFFF" }}
          >
            <X className="h-5 w-5" style={{ color: "#FFFFFF", stroke: "#FFFFFF" }} />
          </button>
        ) : !effectiveCollapsed ? (
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            title="Collapse sidebar"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#3B3B88] bg-[#32327D] !text-white hover:text-white hover:bg-[#3B3B88] transition-colors"
            style={{ color: "#FFFFFF" }}
          >
            <ChevronsLeft className="h-4 w-4" style={{ color: "#FFFFFF", stroke: "#FFFFFF" }} />
          </button>
        ) : null}
      </div>

      {!isMobile && effectiveCollapsed && (
        <div className="flex justify-center pt-4 pb-6">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            title="Expand sidebar"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#3B3B88] bg-[#32327D] !text-white hover:text-white hover:bg-[#3B3B88] transition-colors"
            style={{ color: "#FFFFFF" }}
          >
            <ChevronRight className="h-4 w-4" style={{ color: "#FFFFFF", stroke: "#FFFFFF" }} />
          </button>
        </div>
      )}

      {/* Primary Navigation */}
      <div
        className={cn(
          "flex-1 overflow-y-auto px-3 py-1 scrollbar-none",
          effectiveCollapsed ? "space-y-6" : "space-y-3"
        )}
      >
        {visibleSections.map((section) => {
          if (section.type === "single") {
            const item = section.item;
            const Icon = item.icon;
            const isActive = pathname
              ? item.matchPrefixes
                ? item.matchPrefixes.some(
                    (p) => pathname === p || pathname.startsWith(`${p}/`)
                  )
                : pathname === item.href ||
                  (item.href !== "/dashboard" && pathname.startsWith(item.href))
              : false;
            const singleFeatureKey = getTrialFeatureForHref(item.href);
            const isSingleLocked = singleFeatureKey
              ? pmsStore.isFeatureLocked(singleFeatureKey)
              : false;

            return (
              <div
                key={item.href}
                className={cn(
                  "group flex items-center rounded-[15px] relative min-h-[44px]",
                  isActive
                    ? "bg-gradient-to-br from-white/[0.17] to-white/[0.05] text-white font-bold border border-white/15 before:content-[''] before:absolute before:left-0 before:top-2.5 before:bottom-2.5 before:w-1 before:rounded-r before:bg-gradient-to-b before:from-[#a5a7ff] before:to-[#5eead4] before:shadow-[0_0_10px_rgba(94,234,212,0.65)]"
                    : "!text-white border border-transparent hover:bg-white/[0.08] hover:text-white font-medium"
                )}
              >
                <Link
                  to={item.href}
                  onClick={() => {
                    if (isMobile) onClose?.();
                  }}
                  className={cn(
                    "flex flex-1 min-w-0 items-center py-2 text-[13px] focus:outline-none focus-visible:ring-1 focus-visible:ring-white/30 rounded-[15px]",
                    effectiveCollapsed ? "justify-center px-0" : "gap-3 px-3",
                    isActive ? "text-white" : "!text-white"
                  )}
                  style={{ color: "#FFFFFF" }}
                  title={effectiveCollapsed ? item.title : undefined}
                >
                  <Icon
                    className={cn(
                      "h-[17px] w-[17px] shrink-0 transition-transform duration-200 group-hover:scale-105",
                      isActive ? "text-white" : "!text-white group-hover:!text-white"
                    )}
                    style={{ color: "#FFFFFF", stroke: "#FFFFFF" }}
                  />
                  {!effectiveCollapsed && (
                    <span
                      className="truncate flex-1 tracking-tight text-white font-medium"
                      style={{ color: "#FFFFFF" }}
                    >
                      {item.title}
                    </span>
                  )}
                  {!effectiveCollapsed && isSingleLocked && (
                    <Lock className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                  )}
                  {!effectiveCollapsed &&
                    item.href === "/admin/trial" &&
                    pendingUpgradeRequestsCount > 0 && (
                      <span className="ml-auto flex h-5 min-w-[20px] items-center justify-center rounded-full bg-amber-400 text-[#111827] px-1.5 text-[10px] font-black shadow-xs">
                        {pendingUpgradeRequestsCount}
                      </span>
                    )}
                </Link>
              </div>
            );
          }

          // Section is a Group Dropdown
          const group = section;
          const GroupIcon = group.icon;
          const isGroupActive = group.items.some((sub) =>
            pathname === sub.href || (sub.href !== "/dashboard" && pathname.startsWith(sub.href))
          );
          const isOpen = Boolean(openGroups[group.id]);

          return (
            <div key={group.id} className="space-y-0.5">
              <button
                type="button"
                onClick={() => toggleGroup(group.id)}
                title={effectiveCollapsed ? group.title : undefined}
                className={cn(
                  "w-full group relative flex items-center rounded-[15px] min-h-[44px] text-[13px] font-semibold outline-none focus:outline-none focus-visible:outline-none",
                  effectiveCollapsed ? "justify-center px-0" : "justify-between px-3",
                  isGroupActive
                    ? "bg-gradient-to-br from-white/[0.17] to-white/[0.05] text-[#C7D2FE] border border-white/15 before:content-[''] before:absolute before:left-0 before:top-2.5 before:bottom-2.5 before:w-1 before:rounded-r before:bg-gradient-to-b before:from-[#a5a7ff] before:to-[#5eead4] before:shadow-[0_0_10px_rgba(94,234,212,0.65)]"
                    : "!text-white border border-transparent hover:bg-white/[0.08] hover:text-white"
                )}
                style={isGroupActive ? { color: "#C7D2FE" } : { color: "#FFFFFF" }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <GroupIcon
                    className={cn(
                      "h-[17px] w-[17px] shrink-0 transition-transform duration-200 group-hover:scale-105",
                      isGroupActive ? "text-[#C7D2FE]" : "!text-white"
                    )}
                    style={isGroupActive ? { color: "#C7D2FE", stroke: "#C7D2FE" } : { color: "#FFFFFF", stroke: "#FFFFFF" }}
                  />
                  {!effectiveCollapsed && (
                    <span className="truncate tracking-tight">{group.title}</span>
                  )}
                </div>

                {!effectiveCollapsed && (
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 shrink-0 transition-transform duration-200 text-slate-300",
                      isOpen ? "rotate-180 text-white" : ""
                    )}
                  />
                )}
              </button>

              {/* Collapsible Dropdown Sub-pages */}
              {!effectiveCollapsed && isOpen && (
                <div className="ml-4 pl-3 space-y-1.5 py-1.5 animate-in fade-in slide-in-from-top-1 duration-150">
                  {group.items.map((sub) => {
                    const SubIcon = sub.icon;

                    if (sub.subItems && sub.subItems.length > 0) {
                      const isSubMenuOpen = openSubMenus[sub.href] ?? true;
                      const isAnyChildActive = sub.subItems.some(
                        (ch) => pathname === ch.href || (ch.href !== "/dashboard" && pathname.startsWith(ch.href))
                      );

                      return (
                        <div key={sub.title} className="space-y-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenSubMenus((prev) => ({
                                ...prev,
                                [sub.href]: !(prev[sub.href] ?? true),
                              }))
                            }
                            className={cn(
                              "w-full group flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[12px] font-semibold transition-colors duration-200 ease-out outline-none focus:outline-none",
                              isAnyChildActive
                                ? "bg-[#32327D]/80 text-[#C7D2FE] font-bold"
                                : "text-slate-100 hover:text-white hover:bg-[#32327D]/60"
                            )}
                            style={{ color: "#FFFFFF" }}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <SubIcon
                                className={cn(
                                  "h-3.5 w-3.5 shrink-0",
                                  isAnyChildActive ? "text-[#C7D2FE]" : "text-slate-200"
                                )}
                                style={{ color: "#FFFFFF", stroke: "#FFFFFF" }}
                              />
                              <span className="truncate flex-1 tracking-tight">{sub.title}</span>
                            </div>
                            <ChevronDown
                              className={cn(
                                "h-3 w-3 shrink-0 transition-transform duration-150 text-slate-300",
                                isSubMenuOpen ? "rotate-180 text-white" : ""
                              )}
                            />
                          </button>

                          {isSubMenuOpen && (
                            <div className="ml-3 pl-2.5 border-l border-[#555EDB]/40 space-y-0.5 py-0.5 animate-in fade-in duration-150">
                              {sub.subItems.map((child) => {
                                const ChildIcon = child.icon;
                                const isChildActive =
                                  pathname === child.href ||
                                  (child.href !== "/dashboard" && pathname.startsWith(child.href));

                                return (
                                  <Link
                                    key={child.href}
                                    to={child.href}
                                    onClick={() => {
                                      if (isMobile) onClose?.();
                                    }}
                                    className={cn(
                                      "group flex items-center gap-2 rounded-md px-2 py-1 text-[11px] transition-colors duration-200 ease-out outline-none focus:outline-none",
                                      isChildActive
                                        ? "bg-[#32327D] text-white font-black shadow-2xs border border-[#555EDB]/40"
                                        : "text-slate-200 hover:text-white hover:bg-[#32327D]/50"
                                    )}
                                    style={{ color: "#FFFFFF" }}
                                  >
                                    <ChildIcon
                                      className={cn(
                                        "h-3 w-3 shrink-0",
                                        isChildActive ? "text-white" : "text-slate-300 group-hover:text-white"
                                      )}
                                    />
                                    <span className="truncate flex-1 tracking-tight">{child.title}</span>
                                  </Link>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    }

                    const isSubActive =
                      pathname === sub.href ||
                      (sub.href !== "/dashboard" &&
                        pathname.startsWith(sub.href) &&
                        !(sub.href === "/invoices" && pathname.startsWith("/invoices/approval"))) ||
                      (sub.href === "/employees" && (pathname === "/management" || pathname.startsWith("/admins")));
                    const taskBadge =
                      sub.href === "/tasks" && pendingTasksCount > 0
                        ? pendingTasksCount
                        : undefined;
                    const trialFeatureKey = getTrialFeatureForHref(sub.href);
                    const isSubLocked = trialFeatureKey
                      ? pmsStore.isFeatureLocked(trialFeatureKey)
                      : false;

                    return (
                      <div
                        key={sub.href}
                        className={cn(
                          "relative pl-3 before:content-[''] before:absolute before:-left-3 before:top-0 before:bottom-0 last:before:bottom-1/2 before:w-px before:bg-white/15 after:content-[''] after:absolute after:-left-3 after:top-0 after:h-1/2 after:w-3 after:rounded-bl-lg after:border-b after:border-l",
                          isSubActive ? "after:border-[#a5a7ff]" : "after:border-white/15"
                        )}
                      >
                        <Link
                          to={sub.href}
                          onClick={() => {
                            if (isMobile) onClose?.();
                          }}
                          className={cn(
                            "group flex items-center gap-2.5 rounded-[14px] px-3 py-2 text-[12.5px] outline-none focus:outline-none",
                            isSubActive
                              ? "bg-gradient-to-br from-white/[0.14] to-white/[0.04] text-white font-bold border border-white/15 shadow-[0_8px_20px_rgba(0,0,0,0.25)]"
                              : "text-slate-100 border border-transparent hover:text-white hover:bg-white/[0.07]"
                          )}
                          style={{ color: "#FFFFFF" }}
                        >
                          <SubIcon
                            className={cn(
                              "h-3.5 w-3.5 shrink-0",
                              isSubActive ? "text-white" : "text-slate-200 group-hover:text-white"
                            )}
                            style={{ color: "#FFFFFF", stroke: "#FFFFFF" }}
                          />
                          <span className="truncate flex-1 tracking-tight" style={{ color: "#FFFFFF" }}>{sub.title}</span>
                          {isSubLocked && (
                            <Lock className="h-3 w-3 text-amber-300 shrink-0" />
                          )}
                          {isSubActive && !isSubLocked && taskBadge === undefined && (
                            <span className="h-2 w-2 rounded-full bg-[#5eead4] shadow-[0_0_8px_#5eead4] shrink-0" />
                          )}
                          {taskBadge !== undefined && (
                            <span
                              className="sidebar-task-badge ml-auto flex h-4 min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-black leading-none shadow-xs"
                              style={{
                                color: "#0F172A",
                                backgroundColor: "#FFFFFF",
                              }}
                            >
                              {taskBadge}
                            </span>
                          )}
                        </Link>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Utility Navigation */}
      {!isEmployee && !isSuperAdminUser && (
        <div className="px-3 pt-2 pb-2 space-y-1">
          {footerNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname ? pathname.startsWith(item.href) : false;
            const badgeValue = item.href === "/notifications" && unreadCount > 0 ? unreadCount : undefined;
            const footerFeatureKey = getTrialFeatureForHref(item.href);
            const isFooterLocked = footerFeatureKey
              ? pmsStore.isFeatureLocked(footerFeatureKey)
              : false;

            return (
              <Link
                key={item.href}
                to={item.href}
                onClick={() => { if (isMobile) onClose?.(); }}
                className={cn(
                  "group relative flex items-center gap-3 rounded-[15px] px-3.5 min-h-[44px] text-[13px] font-medium outline-none focus:outline-none",
                  isActive
                    ? "bg-gradient-to-br from-white/[0.17] to-white/[0.05] text-white font-bold border border-white/15 before:content-[''] before:absolute before:left-0 before:top-2.5 before:bottom-2.5 before:w-1 before:rounded-r before:bg-gradient-to-b before:from-[#a5a7ff] before:to-[#5eead4] before:shadow-[0_0_10px_rgba(94,234,212,0.65)]"
                    : "!text-white border border-transparent hover:bg-white/[0.08] hover:text-white"
                )}
                style={{ color: "#FFFFFF" }}
                title={effectiveCollapsed ? item.title : undefined}
              >
                <Icon
                  className={cn("h-[17px] w-[17px] shrink-0", isActive ? "text-white" : "!text-white group-hover:!text-white")}
                  style={{ color: "#FFFFFF", stroke: "#FFFFFF" }}
                />
                {!effectiveCollapsed && (
                  <span
                    className={cn("truncate flex-1", isActive ? "text-white font-bold" : "!text-white")}
                    style={{ color: "#FFFFFF" }}
                  >
                    {item.title}
                  </span>
                )}
                {!effectiveCollapsed && isFooterLocked && (
                  <Lock className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                )}
                {!effectiveCollapsed && badgeValue !== undefined && (
                  <span className="ml-auto flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#3B44C4] border border-[#555EDB]/40 px-1.5 text-[10px] font-bold text-white">
                    {badgeValue}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      )}

      {/* Bottom User Profile Pill */}
      <div className="p-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className={cn(
                "w-full flex items-center gap-2.5 rounded-2xl p-2 bg-[#32327D] hover:bg-[#3B3B88] border border-[#444498] transition-all shadow-2xs text-left group cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500/40",
                effectiveCollapsed && "justify-center"
              )}
              title={effectiveCollapsed ? currentUser?.full_name || "User Profile" : undefined}
            >
              <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#32327D] border border-[#555EDB] text-xs font-bold text-white shadow-xs select-none">
                <span style={{ color: "#FFFFFF" }}>{initials}</span>
                <span
                  className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#272769]"
                  title="Active Session"
                />
              </div>

              {!effectiveCollapsed && (
                <>
                  <div className="min-w-0 flex-1 text-left">
                    <div className="flex items-center gap-1.5">
                      <p
                        className="text-xs font-bold !text-white truncate leading-tight group-hover:text-white"
                        style={{ color: "#FFFFFF" }}
                      >
                        {currentUser?.full_name || "Administrator"}
                      </p>
                      {isSuperAdminUser && (
                        <span
                          className="shrink-0 px-1.5 py-0.5 rounded text-[8px] font-extrabold uppercase tracking-wider bg-[#32327D] text-[#C7D2FE] border border-[#555EDB]/40"
                          style={{ color: "#C7D2FE" }}
                        >
                          Root
                        </span>
                      )}
                    </div>
                    <p
                      className="text-[10px] text-white/80 truncate mt-0.5 leading-tight group-hover:text-white"
                      style={{ color: "rgba(255, 255, 255, 0.85)" }}
                    >
                      {currentUser?.designation_name
                        ? currentUser.designation_name
                        : formatRoleName(currentUser?.role_code, isSuperAdminUser)}
                      {isEmployee ? " • View Only" : ""}
                    </p>
                  </div>
                  <ChevronDown
                    className="h-3.5 w-3.5 !text-white group-hover:text-white shrink-0 transition-transform duration-150"
                    style={{ color: "#FFFFFF", stroke: "#FFFFFF" }}
                  />
                </>
              )}
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            side={effectiveCollapsed ? "right" : "top"}
            align={effectiveCollapsed ? "end" : "start"}
            sideOffset={8}
            className="w-64 p-2 rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150"
          >
            <DropdownMenuLabel className="px-3 py-2 text-xs font-normal">
              <div className="font-bold text-sm text-slate-900 truncate">
                {currentUser?.full_name || "Administrator"}
              </div>
              <div className="text-[11px] text-slate-500 font-medium truncate mt-0.5">
                {currentUser?.email || "admin@pms.internal"}
              </div>
              <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 border border-blue-200 text-blue-700">
                <ShieldCheck className="h-3 w-3 text-blue-600" />
                <span>{formatRoleName(currentUser?.role_code, isSuperAdminUser)}</span>
                {isEmployee ? " (View Only)" : ""}
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-slate-100 my-1.5" />

            {currentUser?.id && (
              <DropdownMenuItem
                asChild
                className="rounded-xl cursor-pointer text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 focus:bg-slate-100 focus:text-slate-900 p-2"
              >
                <Link
                  to={`/employees/${currentUser.id}`}
                  onClick={() => { if (isMobile) onClose?.(); }}
                >
                  <User className="mr-2 h-4 w-4 text-slate-500" />
                  <span>My Directory Profile</span>
                </Link>
              </DropdownMenuItem>
            )}

            {!isEmployee && (
              <DropdownMenuItem
                asChild
                className="rounded-xl cursor-pointer text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 focus:bg-slate-100 focus:text-slate-900 p-2"
              >
                <Link
                  to="/settings"
                  onClick={() => { if (isMobile) onClose?.(); }}
                >
                  <Settings className="mr-2 h-4 w-4 text-slate-500" />
                  <span>System Settings</span>
                </Link>
              </DropdownMenuItem>
            )}

            <DropdownMenuSeparator className="bg-slate-100 my-1.5" />

            <DropdownMenuItem
              asChild
              className="rounded-xl cursor-pointer text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700 focus:bg-rose-50 focus:text-rose-700 p-2"
            >
              <Link
                to="/login"
                onClick={() => {
                  pmsStore.signOut();
                  createClient().auth.signOut().catch(() => { });
                  if (isMobile) onClose?.();
                }}
              >
                <LogOut className="mr-2 h-4 w-4 text-rose-500" />
                <span>Sign Out</span>
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
  );
}
