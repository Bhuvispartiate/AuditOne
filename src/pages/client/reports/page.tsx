import React, { useState, useMemo } from "react";
import { BarChart3, Download, FileSpreadsheet, Filter } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { pmsStore } from "@/lib/data/store";
import { toast } from "sonner";

type ReportType = "ALL" | "Weekly" | "Monthly" | "Custom";

export default function ClientReportsPage() {
  const [reportType, setReportType] = useState<ReportType>("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const currentUser = pmsStore.getCurrentUser();
  const clientId = currentUser?.client_id || "";
  const client = clientId ? pmsStore.getClientById(clientId) : null;
  const tasks = pmsStore.getTasks().filter((t) => t.client_id === clientId);
  const invoices = pmsStore.getInvoices().filter((i) => i.client_id === clientId);

  const reports = useMemo(() => {
    const base = [
      {
        id: "rep-1",
        title: "Monthly Compliance & Deliverable Summary",
        type: "Monthly" as const,
        period: "Dec 2026",
        generatedDate: "2026-12-18",
      },
      {
        id: "rep-2",
        title: "Weekly Task Progress & Filing Status",
        type: "Weekly" as const,
        period: "Week 50 · Dec 2026",
        generatedDate: "2026-12-15",
      },
      {
        id: "rep-3",
        title: "Quarterly Billing & Outstanding Ledger",
        type: "Custom" as const,
        period: "Q3 FY 2026–27",
        generatedDate: "2026-12-05",
      },
    ];
    return base.filter((r) => {
      if (reportType !== "ALL" && r.type !== reportType) return false;
      if (dateFrom && r.generatedDate < dateFrom) return false;
      if (dateTo && r.generatedDate > dateTo) return false;
      return true;
    });
  }, [reportType, dateFrom, dateTo]);

  const chartData = useMemo(() => {
    const completed = tasks.filter((t) => t.status === "Completed").length;
    const inProgress = tasks.filter((t) => t.status === "In Progress").length;
    const open = tasks.filter((t) => t.status === "Open" || t.status === "To Do").length;
    return [
      { stage: "Open / To Do", count: open },
      { stage: "In Progress", count: inProgress },
      { stage: "Completed", count: completed },
      { stage: "Invoices", count: invoices.length },
    ];
  }, [tasks, invoices]);

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Reports
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          View engagement progress analytics and download periodic reports for {client?.client_name || "your account"}.
        </p>
      </div>

      {/* Filter Bar */}
      <Card className="rounded-2xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            {(["ALL", "Weekly", "Monthly", "Custom"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setReportType(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  reportType === t
                    ? "bg-white dark:bg-slate-950 text-indigo-700 dark:text-indigo-300 shadow-2xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                }`}
              >
                {t === "ALL" ? "All Types" : t}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Filter className="h-3.5 w-3.5 text-slate-400" />
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="Report from date"
              className="h-8 w-36 text-xs rounded-lg"
            />
            <span className="text-xs text-slate-400">to</span>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="Report to date"
              className="h-8 w-36 text-xs rounded-lg"
            />
          </div>
        </CardContent>
      </Card>

      {/* Progress Chart */}
      <Card className="rounded-2xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-indigo-600" />
            <span>Deliverable &amp; Billing Overview</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="h-64 pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="stage" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#4f46e5" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Reports Grid */}
      {reports.length === 0 ? (
        <Card className="rounded-2xl border-dashed border-slate-200 dark:border-slate-800">
          <CardContent className="py-12 text-center text-xs text-slate-500">
            No reports match the selected filters.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {reports.map((rep) => (
            <Card
              key={rep.id}
              className="rounded-2xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between"
            >
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    {rep.type}
                  </span>
                  <span className="text-[11px] text-slate-400">{rep.generatedDate}</span>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{rep.title}</h3>
                  <p className="text-xs text-slate-500 mt-1">Period: {rep.period}</p>
                </div>
                <div className="flex items-center gap-2 pt-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => toast.success(`Downloaded PDF: ${rep.title}`)}
                    className="h-8 rounded-lg text-xs font-semibold gap-1.5 flex-1"
                  >
                    <Download className="h-3.5 w-3.5" />
                    PDF
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => toast.success(`Downloaded Excel: ${rep.title}`)}
                    className="h-8 rounded-lg text-xs font-semibold gap-1.5 flex-1"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    Excel
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
