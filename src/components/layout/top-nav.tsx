import React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bell,
  Calendar,
  Menu,
  Sparkles,
  Building2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { pmsStore } from "@/lib/data/store";
import { isEmployeeRestricted } from "@/lib/access";
import { formatDateTime } from "@/lib/utils";

export interface TopNavProps {
  onOpenMobileMenu?: () => void;
}

export function TopNav({ onOpenMobileMenu }: TopNavProps = {}) {
  const navigate = useNavigate();
  const currentUser = pmsStore.getCurrentUser();
  const isEmployee = isEmployeeRestricted(currentUser);
  const rawNotifications = pmsStore.getNotifications();
  const notifications = isEmployee
    ? rawNotifications.filter(
        (n) => n.type !== "payment_received" && n.type !== "invoice_generated"
      )
    : rawNotifications;
  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const firmName = pmsStore.getFirmName();

  const handleNotificationClick = (id: string, refType?: string, refId?: string) => {
    pmsStore.markNotificationAsRead(id);
    if (isEmployee) {
      if (refType === "project" && refId) navigate(`/projects/${refId}`);
      else if (refType === "task") navigate("/my-tasks");
      else navigate("/notifications");
      return;
    }
    if (refType === "project" && refId) navigate(`/projects/${refId}`);
    else if (refType === "task" && refId) navigate(`/tasks`);
    else if (refType === "payment" && refId) navigate(`/finance`);
    else if (refType === "invoice" && refId) navigate(`/invoices`);
    else navigate("/notifications");
  };

  return (
    <header className="relative w-full h-12 flex items-center justify-between px-3.5 sm:px-5 lg:px-6 bg-gradient-to-r from-[#DDE5F7] via-[#E4ECFA] to-[#DDE5F7] border-b border-[#CBD5E1] shadow-[0_4px_20px_-2px_rgba(20,25,60,0.08),0_1px_3px_rgba(20,25,60,0.05),0_0_0_1px_rgba(180,195,230,0.65)] select-none shrink-0 z-20 animate-in fade-in slide-in-from-top-2 duration-300 ease-out">
      {/* Left: Mobile hamburger menu toggle & Firm Name */}
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <div className="lg:hidden shrink-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#CBD5E1] bg-white text-[#252538] hover:bg-[#F4F6FC] shadow-2xs transition-all cursor-pointer"
            aria-label="Open Navigation Menu"
            title="Open Menu"
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>

        {/* Firm Name Badge */}
        <div className="flex items-center gap-2 min-w-0 select-none">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#1E1E56] text-white shadow-xs border border-[#2B438D]">
            <Building2 className="h-3.5 w-3.5 text-[#2DD4BF]" />
          </div>
          <span className="font-extrabold text-[#1E1E4F] tracking-tight text-xs sm:text-[13px] leading-tight truncate max-w-[180px] sm:max-w-[280px] md:max-w-[400px]">
            {firmName}
          </span>
        </div>
      </div>

      {/* Right: ONLY date, Free Trial, and Notification as requested */}
      <div className="flex items-center gap-2 sm:gap-2.5 ml-auto">
        {/* 1. Date */}
        <div className="flex items-center gap-2 h-8 px-3 rounded-full border border-[#D0D6EE] bg-white text-xs font-semibold text-[#252538] shadow-2xs">
          <Calendar className="h-3.5 w-3.5 text-[#5575D9]" />
          <span>
            {new Date().toLocaleDateString("en-GB", {
              weekday: "short",
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </span>
        </div>

        {/* 2. Free Trial with Electric Cyan Accents */}
        <div className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[#2DD4BF]/40 bg-gradient-to-r from-[#16A6A1]/12 to-[#2DD4BF]/15 text-[#0F766E] text-[11px] font-extrabold shadow-[0_0_12px_rgba(45,212,191,0.18)]">
          <Sparkles className="h-3.5 w-3.5 text-[#2DD4BF]" />
          <span>Free Trial Version</span>
        </div>

        {/* 3. Notification */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="relative flex h-8 w-8 items-center justify-center rounded-full border border-[#D0D6EE] bg-white text-[#252538] hover:bg-[#F4F6FC] hover:border-[#1E1E56] transition-all shadow-2xs cursor-pointer focus:outline-none"
              title="Notifications"
            >
              <Bell className="h-3.5 w-3.5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 flex h-2 w-2 rounded-full bg-[#2DD4BF] ring-2 ring-white shadow-[0_0_8px_rgba(45,212,191,0.65)]" />
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80 p-0 rounded-2xl border-[#E5E6F0] bg-white shadow-xl z-50">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#E5E6F0]">
              <span className="font-bold text-xs text-[#252538] uppercase tracking-wider">
                Notifications
              </span>
              <Badge variant="secondary" className="text-[10px] font-semibold bg-[#16A6A1]/15 text-[#16A6A1] border border-[#16A6A1]/30 rounded-full">
                {unreadCount} unread
              </Badge>
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-[#E5E6F0]">
              {notifications.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#55557A]">
                  No unread notifications
                </div>
              ) : (
                notifications.slice(0, 6).map((notif) => (
                  <div
                    key={notif.id}
                    onClick={() => handleNotificationClick(notif.id, notif.reference_type, notif.reference_id)}
                    className={`p-3.5 text-left hover:bg-[#F4F5FA] cursor-pointer transition-colors ${
                      !notif.is_read ? "bg-[#5575D9]/10 font-medium" : ""
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {!notif.is_read && (
                        <div className="h-2 w-2 rounded-full bg-[#16A6A1] mt-1 shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-[#252538] leading-tight truncate">
                          {notif.title}
                        </p>
                        <p className="text-[11px] text-[#55557A] mt-0.5 line-clamp-2">
                          {notif.message}
                        </p>
                        <span className="text-[10px] text-[#55557A] mt-1 block">
                          {formatDateTime(notif.created_at)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="p-2 border-t border-[#E5E6F0] text-center">
              <Link
                to="/notifications"
                className="text-xs font-semibold text-[#1E1E56] hover:text-[#16A6A1] transition-colors"
              >
                View All Notifications
              </Link>
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
