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
} from "lucide-react";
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
    type: "group",
    id: "client",
    title: "Client",
    icon: Users2,
    items: [
      { title: "Client 360°", href: "/clients", icon: Users2 },
      { title: "Vault", href: "/vault", icon: KeyRound },
      { title: "Client Directory", href: "/admin/client-directory", icon: Building2 },
    ],
  },
  {
    type: "group",
    id: "task",
    title: "Task",
    icon: CheckSquare,
    items: [
      { title: "Tasks", href: "/tasks", icon: CheckSquare },
      { title: "Services", href: "/services", icon: Briefcase },
      { title: "Workflows", href: "/workflows", icon: GitBranch },
    ],
  },
  {
    type: "group",
    id: "finance",
    title: "Billing Hub",
    icon: CreditCard,
    items: [
      {
        title: "Invoices",
        href: "/invoices",
        icon: Receipt,
      },
      { title: "Receipt", href: "/receipts", icon: Receipt },
      { title: "Accounts Receivable", href: "/accounts-receivable", icon: TrendingUp },
      { title: "Invoice Approval", href: "/invoices/approval", icon: ShieldCheck },
    ],
  },
  {
    type: "group",
    id: "administration",
    title: "Administration",
    icon: ShieldCheck,
    items: [
      { title: "Management", href: "/employees", icon: UserCheck },
      { title: "Attendance", href: "/attendance", icon: MapPin },
      { title: "Tracker", href: "/trackers", icon: FileSpreadsheet },
      { title: "Documents", href: "/documents", icon: FileText },
      { title: "Reports", href: "/reports", icon: BarChart3 },
    ],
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
  const tasks = pmsStore
    .getTasks()
    .filter((t) => !t.workflow_id && t.category_id !== "cat-workflow");

  const visibleTasks = isEmployee
    ? tasks.filter((t) => isTaskAssignedToEmployee(t, employeeId))
    : tasks;

  const notifications = pmsStore.getNotifications();
  const pendingTasksCount = visibleTasks.filter((t) => t.status !== "Completed").length;
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const visibleSections = navSections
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
    .filter(Boolean) as NavSection[];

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
      setOpenGroups((prev) => ({ ...prev, [groupId]: true }));
    } else {
      setOpenGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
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
      style={{ zoom: 1.1 }}
      className={cn(
        "relative flex flex-col bg-[#272769] text-white select-none overflow-hidden shrink-0",
        isMobile
          ? "w-full h-full rounded-r-[28px] shadow-2xl border-r border-[#3B3B88]"
          : cn(
            "rounded-[28px] border border-[#3B3B88] shadow-[0_12px_36px_rgba(30,30,79,0.35)] transition-all duration-300 ease-in-out z-30",
            effectiveCollapsed ? "w-[78px]" : "w-[248px]"
          )
      )}
    >
      {/* Brand Header with Navy and Blue accents */}
      <div className="flex h-[74px] items-center justify-between px-4 pt-1">
        <Link
          to="/dashboard"
          onClick={() => { if (isMobile) onClose?.(); }}
          className="flex items-center gap-3 overflow-hidden"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#32327D] border border-[#555EDB]/40 text-white shadow-xs">
            <Zap className="h-4.5 w-4.5 fill-white text-white" />
          </div>
          {!effectiveCollapsed && (
            <div className="flex flex-col truncate">
              <span
                className="font-extrabold !text-white tracking-tight text-[15px] leading-tight"
                style={{ color: "#FFFFFF" }}
              >
                Linear Audit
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
        <div className="flex justify-center pb-2">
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
      <div className="flex-1 overflow-y-auto px-3 py-1 space-y-1 scrollbar-none">
        {visibleSections.map((section) => {
          if (section.type === "single") {
            const item = section.item;
            const Icon = item.icon;
            const isActive = pathname
              ? pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href))
              : false;

            return (
              <div
                key={item.href}
                className={cn(
                  "group flex items-center rounded-xl transition-all duration-150 relative",
                  isActive
                    ? "bg-[#32327D] text-white font-bold shadow-xs border border-[#555EDB]/40"
                    : "!text-white hover:bg-[#32327D]/70 hover:text-white font-medium"
                )}
              >
                <Link
                  to={item.href}
                  onClick={() => {
                    if (isMobile) onClose?.();
                  }}
                  className={cn(
                    "flex flex-1 min-w-0 items-center gap-3 px-3 py-2 text-[13px]",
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
                  "w-full group flex items-center justify-between rounded-xl px-3 py-2 text-[13px] font-semibold transition-all duration-150",
                  isGroupActive
                    ? "bg-[#32327D] text-[#C7D2FE] border border-[#555EDB]/40 shadow-xs"
                    : "!text-white hover:bg-[#32327D]/70 hover:text-white"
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
                <div className="ml-3 pl-3 border-l-2 border-[#555EDB]/40 space-y-1 py-1 animate-in fade-in slide-in-from-top-1 duration-150">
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
                              "w-full group flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[12px] font-semibold transition-all duration-150",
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
                                      "group flex items-center gap-2 rounded-md px-2 py-1 text-[11px] transition-all duration-150",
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
                      (sub.href !== "/dashboard" && pathname.startsWith(sub.href)) ||
                      (sub.href === "/employees" && (pathname === "/management" || pathname.startsWith("/admins")));
                    const taskBadge =
                      sub.href === "/tasks" && pendingTasksCount > 0
                        ? pendingTasksCount
                        : undefined;

                    return (
                      <Link
                        key={sub.href}
                        to={sub.href}
                        onClick={() => {
                          if (isMobile) onClose?.();
                        }}
                        className={cn(
                          "group flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[12px] transition-all duration-150",
                          isSubActive
                            ? "bg-[#32327D] text-white font-bold shadow-xs border border-[#555EDB]/40"
                            : "text-slate-100 hover:text-white hover:bg-[#32327D]/60"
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
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Utility Navigation */}
      {!isEmployee && (
        <div className="px-3 pt-2 pb-2 border-t border-[#3B3B88] space-y-1">
          {footerNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname ? pathname.startsWith(item.href) : false;
            const badgeValue = item.href === "/notifications" && unreadCount > 0 ? unreadCount : undefined;

            return (
              <Link
                key={item.href}
                to={item.href}
                onClick={() => { if (isMobile) onClose?.(); }}
                className={cn(
                  "group flex items-center gap-3 rounded-full px-3.5 py-2 text-[13px] font-medium transition-all duration-150",
                  isActive
                    ? "bg-[#3B44C4] text-white font-bold shadow-[0_2px_8px_rgba(40,48,150,0.3)] border border-[#555EDB]/40"
                    : "!text-white hover:bg-[#32327D] hover:text-white"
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
      <div className="p-3 border-t border-[#3B3B88]">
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
