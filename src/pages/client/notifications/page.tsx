import React, { useState } from "react";
import { Bell, AlertTriangle, MessageSquare, Check, Trash2, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface PortalNotification {
  id: string;
  type: "alert" | "message";
  message: string;
  time: string;
  is_read: boolean;
}

const INITIAL_NOTIFICATIONS: PortalNotification[] = [
  {
    id: "n-1",
    type: "alert",
    message: "Upcoming statutory filing deadline in 7 days. Please upload pending supporting documents.",
    time: "2 hours ago",
    is_read: false,
  },
  {
    id: "n-2",
    type: "message",
    message: "Your engagement manager shared the updated compliance checklist for review.",
    time: "Yesterday",
    is_read: false,
  },
  {
    id: "n-3",
    type: "alert",
    message: "New invoice generated and available in your Invoicing section.",
    time: "3 days ago",
    is_read: true,
  },
];

export default function ClientNotificationsPage() {
  const [tab, setTab] = useState<"ALL" | "UNREAD" | "ALERTS" | "MESSAGES">("ALL");
  const [items, setItems] = useState<PortalNotification[]>(INITIAL_NOTIFICATIONS);
  const [prefs, setPrefs] = useState({ email: true, sms: false, inApp: true });

  const filtered = items.filter((n) => {
    if (tab === "UNREAD") return !n.is_read;
    if (tab === "ALERTS") return n.type === "alert";
    if (tab === "MESSAGES") return n.type === "message";
    return true;
  });

  const markRead = (id: string) => {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
  };

  const markAllRead = () => {
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  const deleteItem = (id: string) => {
    setItems((prev) => prev.filter((n) => n.id !== id));
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Notifications
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Alerts, engagement messages, and communication preferences.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={markAllRead}
          className="rounded-xl text-xs font-semibold gap-1.5 self-start sm:self-auto"
        >
          <CheckCheck className="h-3.5 w-3.5" />
          Mark all as read
        </Button>
      </div>

      {/* Tabs */}
      <div className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
        {(
          [
            { key: "ALL", label: "All" },
            { key: "UNREAD", label: "Unread" },
            { key: "ALERTS", label: "Alerts" },
            { key: "MESSAGES", label: "Messages" },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              tab === t.key
                ? "bg-white dark:bg-slate-950 text-indigo-700 dark:text-indigo-300 shadow-2xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Notifications List */}
        <Card className="lg:col-span-2 rounded-2xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <CardContent className="p-0 divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                <Bell className="h-7 w-7 mx-auto mb-2 opacity-50" />
                No notifications in this view.
              </div>
            ) : (
              filtered.map((item) => (
                <div
                  key={item.id}
                  className="p-4 flex items-start justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                        item.type === "alert"
                          ? "bg-amber-50 text-amber-600 dark:bg-amber-950/50"
                          : "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50"
                      }`}
                    >
                      {item.type === "alert" ? (
                        <AlertTriangle className="h-4 w-4" />
                      ) : (
                        <MessageSquare className="h-4 w-4" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        {!item.is_read && (
                          <span className="h-2 w-2 rounded-full bg-rose-500 shrink-0" />
                        )}
                        <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
                          {item.message}
                        </p>
                      </div>
                      <span className="text-[11px] text-slate-400 mt-1 block">{item.time}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {!item.is_read && (
                      <button
                        type="button"
                        onClick={() => markRead(item.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50"
                        title="Mark as read"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteItem(item.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      title="Delete notification"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Preferences Panel */}
        <Card className="rounded-2xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 h-fit">
          <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800">
            <CardTitle className="text-sm font-bold">Notification Preferences</CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-3 text-xs">
            {(
              [
                { key: "email", label: "Email notifications" },
                { key: "sms", label: "SMS reminders" },
                { key: "inApp", label: "In-app alerts" },
              ] as const
            ).map((pref) => (
              <label
                key={pref.key}
                className="flex items-center justify-between py-1.5 cursor-pointer"
              >
                <span className="font-medium text-slate-700 dark:text-slate-300">{pref.label}</span>
                <input
                  type="checkbox"
                  checked={prefs[pref.key]}
                  onChange={(e) =>
                    setPrefs((prev) => ({ ...prev, [pref.key]: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
              </label>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
