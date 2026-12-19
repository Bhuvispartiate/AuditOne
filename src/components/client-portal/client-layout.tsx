import React, { useState, useEffect } from "react";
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
  Zap,
  ChevronRight,
  ChevronsLeft,
  Calendar,
  ChevronDown,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { pmsStore } from "@/lib/data/store";
import {
  getClientPortalModules,
  ClientPortalModuleKey,
} from "@/lib/client-portal/module-config";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";

interface ClientLayoutProps {
  children: React.ReactNode;
}

export function ClientLayout({ children }: ClientLayoutProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentUser = pmsStore.getCurrentUser();
  const clientId = currentUser?.client_id;
  const client = clientId ? pmsStore.getClientById(clientId) : null;
  const unreadNotifications = 2;

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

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
    navItems.find((i) => pathname.startsWith(i.href))?.title ||
    (pathname.includes("dashboard") ? "Dashboard" : "Client Portal");

  const initials =
    (client?.client_name || currentUser?.full_name || "CP")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase() || "CP";

  const handleLogout = () => {
    pmsStore.signOut();
    toast.info("You have been signed out from the Client Portal.");
    navigate("/login");
  };

  const renderSidebar = (isMobile = false) => {
    const effectiveCollapsed = isMobile ? false : collapsed;

    return (
      <aside
        aria-label="Client Portal Sidebar"
        style={{
          zoom: isMobile ? 1 : 1.1,
          background:
            "radial-gradient(circle at 0% 0%, rgba(99,102,241,0.22), transparent 45%), radial-gradient(circle at 100% 100%, rgba(45,212,191,0.14), transparent 45%), linear-gradient(180deg, rgba(15,23,58,0.94) 0%, rgba(11,17,46,0.96) 52%, rgba(7,11,32,0.98) 100%)",
          boxShadow:
            "inset 0 1px 0 rgba(255,255,255,0.20), 0 24px 48px -12px rgba(23,21,74,0.45)",
        }}
        className={cn(
          "relative flex flex-col text-white select-none overflow-hidden shrink-0 border border-white/15 backdrop-blur-xl",
          isMobile
            ? "w-full h-full rounded-r-[28px] shadow-2xl"
            : cn(
                "rounded-[28px] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] z-30",
                effectiveCollapsed ? "w-[80px]" : "w-[264px]"
              )
        )}
      >
        {/* Brand Header matching Admin Sidebar */}
        <div
          className={cn(
            "flex h-[74px] items-center pt-1",
            effectiveCollapsed && !isMobile ? "justify-center px-0" : "justify-between px-4"
          )}
        >
          <Link
            to="/client/dashboard"
            onClick={() => {
              if (isMobile) setMobileMenuOpen(false);
            }}
            className="flex items-center gap-3 overflow-hidden"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md text-white shadow-xs">
              <Zap className="h-5 w-5 fill-white text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.65)]" />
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
                  Client Portal
                </span>
              </div>
            )}
          </Link>

          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              title="Close menu"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#3B3B88] bg-[#32327D] !text-white hover:bg-[#3B3B88] transition-colors"
              style={{ color: "#FFFFFF" }}
            >
              <X className="h-5 w-5" style={{ color: "#FFFFFF", stroke: "#FFFFFF" }} />
            </button>
          ) : !effectiveCollapsed ? (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              title="Collapse sidebar"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#3B3B88] bg-[#32327D] !text-white hover:bg-[#3B3B88] transition-colors"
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
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#3B3B88] bg-[#32327D] !text-white hover:bg-[#3B3B88] transition-colors"
              style={{ color: "#FFFFFF" }}
            >
              <ChevronRight className="h-4 w-4" style={{ color: "#FFFFFF", stroke: "#FFFFFF" }} />
            </button>
          </div>
        )}

        {/* Primary 5 Client Portal Navigation Items */}
        <div
          className={cn(
            "flex-1 overflow-y-auto px-3 py-1 scrollbar-none",
            effectiveCollapsed ? "space-y-6" : "space-y-2.5"
          )}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname.startsWith(item.href);

            return (
              <div
                key={item.href}
                className={cn(
                  "group flex items-center rounded-[15px] transition-all duration-150 relative min-h-[44px]",
                  isActive
                    ? "bg-gradient-to-br from-white/[0.17] to-white/[0.05] text-white font-bold border border-white/15 before:content-[''] before:absolute before:left-0 before:top-2.5 before:bottom-2.5 before:w-1 before:rounded-r before:bg-gradient-to-b before:from-[#a5a7ff] before:to-[#5eead4] before:shadow-[0_0_10px_rgba(94,234,212,0.65)]"
                    : "!text-white hover:bg-white/[0.08] hover:text-white font-medium"
                )}
              >
                <Link
                  to={item.href}
                  onClick={() => {
                    if (isMobile) setMobileMenuOpen(false);
                  }}
                  className={cn(
                    "flex flex-1 min-w-0 items-center gap-3 px-3 py-2 text-[13px]",
                    isActive ? "text-white" : "!text-white"
                  )}
                  style={{ color: "#FFFFFF" }}
                  title={effectiveCollapsed ? item.title : undefined}
                >
                  <div className="relative shrink-0">
                    <Icon
                      className={cn(
                        "h-[17px] w-[17px] shrink-0 transition-transform duration-200 group-hover:scale-105",
                        isActive ? "text-white" : "!text-white group-hover:!text-white"
                      )}
                      style={{ color: "#FFFFFF", stroke: "#FFFFFF" }}
                    />
                    {effectiveCollapsed && item.badge ? (
                      <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-[#111746]" />
                    ) : null}
                  </div>
                  {!effectiveCollapsed && (
                    <span
                      className="truncate flex-1 tracking-tight text-white font-medium"
                      style={{ color: "#FFFFFF" }}
                    >
                      {item.title}
                    </span>
                  )}
                  {!effectiveCollapsed && item.badge ? (
                    <span className="ml-auto flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">
                      {item.badge}
                    </span>
                  ) : null}
                </Link>
              </div>
            );
          })}
        </div>

        {/* Bottom Client Profile Pill matching Admin Sidebar */}
        <div className="p-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={cn(
                  "w-full flex items-center gap-2.5 rounded-2xl p-2 bg-[#32327D] hover:bg-[#3B3B88] border border-[#444498] transition-all shadow-2xs text-left group cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500/40",
                  effectiveCollapsed && "justify-center"
                )}
                title={effectiveCollapsed ? client?.client_name || "Client Account" : undefined}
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
                      <p
                        className="text-xs font-bold !text-white truncate leading-tight"
                        style={{ color: "#FFFFFF" }}
                      >
                        {client?.client_name || currentUser?.full_name || "Client Portal"}
                      </p>
                      <p
                        className="text-[10px] text-white/80 truncate mt-0.5 leading-tight"
                        style={{ color: "rgba(255, 255, 255, 0.85)" }}
                      >
                        {client?.client_code || "Client"} • Active
                      </p>
                    </div>
                    <ChevronDown
                      className="h-3.5 w-3.5 !text-white shrink-0 transition-transform duration-150"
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
              className="w-64 p-2 rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl z-50"
            >
              <DropdownMenuLabel className="px-3 py-2 text-xs font-normal">
                <div className="font-bold text-sm text-slate-900 truncate">
                  {client?.client_name || currentUser?.full_name || "Client User"}
                </div>
                <div className="text-[11px] text-slate-500 font-medium truncate mt-0.5">
                  {currentUser?.email || "client@portal.internal"}
                </div>
                <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 border border-blue-200 text-blue-700">
                  <ShieldCheck className="h-3 w-3 text-blue-600" />
                  <span>Client Portal</span>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={handleLogout}
                className="text-rose-600 focus:text-rose-700 focus:bg-rose-50 rounded-xl cursor-pointer font-semibold text-xs py-2"
              >
                <LogOut className="h-3.5 w-3.5 mr-2" />
                <span>Sign Out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>
    );
  };

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-[#F6F5FB] text-[#1E1E4F] p-0 sm:p-2.5 lg:p-4 gap-0 sm:gap-3 lg:gap-4 print:h-auto print:overflow-visible print:bg-white print:p-0 print:block">
      {/* Desktop Floating Glassmorphism Sidebar */}
      <div className="print:hidden hidden lg:flex">{renderSidebar(false)}</div>

      {/* Mobile Slide-Over Drawer Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1E1E4F]/60 backdrop-blur-xs transition-opacity duration-300 animate-in fade-in"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation overlay"
          />
          <div className="relative w-[300px] max-w-[85vw] h-full z-50 flex flex-col shadow-2xl animate-in slide-in-from-left duration-300 ease-out">
            {renderSidebar(true)}
          </div>
        </div>
      )}

      {/* Main Application Container matching Admin AppShell */}
      <div className="flex flex-1 flex-col overflow-hidden bg-[#F6F5FB] sm:rounded-[32px] border-0 sm:border border-[#E6E4F0] shadow-[0_12px_36px_rgba(30,30,79,0.06)] print:overflow-visible print:border-0 print:rounded-none print:shadow-none min-w-0">
        {/* Top Header matching Admin TopNav */}
        <header className="print:hidden sticky top-0 z-10 flex h-16 sm:h-[68px] w-full items-center justify-between border-b border-[#E6E4F0] bg-white px-3.5 sm:px-5 lg:px-7">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E6E4F0] bg-white text-[#1E1E4F] hover:bg-[#F6F5FB] shadow-2xs transition-all"
              aria-label="Open Navigation Menu"
              title="Open Menu"
            >
              <Menu className="h-5 w-5 text-[#1E1E4F]" />
            </button>

            <span className="text-sm sm:text-base font-extrabold text-[#1E1E4F] tracking-tight">
              {pageTitle}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 ml-auto">
            <div className="hidden lg:flex items-center gap-2 h-10 px-4 rounded-full border border-[#E6E4F0] bg-white text-xs font-semibold text-[#1E1E4F] shadow-2xs">
              <Calendar className="h-3.5 w-3.5 text-[#55557A]" />
              <span>
                {new Date().toLocaleDateString("en-GB", {
                  weekday: "short",
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            </div>

            <Link
              to="/client/notifications"
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#E6E4F0] bg-white text-[#1E1E4F] hover:bg-[#F6F5FB] hover:border-[#272769] transition-all shadow-2xs"
              title="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifications > 0 && (
                <span className="absolute top-2 right-2 flex h-2 w-2 rounded-full bg-[#3B44C4] ring-2 ring-white" />
              )}
            </Link>
          </div>
        </header>

        {/* Main Scrollable Content Area */}
        <main className="flex-1 overflow-y-auto px-3.5 py-4 sm:px-5 sm:py-5 lg:px-7 lg:py-6 bg-[#F6F5FB] print:overflow-visible print:p-0 print:bg-white">
          <div className="mx-auto max-w-[1680px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
