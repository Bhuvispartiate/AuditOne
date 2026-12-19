import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Building2,
  ListChecks,
  Receipt,
  BarChart3,
  Bell,
  LogOut,
  Menu,
  X,
  Settings,
  HelpCircle,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sun,
  Moon,
} from "lucide-react";
import { pmsStore } from "@/lib/data/store";
import { getClientPortalModules, ClientPortalModuleKey } from "@/lib/client-portal/module-config";
import { toast } from "sonner";

interface ClientLayoutProps {
  children: React.ReactNode;
}

export function ClientLayout({ children }: ClientLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [headerSearch, setHeaderSearch] = useState("");

  const currentUser = pmsStore.getCurrentUser();
  const clientId = currentUser?.client_id;
  const client = clientId ? pmsStore.getClientById(clientId) : null;
  const unreadNotifications = 2;

  const moduleConfig = clientId ? getClientPortalModules(clientId) : null;

  const allNavItems: {
    key: ClientPortalModuleKey;
    title: string;
    href: string;
    icon: typeof Building2;
    badge?: number;
  }[] = [
    { key: "details", title: "Details", href: "/client/details", icon: Building2 },
    { key: "work_status", title: "Work Status", href: "/client/tasks", icon: ListChecks },
    { key: "invoicing", title: "Invoicing", href: "/client/invoices", icon: Receipt },
    { key: "reports", title: "Reports", href: "/client/reports", icon: BarChart3 },
    {
      key: "notifications",
      title: "Notifications",
      href: "/client/notifications",
      icon: Bell,
      badge: unreadNotifications,
    },
  ];

  const navItems = moduleConfig
    ? allNavItems.filter((item) => moduleConfig[item.key] !== "hidden")
    : allNavItems;

  const pageTitle =
    navItems.find((i) => location.pathname.startsWith(i.href))?.title ||
    (location.pathname.includes("dashboard") ? "Dashboard" : "Client Portal");

  const initials = (client?.client_name || currentUser?.full_name || "CP")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  const handleLogout = () => {
    pmsStore.signOut();
    toast.info("You have been signed out from the Client Portal.");
    navigate("/login");
  };

  return (
    <div className={darkMode ? "dark" : ""}>
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex font-sans antialiased">
        {/* Mobile Backdrop */}
        {mobileOpen && (
          <div
            className="fixed inset-0 bg-slate-900/50 z-40 md:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}

        {/* Fixed / Sticky Left Sidebar */}
        <aside
          aria-label="Client Portal Sidebar"
          className={`fixed md:sticky top-0 left-0 z-50 h-screen bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between transition-all duration-200 shrink-0 ${
            mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
          } ${collapsed ? "md:w-[72px] w-[260px]" : "w-[260px]"}`}
        >
          <div className="p-3 space-y-4">
            {/* Top Logo + Collapse Toggle */}
            <div className="flex items-center justify-between px-1 pt-1">
              <Link
                to="/client/dashboard"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 overflow-hidden focus-visible:outline-2 focus-visible:outline-indigo-600 rounded-lg"
              >
                <div className="h-9 w-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-extrabold text-sm shrink-0">
                  CP
                </div>
                {!collapsed && (
                  <span className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
                    Client Portal
                  </span>
                )}
              </Link>

              <button
                type="button"
                onClick={() => setCollapsed((c) => !c)}
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                aria-expanded={!collapsed}
                className="hidden md:flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-indigo-600"
              >
                {collapsed ? (
                  <PanelLeftOpen className="h-4 w-4" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="md:hidden h-8 w-8 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Client Card */}
            <div
              className={`flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-2.5 ${
                collapsed ? "md:justify-center" : ""
              }`}
            >
              <div className="h-9 w-9 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold text-xs flex items-center justify-center shrink-0">
                {initials}
              </div>
              {!collapsed && (
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {client?.client_name || "Client Account"}
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    {client?.status || "Active"}
                  </span>
                </div>
              )}
            </div>

            {/* 5 Menu Items */}
            <nav aria-label="Client portal navigation">
              <ul className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    location.pathname === item.href ||
                    location.pathname.startsWith(item.href);

                  return (
                    <li key={item.href} className="relative group">
                      <Link
                        to={item.href}
                        onClick={() => setMobileOpen(false)}
                        aria-current={isActive ? "page" : undefined}
                        title={collapsed ? item.title : undefined}
                        className={`relative flex items-center gap-3 p-3 rounded-lg text-sm font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-indigo-600 ${
                          collapsed ? "md:justify-center" : ""
                        } ${
                          isActive
                            ? "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 before:content-[''] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-1 before:rounded-r before:bg-indigo-600"
                            : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                        }`}
                      >
                        <div className="relative shrink-0">
                          <Icon className="h-4.5 w-4.5" />
                          {collapsed && item.badge && item.badge > 0 && (
                            <span className="hidden md:block absolute -top-1 -right-1 h-2 w-2 rounded-full bg-rose-500" />
                          )}
                        </div>
                        {!collapsed && <span className="truncate flex-1">{item.title}</span>}
                        {!collapsed && item.badge && item.badge > 0 && (
                          <span className="ml-auto rounded-full bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.5 leading-none">
                            {item.badge}
                          </span>
                        )}
                      </Link>

                      {/* Tooltip when collapsed */}
                      {collapsed && (
                        <span className="hidden md:block pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150 absolute left-full ml-2 top-1/2 -translate-y-1/2 bg-slate-900 text-white text-xs font-semibold px-2.5 py-1 rounded-md whitespace-nowrap shadow-md z-50">
                          {item.title}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>

          {/* Bottom Area: Settings, Help, Logout */}
          <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1">
            <Link
              to="/client/details"
              title={collapsed ? "Settings" : undefined}
              className={`flex items-center gap-3 p-3 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 transition-colors ${
                collapsed ? "md:justify-center" : ""
              }`}
            >
              <Settings className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Settings</span>}
            </Link>
            <Link
              to="/client/notifications"
              title={collapsed ? "Help" : undefined}
              className={`flex items-center gap-3 p-3 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 transition-colors ${
                collapsed ? "md:justify-center" : ""
              }`}
            >
              <HelpCircle className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Help</span>}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              title={collapsed ? "Logout" : undefined}
              className={`w-full flex items-center gap-3 p-3 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors ${
                collapsed ? "md:justify-center" : ""
              }`}
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Logout</span>}
            </button>
          </div>
        </aside>

        {/* Right Main Column */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Header */}
          <header className="sticky top-0 z-30 h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                className="md:hidden h-9 w-9 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
              >
                <Menu className="h-4.5 w-4.5" />
              </button>
              <h2 className="text-base font-bold text-slate-900 dark:text-white truncate">
                {pageTitle}
              </h2>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="relative hidden sm:block w-56">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="search"
                  value={headerSearch}
                  onChange={(e) => setHeaderSearch(e.target.value)}
                  placeholder="Search portal..."
                  aria-label="Search portal"
                  className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-2 focus:outline-indigo-600"
                />
              </div>

              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
                className="h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              <Link
                to="/client/notifications"
                aria-label="Notifications"
                className="relative h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Bell className="h-4 w-4" />
                {unreadNotifications > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-rose-500" />
                )}
              </Link>

              <Link
                to="/client/details"
                aria-label="User profile"
                className="h-9 w-9 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0"
              >
                {initials}
              </Link>
            </div>
          </header>

          {/* Independently Scrollable Content */}
          <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
            <div className="max-w-[1400px] mx-auto">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}
