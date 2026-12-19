import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  Clock,
  CreditCard,
  Receipt,
  FolderGit2,
  CheckSquare,
  Check,
  AtSign,
  ArrowRight,
  CheckCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { pmsStore } from "@/lib/data/store";
import { isEmployeeRestricted } from "@/lib/access";
import { formatDateTime } from "@/lib/utils";
import { toast } from "sonner";

export default function NotificationsPage() {
  const navigate = useNavigate();
  const [, setTick] = useState(0);
  const [filter, setFilter] = useState<"ALL" | "UNREAD" | "MENTIONS">("ALL");

  useEffect(() => {
    return pmsStore.subscribe(() => setTick((t) => t + 1));
  }, []);

  const currentUser = pmsStore.getCurrentUser();
  const isEmployee = isEmployeeRestricted(currentUser);
  const notifications = pmsStore.getNotifications();
  const unseenMentions = currentUser?.id
    ? pmsStore.getUnseenMentionsForUser(currentUser.id)
    : [];

  // Filter out billing/invoice alerts for non-admin employees
  const scopedNotifications = isEmployee
    ? notifications.filter(
        (n) => n.type !== "payment_received" && n.type !== "invoice_generated"
      )
    : notifications;

  const unreadCount = scopedNotifications.filter((n) => !n.is_read).length;

  const handleMarkAllRead = () => {
    scopedNotifications.forEach((n) => pmsStore.markNotificationAsRead(n.id));
    toast.success("All notifications marked as read.");
  };

  const handleOpenNotification = (
    id: string,
    refType?: string,
    refId?: string
  ) => {
    pmsStore.markNotificationAsRead(id);
    if (isEmployee) {
      if (refType === "project") navigate(refId ? `/projects/${refId}` : "/my-projects");
      else if (refType === "task") navigate("/my-tasks");
      return;
    }
    if (refType === "project") navigate(refId ? `/projects/${refId}` : "/projects");
    else if (refType === "task") navigate("/tasks");
    else if (refType === "payment") navigate("/finance");
    else if (refType === "invoice") navigate("/invoices");
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "payment_received":
        return <CreditCard className="h-4 w-4 text-emerald-600" />;
      case "invoice_generated":
        return <Receipt className="h-4 w-4 text-[#1E1E56]" />;
      case "project_created":
        return <FolderGit2 className="h-4 w-4 text-[#1E1E56]" />;
      case "task_assigned":
        return <CheckSquare className="h-4 w-4 text-[#16A6A1]" />;
      case "task_deadline":
        return <Clock className="h-4 w-4 text-rose-600" />;
      default:
        return <Bell className="h-4 w-4 text-[#1E1E56]" />;
    }
  };

  const filtered = scopedNotifications.filter((n) => {
    if (filter === "UNREAD") return !n.is_read;
    return true;
  });

  return (
    <div className="space-y-6 pb-12 max-w-5xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1E1E4F]">
              Notification Center &amp; Alerts
            </h1>
            {unreadCount > 0 && (
              <Badge className="rounded-full bg-[#16A6A1] text-white text-[11px] font-bold px-2.5 py-0.5">
                {unreadCount} Unread
              </Badge>
            )}
          </div>
          <p className="text-xs sm:text-sm text-[#55557A] mt-1">
            Stay up to date with deliverable assignments, mentions, and approaching deadlines.
          </p>
        </div>

        {unreadCount > 0 && filter !== "MENTIONS" && (
          <Button
            onClick={handleMarkAllRead}
            variant="secondary"
            size="sm"
            className="bg-[#E5E9F6] hover:bg-[#1E1E56] text-[#1E1E56] hover:text-white border border-[#CAD4ED] rounded-2xl gap-1.5 font-bold text-xs cursor-pointer transition-colors"
          >
            <Check className="h-4 w-4" />
            <span>Mark All as Read</span>
          </Button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="inline-flex items-center gap-1.5 p-1.5 bg-white rounded-2xl border border-[#E6E4F0] shadow-2xs flex-wrap">
        <button
          type="button"
          onClick={() => setFilter("ALL")}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
            filter === "ALL"
              ? "bg-[#1E1E56] text-white"
              : "text-[#55557A] hover:text-[#1E1E4F] hover:bg-[#F6F5FB]"
          }`}
        >
          All Alerts ({scopedNotifications.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter("UNREAD")}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
            filter === "UNREAD"
              ? "bg-[#1E1E56] text-white"
              : "text-[#55557A] hover:text-[#1E1E4F] hover:bg-[#F6F5FB]"
          }`}
        >
          Unread ({unreadCount})
        </button>
        <button
          type="button"
          onClick={() => setFilter("MENTIONS")}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
            filter === "MENTIONS"
              ? "bg-[#1E1E56] text-white"
              : "text-[#55557A] hover:text-[#1E1E4F] hover:bg-[#F6F5FB]"
          }`}
        >
          <AtSign className="h-3.5 w-3.5" />
          <span>@Mentions ({unseenMentions.length})</span>
        </button>
      </div>

      {/* Mentions Tab */}
      {filter === "MENTIONS" ? (
        unseenMentions.length === 0 ? (
          <Card className="rounded-[24px] border border-[#E6E4F0] bg-white">
            <CardContent className="py-16 text-center space-y-2">
              <CheckCheck className="h-8 w-8 mx-auto text-[#16A6A1]" />
              <p className="text-sm font-bold text-[#1E1E4F]">No pending @mentions</p>
              <p className="text-xs text-[#55557A]">
                All comment mentions addressed to you have been acknowledged.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {unseenMentions.map((m) => (
              <Card
                key={m.id}
                className="rounded-[24px] border border-[#CAD4ED] bg-white shadow-xs"
              >
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] font-bold bg-[#1E1E56] text-white px-2.5 py-0.5 rounded-lg">
                      {m.task_code || "TASK"}
                    </span>
                    <span className="text-[11px] text-[#55557A]">
                      {formatDateTime(m.created_at)}
                    </span>
                  </div>
                  <div>
                    <h4 className="text-sm font-extrabold text-[#1E1E4F]">
                      {m.task_title || "Task Comment"}
                    </h4>
                    <p className="text-[11px] text-[#55557A] mt-0.5">
                      Mentioned by <strong className="text-[#1E1E4F]">{m.employee_name}</strong>
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E6E4F0] bg-[#F6F5FB] p-3 text-xs text-[#1E1E4F] whitespace-pre-wrap">
                    {m.comment}
                  </div>
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        pmsStore.markCommentSeenByUser(m.id);
                        toast.success("Mention acknowledged.");
                        setTick((t) => t + 1);
                      }}
                      className="h-8 rounded-xl bg-[#1E1E56] hover:bg-[#16A6A1] text-white text-xs font-bold gap-1.5 cursor-pointer"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      <span>Acknowledge Seen</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )
      ) : filtered.length === 0 ? (
        <Card className="rounded-[24px] border border-[#E6E4F0] bg-white">
          <CardContent className="py-16 text-center space-y-2">
            <Bell className="h-8 w-8 mx-auto text-[#8E9FC8]" />
            <p className="text-sm font-bold text-[#1E1E4F]">All caught up</p>
            <p className="text-xs text-[#55557A]">
              No notifications to display in this view.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((notif) => (
            <Card
              key={notif.id}
              onClick={() =>
                handleOpenNotification(notif.id, notif.reference_type, notif.reference_id)
              }
              className={`rounded-[24px] border cursor-pointer transition-all hover:border-[#1E1E56] hover:shadow-md ${
                !notif.is_read
                  ? "border-[#CAD4ED] bg-[#F6F5FB]/60"
                  : "border-[#E6E4F0] bg-white"
              }`}
            >
              <CardContent className="p-5 flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-[#E5E9F6] border border-[#CAD4ED] shrink-0 mt-0.5">
                  {getIcon(notif.type)}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-extrabold text-sm text-[#1E1E4F] leading-snug">
                      {notif.title}
                    </h4>
                    {!notif.is_read && (
                      <span className="h-2.5 w-2.5 rounded-full bg-[#16A6A1] shrink-0 mt-1" />
                    )}
                  </div>

                  <p className="text-xs text-[#55557A] mt-1 leading-relaxed">
                    {notif.message}
                  </p>

                  <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-[#E6E4F0]">
                    <Badge
                      variant="outline"
                      className="text-[10px] text-[#1E1E56] bg-[#E5E9F6]/60 border-[#CAD4ED] uppercase font-mono"
                    >
                      {notif.type.replace(/_/g, " ")}
                    </Badge>
                    <span className="text-[10.5px] text-[#55557A] inline-flex items-center gap-1">
                      {formatDateTime(notif.created_at)}
                      {notif.reference_type && <ArrowRight className="h-3 w-3 text-[#1E1E56]" />}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
