import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Building2,
  Search,
  Download,
  Settings,
  ShieldCheck,
  ShieldAlert,
  Sliders,
  ExternalLink,
  Layers,
  Mail,
  Phone,
  CheckCircle2,
  XCircle,
  Eye,
  Filter,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { pmsStore } from "@/lib/data/store";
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
  const projects = pmsStore.getProjects();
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
      "Associated Projects",
      "Portal Access Enabled",
      "Status",
    ];
    const rows = filteredClients.map((c) => {
      const clientProjects = projects.filter((p) => p.client_id === c.id);
      const isPortalEnabled = pmsStore.isClientPortalAccessEnabled(c.id);
      const contact = c.contacts?.[0] || c.contact;
      return [
        c.id,
        c.client_code,
        `"${c.client_name.replace(/"/g, '""')}"`,
        `"${c.legal_name.replace(/"/g, '""')}"`,
        contact?.email || "",
        contact?.mobile_number || "",
        clientProjects.length,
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
    <div className="space-y-6 pb-16">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="h-8 w-8 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold">
              <Building2 className="h-4 w-4" />
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              Client Directory & Portal Access
            </h1>
            <Badge variant="outline" className="text-xs font-bold text-slate-700 bg-slate-50">
              {clients.length} Clients
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl">
            Manage multi-tenant client records, toggle client portal access in real-time, and configure individual dashboard graphs.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            className="rounded-xl border-slate-300 text-xs font-bold gap-1.5 shadow-xs"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span>Export CSV</span>
          </Button>
          <Link to="/clients/new">
            <Button
              size="sm"
              className="bg-neutral-900 hover:bg-black text-white text-xs font-bold rounded-xl gap-1.5 shadow-xs"
            >
              <Building2 className="h-3.5 w-3.5" />
              <span>Add New Client</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="rounded-2xl border-slate-200 p-4 bg-white shadow-xs">
          <span className="text-[11px] font-extrabold uppercase text-slate-400 block tracking-wider">
            Total Client Profiles
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-extrabold text-slate-900">{clients.length}</span>
            <span className="text-xs font-bold text-slate-500">
              {clients.filter((c) => c.status === "Active").length} Active
            </span>
          </div>
        </Card>

        <Card className="rounded-2xl border-slate-200 p-4 bg-gradient-to-br from-blue-50/80 to-white shadow-xs border-blue-200">
          <span className="text-[11px] font-extrabold uppercase text-blue-700 block tracking-wider flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
            <span>Portal Access Enabled</span>
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-extrabold text-blue-900">{totalPortalEnabled}</span>
            <span className="text-xs font-bold text-blue-700">
              {clients.length > 0 ? Math.round((totalPortalEnabled / clients.length) * 100) : 0}% of clients
            </span>
          </div>
        </Card>

        <Card className="rounded-2xl border-slate-200 p-4 bg-white shadow-xs">
          <span className="text-[11px] font-extrabold uppercase text-slate-400 block tracking-wider">
            Portal Access Disabled
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-extrabold text-slate-700">{clients.length - totalPortalEnabled}</span>
            <span className="text-xs font-bold text-amber-700">Access Restricted</span>
          </div>
        </Card>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by client name, legal entity, code, email, PAN..."
            className="pl-9 h-9 text-xs rounded-xl border-slate-300"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Portal Access Filter */}
          <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setPortalFilter("ALL")}
              className={`px-2.5 py-1 text-xs font-bold rounded-md transition-all ${
                portalFilter === "ALL"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              All Portals
            </button>
            <button
              type="button"
              onClick={() => setPortalFilter("ENABLED")}
              className={`px-2.5 py-1 text-xs font-bold rounded-md transition-all ${
                portalFilter === "ENABLED"
                  ? "bg-white text-blue-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Portal ON
            </button>
            <button
              type="button"
              onClick={() => setPortalFilter("DISABLED")}
              className={`px-2.5 py-1 text-xs font-bold rounded-md transition-all ${
                portalFilter === "DISABLED"
                  ? "bg-white text-amber-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Portal OFF
            </button>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-bold text-slate-700"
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
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold text-[10px] uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Client ID / Code</th>
                <th className="py-3 px-4">Client Name</th>
                <th className="py-3 px-4">Company Name</th>
                <th className="py-3 px-4">Primary Contact & Email</th>
                <th className="py-3 px-4 text-center">Associated Projects</th>
                <th className="py-3 px-4 text-center">Portal Access</th>
                <th className="py-3 px-4 text-right">Actions</th>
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
                  const clientProjects = projects.filter((p) => p.client_id === client.id);
                  const isPortalEnabled = pmsStore.isClientPortalAccessEnabled(client.id);
                  const contact = client.contacts?.[0] || client.contact;

                  return (
                    <tr
                      key={client.id}
                      onClick={() => navigate(`/admin/client-directory/${client.id}`)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                    >
                      <td className="py-3 px-4">
                        <span className="font-mono font-extrabold text-blue-900 group-hover:text-blue-700">
                          {client.client_code}
                        </span>
                        <span className="block text-[10px] text-slate-400 font-mono truncate max-w-[100px]">
                          {client.id}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-extrabold text-slate-900 block group-hover:text-blue-700">
                          {client.client_name}
                        </span>
                        <Badge
                          variant="outline"
                          className="mt-0.5 text-[9px] px-1.5 py-0 border-slate-200 text-slate-500"
                        >
                          {client.constitution}
                        </Badge>
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-800 block truncate max-w-[200px]">
                          {client.legal_name || "—"}
                        </span>
                        {client.registration?.pan && (
                          <span className="text-[10px] text-slate-500 font-mono">
                            PAN: {client.registration.pan}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        {contact ? (
                          <div className="space-y-0.5">
                            <span className="font-bold text-slate-800 block truncate max-w-[180px]">
                              {contact.contact_person}
                            </span>
                            <span className="text-[10px] text-slate-500 flex items-center gap-1">
                              <Mail className="h-3 w-3 text-slate-400" />
                              <span className="truncate max-w-[160px]">{contact.email}</span>
                            </span>
                            {contact.mobile_number && (
                              <span className="text-[10px] text-slate-500 flex items-center gap-1 font-mono">
                                <Phone className="h-3 w-3 text-slate-400" />
                                <span>{contact.mobile_number}</span>
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">No contact details</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <Badge
                          variant="outline"
                          className={`font-mono font-bold text-xs ${
                            clientProjects.length > 0
                              ? "bg-slate-50 text-slate-800 border-slate-300"
                              : "bg-slate-50 text-slate-400 border-dashed"
                          }`}
                        >
                          {clientProjects.length} Projects
                        </Badge>
                      </td>

                      {/* Portal Access Toggle */}
                      <td className="py-3 px-4 text-center">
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

                      {/* Configure Button */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                          <Link to={`/admin/client-directory/${client.id}`}>
                            <Button
                              size="sm"
                              className="h-8 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold gap-1 shadow-2xs"
                            >
                              <Sliders className="h-3.5 w-3.5" />
                              <span>Configure</span>
                            </Button>
                          </Link>
                          <Link
                            to={`/clients/${client.id}`}
                            title="View Client 360 Profile"
                            className="h-8 w-8 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 flex items-center justify-center text-slate-600 transition-colors shadow-2xs"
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
