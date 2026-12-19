import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import {
  Building2,
  Eye,
  ArrowLeft,
  ShieldCheck,
  ShieldAlert,
  Save,
  BarChart3,
  CheckSquare,
  Receipt,
  Download,
  ExternalLink,
  ChevronRight,
  ListChecks,
  Bell,
  Sliders,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { pmsStore } from "@/lib/data/store";
import {
  CLIENT_PORTAL_MODULES,
  ClientPortalModuleKey,
  ClientPortalModuleLevel,
  ClientPortalModulesConfig,
  countEnabledPortalModules,
  getClientPortalModules,
  setClientPortalModules,
} from "@/lib/client-portal/module-config";
import { toast } from "sonner";
import { generateClientInvoicePDF } from "@/lib/client-portal/invoice-pdf";

const MODULE_ICONS: Record<ClientPortalModuleKey, React.ComponentType<{ className?: string }>> = {
  details: Building2,
  work_status: ListChecks,
  invoicing: Receipt,
  reports: BarChart3,
  notifications: Bell,
};

export default function AdminClientConfigPage() {
  const { clientId } = useParams<{ clientId: string }>();
  const [, setTick] = useState(0);

  const [activeTab, setActiveTab] = useState<"modules" | "details" | "tasks" | "invoices">("modules");
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const unsub = pmsStore.subscribe(() => setTick((t) => t + 1));
    return unsub;
  }, []);

  const client = pmsStore.getClientById(clientId || "");
  const allTasks = pmsStore.getTasks().filter((t) => t.client_id === clientId);
  const allInvoices = pmsStore.getInvoices().filter((i) => i.client_id === clientId && i.status !== "Cancelled");

  const [modulesConfig, setModulesConfig] = useState<ClientPortalModulesConfig>(() =>
    getClientPortalModules(clientId || "")
  );

  useEffect(() => {
    if (clientId) {
      setModulesConfig(getClientPortalModules(clientId));
    }
  }, [clientId]);

  if (!client) {
    return (
      <div className="py-16 text-center space-y-3">
        <Building2 className="h-10 w-10 text-slate-400 mx-auto" />
        <h2 className="text-lg font-extrabold text-slate-800">Client Profile Not Found</h2>
        <p className="text-xs text-slate-500">The client record you requested does not exist or has been removed.</p>
        <Link to="/admin/client-directory">
          <Button variant="outline" size="sm" className="rounded-xl text-xs font-bold mt-2">
            &larr; Back to Client Directory
          </Button>
        </Link>
      </div>
    );
  }

  const isPortalEnabled = pmsStore.isClientPortalAccessEnabled(client.id);
  const enabledModulesCount = countEnabledPortalModules(modulesConfig);

  const handleModuleLevelChange = (key: ClientPortalModuleKey, level: ClientPortalModuleLevel) => {
    setModulesConfig((prev) => ({ ...prev, [key]: level }));
  };

  const applyModulePreset = (preset: "minimal" | "standard" | "full" | "none") => {
    if (preset === "minimal") {
      setModulesConfig({
        details: "view",
        work_status: "hidden",
        invoicing: "hidden",
        reports: "view",
        notifications: "hidden",
      });
    } else if (preset === "standard") {
      setModulesConfig({
        details: "view",
        work_status: "view",
        invoicing: "hidden",
        reports: "view",
        notifications: "interact",
      });
    } else if (preset === "full") {
      setModulesConfig({
        details: "interact",
        work_status: "view",
        invoicing: "interact",
        reports: "view",
        notifications: "interact",
      });
    } else {
      setModulesConfig({
        details: "hidden",
        work_status: "hidden",
        invoicing: "hidden",
        reports: "hidden",
        notifications: "hidden",
      });
    }
    toast.success(
      preset === "none"
        ? "All modules set to Hidden. Click Save Changes to apply."
        : `Applied ${preset} preset. Click Save Changes to apply.`
    );
  };

  const handleSaveModules = () => {
    if (!clientId) return;
    setIsSaving(true);
    try {
      setClientPortalModules(clientId, modulesConfig);
      toast.success("Client Portal module visibility saved!");
    } finally {
      setIsSaving(false);
    }
  };

  const handleTogglePortalAccess = async () => {
    try {
      const next = !isPortalEnabled;
      await pmsStore.setClientPortalAccess(client.id, next);
      if (next) {
        toast.success(`Portal access ENABLED for ${client.client_name}`);
      } else {
        toast.info(`Portal access DISABLED for ${client.client_name}`);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to update portal access.");
    }
  };

  const handleDownloadInvoicePDF = (inv: any) => {
    try {
      generateClientInvoicePDF(inv, client);
      toast.success(`Invoice ${inv.invoice_number} downloaded.`);
    } catch (err: any) {
      toast.error("Failed to generate PDF: " + err.message);
    }
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <Link to="/admin/client-directory" className="hover:text-blue-700 flex items-center gap-1 font-bold">
              <ArrowLeft className="h-3 w-3" /> Client Directory
            </Link>
            <ChevronRight className="h-3 w-3 text-slate-400" />
            <span className="font-mono text-slate-700 font-bold">{client.client_code}</span>
          </div>

          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              {client.client_name}
            </h1>
            <Badge
              variant="outline"
              className={`text-xs font-bold ${isPortalEnabled
                  ? "bg-blue-50 text-blue-700 border-blue-200"
                  : "bg-slate-100 text-slate-600 border-slate-200"
                }`}
            >
              {isPortalEnabled ? "Portal Access Active" : "Portal Access Disabled"}
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Legal Entity: <span className="font-bold text-slate-700">{client.legal_name}</span> &bull; Constitution: {client.constitution}
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Portal Access Toggle Button */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleTogglePortalAccess}
            className={`rounded-xl text-xs font-bold gap-1.5 shadow-xs ${isPortalEnabled
                ? "border-amber-300 text-amber-800 bg-amber-50/50 hover:bg-amber-100/60"
                : "border-blue-300 text-blue-800 bg-blue-50 hover:bg-blue-100"
              }`}
          >
            {isPortalEnabled ? <ShieldAlert className="h-3.5 w-3.5 text-amber-600" /> : <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />}
            <span>{isPortalEnabled ? "Revoke Portal Access" : "Enable Portal Access"}</span>
          </Button>

          {/* Preview Client Portal Button */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsPreviewModalOpen(true)}
            className="rounded-xl border-slate-300 text-xs font-bold text-slate-800 gap-1.5 shadow-xs bg-white hover:bg-slate-50"
          >
            <Eye className="h-3.5 w-3.5 text-blue-700" />
            <span>Preview Client Portal ({enabledModulesCount}/5)</span>
          </Button>

          <Link to={`/clients/${client.id}`}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-xl border-slate-300 text-xs font-bold text-slate-700 gap-1.5 shadow-xs"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Client 360°</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <div className="inline-flex flex-wrap items-center gap-1 bg-[#F1EEE6] border border-[#E5E0D5] p-1 rounded-[14px]">
        <button
          type="button"
          onClick={() => setActiveTab("modules")}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs rounded-[10px] transition-all ${activeTab === "modules"
              ? "bg-[#14131A] text-[#FBFAF7] font-semibold shadow-sm"
              : "text-slate-600 hover:text-[#14131A] font-medium"
            }`}
        >
          <Sliders className="h-3.5 w-3.5" />
          <span>Portal Modules</span>
          <Badge className={`ml-1 text-[10px] font-mono px-1.5 py-0 border-0 ${activeTab === "modules" ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"}`}>
            {enabledModulesCount}/5
          </Badge>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("details")}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs rounded-[10px] transition-all ${activeTab === "details"
              ? "bg-[#14131A] text-[#FBFAF7] font-semibold shadow-sm"
              : "text-slate-600 hover:text-[#14131A] font-medium"
            }`}
        >
          <Building2 className="h-3.5 w-3.5" />
          <span>Details</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("tasks")}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs rounded-[10px] transition-all ${activeTab === "tasks"
              ? "bg-[#14131A] text-[#FBFAF7] font-semibold shadow-sm"
              : "text-slate-600 hover:text-[#14131A] font-medium"
            }`}
        >
          <CheckSquare className="h-3.5 w-3.5" />
          <span>Work Status ({allTasks.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("invoices")}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs rounded-[10px] transition-all ${activeTab === "invoices"
              ? "bg-[#14131A] text-[#FBFAF7] font-semibold shadow-sm"
              : "text-slate-600 hover:text-[#14131A] font-medium"
            }`}
        >
          <Receipt className="h-3.5 w-3.5" />
          <span>Invoicing ({allInvoices.length})</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: CLIENT PORTAL MODULES (5 SECTIONS ONLY)                           */}
      {/* ========================================================================= */}
      {activeTab === "modules" && (
        <div className="bg-white rounded-[24px] border border-slate-200 p-6 space-y-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Client Portal Modules ({enabledModulesCount} of 5 visible)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Configure which sections appear in {client.client_name}&apos;s Client Portal sidebar.
              </p>
            </div>

            <Button
              size="sm"
              onClick={handleSaveModules}
              disabled={isSaving}
              className="bg-[#14131A] hover:bg-black text-[#FBFAF7] text-xs font-semibold rounded-xl gap-1.5 shrink-0"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{isSaving ? "Saving..." : "Save Changes"}</span>
            </Button>
          </div>

          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 mr-1">Quick presets:</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => applyModulePreset("minimal")}
              className="h-8 rounded-xl border-slate-200 text-xs font-semibold"
            >
              Minimal (2)
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => applyModulePreset("standard")}
              className="h-8 rounded-xl border-indigo-200 bg-indigo-50/50 text-indigo-800 hover:bg-indigo-100 text-xs font-semibold"
            >
              Standard (4 • Recommended)
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => applyModulePreset("full")}
              className="h-8 rounded-xl border-slate-200 text-xs font-semibold"
            >
              Full Access (5)
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => applyModulePreset("none")}
              className="h-8 rounded-xl text-xs font-semibold text-slate-500 hover:text-rose-600"
            >
              Hide All
            </Button>
          </div>

          {/* 5 Module Rows */}
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
            {CLIENT_PORTAL_MODULES.map((mod) => {
              const Icon = MODULE_ICONS[mod.key];
              const currentLevel = modulesConfig[mod.key];
              const levels: ClientPortalModuleLevel[] = mod.supportsInteract
                ? ["hidden", "view", "interact"]
                : ["hidden", "view"];

              return (
                <div
                  key={mod.key}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-white hover:bg-slate-50/60 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                        currentLevel === "hidden"
                          ? "bg-slate-100 text-slate-400"
                          : "bg-indigo-50 text-indigo-700"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">{mod.label}</span>
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-semibold capitalize ${
                            currentLevel === "hidden"
                              ? "bg-slate-50 text-slate-400 border-slate-200"
                              : currentLevel === "interact"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-blue-50 text-blue-700 border-blue-200"
                          }`}
                        >
                          {currentLevel}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{mod.description}</p>
                    </div>
                  </div>

                  <div className="inline-flex items-center bg-[#F1EEE6] border border-[#E5E0D5] p-1 rounded-[12px] gap-1 self-start sm:self-center shrink-0">
                    {levels.map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => handleModuleLevelChange(mod.key, lvl)}
                        className={`px-3 py-1.5 text-xs rounded-[8px] capitalize transition-all ${
                          currentLevel === lvl
                            ? "bg-[#14131A] text-[#FBFAF7] font-semibold shadow-xs"
                            : "text-slate-600 hover:text-[#14131A] font-medium"
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: CLIENT DETAILS OVERVIEW                                            */}
      {/* ========================================================================= */}
      {activeTab === "details" && (
        <div className="bg-white rounded-[24px] border border-slate-200 p-6 space-y-6 shadow-xs">
          <div className="border-b border-slate-200 pb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Client Entity & Registration Overview
              </h3>
              <p className="text-xs text-slate-500">
                Direct view of the client's legal entity, compliance registrations, and contacts.
              </p>
            </div>
            <Link to={`/clients/${client.id}`}>
              <Button size="sm" variant="outline" className="rounded-xl text-xs font-bold gap-1.5">
                <ExternalLink className="h-3.5 w-3.5" /> Full Client 360° Profile
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-xs">
            <div className="space-y-1 bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <span className="text-[10px] font-extrabold uppercase text-slate-400">Legal Company Name</span>
              <p className="font-extrabold text-slate-900 text-sm">{client.legal_name}</p>
              <span className="text-[11px] text-slate-500">{client.client_name} ({client.client_code})</span>
            </div>

            <div className="space-y-1 bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <span className="text-[10px] font-extrabold uppercase text-slate-400">Constitution & Category</span>
              <p className="font-extrabold text-slate-900">{client.constitution}</p>
              <span className="text-[11px] text-slate-500">{client.category || "General Business"}</span>
            </div>

            <div className="space-y-1 bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <span className="text-[10px] font-extrabold uppercase text-slate-400">Compliance Registrations</span>
              <p className="font-mono font-bold text-slate-900">PAN: {client.registration?.pan || "—"}</p>
              <p className="font-mono text-slate-600">GSTIN: {client.registration?.gstin || "Unregistered"}</p>
            </div>

            <div className="space-y-1 bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <span className="text-[10px] font-extrabold uppercase text-slate-400">Primary Contact Person</span>
              <p className="font-extrabold text-slate-900">
                {(client.contacts?.[0] || client.contact)?.contact_person || "—"}
              </p>
              <p className="text-slate-600">{(client.contacts?.[0] || client.contact)?.email || "—"}</p>
              <p className="font-mono text-slate-600">{(client.contacts?.[0] || client.contact)?.mobile_number || "—"}</p>
            </div>

            <div className="space-y-1 bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <span className="text-[10px] font-extrabold uppercase text-slate-400">Registered Address</span>
              <p className="text-slate-700 leading-relaxed">
                {client.addresses?.[0]
                  ? `${client.addresses[0].street_address}, ${client.addresses[0].city}, ${client.addresses[0].state} - ${client.addresses[0].pin_code}`
                  : "No address on file"}
              </p>
            </div>

            <div className="space-y-1 bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <span className="text-[10px] font-extrabold uppercase text-slate-400">Relationship Manager</span>
              <p className="font-extrabold text-slate-900">{client.relationship_manager_name || "Unassigned"}</p>
              <span className="text-[11px] text-emerald-700 font-bold">Status: {client.status}</span>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: CLIENT TASKS                                                       */}
      {/* ========================================================================= */}
      {activeTab === "tasks" && (
        <div className="bg-white rounded-[24px] border border-slate-200 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                Client Associated Tasks ({allTasks.length})
              </h3>
              <p className="text-[11px] text-slate-500">
                Deliverable tasks assigned to {client.client_name}.
              </p>
            </div>
            <Link to="/tasks">
              <Button size="sm" variant="outline" className="rounded-xl text-xs font-bold">
                Task Management &rarr;
              </Button>
            </Link>
          </div>

          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold text-[10px] uppercase">
              <tr>
                <th className="py-2.5 px-4">Task Code</th>
                <th className="py-2.5 px-4">Deliverable Title</th>
                <th className="py-2.5 px-4">Service / Scope</th>
                <th className="py-2.5 px-4 text-center">Status</th>
                <th className="py-2.5 px-4">Priority</th>
                <th className="py-2.5 px-4">Assignee</th>
                <th className="py-2.5 px-4 text-right">Due Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {allTasks.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No tasks currently created for this client.
                  </td>
                </tr>
              ) : (
                allTasks.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/50">
                    <td className="py-2.5 px-4 font-mono font-bold text-slate-800">{t.task_code}</td>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">{t.title}</td>
                    <td className="py-2.5 px-4 text-slate-600">{t.service_name || t.category_name || "Deliverable"}</td>
                    <td className="py-2.5 px-4 text-center">
                      <Badge
                        variant="outline"
                        className={`text-[10px] font-bold ${pmsStore.isCompletedStatus(t.status)
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : t.status === "In Progress"
                              ? "bg-blue-50 text-blue-700 border-blue-200"
                              : "bg-slate-100 text-slate-700 border-slate-200"
                          }`}
                      >
                        {t.status}
                      </Badge>
                    </td>
                    <td className="py-2.5 px-4 font-bold text-slate-700">{t.priority}</td>
                    <td className="py-2.5 px-4 text-slate-600">{t.assigned_employee_name || "—"}</td>
                    <td className="py-2.5 px-4 text-right font-mono text-slate-600">{t.due_date || "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: CLIENT INVOICES                                                    */}
      {/* ========================================================================= */}
      {activeTab === "invoices" && (
        <div className="bg-white rounded-[24px] border border-slate-200 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                Client Invoice Register ({allInvoices.length})
              </h3>
              <p className="text-[11px] text-slate-500">
                Invoices, payment allocations, and tax summaries for {client.client_name}.
              </p>
            </div>
            <Link to={`/finance?tab=single-invoice&clientId=${client.id}`}>
              <Button size="sm" className="bg-[#3B44C4] hover:bg-[#2F37A3] text-white rounded-xl text-xs font-bold gap-1">
                <Plus className="h-3.5 w-3.5" />
                <span>Create Invoice</span>
              </Button>
            </Link>
          </div>

          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold text-[10px] uppercase">
              <tr>
                <th className="py-2.5 px-4">Invoice #</th>
                <th className="py-2.5 px-4">Date</th>
                <th className="py-2.5 px-4">Due Date</th>
                <th className="py-2.5 px-4 text-right">Taxable (₹)</th>
                <th className="py-2.5 px-4 text-right">Total GST (₹)</th>
                <th className="py-2.5 px-4 text-right">Grand Total (₹)</th>
                <th className="py-2.5 px-4 text-right">Outstanding (₹)</th>
                <th className="py-2.5 px-4 text-center">Status</th>
                <th className="py-2.5 px-4 text-right">PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {allInvoices.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">
                    No invoices recorded for this client.
                  </td>
                </tr>
              ) : (
                allInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/50">
                    <td className="py-2.5 px-4 font-mono font-bold text-slate-900">{inv.invoice_number}</td>
                    <td className="py-2.5 px-4 text-slate-600">{inv.invoice_date}</td>
                    <td className="py-2.5 px-4 text-slate-600">{inv.due_date}</td>
                    <td className="py-2.5 px-4 text-right font-mono text-slate-700">
                      ₹{inv.taxable_amount.toLocaleString("en-IN")}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-slate-600">
                      ₹{inv.total_gst.toLocaleString("en-IN")}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-900">
                      ₹{inv.grand_total.toLocaleString("en-IN")}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold text-blue-700">
                      ₹{(inv.outstanding_balance || 0).toLocaleString("en-IN")}
                    </td>
                    <td className="py-2.5 px-4 text-center">
                      <Badge
                        variant="outline"
                        className={`text-[10px] font-bold ${inv.status === "Paid"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : inv.status === "Partially Paid"
                              ? "bg-amber-50 text-amber-700 border-amber-200"
                              : "bg-slate-100 text-slate-700 border-slate-200"
                          }`}
                      >
                        {inv.status}
                      </Badge>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDownloadInvoicePDF(inv)}
                        className="h-7 w-7 p-0 rounded-lg text-slate-600 hover:text-blue-700"
                        title="Download Tax Invoice PDF"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ========================================================================= */}
      {/* CLIENT PORTAL PREVIEW MODAL                                               */}
      {/* ========================================================================= */}
      <Dialog open={isPreviewModalOpen} onOpenChange={setIsPreviewModalOpen}>
        <DialogContent className="max-w-2xl rounded-[24px] p-6 bg-slate-50 border-slate-200">
          <DialogHeader className="border-b border-slate-200 pb-3">
            <DialogTitle className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Eye className="h-4 w-4 text-blue-700" />
              <span>Client Portal Preview — {client.client_name}</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Menu sections visible to this client ({enabledModulesCount} of 5 enabled).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2.5 pt-2">
            {CLIENT_PORTAL_MODULES.map((mod) => {
              const Icon = MODULE_ICONS[mod.key];
              const level = modulesConfig[mod.key];
              const isVisible = level !== "hidden";
              return (
                <div
                  key={mod.key}
                  className={`flex items-center justify-between p-3.5 rounded-xl border ${
                    isVisible
                      ? "bg-white border-slate-200"
                      : "bg-slate-100/70 border-dashed border-slate-200 opacity-60"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`h-4 w-4 ${isVisible ? "text-indigo-700" : "text-slate-400"}`} />
                    <div>
                      <p className="text-sm font-bold text-slate-900">{mod.label}</p>
                      <p className="text-[11px] text-slate-500">{mod.description}</p>
                    </div>
                  </div>
                  <Badge
                    variant="outline"
                    className={`text-[10px] font-bold capitalize ${
                      isVisible
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-slate-100 text-slate-500 border-slate-200"
                    }`}
                  >
                    {isVisible ? level : "Hidden"}
                  </Badge>
                </div>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
