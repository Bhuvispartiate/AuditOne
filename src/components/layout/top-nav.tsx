import React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bell,
  Calendar,
  Eye,
  Menu,
  Zap,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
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
  const notifications = pmsStore.getNotifications();
  const unreadCount = notifications.filter(n => !n.is_read).length;

  const handleNotificationClick = (id: string, refType?: string, refId?: string) => {
    pmsStore.markNotificationAsRead(id);
    if ((refType === "project" || refType === "task") && refId) navigate(`/tasks`);
    else if (refType === "payment" && refId) navigate(`/finance`);
    else if (refType === "invoice" && refId) navigate(`/invoices`);
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 sm:h-[68px] w-full items-center justify-between border-b border-[#E6E4F0] bg-white/95 px-3.5 sm:px-5 lg:px-7 backdrop-blur-md">
      {/* Left: Mobile Hamburger Button & Brand */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E6E4F0] bg-white text-[#1E1E4F] hover:bg-[#F6F5FB] shadow-2xs transition-all"
          aria-label="Open Navigation Menu"
          title="Open Menu"
        >
          <Menu className="h-5 w-5 text-[#1E1E4F]" />
        </button>

        <Link to="/dashboard" className="flex items-center gap-2 lg:hidden">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#272769] text-white shadow-xs">
            <Zap className="h-4 w-4 fill-white" />
          </div>
          <div className="flex flex-col">
            <span className="font-extrabold text-[#1E1E4F] tracking-tight text-xs sm:text-sm leading-tight">
              Linear Audit
            </span>
            <span className="text-[9px] font-bold text-[#3B44C4] tracking-wider uppercase">
              PMS
            </span>
          </div>
        </Link>
      </div>

      {/* Right Nav Utilities */}
      <div className="flex items-center gap-2 sm:gap-3 ml-auto">
        {isEmployee && (
          <div className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-[#E6E4F0] bg-[#F6F5FB] text-[#55557A] text-[11px] font-bold">
            <Eye className="h-3.5 w-3.5" />
            <span>View-Only Mode</span>
          </div>
        )}

        {/* Date Pill matching reference */}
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

        {/* Notifications Icon with Popup Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#E6E4F0] bg-white text-[#1E1E4F] hover:bg-[#F6F5FB] hover:border-[#272769] transition-all shadow-2xs cursor-pointer"
              title="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2 flex h-2 w-2 rounded-full bg-[#3B44C4] ring-2 ring-white" />
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80 sm:w-96 p-0 rounded-2xl border-[#E6E4F0] bg-white shadow-xl z-50">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#E6E4F0]">
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs text-[#1E1E4F] uppercase tracking-wider">
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <Badge variant="secondary" className="text-[10px] font-semibold bg-[#E3E2F5] text-[#272769] rounded-full">
                    {unreadCount} unread
                  </Badge>
                )}
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => pmsStore.markAllNotificationsAsRead()}
                  className="text-[11px] text-[#3B44C4] hover:underline font-semibold cursor-pointer"
                >
                  Mark all read
                </button>
              )}
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-[#E6E4F0]">
              {notifications.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#55557A]">
                  No notifications right now
                </div>
              ) : (
                notifications.slice(0, 8).map((notif) => (
                  <div
                    key={notif.id}
                    onClick={() => handleNotificationClick(notif.id, notif.reference_type, notif.reference_id)}
                    className={`p-3.5 text-left hover:bg-[#F6F5FB] cursor-pointer transition-colors ${
                      !notif.is_read ? "bg-[#E3E2F5]/30 font-medium" : ""
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {!notif.is_read && (
                        <div className="h-2 w-2 rounded-full bg-[#3B44C4] mt-1 shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-[#1E1E4F] leading-tight truncate">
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
            <div className="p-2.5 border-t border-[#E6E4F0] bg-slate-50/60 rounded-b-2xl">
              <Link
                to="/notifications"
                className="block w-full text-center py-2 px-3 rounded-xl bg-white border border-slate-200 text-xs font-bold text-[#1E1E4F] hover:bg-slate-100 transition-colors shadow-2xs"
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
