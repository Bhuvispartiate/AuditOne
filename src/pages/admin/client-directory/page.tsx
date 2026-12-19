import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Building2,
  Search,
  Download,
  Sliders,
  ExternalLink,
  Mail,
  Phone,
  ListChecks,
  Receipt,
  BarChart3,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { pmsStore } from "@/lib/data/store";
import {
  getClientPortalModules,
  countEnabledPortalModules,
} from "@/lib/client-portal/module-config";
import { isEmployeeRestricted } from "@/lib/access";
import { toast } from "sonner";

export default function AdminClientDirectoryPage() {
  const navigate = useNavigate();
  const currentUser = pmsStore.getCurrentUser();
  if (isEmployeeRestricted(currentUser)) {
    navigate("/dashboard", { replace: true });
    return null;
  }
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [portalFilter, setPortalFilter] = useState<"ALL" | "ENABLED" | "DISABLED">("ALL");
  const [, setTick] = useState(0);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    const unsub = pmsStore.subscribe(() => setTick((t) => t + 1));
    return unsub;
  }, []);

  const clients = pmsStore.getClients();
  const tasks = pmsStore.getTasks();
  const invoices = pmsStore.getInvoices();

  const filteredClients = clients.filter((c) => {
    const matchesSearch =
      c.client_name.toLowerCase().includes(search.toLowerCase()) ||
      c.legal_name.toLowerCase().includes(search.toLowerCase()) ||
      c.client_code.toLowerCase().includes(search.toLowerCase()) ||
      ((c.contacts?.[0] || c.contact)?.email || "").toLowerCase().includes(search.toLowerCase()) ||
      (c.registration?.pan || "").toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "ALL" || c.status.toLowerCase() === statusFilter.toLowerCase();

    const isEnabled = pmsStore.isClientPortalAccessEnabled(c.id);
    const matchesPortal =
      portalFilter === "ALL" ||
      (portalFilter === "ENABLED" && isEnabled) ||
      (portalFilter === "DISABLED" && !isEnabled);

    return matchesSearch && matchesStatus && matchesPortal;
  });

  const handleTogglePortalAccess = async (clientId: string, currentEnabled: boolean, e: React.MouseEvent) => {
    e.stopPropagation();
    setTogglingId(clientId);
    try {
      const nextState = !currentEnabled;
      await pmsStore.setClientPortalAccess(clientId, nextState);
      const client = clients.find((c) => c.id === clientId);
      if (nextState) {
        toast.success(`Client Portal access ENABLED for ${client?.client_name || "client"}!`);
      } else {
        toast.info(`Client Portal access DISABLED for ${client?.client_name || "client"}.`);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to update portal access.");
    } finally {
      setTogglingId(null);
    }
  };

  const handleExportCSV = () => {
    if (filteredClients.length === 0) {
      toast.error("No clients to export.");
      return;
    }
    const headers = [
      "Client ID",
      "Client Code",
      "Client Name",
      "Company (Legal Name)",
      "Primary Email",
      "Primary Phone",
      "Active Deliverables",
      "Portal Access Enabled",
      "Status",
    ];
    const rows = filteredClients.map((c) => {
      const clientTasks = tasks.filter((t) => t.client_id === c.id);
      const isPortalEnabled = pmsStore.isClientPortalAccessEnabled(c.id);
      const contact = c.contacts?.[0] || c.contact;
      return [
        c.id,
        c.client_code,
        `"${c.client_name.replace(/"/g, '""')}"`,
        `"${c.legal_name.replace(/"/g, '""')}"`,
        contact?.email || "",
        contact?.mobile_number || "",
        clientTasks.length,
        isPortalEnabled ? "YES" : "NO",
        c.status,
      ];
    });

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `client_portal_directory_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Directory exported successfully.");
  };

  const totalPortalEnabled = clients.filter((c) => pmsStore.isClientPortalAccessEnabled(c.id)).length;

  return (
    <div className="max-w-[1160px] mx-auto space-y-6 pb-16">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#14131A]">
            Client Directory
          </h1>
          <p className="text-sm text-slate-500 mt-0.5 max-w-2xl">
            Manage client portal access and configure visibility for Details, Work Status, Invoicing, Reports, and Notifications ({clients.length} clients).
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            className="rounded-xl border-[#E5E0D5] bg-white hover:bg-[#FBFAF7] text-xs font-semibold gap-1.5"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span>Export CSV</span>
          </Button>
          <Link to="/clients/new">
            <Button
              size="sm"
              className="bg-[#14131A] hover:bg-black text-[#FBFAF7] text-xs font-semibold rounded-xl gap-1.5"
            >
              <Building2 className="h-3.5 w-3.5" />
              <span>Add Client</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="rounded-2xl border border-slate-200 bg-white grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 overflow-hidden">
        <div className="p-5">
          <span className="text-xs font-medium text-slate-500 block">
            Total client profiles
          </span>
          <div className="flex items-baseline justify-between mt-1.5">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">{clients.length}</span>
            <span className="text-xs font-semibold text-slate-500">
              {clients.filter((c) => c.status === "Active").length} Active
            </span>
          </div>
        </div>

        <div className="p-5">
          <span className="text-xs font-medium text-slate-500 block">
            Portal access enabled
          </span>
          <div className="flex items-baseline justify-between mt-1.5">
            <span className="text-2xl font-bold text-emerald-700 tabular-nums">{totalPortalEnabled}</span>
            <span className="text-xs font-semibold text-emerald-700">
              {clients.length > 0 ? Math.round((totalPortalEnabled / clients.length) * 100) : 0}% of clients
            </span>
          </div>
        </div>

        <div className="p-5">
          <span className="text-xs font-medium text-slate-500 block">
            Portal access disabled
          </span>
          <div className="flex items-baseline justify-between mt-1.5">
            <span className="text-2xl font-bold text-slate-500 tabular-nums">{clients.length - totalPortalEnabled}</span>
            <span className="text-xs font-semibold text-amber-700">Access Restricted</span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by client name, legal entity, code, email, PAN..."
            className="pl-9 h-9 text-xs rounded-xl border-slate-200 bg-white"
          />
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Portal Access Filter */}
          <div className="inline-flex items-center bg-[#F1EEE6] border border-[#E5E0D5] p-1 rounded-[14px] gap-1">
            <button
              type="button"
              onClick={() => setPortalFilter("ALL")}
              className={`px-3.5 py-1.5 text-xs rounded-[10px] transition-all ${
                portalFilter === "ALL"
                  ? "bg-[#14131A] text-[#FBFAF7] font-semibold shadow-sm"
                  : "bg-transparent text-slate-600 hover:text-[#14131A] font-medium"
              }`}
            >
              All Portals
            </button>
            <button
              type="button"
              onClick={() => setPortalFilter("ENABLED")}
              className={`px-3.5 py-1.5 text-xs rounded-[10px] transition-all ${
                portalFilter === "ENABLED"
                  ? "bg-[#14131A] text-[#FBFAF7] font-semibold shadow-sm"
                  : "bg-transparent text-slate-600 hover:text-[#14131A] font-medium"
              }`}
            >
              Portal ON
            </button>
            <button
              type="button"
              onClick={() => setPortalFilter("DISABLED")}
              className={`px-3.5 py-1.5 text-xs rounded-[10px] transition-all ${
                portalFilter === "DISABLED"
                  ? "bg-[#14131A] text-[#FBFAF7] font-semibold shadow-sm"
                  : "bg-transparent text-slate-600 hover:text-[#14131A] font-medium"
              }`}
            >
              Portal OFF
            </button>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700"
          >
            <option value="ALL">All Client Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="On Hold">On Hold</option>
          </select>
        </div>
      </div>

      {/* Client Directory Table */}
      <div className="rounded-[22px] border border-slate-200 bg-white overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FBFAF7] border-b border-slate-200 text-slate-600 font-extrabold text-[10px] uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Client</th>
                <th className="py-3.5 px-4">Primary Contact</th>
                <th className="py-3.5 px-4 text-center">Work Status</th>
                <th className="py-3.5 px-4 text-center">Invoicing</th>
                <th className="py-3.5 px-4 text-center">Portal Modules</th>
                <th className="py-3.5 px-4 text-center">Portal Access</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredClients.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 text-xs">
                    No clients found matching your search and filter criteria.
                  </td>
                </tr>
              ) : (
                filteredClients.map((client) => {
                  const clientTasks = tasks.filter((t) => t.client_id === client.id && t.status !== "Completed");
                  const clientInvoices = invoices.filter((inv) => inv.client_id === client.id);
                  const unpaidInvoices = clientInvoices.filter((inv) => inv.status !== "Paid").length;
                  const enabledModulesCount = countEnabledPortalModules(getClientPortalModules(client.id));
                  const isPortalEnabled = pmsStore.isClientPortalAccessEnabled(client.id);
                  const contact = client.contacts?.[0] || client.contact;

                  return (
                    <tr
                      key={client.id}
                      onClick={() => navigate(`/admin/client-directory/${client.id}`)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">
                            {client.client_code}
                          </span>
                          <Badge
                            variant="outline"
                            className="text-[10px] px-1.5 py-0 border-slate-200 text-slate-500 font-medium"
                          >
                            {client.constitution}
                          </Badge>
                        </div>
                        <span className="font-bold text-sm text-slate-900 block mt-1 group-hover:text-indigo-700 transition-colors">
                          {client.client_name}
                        </span>
                        {client.legal_name && client.legal_name !== client.client_name && (
                          <span className="text-[11px] text-slate-500 block truncate max-w-[220px]">
                            {client.legal_name}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        {contact && (contact.contact_person || contact.email || contact.mobile_number) ? (
                          <div className="space-y-0.5">
                            {contact.contact_person && (
                              <span className="font-semibold text-slate-800 block truncate max-w-[180px]">
                                {contact.contact_person}
                              </span>
                            )}
                            {contact.email && (
                              <span className="text-[11px] text-slate-500 flex items-center gap-1">
                                <Mail className="h-3 w-3 text-slate-400 shrink-0" />
                                <span className="truncate max-w-[170px]">{contact.email}</span>
                              </span>
                            )}
                            {contact.mobile_number && (
                              <span className="text-[11px] text-slate-500 flex items-center gap-1 font-mono">
                                <Phone className="h-3 w-3 text-slate-400 shrink-0" />
                                <span>{contact.mobile_number}</span>
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">No contact details</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <Badge
                          variant="outline"
                          className={`font-mono font-semibold text-[11px] gap-1 ${
                            clientTasks.length > 0
                              ? "bg-slate-50 text-slate-800 border-slate-300"
                              : "bg-slate-50 text-slate-400 border-dashed"
                          }`}
                        >
                          <ListChecks className="h-3 w-3" />
                          {clientTasks.length} Active
                        </Badge>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <Badge
                          variant="outline"
                          className={`font-mono font-semibold text-[11px] gap-1 ${
                            unpaidInvoices > 0
                              ? "bg-amber-50 text-amber-800 border-amber-200"
                              : clientInvoices.length > 0
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-slate-50 text-slate-400 border-dashed"
                          }`}
                        >
                          <Receipt className="h-3 w-3" />
                          {clientInvoices.length === 0
                            ? "0 Invoices"
                            : unpaidInvoices > 0
                            ? `${unpaidInvoices} Due`
                            : `${clientInvoices.length} Paid`}
                        </Badge>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <Badge
                          variant="outline"
                          className={`font-mono font-semibold text-[11px] gap-1 ${
                            enabledModulesCount > 0
                              ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                              : "bg-slate-50 text-slate-400 border-dashed"
                          }`}
                        >
                          <BarChart3 className="h-3 w-3" />
                          {enabledModulesCount} / 5 Enabled
                        </Badge>
                      </td>

                      {/* Portal Access Toggle */}
                      <td className="py-3.5 px-4 text-center">
                        <div
                          className="inline-flex items-center gap-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            disabled={togglingId === client.id}
                            onClick={(e) => handleTogglePortalAccess(client.id, isPortalEnabled, e)}
                            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                              isPortalEnabled ? "bg-[#3B44C4]" : "bg-slate-300"
                            } ${togglingId === client.id ? "opacity-50 cursor-wait" : ""}`}
                            title={isPortalEnabled ? "Click to disable client portal access" : "Click to enable client portal access"}
                          >
                            <span
                              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                                isPortalEnabled ? "translate-x-5" : "translate-x-0"
                              }`}
                            />
                          </button>
                          <span
                            className={`text-[10px] font-extrabold uppercase tracking-wider ${
                              isPortalEnabled ? "text-blue-700" : "text-slate-400"
                            }`}
                          >
                            {isPortalEnabled ? "ON" : "OFF"}
                          </span>
                        </div>
                      </td>

                      {/* Manage Portal / Client 360 Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                          <Link to={`/admin/client-directory/${client.id}`}>
                            <Button
                              size="sm"
                              className="h-8 rounded-xl bg-[#14131A] hover:bg-black text-[#FBFAF7] text-xs font-semibold gap-1.5 shadow-2xs"
                            >
                              <Sliders className="h-3.5 w-3.5" />
                              <span>Manage Portal</span>
                            </Button>
                          </Link>
                          <Link
                            to={`/clients/${client.id}`}
                            title="Open Client 360° Profile"
                            className="h-8 w-8 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 flex items-center justify-center text-slate-600 transition-colors shadow-2xs"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
