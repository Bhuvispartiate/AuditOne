import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  FolderKanban,
  CheckCircle2,
  Clock,
  Receipt,
  FileText,
  Building2,
  ArrowRight,
  TrendingUp,
  AlertCircle,
  BarChart3,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { pmsStore } from "@/lib/data/store";
import { ClientGraphRenderer } from "@/components/client-portal/client-graph-renderer";

export function ClientDashboardPage() {
  const currentUser = pmsStore.getCurrentUser();
  const clientId = currentUser?.client_id;
  const client = clientId ? pmsStore.getClientById(clientId) : null;

  // Filter client data
  const projects = useMemo(() => {
    if (!clientId) return [];
    return pmsStore.getProjects().filter((p) => p.client_id === clientId);
  }, [clientId]);

  const projectIds = useMemo(() => new Set(projects.map((p) => p.id)), [projects]);

  const tasks = useMemo(() => {
    if (!clientId) return [];
    return pmsStore.getTasks().filter((t) => projectIds.has(t.project_id));
  }, [projectIds, clientId]);

  const invoices = useMemo(() => {
    if (!clientId) return [];
    return pmsStore.getInvoices().filter((inv) => inv.client_id === clientId);
  }, [clientId]);

  // Enabled graphs configured by Admin for this client
  const enabledGraphs = useMemo(() => {
    if (!clientId) return [];
    return pmsStore.getEnabledClientDashboardGraphs(clientId);
  }, [clientId]);

  // Summary Metrics
  const activeProjectsCount = projects.filter((p) => p.status === "In Progress" || p.status === "Not Started").length;
  const completedTasksCount = tasks.filter((t) => t.status === "DONE" || t.status === "Completed").length;
  const pendingTasksCount = tasks.filter((t) => t.status !== "DONE" && t.status !== "Completed").length;

  const totalBilled = invoices.reduce((acc, inv) => acc + (inv.grand_total || 0), 0);
  const totalPaid = invoices.reduce((acc, inv) => acc + (inv.paid_amount || 0), 0);
  const totalOutstanding = Math.max(0, totalBilled - totalPaid);

  if (!client) {
    return (
      <div className="p-8 text-center">
        <AlertCircle className="h-10 w-10 text-amber-500 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-slate-800">No Client Association</h2>
        <p className="text-sm text-slate-500 mt-1">
          Your account is not linked to an active client profile. Please reach out to your administrator.
        </p>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 space-y-8 max-w-7xl mx-auto">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-[#19196F] via-[#24248E] to-[#3B4CCA] rounded-2xl p-6 md:p-8 text-white shadow-md relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 opacity-10 pointer-events-none flex items-center pr-8">
          <Building2 className="h-64 w-64" />
        </div>
        <div className="relative z-10 space-y-2">
          <Badge className="bg-white/20 hover:bg-white/30 text-white border-none text-[11px] font-semibold">
            Client Portal &bull; {client.client_code}
          </Badge>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
            Welcome, {client.client_name}
          </h1>
          <p className="text-blue-100 text-sm max-w-2xl leading-relaxed">
            Monitor real-time progress of your ongoing projects, audit milestones, deliverables, and invoices
            in your centralized client workspace.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-slate-200 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active Projects</p>
              <h3 className="text-2xl font-extrabold text-slate-900">{activeProjectsCount}</h3>
              <p className="text-[11px] text-slate-400">{projects.length} Total Projects</p>
            </div>
            <div className="h-12 w-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <FolderKanban className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Pending Tasks</p>
              <h3 className="text-2xl font-extrabold text-amber-600">{pendingTasksCount}</h3>
              <p className="text-[11px] text-slate-400">Action items in progress</p>
            </div>
            <div className="h-12 w-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Completed Tasks</p>
              <h3 className="text-2xl font-extrabold text-emerald-600">{completedTasksCount}</h3>
              <p className="text-[11px] text-slate-400">{tasks.length} Total Milestones</p>
            </div>
            <div className="h-12 w-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Outstanding Balance</p>
              <h3 className="text-2xl font-extrabold text-slate-900">
                ₹{totalOutstanding.toLocaleString("en-IN", { minimumFractionDigits: 0 })}
              </h3>
              <p className="text-[11px] text-slate-400">{invoices.length} Invoices Issued</p>
            </div>
            <div className="h-12 w-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Receipt className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Dynamic Graph Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-[#19196F]" />
              Performance & Financial Analytics
            </h2>
            <p className="text-xs text-slate-500">
              Live visual reports configured specifically for your organization
            </p>
          </div>
          <Badge variant="outline" className="text-xs border-slate-300">
            {enabledGraphs.length} of 10 Analytics Active
          </Badge>
        </div>

        {enabledGraphs.length === 0 ? (
          <Card className="border-slate-200 border-dashed bg-slate-50/50">
            <CardContent className="py-12 text-center space-y-3">
              <div className="h-12 w-12 rounded-full bg-slate-200 text-slate-500 mx-auto flex items-center justify-center">
                <TrendingUp className="h-6 w-6" />
              </div>
              <h3 className="text-base font-bold text-slate-800">No Analytics Configured Yet</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Your account manager will configure custom graph slots for your dashboard. Check back soon or
                contact support.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {enabledGraphs.map((graph) => {
              const dataResult = pmsStore.computeClientGraphData(client.id, graph);
              return (
                <ClientGraphRenderer
                  key={graph.id || graph.graph_number}
                  graphResult={dataResult}
                  height={290}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-slate-200">
        <Link to="/client/tasks" className="block group">
          <Card className="border-slate-200 hover:border-blue-400 hover:shadow-md transition-all">
            <CardContent className="p-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-[#19196F] group-hover:text-white transition-colors">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-800">View All Tasks</h4>
                  <p className="text-xs text-slate-500">Track progress & deliverables</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
            </CardContent>
          </Card>
        </Link>

        <Link to="/client/invoices" className="block group">
          <Card className="border-slate-200 hover:border-blue-400 hover:shadow-md transition-all">
            <CardContent className="p-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-[#19196F] group-hover:text-white transition-colors">
                  <Receipt className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-800">Invoices & Billing</h4>
                  <p className="text-xs text-slate-500">Download invoices & receipts</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-1 transition-all" />
            </CardContent>
          </Card>
        </Link>

        <Link to="/client/details" className="block group">
          <Card className="border-slate-200 hover:border-blue-400 hover:shadow-md transition-all">
            <CardContent className="p-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:bg-[#19196F] group-hover:text-white transition-colors">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-800">Company Profile</h4>
                  <p className="text-xs text-slate-500">Verify company & tax details</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" />
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  );
}
